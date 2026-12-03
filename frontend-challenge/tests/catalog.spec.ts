import { expect, test } from '@playwright/test';

test('combina busca, filtros e ordenação e restaura o estado ao voltar', async ({ page }, testInfo) => {
  await page.goto('/');
  await expect(page.locator('#catalogo').getByRole('status', { includeHidden: true })).toHaveText('18 NFTs encontrados');

  await page.getByRole('button', { name: 'Próxima página' }).click();
  await expect(page.getByRole('navigation', { name: 'Paginação do catálogo' })).toContainText('Página 2 de 2');
  await expect(page).toHaveURL(/page=2/);

  if (testInfo.project.name === 'desktop') {
    await page.getByRole('button', { name: 'Abrir busca' }).click();
  }
  const search = page.getByRole('searchbox', { name: 'Explorar coleções' });
  await search.fill('Emerald');
  await search.press('Enter');
  await expect(page).toHaveURL(/q=Emerald/);
  await expect(page).not.toHaveURL(/page=2/);
  await expect(page.locator('#catalogo').getByRole('status', { includeHidden: true })).toHaveText('5 NFTs encontrados');

  if (testInfo.project.name === 'mobile') {
    await page.getByRole('button', { name: 'Abrir filtros' }).click();
    const dialog = page.getByRole('dialog', { name: 'Filtros' });
    await expect(dialog).toBeVisible();
    const collection = dialog.getByRole('button', { name: /Arte digital.*3 artes/ });
    await collection.click();
    await expect(collection).toHaveAttribute('aria-pressed', 'true');
    await dialog.getByRole('slider', { name: 'Preço mínimo' }).press('ArrowRight');
    await dialog.getByRole('button', { name: 'Aplicar', exact: true }).click();
    await dialog.getByRole('combobox', { name: /^Ordenar por/ }).selectOption('price-asc');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: 'Abrir filtros' })).toBeFocused();
  } else {
    const sidebar = page.getByRole('complementary', { name: 'Filtros do catálogo' });
    const collection = sidebar.getByRole('button', { name: /Arte digital.*3 artes/ });
    await collection.click();
    await expect(collection).toHaveAttribute('aria-pressed', 'true');
    await sidebar.getByRole('slider', { name: 'Preço mínimo' }).press('ArrowRight');
    await sidebar.getByRole('button', { name: 'Aplicar', exact: true }).click();
    await page.getByRole('combobox', { name: /^Ordenar por/ }).selectOption('price-asc');
  }

  await expect(page).toHaveURL(/sort=price-asc/);
  expect(new URL(page.url()).searchParams.get('collection')).toBe('Arte digital');
  await expect(page).toHaveURL(/minPrice=0\.71/);
  await expect(page.locator('#catalogo').getByRole('status', { includeHidden: true })).toHaveText('2 NFTs encontrados');

  await page.reload();
  await expect(search).toHaveValue('Emerald');
  await expect(page.locator('#catalogo').getByRole('status', { includeHidden: true })).toHaveText('2 NFTs encontrados');
  await page.goBack();
  await expect(page).not.toHaveURL(/sort=price-asc/);
  if (testInfo.project.name === 'mobile') {
    await page.getByRole('button', { name: 'Abrir filtros' }).click();
  }
  const filters = testInfo.project.name === 'mobile' ? page.getByRole('dialog', { name: 'Filtros' }) : page;
  await expect(filters.getByRole('combobox', { name: /^Ordenar por/ })).toHaveValue('recent');
  const collection = filters.getByRole('button', { name: /Arte digital.*3 artes/ });
  await expect(collection).toHaveAttribute('aria-pressed', 'true');
  await collection.click();
  await expect(collection).toHaveAttribute('aria-pressed', 'false');
  await expect(page).not.toHaveURL(/collection=/);
});

