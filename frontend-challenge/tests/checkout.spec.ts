import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

async function openCheckout(page: Page, scenario?: string) {
  await page.goto('/nfts/emerald-042');
  await page.getByRole('button', { name: 'Comprar NFT' }).click();
  await page.getByRole('link', { name: 'Ver carrinho' }).click();
  await page.getByRole('link', { name: 'Conectar e finalizar' }).click();
  if (scenario) await page.goto('/checkout?scenario=' + scenario);
  await page.getByLabel('E-mail da conta').fill('ana@kurio.example');
  await page.getByLabel('Senha', { exact: true }).fill('KurioDemo2026!');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Carteira e rede' })).toBeVisible();
}

async function review(page: Page) {
  await page.getByLabel('Nome de exibição').fill('Ana Coletora');
  await page.getByRole('button', { name: 'Conectar carteira', exact: true }).click();
  await expect(page.getByText('Carteira conectada.')).toBeVisible();
  await page.getByRole('button', { name: 'Revisar pagamento', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Revisar pagamento' })).toBeVisible();
}

test('revisa e confirma pedido com recibo e limpa o carrinho', async ({ page }) => {
  await openCheckout(page);
  // Mobile: cartões com rádio; desktop e tablet: select "Tipo de carteira", como no Figma.
  if (page.viewportSize()!.width < 640) await page.getByRole('radio', { name: /Reserva/ }).check();
  else await page.getByLabel('Tipo de carteira').selectOption('reserve');
  await expect(page.getByLabel('Rede', { exact: true })).toHaveValue('Polygon');
  await review(page);
  const sent: string[] = [];
  page.on('request', request => {
    if (new URL(request.url()).pathname === '/api/orders' && request.method() === 'POST') {
      sent.push(request.headers()['idempotency-key']);
    }
  });
  await page.getByRole('button', { name: 'Confirmar pagamento' }).dblclick();
  await expect(page.getByText('Pedido em processamento')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Pedido confirmado')).toBeVisible();
  expect(sent).toHaveLength(1);
  await expect(page).toHaveURL(/\/orders\/[\w-]+$/);
  await expect(page.getByText(/^0x[\da-f]+$/i)).toBeVisible();
  await expect(page.getByTestId('order-total')).toHaveText('1.206 ETH');
  const receipt = page.getByRole('dialog', { name: 'Pedido confirmado' });
  await expect(receipt.getByText(/Transação confirmada na Polygon/)).toHaveCSS('text-align', 'center');
  await expect(receipt.getByText('Subtotal', { exact: true })).toHaveCount(1);
  await expect(receipt.getByRole('columnheader', { name: 'Subtotal' })).toBeVisible();
  await expect(receipt.getByRole('link', { name: 'Continuar explorando' })).toHaveAttribute('href', '/');
  await expect(receipt.getByRole('link', { name: 'Voltar ao carrinho' })).toHaveAttribute('href', '/cart');
  await page.evaluate(async () => {
    const response = await fetch('/api/mock/nfts/emerald-042/editions/limited-50', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ price: '2' }),
    });
    if (!response.ok) throw new Error('Falha ao alterar a cotação da fixture');
  });
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Pedido confirmado' })).toBeVisible();
  await expect(page.getByTestId('order-total')).toHaveText('1.206 ETH');
  await page.getByRole('link', { name: 'Voltar ao carrinho' }).click();
  await expect(page.getByRole('heading', { name: 'Seu carrinho está vazio' })).toBeVisible();
});

test('recupera após timeout com a mesma chave de idempotência', async ({ page }) => {
  await openCheckout(page, 'timeout');
  await review(page);
  const submit = (request: import('@playwright/test').Request) =>
    new URL(request.url()).pathname === '/api/orders' && request.method() === 'POST';
  const first = page.waitForRequest(submit);
  await page.getByRole('button', { name: 'Confirmar pagamento' }).click();
  const key = (await first).headers()['idempotency-key'];
  await expect(page.getByRole('button', { name: 'Recuperar pedido' })).toBeVisible();
  await page.reload();
  const recovered = page.waitForRequest(submit);
  await page.getByRole('button', { name: 'Recuperar pedido' }).click();
  expect((await recovered).headers()['idempotency-key']).toBe(key);
  await expect(page.getByText('Pedido confirmado')).toBeVisible();
});

