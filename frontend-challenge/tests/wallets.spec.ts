import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const primaryAddress = '0x1234567890abcdef1234567890abcdef12345678';

async function login(page: Page, email: string) {
  await expect(page.getByRole('heading', { name: 'Entrar na Kurio' })).toBeVisible();
  await page.getByLabel('E-mail da conta').fill(email);
  await page.getByLabel('Senha', { exact: true }).fill('KurioDemo2026!');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
}

test('edita a principal, valida endereço duplicado e preserva dados por conta', async ({ page }) => {
  await page.goto('/wallets');
  await login(page, 'ana@kurio.example');
  await expect(page).toHaveURL(/\/wallets$/);
  const primary = page.getByRole('region', { name: 'Carteira principal' });
  const reserve = page.getByRole('region', { name: 'Carteira secundária' });
  const address = primary.getByLabel('Endereço da carteira');

  await address.fill('endereço inválido');
  await primary.getByRole('button', { name: 'Salvar carteira' }).click();
  await expect(address).toBeFocused();
  await expect(address).toHaveAttribute('aria-invalid', 'true');

  await address.fill(primaryAddress);
  await primary.getByLabel('Apelido da carteira').fill('Carteira pessoal');
  await primary.getByRole('button', { name: 'Salvar carteira' }).click();
  await expect(primary.getByText('Carteira salva.')).toBeVisible();

  await reserve.getByLabel('Rede', { exact: true }).selectOption('Ethereum');
  const secondAddress = reserve.getByLabel('Endereço da carteira');
  await secondAddress.fill(primaryAddress.toUpperCase());
  await reserve.getByRole('button', { name: 'Salvar carteira' }).click();
  await expect(reserve.getByRole('alert')).toHaveText('Este endereço já está cadastrado para a mesma rede.');
  await expect(secondAddress).toBeFocused();
  await page.reload();
  await expect(address).toHaveValue(primaryAddress);
  await expect(primary.getByLabel('Apelido da carteira')).toHaveValue('Carteira pessoal');
  await expect(secondAddress).toHaveValue('ana.kurio.eth');

  await page.getByRole('link', { name: 'Dados do perfil' }).click();
  await page.getByRole('button', { name: /^Sair( da conta)?$/ }).first().click();
  await login(page, 'rui@kurio.example');
  await page.getByRole('link', { name: 'Carteiras', exact: true }).click();
  await expect(address).not.toHaveValue(primaryAddress);
  await expect(secondAddress).toHaveValue('rui.kurio.eth');
});

test('uma conta nova cadastra a reserva e volta ao checkout com o rascunho preservado', async ({ page }) => {
  await page.goto('/nfts/emerald-042');
  await page.getByRole('button', { name: 'Comprar NFT' }).click();
  await expect(page.getByRole('link', { name: 'Ver carrinho' })).toBeVisible();
  await page.goto('/checkout?scenario=declined');
  await page.getByRole('link', { name: /^Cri(ar|e uma) conta$/ }).click();
  await page.getByLabel('Nome completo').fill('Nova Coletora');
  await page.getByLabel('E-mail da conta').fill('carteira@kurio.example');
  await page.getByLabel('Senha', { exact: true }).fill('KurioCadastro2026!');
  await page.getByLabel('Confirmar senha').fill('KurioCadastro2026!');
  await page.getByRole('button', { name: 'Criar conta' }).click();
  await expect(page.getByText('Sua conta ainda não tem uma carteira cadastrada.')).toBeVisible();
  await page.getByLabel('Nome de exibição').fill('Rascunho de compra');
  await page.getByRole('link', { name: 'Gerenciar carteiras' }).click();
  const reserve = page.getByRole('region', { name: 'Carteira secundária' });
  await expect(reserve.getByText('Você ainda não adicionou uma carteira secundária.')).toBeVisible();
  await reserve.getByRole('button', { name: 'Adicionar' }).click();
  await reserve.getByLabel('Endereço da carteira').fill('reserva.kurio.eth');
  await reserve.getByLabel('Rede', { exact: true }).selectOption('Polygon');
  await reserve.getByRole('button', { name: 'Salvar carteira' }).click();
  await expect(reserve.getByText('Carteira salva.')).toBeVisible();
  await page.getByRole('link', { name: 'Voltar ao pagamento' }).click();

  await expect(page).toHaveURL(/\/checkout\?scenario=declined$/);
  await expect(page.getByLabel('Nome de exibição')).toHaveValue('Rascunho de compra');
  if (page.viewportSize()!.width < 640) await expect(page.getByRole('radio', { name: /Reserva/ })).toBeChecked();
  else await expect(page.getByLabel('Tipo de carteira')).toHaveValue('reserve');
  await expect(page.getByLabel('Rede', { exact: true })).toHaveValue('Polygon');
  await page.getByRole('button', { name: 'Conectar carteira', exact: true }).click();
  await expect(page.getByText('Carteira conectada.')).toBeVisible();
  await page.getByRole('button', { name: 'Desconectar carteira', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Revisar pagamento' })).toBeDisabled();
});