test('aplica a faixa decimal somente ao confirmar e restaura os limites ao limpar', async ({ page }, testInfo) => {
  await page.goto('/?minPrice=1.18&maxPrice=1.2');
  await expect(page.locator('#catalogo').getByRole('status', { includeHidden: true })).toHaveText('1 NFT encontrado');
  if (testInfo.project.name === 'mobile') {
    await page.getByRole('button', { name: 'Abrir filtros' }).click();
  }
  const filters = testInfo.project.name === 'mobile'
    ? page.getByRole('dialog', { name: 'Filtros' })
    : page.getByRole('complementary', { name: 'Filtros do catálogo' });
  await expect(filters.getByRole('heading', { name: /^(Coleções|Faixa de preço|Rede)$/ })).toHaveText([
    'Coleções', 'Faixa de preço', 'Rede',
  ]);
  const maximum = filters.getByRole('slider', { name: 'Preço máximo' });
  await expect(maximum).toHaveAttribute('aria-valuetext', '1,20 ETH');
  await maximum.press('ArrowLeft');
  await maximum.press('ArrowLeft');
  await expect(maximum).toHaveAttribute('aria-valuetext', '1,18 ETH');
  await expect(page).toHaveURL(/maxPrice=1\.2$/);
  await filters.getByRole('button', { name: 'Aplicar', exact: true }).click();
  await expect(page).toHaveURL(/maxPrice=1\.18/);
  await expect(page.locator('#catalogo').getByRole('status', { includeHidden: true })).toHaveText('0 NFTs encontrados');
  await filters.getByRole('button', { name: 'Limpar filtros' }).click();
  await expect(maximum).toHaveAttribute('aria-valuetext', '3,40 ETH');
  await expect(page.locator('#catalogo').getByRole('status', { includeHidden: true })).toHaveText('18 NFTs encontrados');
});

test('abre a rota de detalhe e trata NFT inexistente', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: /Emerald Ape #042/ }).first().click();
  await expect(page).toHaveURL(/\/nfts\/emerald-042$/);
  await expect(page.getByRole('heading', { name: 'Emerald Ape #042', level: 1 })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Emerald Ape #042', level: 1 })).toBeVisible();
  await page.goto('/nfts/inexistente');
  await expect(page.getByRole('alert')).toContainText('NFT não encontrado');
});

test('apresenta carregamento, erro transitório, recuperação e resultado vazio', async ({ page }) => {
  await page.goto('/?scenario=slow');
  await expect(page.locator('#catalogo').getByRole('status', { includeHidden: true })).toHaveText('Carregando NFTs…');
  await expect(page.locator('#catalogo .skeleton').first()).toBeVisible();
  await expect(page.locator('#catalogo').getByRole('status', { includeHidden: true })).toHaveText('18 NFTs encontrados');
  await page.goto('/?scenario=error');
  await expect(page.getByRole('alert')).toContainText('Não foi possível carregar o catálogo');
  await page.getByRole('button', { name: 'Tentar novamente' }).click();
  await expect(page.locator('#catalogo').getByRole('status', { includeHidden: true })).toHaveText('18 NFTs encontrados');
  await page.goto('/?scenario=empty');
  await expect(page.getByText('Nenhum NFT corresponde à busca.')).toBeVisible();
});

test('mantém o catálogo dentro da largura da janela', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#catalogo').getByRole('status', { includeHidden: true })).toHaveText('18 NFTs encontrados');
  const overflows = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflows).toBe(false);
});

test('explora as promoções e abre um texto do Diário da Cunhagem na Home', async ({ page }) => {
  await page.goto('/');
  const promos = page.getByRole('region', { name: 'Promoções' });
  const journal = page.getByRole('region', { name: 'Diário da Cunhagem' });
  await expect(journal.getByRole('article')).toHaveCount(4);

  const article = journal.getByRole('article').filter({ hasText: 'Como funciona a propriedade de NFTs' });
  const content = article.getByText(/^Um NFT identifica/);
  await expect(content).toBeHidden();
  await article.getByText('Ler mais', { exact: true }).click();
  await expect(content).toBeVisible();

  await promos.getByRole('link', { name: /Explorar.*Lançamentos gênesis/ }).click();
  await expect(page).toHaveURL(/view=new.*#catalogo/);
  await expect(page.getByRole('button', { name: 'Novos lançamentos' })).toHaveAttribute('aria-pressed', 'true');

  await promos.getByRole('link', { name: /Explorar.*Arte digital selecionada/ }).click();
  expect(new URL(page.url()).searchParams.get('collection')).toBe('Arte digital');
  await expect(page.locator('#catalogo').getByRole('status')).toHaveText('3 NFTs encontrados');
});

