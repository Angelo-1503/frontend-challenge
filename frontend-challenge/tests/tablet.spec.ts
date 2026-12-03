import { expect, test } from '@playwright/test';

test('mantém as nove telas dentro da largura de 768 px', async ({ page }) => {
  async function checkWidth() {
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(width, page.url()).toBeLessThanOrEqual(768);
  }

  await page.goto('/');
  await expect(page.getByText('18 NFTs encontrados')).toBeVisible();
  await checkWidth();

  await page.goto('/register');
  await expect(page.getByRole('button', { name: 'Criar conta', exact: true })).toBeVisible();
  await checkWidth();

  await page.goto('/nfts/emerald-042');
  await expect(page.getByRole('heading', { name: 'Emerald Ape #042' })).toBeVisible();
  await checkWidth();
  await page.getByRole('button', { name: 'Comprar NFT' }).click();
  await page.getByRole('link', { name: 'Ver carrinho' }).click();
  await expect(page.getByTestId('cart-total')).toHaveText('1.206 ETH');
  await checkWidth();

  await page.getByRole('link', { name: 'Conectar e finalizar' }).click();
  await expect(page.getByRole('heading', { name: 'Entrar na Kurio' })).toBeVisible();
  await checkWidth();
  await page.getByLabel('E-mail da conta').fill('ana@kurio.example');
  await page.getByLabel('Senha', { exact: true }).fill('KurioDemo2026!');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Carteira e rede' })).toBeVisible();
  await checkWidth();

  await page.getByLabel('Nome de exibição').fill('Ana Coletora');
  await page.getByRole('button', { name: 'Conectar carteira', exact: true }).click();
  await expect(page.getByText('Carteira conectada.')).toBeVisible();
  await page.getByRole('button', { name: 'Revisar pagamento', exact: true }).click();
  await page.getByRole('button', { name: 'Confirmar pagamento' }).click();
  await expect(page.getByRole('heading', { name: 'Pedido confirmado' })).toBeVisible();
  await checkWidth();

  await page.goto('/profile');
  await expect(page.getByLabel('Nome de exibição', { exact: true })).toHaveValue('Ana');
  await checkWidth();

  await page.goto('/wallets');
  await expect(page.getByRole('heading', { name: 'Carteiras', exact: true })).toBeVisible();
  const primary = page.getByRole('region', { name: 'Carteira principal' });
  await expect(primary.getByLabel('Rede', { exact: true })).toHaveValue('Ethereum');
  await checkWidth();
});
