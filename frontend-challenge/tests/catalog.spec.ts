import { expect, test } from '@playwright/test';

test('combina busca, filtros e ordenação e restaura o estado ao voltar', async ({ page }, testInfo) => {
  await page.goto('/');
  await expect(page.getByRole('status')).toHaveText('18 NFTs encontrados');

  await page.getByRole('button', { name: 'Próxima página' }).click();
  await expect(page.getByRole('navigation', { name: 'Paginação do catálogo' })).toContainText('Página 2 de 2');
  await expect(page).toHaveURL(/page=2/);

  const search = page.getByRole('searchbox', { name: 'Explorar coleções' });
  await search.fill('Emerald');
  await search.press('Enter');
  await expect(page).toHaveURL(/q=Emerald/);
  await expect(page).not.toHaveURL(/page=2/);
  await expect(page.getByRole('status')).toHaveText('5 NFTs encontrados');

  if (testInfo.project.name === 'mobile') {
    await page.getByRole('button', { name: 'Abrir filtros' }).click();
    const dialog = page.getByRole('dialog', { name: 'Filtros' });
    await expect(dialog).toBeVisible();
    await dialog.getByLabel('Coleção', { exact: true }).selectOption('Kurio Apes');
    await dialog.getByLabel('Raridade', { exact: true }).selectOption('Épico');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: 'Abrir filtros' })).toBeFocused();
  } else {
    const sidebar = page.getByRole('complementary', { name: 'Filtros do catálogo' });
    await sidebar.getByLabel('Coleção', { exact: true }).selectOption('Kurio Apes');
    await sidebar.getByLabel('Raridade', { exact: true }).selectOption('Épico');
  }

  await page.getByLabel('Ordenar por').selectOption('price-asc');
  await expect(page).toHaveURL(/sort=price-asc/);
  await expect(page.getByRole('status')).toHaveText('2 NFTs encontrados');

  await page.reload();
  await expect(search).toHaveValue('Emerald');
  await expect(page.getByRole('status')).toHaveText('2 NFTs encontrados');
  await page.goBack();
  await expect(page.getByLabel('Ordenar por')).toHaveValue('recent');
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
  await expect(page.getByRole('status')).toHaveText('Carregando NFTs…');
  await expect(page.locator('#catalogo .skeleton').first()).toBeVisible();
  await expect(page.getByRole('status')).toHaveText('18 NFTs encontrados');
  await page.goto('/?scenario=error');
  await expect(page.getByRole('alert')).toContainText('Não foi possível carregar o catálogo');
  await page.getByRole('button', { name: 'Tentar novamente' }).click();
  await expect(page.getByRole('status')).toHaveText('18 NFTs encontrados');
  await page.goto('/?scenario=empty');
  await expect(page.getByText('Nenhum NFT corresponde à busca.')).toBeVisible();
});

test('mantém o catálogo dentro da largura da janela', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('status')).toHaveText('18 NFTs encontrados');
  const overflows = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflows).toBe(false);
});

