import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

test.use({ reducedMotion: 'reduce', locale: 'pt-BR', deviceScaleFactor: 1 });

async function capture(page: Page, name: string, { expectImages = true } = {}) {
  await page.mouse.move(0, 0);
  const loadedImages = await page.evaluate(async () => {
    await document.fonts.ready;
    const images = Array.from(document.images);
    await Promise.all(images.map(async image => {
      image.loading = 'eager';
      await image.decode();
    }));
    return images.length;
  });
  // O pagamento mobile não lista os NFTs (como no frame mobile), então não tem imagens.
  if (expectImages) expect(loadedImages).toBeGreaterThan(0);
  await expect(page.locator('[data-artwork-placeholder]')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  await expect(page).toHaveScreenshot(name, {
    fullPage: true,
    animations: 'disabled',
    caret: 'hide',
    scale: 'css',
  });
}

async function addToCart(page: Page) {
  await page.goto('/nfts/emerald-042');
  await page.getByRole('button', { name: 'Comprar NFT' }).click();
  await page.getByRole('link', { name: 'Ver carrinho' }).click();
  await expect(page.getByTestId('cart-total')).toHaveText('1.206 ETH');
}

test('home', async ({ page }, testInfo) => {
  await page.goto('/');
  await expect(page.getByText('18 NFTs encontrados')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Diário da Cunhagem' })).toBeVisible();
  if (testInfo.project.name === 'desktop') {
    const sidebar = page.getByRole('complementary', { name: 'Filtros do catálogo' });
    await expect(sidebar.getByRole('button', { name: /Arte digital.*3 artes/ })).toBeVisible();
    await expect(sidebar.getByRole('link', { name: /NFT em destaque.*Sage Nomad/ })).toHaveAttribute('href', '/nfts/sage-009');
  }
  await capture(page, 'home.png');
});

test('detalhe do NFT', async ({ page }) => {
  await page.goto('/nfts/emerald-042');
  await expect(page.getByRole('heading', { name: 'Emerald Ape #042', level: 1 })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Comprar NFT' })).toBeEnabled();
  await capture(page, 'nft.png');
});

test('carrinho', async ({ page }) => {
  await addToCart(page);
  await page.getByLabel('Código promocional').fill('KURIO10');
  await page.getByRole('button', { name: 'Aplicar' }).click();
  await expect(page.getByTestId('cart-total')).toHaveText('1.087 ETH');
  await capture(page, 'cart.png');
});

test('pagamento', async ({ page }, testInfo) => {
  await addToCart(page);
  await page.getByRole('link', { name: 'Conectar e finalizar' }).click();
  await page.getByLabel('E-mail da conta').fill('ana@kurio.example');
  await page.getByLabel('Senha', { exact: true }).fill('KurioDemo2026!');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await page.getByRole('button', { name: 'Conectar carteira', exact: true }).click();
  await expect(page.getByText('Carteira conectada.')).toBeVisible();
  await capture(page, 'checkout.png', { expectImages: testInfo.project.name !== 'mobile' });
});

