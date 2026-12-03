import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

async function addEmeraldToCart(page: Page) {
  await page.goto('/nfts/emerald-042');
  await page.getByRole('button', { name: 'Comprar NFT' }).click();
  await page.getByRole('link', { name: 'Ver carrinho' }).click();
  await expect(page.getByRole('heading', { name: 'Carrinho de NFTs' })).toBeVisible();
}

test('edita quantidades, aplica cupom, persiste após reload e remove o item', async ({ page }) => {
  await addEmeraldToCart(page);
  const total = page.getByTestId('cart-total');
  await expect(total).toHaveText('1.206 ETH');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.getByRole('button', { name: 'Aumentar quantidade' }).click();
  await expect(total).toHaveText('2.396 ETH');

  const code = page.getByLabel('Código promocional');
  const apply = page.getByRole('button', { name: 'Aplicar' });
  await code.fill('invalido');
  await apply.click();
  await expect(page.getByRole('alert')).toHaveText('Cupom inválido.');
  await code.fill('expirado');
  await apply.click();
  await expect(page.getByRole('alert')).toHaveText('Este cupom expirou.');
  await code.fill('kurio10');
  await apply.click();
  await expect(total).toHaveText('2.158 ETH');

  await page.reload();
  await expect(total).toHaveText('2.158 ETH');
  await page.getByRole('button', { name: 'Remover cupom' }).click();
  await expect(total).toHaveText('2.396 ETH');
  await page.getByRole('button', { name: 'Diminuir quantidade' }).click();
  await expect(total).toHaveText('1.206 ETH');
  await page.getByRole('button', { name: /Remover Emerald Ape/ }).click();
  await expect(page.getByRole('heading', { name: 'Seu carrinho está vazio' })).toBeVisible();
});

test('preserva os itens do visitante ao entrar', async ({ page }) => {
  await addEmeraldToCart(page);
  await page.getByRole('link', { name: 'Ver Emerald Ape #042' }).click();
  await page.getByRole('link', { name: 'Entrar para favoritar' }).click();
  const login = page.getByRole('dialog', { name: 'Entrar na Kurio' });
  await login.getByLabel('E-mail da conta').fill('ana@kurio.example');
  await login.getByLabel('Senha', { exact: true }).fill('KurioDemo2026!');
  await login.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Favoritar', pressed: false })).toBeEnabled();
  await page.goto('/cart');
  await expect(page.getByTestId('cart-total')).toHaveText('1.206 ETH');
});

test('recalcula a cotação ao receber preço e estoque novos por Socket.IO', async ({ page }) => {
  await addEmeraldToCart(page);
  await expect(page.getByTestId('cart-total')).toHaveText('1.206 ETH');

  const status = await page.evaluate(async () => {
    const response = await fetch('/api/mock/nfts/emerald-042/editions/limited-50', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ price: '2', available: 0 }),
    });
    return response.status;
  });

  expect(status).toBe(200);
  await expect(page.getByTestId('cart-total')).toHaveText('2.016 ETH');
  await expect(page.getByText('Preço ou estoque atualizado. Confira a cotação do carrinho.')).toBeVisible();
  await expect(page.getByText('Edição esgotada.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Aumentar quantidade' })).toBeDisabled();
  await page.reload();
  await expect(page.getByTestId('cart-total')).toHaveText('2.016 ETH');
  await expect(page.getByText('Edição esgotada.')).toBeVisible();
});

test('ignora eventos antigos e duplicados sem consultar de novo a cotação', async ({ page }) => {
  await addEmeraldToCart(page);
  const total = page.getByTestId('cart-total');
  await expect(total).toHaveText('1.206 ETH');

  async function publish(price: string) {
    return page.evaluate(async value => {
      const response = await fetch('/api/mock/nfts/emerald-042/editions/limited-50', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ price: value }),
      });
      if (!response.ok) throw new Error('Falha ao alterar preço');
      return (await response.json() as { id: string }).id;
    }, price);
  }

  const older = await publish('2');
  await expect(total).toHaveText('2.016 ETH');
  const latest = await publish('3');
  await expect(total).toHaveText('3.016 ETH');

  let quotes = 0;
  page.on('request', request => {
    if (new URL(request.url()).pathname === '/api/cart/quote') quotes++;
  });
  const replays = await page.evaluate(async ids => {
    return Promise.all(ids.map(async id =>
      (await fetch('/api/mock/events/nft/' + id + '/replay', { method: 'POST' })).status,
    ));
  }, [older, latest]);
  expect(replays).toEqual([204, 204]);
  await expect(total).toHaveText('3.016 ETH');
  await publish('4');
  await expect(total).toHaveText('4.016 ETH');
  expect(quotes).toBe(1);
});

