import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { arch, cpus, platform, release, totalmem } from 'node:os';
import { join, relative, resolve } from 'node:path';
import { chromium } from '@playwright/test';
import { launch } from 'chrome-launcher';
import lighthouse from 'lighthouse';
import { preview, version as viteVersion } from 'vite';
import { metrics, pages, profiles, repetitions, targets } from './lighthouse.config.mjs';

const require = createRequire(import.meta.url);
const categories = Object.keys(targets);
const port = 4175;

async function verifyPreview(origin) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const evidence = {};
    for (const [name, { path, heading }] of Object.entries(pages)) {
      await page.goto(origin + path);
      await page.getByRole('heading', { name: heading, exact: true }).waitFor();
      if (name === 'home') await page.getByText('18 NFTs encontrados').waitFor();
      else await page.getByRole('button', { name: 'Comprar NFT' }).waitFor();
      evidence[name] = await page.evaluate(async () => {
        await document.fonts.ready;
        const images = Array.from(document.images);
        for (const image of images) image.loading = 'eager';
        await Promise.all(images.map(image => image.decode()));
        return {
          images: images.length,
          placeholders: document.querySelectorAll('[data-artwork-placeholder]').length,
          fontLoaded: Array.from(document.fonts).some(font =>
            font.family.includes('Roboto Mono') && font.status === 'loaded',
          ),
          workerActive: navigator.serviceWorker.controller?.scriptURL.endsWith('/mockServiceWorker.js') ?? false,
        };
      });
      if (!evidence[name].fontLoaded || !evidence[name].workerActive ||
        !evidence[name].images || evidence[name].placeholders) {
        throw new Error('O build deve carregar as artes, a fonte local e o MSW no cenário padrão.');
      }
    }
    return { browser: browser.version(), evidence };
  } finally {
    await browser.close();
  }
}

function median(numbers) {
  const sorted = [...numbers].sort((first, second) => first - second);
  return sorted[Math.floor(sorted.length / 2)];
}

function collectRun(result, files) {
  const scores = Object.fromEntries(categories.map(category => {
    const score = result.categories[category]?.score;
    if (typeof score !== 'number') throw new Error('Categoria indisponível: ' + category);
    return [category, Math.round(score * 100)];
  }));

  const values = Object.fromEntries(Object.entries(metrics).map(([name, audit]) => {
    const value = result.audits[audit]?.numericValue;
    if (!Number.isFinite(value)) throw new Error('Métrica indisponível: ' + audit);
    return [name, value];
  }));

  const failedAudits = Object.fromEntries(categories.map(category => [category,
    result.categories[category].auditRefs.filter(reference => reference.weight > 0)
      .map(reference => result.audits[reference.id])
      .filter(audit => typeof audit?.score === 'number' && audit.score < 1)
      .map(({ id, title, score, displayValue }) => ({ id, title, score, displayValue })),
  ]));

  return {
    ...files, ...scores, ...values, failedAudits,
    lighthouseVersion: result.lighthouseVersion,
    fetchTime: result.fetchTime,
    settings: result.configSettings,
    browserEnvironment: result.environment,
  };
}

function collectGroup(page, profile, runs) {
  const medians = Object.fromEntries([...categories, ...Object.keys(metrics)].map(key =>
    [key, median(runs.map(run => run[key]))],
  ));
  return { page, profile, medians, runs, belowTargets: categories.filter(category => medians[category] < targets[category]) };
}