test('preserva o carrinho quando o pagamento é recusado', async ({ page }) => {
  await openCheckout(page, 'declined');
  await review(page);
  await page.getByRole('button', { name: 'Confirmar pagamento' }).click();
  // A janela é menor que o intervalo REST de contingência (5 s).
  await expect(page.getByText('Pagamento recusado')).toBeVisible({ timeout: 4200 });
  await page.getByRole('link', { name: 'Voltar ao carrinho' }).click();
  await expect(page.getByTestId('cart-total')).toHaveText('1.206 ETH');
});

test('mantém o recibo privado ao sair e entrar com outra conta', async ({ page }) => {
  await openCheckout(page);
  await review(page);
  await page.getByRole('button', { name: 'Confirmar pagamento' }).click();
  await expect(page.getByRole('heading', { name: 'Pedido confirmado' })).toBeVisible();
  await page.evaluate(async () => {
    const response = await fetch('/api/session/logout', { method: 'POST' });
    if (!response.ok) throw new Error('Falha ao encerrar a sessão de teste');
  });
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Entrar na Kurio' })).toBeVisible();
  await page.getByLabel('E-mail da conta').fill('rui@kurio.example');
  await page.getByLabel('Senha', { exact: true }).fill('KurioDemo2026!');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Pedido não encontrado' })).toBeVisible();
  await expect(page.getByText('1.206 ETH')).toHaveCount(0);
});

test('exige nova revisão quando a cotação muda durante o pagamento', async ({ page }) => {
  await openCheckout(page);
  await review(page);
  const status = await page.evaluate(async () => {
    const response = await fetch('/api/mock/nfts/emerald-042/editions/limited-50', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ price: '2' }),
    });
    return response.status;
  });
  expect(status).toBe(200);
  await expect(page.getByText('2.016 ETH')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Confirmar pagamento' })).toBeDisabled();
  await page.getByRole('button', { name: 'Voltar e revisar' }).click();
  await page.getByRole('button', { name: 'Revisar pagamento', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Confirmar pagamento' })).toBeEnabled();
});

test('informa a recusa da carteira e bloqueia a revisão', async ({ page }) => {
  await openCheckout(page, 'connection-refused');
  await page.getByRole('button', { name: 'Conectar carteira', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText('A carteira recusou a conexão.');
  await expect(page.getByRole('button', { name: 'Revisar pagamento', exact: true })).toBeDisabled();
});

test('recupera o pedido pendente após desconectar e reconectar o Socket.IO', async ({ page }) => {
  await page.clock.install();
  await openCheckout(page);
  await review(page);

  const submissions: string[] = [];
  page.on('request', request => {
    if (request.method() === 'POST' && new URL(request.url()).pathname === '/api/orders') {
      submissions.push(request.headers()['idempotency-key']);
    }
  });
  await page.getByRole('button', { name: 'Confirmar pagamento' }).click();
  await expect(page.getByText('Pedido em processamento')).toBeVisible();

  async function pauseConnection(paused: boolean) {
    const status = await page.evaluate(async value => (await fetch('/api/mock/realtime', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paused: value }),
    })).status, paused);
    expect(status).toBe(204);
  }

  await pauseConnection(true);
  await expect(page.getByText('Conexão interrompida. O pedido continua em processamento.')).toBeVisible();
  await pauseConnection(false);
  await page.clock.fastForward(3000);
  await expect(page.getByRole('heading', { name: 'Pedido confirmado' })).toBeVisible();
  expect(submissions).toHaveLength(1);
});

