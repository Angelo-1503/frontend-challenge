import { expect, test } from '@playwright/test';

const nftRoute = '/nfts/emerald-042';

test('navega pela galeria e pelos atributos e mantém a tela dentro da janela', async ({ page }) => {
  await page.goto(nftRoute);
  const gallery = page.getByRole('region', { name: 'Galeria do NFT' });
  const profile = gallery.getByRole('button', { name: 'Exibir perfil' });
  await profile.click();
  await expect(profile).toHaveAttribute('aria-pressed', 'true');
  await expect(gallery.getByRole('button', { name: 'Exibir vista principal' })).toHaveAttribute('aria-pressed', 'false');

  const tabs = page.getByRole('tablist', { name: 'Informações da obra' });
  await tabs.getByRole('tab', { name: 'Sobre o NFT' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(tabs.getByRole('tab', { name: 'Atributos do colecionável' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tabpanel')).toContainText('Retrato digital');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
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
  const login = page.getByRole('region', { name: 'Entrar na Kurio' });
  await login.getByLabel('E-mail da conta').fill('ana@kurio.example');
  await login.getByLabel('Senha', { exact: true }).fill('incorrect');
  await login.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(login.getByRole('alert')).toHaveText('E-mail ou senha inválidos.');

  await login.getByLabel('Senha', { exact: true }).fill('KurioDemo2026!');
  await login.getByRole('button', { name: 'Entrar', exact: true }).click();
  const add = page.getByRole('button', { name: 'Adicionar aos favoritos' });
  const remove = page.getByRole('button', { name: 'Remover dos favoritos' });

  await add.click();
  await expect(remove).toBeEnabled();
  await page.reload();
  await expect(remove).toBeEnabled();
  await remove.click();
  await expect(add).toBeEnabled();
  await page.reload();
  await expect(add).toBeEnabled();
});