function reportMarkdown({ completedAt, environment, groups }) {
  const completed = new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short', timeStyle: 'long', timeZone: 'America/Sao_Paulo',
  }).format(new Date(completedAt));
  const lines = [
    '# Auditoria Lighthouse',
    '',
    'Medições concluídas em ' + completed + '.',
    '',
    '- Build de produção servido pelo Vite ' + environment.vite + ', com os mocks padrão do MSW.',
    '- Node ' + environment.node + ', Lighthouse ' + environment.lighthouse + ', Playwright ' + environment.playwright + '.',
    '- Chromium ' + environment.browser + ' em modo headless, em ' + environment.platform + ' (' + environment.arch + ').',
    '- ' + environment.cpu + ', ' + environment.memoryGiB + ' GiB de RAM.',
    '- Três navegações sequenciais por página e perfil. Cada medição usou uma instância nova do Chromium e a simulação padrão do Lighthouse para o perfil.',
    '',
    '## Medianas',
    '',
    '| Página | Perfil | Performance ≥ 90 | Acessibilidade ≥ 95 | Boas práticas ≥ 95 | SEO ≥ 90 | LCP (ms) | CLS | TBT (ms) |',
    '| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
  ];

  for (const { page, profile, medians: score } of groups) {
    lines.push('| ' + [page, profile, score.performance, score.accessibility, score['best-practices'], score.seo,
      Math.round(score.lcp), score.cls.toFixed(3), Math.round(score.tbt)].join(' | ') + ' |');
  }

  lines.push('', '## Relatórios por execução', '');
  for (const group of groups) {
    lines.push('- ' + group.page + ' ' + group.profile + ' · ' + group.runs.map((run, index) =>
      '[' + (index + 1) + ' HTML](' + run.html + ') / [' + (index + 1) + ' JSON](' + run.json + ')',
    ).join(' · '));
  }

  lines.push('', '## Resultados abaixo da meta', '');
  const below = groups.filter(group => group.belowTargets.length);
  if (!below.length) lines.push('As quatro categorias atingiram as metas nas quatro combinações de página e perfil.');
  for (const group of below) {
    for (const category of group.belowTargets) {
      const medianRun = group.runs.find(run => run[category] === group.medians[category]);
      const audits = medianRun.failedAudits[category].map(audit =>
        audit.title + (audit.displayValue ? ' (' + audit.displayValue + ')' : ''),
      );
      lines.push('- **' + group.page + ' ' + group.profile + ', ' + category + '**. ' + audits.join(' · '));
    }
  }

  lines.push('', '## Condições da demonstração', '');
  for (const [page, evidence] of Object.entries(environment.evidence)) {
    lines.push('- ' + page + ' carregou a Roboto Mono local e o worker do MSW. Imagens carregadas: ' + evidence.images + '.');
  }
  if (Object.values(environment.evidence).some(evidence => evidence.images === 0)) {
    lines.push('', 'As artes originais ainda estão pendentes. A auditoria mediu a interface atual com seus espaços reservados. A inclusão das artes pode alterar os resultados.');
  }
  return lines.join('\n') + '\n';
}

async function audit() {
  await readFile('dist/index.html');
  const server = await preview({ preview: { host: '127.0.0.1', port, strictPort: true } });
  try {
    const origin = 'http://127.0.0.1:' + port;
    const verified = await verifyPreview(origin);
    const startedAt = new Date().toISOString().replace(/[:.]/g, '-');
    const output = resolve('reports/lighthouse', startedAt);
    await mkdir(output, { recursive: true });
    const groups = [];
    console.log('Relatórios em ' + relative(process.cwd(), output));

    for (const [profile, config] of Object.entries(profiles)) {
      for (const [page, { path }] of Object.entries(pages)) {
        const runs = [];
        for (let number = 1; number <= repetitions; number++) {
          const name = page + '-' + profile + '-' + number;
          console.log('Medindo ' + name);
          const chrome = await launch({ chromePath: chromium.executablePath(), chromeFlags: ['--headless'] });
          try {
            const result = await lighthouse(origin + path, {
              port: chrome.port, logLevel: 'error', output: 'html', onlyCategories: categories,
            }, config);
            if (!result) throw new Error('O Lighthouse não retornou um relatório.');
            const files = { html: name + '.html', json: name + '.json' };
            await Promise.all([
              writeFile(join(output, files.html), result.report),
              writeFile(join(output, files.json), JSON.stringify(result.lhr, null, 2)),
            ]);
            if (result.lhr.runtimeError) throw new Error(result.lhr.runtimeError.message);
            runs.push(collectRun(result.lhr, files));
          } finally {
            await chrome.kill();
          }
        }
        const group = collectGroup(page, profile, runs);
        groups.push(group);
        console.table(group.medians);
      }
    }

    const summary = {
      completedAt: new Date().toISOString(),
      environment: {
        ...verified,
        node: process.version,
        lighthouse: groups[0].runs[0].lighthouseVersion,
        playwright: require('@playwright/test/package.json').version,
        vite: viteVersion,
        platform: platform() + ' ' + release(),
        arch: arch(),
        cpu: cpus()[0]?.model,
        memoryGiB: Math.round(totalmem() / (1024 ** 3)),
      },
      targets,
      groups,
    };

    await Promise.all([
      writeFile(join(output, 'summary.json'), JSON.stringify(summary, null, 2)),
      writeFile(join(output, 'summary.md'), reportMarkdown(summary)),
    ]);
  } finally {
    await server.close();
  }
}

await audit();

