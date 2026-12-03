import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

async function enter(page: Page, email = 'ana@kurio.example') {
  await page.getByLabel('E-mail da conta').fill(email);
  await page.getByLabel('Senha', { exact: true }).fill('KurioDemo2026!');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
}

test('preserva o catálogo ao entrar e limpa os favoritos em cache na troca de conta', async ({ page }) => {
  await page.goto('/?q=Emerald');
  await page.getByRole('link', { name: 'Entrar na conta' }).click();
  await expect(page).toHaveURL(/\/login\?/);
  const password = page.getByLabel('Senha', { exact: true });
  await page.getByRole('button', { name: 'Mostrar senha' }).click();
  await expect(password).toHaveAttribute('type', 'text');
  await page.getByRole('button', { name: 'Ocultar senha' }).click();
  await expect(password).toHaveAttribute('type', 'password');
  await enter(page);
  await expect(page).toHaveURL(/\/?\?q=Emerald$/);
  await page.getByRole('link', { name: /Emerald Ape #042/ }).first().click();
  await page.getByRole('button', { name: 'Favoritar', pressed: false }).click();
  await expect(page.getByRole('button', { name: 'Favoritar', pressed: true })).toBeEnabled();
  // Mobile: botão de voltar; desktop: trilha "Início / Mercado" (o Figma desktop não tem botão de voltar).
  await page.getByRole('navigation', { name: 'Navegação do detalhe' }).getByRole('link', { name: /^(Voltar ao catálogo|Início)$/ }).click();
  await page.getByRole('button', { name: 'Sair da conta' }).click();
  await page.getByRole('link', { name: 'Entrar na conta' }).click();
  await enter(page, 'rui@kurio.example');
  await page.getByRole('link', { name: /Emerald Ape #042/ }).first().click();
  await expect(page.getByRole('button', { name: 'Favoritar', pressed: false })).toBeEnabled();
});

test('preserva a rota e o rascunho do checkout após expiração da sessão', async ({ page }) => {
  await page.clock.install();
  await page.goto('/nfts/emerald-042');
  await page.getByRole('button', { name: 'Comprar NFT' }).click();
  await expect(page.getByRole('link', { name: 'Ver carrinho' })).toBeVisible();
  await page.goto('/checkout?scenario=declined');
  await expect(page.getByRole('heading', { name: 'Entrar na Kurio' })).toBeVisible();
  await enter(page);
  await expect(page).toHaveURL(/\/checkout\?scenario=declined$/);
  await page.getByLabel('Nome de exibição').fill('Ana Coletora');
  await page.getByLabel('Rede', { exact: true }).selectOption('Polygon');
  await page.clock.fastForward(60 * 60 * 1000);
  await expect(page.getByRole('heading', { name: 'Entrar na Kurio' })).toBeVisible();
  await enter(page);
  await expect(page).toHaveURL(/\/checkout\?scenario=declined$/);
  await expect(page.getByLabel('Nome de exibição')).toHaveValue('Ana Coletora');
  await expect(page.getByLabel('Rede', { exact: true })).toHaveValue('Polygon');
});

test('volta ao catálogo quando o destino informado é externo', async ({ page }) => {
  await page.goto('/login?returnTo=' + encodeURIComponent('//example.org/checkout'));
  await enter(page);
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('button', { name: 'Sair da conta' })).toBeVisible();
});

test('redireciona acessos diretos sem sessão com o destino preservado', async ({ page }) => {
  for (const destination of ['/wallets', '/profile', '/checkout?scenario=declined', '/orders/pedido-teste']) {
    await page.goto(destination);
    await expect(page.getByRole('heading', { name: 'Entrar na Kurio' })).toBeVisible();
    const login = new URL(page.url());
    expect(login.pathname).toBe('/login');
    expect(login.searchParams.get('returnTo')).toBe(destination);
  }
});

