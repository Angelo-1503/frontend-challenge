import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const demoEmail = 'ana@kurio.example';
const demoPassword = 'KurioDemo2026!';
const pixel = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aR1sAAAAASUVORK5CYII=', 'base64');

async function login(page: Page, email = demoEmail, password = demoPassword) {
  await expect(page.getByRole('heading', { name: 'Entrar na Kurio' })).toBeVisible();
  await page.getByLabel('E-mail da conta').fill(email);
  await page.getByLabel('Senha', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
}

async function openProfile(page: Page) {
  await page.goto('/profile');
  await expect(page.getByRole('heading', { name: 'Entrar na Kurio' })).toBeVisible();
  await login(page);
  await expect(page.getByRole('heading', { name: 'Perfil do colecionador' })).toBeVisible();
}

test('edita perfil e avatar, trata e-mail em uso e preserva alterações após recarregar', async ({ page }) => {
  await openProfile(page);
  const name = page.getByLabel('Nome de exibição');
  const email = page.getByLabel('E-mail', { exact: true });
  const avatar = page.getByLabel('Alterar avatar');
  const save = page.getByRole('button', { name: 'Salvar', exact: true });

  await name.fill('Ana Colecionadora');
  await email.fill('rui@kurio.example');
  await save.click();
  await expect(page.getByText('Já existe uma conta com este e-mail.')).toBeVisible();
  await expect(email).toBeFocused();

  await avatar.setInputFiles({ name: 'avatar.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg/>') });
  await expect(page.getByText('Escolha uma imagem PNG, JPEG ou WebP de até 512 KB.')).toBeVisible();
  await expect(save).toBeDisabled();
  await avatar.setInputFiles({ name: 'avatar.png', mimeType: 'image/png', buffer: pixel });
  await expect(page.getByRole('img', { name: 'Avatar do colecionador' })).toBeVisible();
  await email.fill('ANA.EDITADA@KURIO.EXAMPLE');
  await save.click();
  await expect(page.getByText('Dados atualizados.')).toBeVisible();

  await page.reload();
  await expect(name).toHaveValue('Ana Colecionadora');
  await expect(email).toHaveValue('ana.editada@kurio.example');
  await expect(page.getByRole('img', { name: 'Avatar do colecionador' })).toHaveAttribute('src', /^data:image\/png;base64,/);
  await page.getByRole('button', { name: 'Remover avatar' }).click();
  await save.click();
  await expect(page.getByText('Dados atualizados.')).toBeVisible();
  await page.reload();
  await expect(name).toHaveValue('Ana Colecionadora');
  await expect(page.getByRole('button', { name: 'Remover avatar' })).toHaveCount(0);

  await page.getByRole('button', { name: /^Sair( da conta)?$/ }).first().click();
  await login(page, 'ana.editada@kurio.example');
  await expect(name).toHaveValue('Ana Colecionadora');
});

test('valida a senha atual e aceita somente a nova senha no próximo login', async ({ page }) => {
  await openProfile(page);
  const current = page.getByLabel('Senha atual', { exact: true });
  const next = page.getByLabel('Nova senha', { exact: true });
  const confirmation = page.getByLabel('Confirmar nova senha');
  const submit = page.getByRole('button', { name: 'Salvar', exact: true });
  const replacement = 'NovaSenhaKurio2026!';

  await current.fill('senha-incorreta');
  await next.fill(replacement);
  await confirmation.fill('senha-diferente');
  await submit.click();
  await expect(confirmation).toHaveAccessibleDescription('As senhas precisam coincidir.');
  await confirmation.fill(replacement);
  await submit.click();
  await expect(current).toHaveAccessibleDescription('A senha atual está incorreta.');
  await current.fill(demoPassword);
  await submit.click();
  await expect(page.getByText('Senha atualizada.')).toBeVisible();

  await page.getByRole('button', { name: /^Sair( da conta)?$/ }).first().click();
  await login(page);
  await expect(page.getByRole('alert')).toHaveText('E-mail ou senha inválidos.');
  await login(page, demoEmail, replacement);
  await expect(page.getByRole('heading', { name: 'Perfil do colecionador' })).toBeVisible();
});

test('mantém perfil privado ao trocar de conta', async ({ page }) => {
  await openProfile(page);
  const name = page.getByLabel('Nome de exibição');
  await name.fill('Ana Alterada');
  await page.getByRole('button', { name: 'Salvar', exact: true }).click();
  await expect(page.getByText('Dados atualizados.')).toBeVisible();
  await page.getByRole('button', { name: /^Sair( da conta)?$/ }).first().click();
  await login(page, 'rui@kurio.example');
  await expect(name).toHaveValue('Rui');
  await expect(page.getByLabel('E-mail', { exact: true })).toHaveValue('rui@kurio.example');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

