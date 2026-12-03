import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const email = 'nova.coletora@kurio.example';
const password = 'KurioCadastro2026!';
const submitName = 'Criar conta';

async function fillRegistration(page: Page, address = email, confirmation = password) {
  await page.getByLabel('Nome completo').fill('Nova Coletora');
  await page.getByLabel('E-mail da conta').fill(address);
  await page.getByLabel('Senha', { exact: true }).fill(password);
  await page.getByLabel('Confirmar senha').fill(confirmation);
}

test('valida campos, direciona o foco e associa o erro ao campo', async ({ page }) => {
  await page.goto('/register');
  const submit = page.getByRole('button', { name: submitName, exact: true });
  await submit.click();
  await expect(page.getByLabel('Nome completo')).toBeFocused();
  await expect(page.getByText('Informe um e-mail válido.')).toBeVisible();

  await fillRegistration(page, email, 'senha diferente');
  await submit.click();
  const confirmation = page.getByLabel('Confirmar senha');
  await expect(confirmation).toBeFocused();
  await expect(confirmation).toHaveAttribute('aria-invalid', 'true');
  await expect(confirmation).toHaveAccessibleDescription('As senhas precisam coincidir.');
});

test('rejeita e-mail já utilizado mesmo em letras maiúsculas', async ({ page }) => {
  await page.goto('/register');
  await fillRegistration(page, 'ANA@KURIO.EXAMPLE');
  await page.getByRole('button', { name: submitName, exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText('Já existe uma conta com este e-mail.');
  await expect(page.getByLabel('E-mail da conta')).toBeFocused();
  await expect(page.getByLabel('E-mail da conta')).toHaveAttribute('aria-invalid', 'true');
});

test('cria conta, retoma checkout e permite entrar novamente após sair', async ({ page }) => {
  await page.goto('/nfts/emerald-042');
  await page.getByRole('button', { name: 'Comprar NFT' }).click();
  await page.getByRole('link', { name: 'Ver carrinho' }).click();
  await page.getByRole('link', { name: 'Conectar e finalizar' }).click();
  await page.getByRole('link', { name: /^Cri(ar|e uma) conta$/ }).click();
  await fillRegistration(page);
  await page.getByRole('button', { name: submitName, exact: true }).click();

  await expect(page).toHaveURL(/\/checkout$/);
  await expect(page.getByLabel('Nome de exibição')).toHaveValue('Nova Coletora');
  await expect(page.getByText('1.206 ETH')).toBeVisible();
  await expect(page.getByText('Sua conta ainda não tem uma carteira cadastrada.')).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('E-mail', { exact: true })).toHaveValue(email);

  await page.goto('/');
  await page.getByRole('button', { name: 'Sair da conta' }).click();
  await page.getByRole('link', { name: 'Entrar na conta' }).click();
  await page.getByLabel('E-mail da conta').fill(email);
  await page.getByLabel('Senha', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Sair da conta' })).toBeVisible();
  expect(await page.evaluate(secret => (localStorage.getItem('kurio:accounts') ?? '').includes(secret), password)).toBe(false);
});

