import { expect, test } from '@playwright/test';

const nftRoute = '/nfts/emerald-042';

test('navega pela galeria e pelos atributos e mantém a tela dentro da janela', async ({ page }) => {
  await page.goto(nftRoute);
  const gallery = page.getByRole('region', { name: 'Galeria do NFT' });
  const cover = gallery.getByRole('img', { name: /Vista principal/ });
  await expect(cover).toHaveJSProperty('naturalWidth', 450);
  const profile = gallery.getByRole('button', { name: 'Exibir perfil' });
  await profile.click();
  await expect(profile).toHaveAttribute('aria-pressed', 'true');
  await expect(gallery.getByRole('button', { name: 'Exibir vista principal' })).toHaveAttribute('aria-pressed', 'false');
  await expect(gallery.getByRole('img', { name: /Perfil/ })).toHaveJSProperty('naturalWidth', 268);

  const zoom = gallery.getByRole('button', { name: 'Ampliar imagem do NFT' });
  await zoom.click();
  const dialog = page.getByRole('dialog', { name: 'Imagem ampliada do NFT' });
  await expect(dialog.getByRole('img', { name: /Perfil/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(zoom).toBeFocused();

  const tabs = page.getByRole('tablist', { name: 'Informações da obra' });
  const detailsTab = tabs.getByRole('tab', { name: 'Detalhes do NFT' });
  await expect(detailsTab).toHaveAttribute('aria-selected', 'true');
  const detailsPanel = page.getByRole('tabpanel', { name: 'Detalhes do NFT' });
  await expect(detailsPanel).toContainText('Emerald Ape #042 é uma obra digital 1/50 finalizada à mão da coleção Kurio Editions.');
  await expect(detailsPanel).toContainText('0x7A42...19E8 • Contrato inteligente ERC-721 verificado.');
  await detailsTab.focus();
  await page.keyboard.press('ArrowRight');
  await expect(tabs.getByRole('tab', { name: 'Avaliações de colecionadores (19)' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tabpanel')).toContainText('4,8 de 5');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('mostra os dados do NFT no topo e copia o endereço público para compartilhar', async ({ context, page }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto(nftRoute + '?utm_source=teste');
  const top = page.getByRole('article', { name: 'Emerald Ape #042' });
  const data = top.locator('dl[aria-label="Dados do NFT"]');
  await expect(data).toContainText('#0042');
  await expect(data).toContainText('Kurio Apes');
  await expect(data).toContainText('Óculos, Esmeralda');

  const sharing = top.getByRole('group', { name: 'Compartilhar este NFT' });
  await expect(sharing.getByRole('link', { name: 'Compartilhar por e-mail' })).toHaveAttribute('href', /^mailto:/);
  await sharing.getByRole('button', { name: 'Copiar link do NFT' }).click();
  await expect(top.getByText('Link copiado.')).toBeVisible();
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  expect(clipboard).toBe(new URL(nftRoute, page.url()).href);
});

test('calcula o total e respeita o estoque mesmo após atualizar a página', async ({ page }) => {
  await page.goto(nftRoute);
  const purchase = page.getByRole('region', { name: 'Compra do NFT' });
  const buy = purchase.getByRole('button', { name: 'Comprar NFT' });
  const more = purchase.getByRole('button', { name: 'Aumentar quantidade' });

  await purchase.getByText('1/10', { exact: false }).first().click();
  await expect(purchase.getByText('Esta edição está esgotada.')).toBeVisible();
  await expect(buy).toBeDisabled();

  await purchase.getByText('1/50', { exact: true }).click();
  await expect(buy).toBeEnabled();
  await more.click();
  await expect(purchase.getByText('2.38 ETH')).toBeVisible();
  await more.click();
  await expect(more).toBeDisabled();
  await buy.click();
  await expect(purchase.getByText('NFT adicionado ao carrinho.')).toBeVisible();
  await expect(buy).toBeDisabled();

  await page.reload();
  await expect(purchase.getByText('Você já atingiu o limite desta edição no carrinho.')).toBeVisible();
  await expect(buy).toBeDisabled();
});

test('pede login e persiste a inclusão e a remoção dos favoritos', async ({ page }) => {
  await page.goto(nftRoute);
  await page.getByRole('link', { name: 'Entrar para favoritar' }).click();
  const login = page.getByRole('dialog', { name: 'Entrar na Kurio' });
  await login.getByLabel('E-mail da conta').fill('ana@kurio.example');
  await login.getByLabel('Senha', { exact: true }).fill('incorrect');
  await login.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(login.getByRole('alert')).toHaveText('E-mail ou senha inválidos.');

  await login.getByLabel('Senha', { exact: true }).fill('KurioDemo2026!');
  await login.getByRole('button', { name: 'Entrar', exact: true }).click();
  const add = page.getByRole('button', { name: 'Favoritar', pressed: false });
  const remove = page.getByRole('button', { name: 'Favoritar', pressed: true });

  await add.click();
  await expect(remove).toBeEnabled();
  await page.reload();
  await expect(remove).toBeEnabled();
  await remove.click();
  await expect(add).toBeEnabled();
  await page.reload();
  await expect(add).toBeEnabled();
});

test('desfaz o favorito otimista se a API falhar e permite tentar de novo', async ({ page }) => {
  await page.goto('/nfts/emerald-042');
  await page.getByRole('link', { name: 'Entrar para favoritar' }).click();
  await page.getByLabel('E-mail da conta').fill('ana@kurio.example');
  await page.getByLabel('Senha', { exact: true }).fill('KurioDemo2026!');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  const add = page.getByRole('button', { name: 'Favoritar', pressed: false });
  const remove = page.getByRole('button', { name: 'Favoritar', pressed: true });
  await expect(add).toBeEnabled();

  const status = await page.evaluate(async () =>
    (await fetch('/api/mock/favorites/fail-next', { method: 'POST' })).status,
  );
  expect(status).toBe(204);
  await add.click();
  await expect(remove).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('alert')).toHaveText('Favoritos indisponíveis. Tente novamente.');
  await expect(add).toHaveAttribute('aria-pressed', 'false');
  await add.click();
  await expect(remove).toBeEnabled();
  await page.reload();
  await expect(remove).toBeEnabled();
});

