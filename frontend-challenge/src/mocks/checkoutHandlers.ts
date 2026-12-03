import { http, HttpResponse } from 'msw';
import { isNetwork } from '../models/WalletModel';
import { validateCheckout } from '../utils/checkoutValidation';
import type { CheckoutInput, Order } from '../models/CheckoutModel';
import type { CartSelection } from '../models/ShoppingModel';
import { cartKey, error, getCartQuote, readList, sameEdition, writeList } from './shoppingHandlers';
import { session } from './collectorAccounts';
import { nfts } from './fixtures';
import { publishOrderUpdate } from './marketHandlers';
import { hasWalletConnection, walletsFor } from './walletStore';

interface StoredOrder {
  key: string;
  input: CheckoutInput;
  outcome: 'confirmed' | 'declined';
  settleAt: number;
  order: Order;
}

const settlementTimers = new Map<string, ReturnType<typeof setTimeout>>();

function ordersKey(owner: string) {
  return 'kurio:orders:' + owner;
}

function orderWithArtwork(order: Order): Order {
  const items = order.quote.items.map(item => ({
    ...item,
    image: nfts.find(nft => nft.id === item.nftId)?.image ?? item.image,
  }));
  return { ...order, quote: { ...order.quote, items } };
}

const collectorFields = ['username', 'profileName', 'secondaryWallet', 'referralCode', 'ensName', 'note'] as const;

function validInput(input: Partial<CheckoutInput> | null): input is CheckoutInput {
  const collector = input?.collector;
  const shaped = typeof input?.name === 'string' && typeof input.email === 'string' &&
    typeof input.walletId === 'string' && typeof input.provider === 'string' && Boolean(input.quote) &&
    typeof collector === 'object' && collector !== null &&
    collectorFields.every(field => typeof collector[field] === 'string');
  // Mesma validação do formulário: o mock recusa dados que a interface também recusaria.
  return shaped && isNetwork(input.network) && Object.keys(validateCheckout(input as CheckoutInput)).length === 0;
}

function settleOrders(owner: string, key: string) {
  const entries = readList<StoredOrder>(ordersKey(owner));
  if (!entries.some(entry => entry.order.status === 'pending' && entry.settleAt <= Date.now())) return entries;

  let cart = readList<CartSelection>(key);
  const updated: Order[] = [];
  for (const entry of entries) {
    if (entry.order.status !== 'pending' || entry.settleAt > Date.now()) continue;
    entry.order.status = entry.outcome;
    updated.push(entry.order);
    if (entry.outcome === 'declined') continue;
    entry.order.transaction = '0x' + entry.order.id.replaceAll('-', '');
    cart = cart.flatMap(item => {
      const purchased = entry.order.quote.items.find(line => sameEdition(item, line));
      const quantity = item.quantity - (purchased?.quantity ?? 0);
      return quantity > 0 ? [{ ...item, quantity }] : [];
    });
  }
  writeList(key, cart);
  if (!cart.length) localStorage.removeItem(key + ':coupon');
  writeList(ordersKey(owner), entries);
  for (const order of updated) publishOrderUpdate(owner, order);
  return entries;
}

function scheduleSettlement(owner: string, key: string, entry: StoredOrder) {
  if (entry.order.status !== 'pending' || settlementTimers.has(entry.order.id)) return;
  const timer = setTimeout(() => {
    settlementTimers.delete(entry.order.id);
    settleOrders(owner, key);
  }, Math.max(0, entry.settleAt - Date.now()));
  settlementTimers.set(entry.order.id, timer);
}

export const checkoutHandlers = [
  http.post('/api/orders', async ({ request }) => {
    const input = await request.json().catch(() => null) as Partial<CheckoutInput> | null;
    const current = session();
    if (!current) return error('Sessão expirada. Entre novamente.', 401);
    const key = request.headers.get('Idempotency-Key');
    if (!key || key.length > 100 || !validInput(input)) return error('Revise os dados do pedido.', 422);

    const userCart = cartKey();
    const entries = settleOrders(current.id, userCart);
    const existing = entries.find(entry => entry.key === key);
    if (existing) {
      scheduleSettlement(current.id, userCart, existing);
      return JSON.stringify(existing.input) === JSON.stringify(input)
        ? HttpResponse.json(orderWithArtwork(existing.order))
        : error('Esta tentativa já está vinculada a outro pedido.', 409);
    }
    if (entries.some(entry => entry.order.status === 'pending')) return error('Já existe um pedido pendente.', 409);

    const wallet = walletsFor(current.id).find(wallet => wallet.id === input.walletId);
    if (!wallet || !hasWalletConnection(current.id, wallet, input.network)) {
      return error('Conecte a carteira selecionada novamente.', 422);
    }

    const quote = getCartQuote(userCart);
    if (!quote.items.length || quote.items.some(item => item.quantity > item.available)) {
      return error('Revise a disponibilidade dos itens no carrinho.', 409);
    }
    if (JSON.stringify(quote) !== JSON.stringify(input.quote)) {
      return error('A cotação mudou. Revise os valores antes de confirmar.', 409);
    }

    const scenario = new URL(request.url).searchParams.get('scenario');
    const order: Order = {
      id: crypto.randomUUID(),
      status: 'pending',
      quote,
      wallet,
      network: input.network,
      provider: input.provider,
      transaction: null,
      createdAt: new Date().toISOString(),
    };
    const entry: StoredOrder = { key, input, outcome: scenario === 'declined' ? 'declined' : 'confirmed', settleAt: Date.now() + 2400, order };
    entries.push(entry);
    writeList(ordersKey(current.id), entries);
    scheduleSettlement(current.id, userCart, entry);
    return scenario === 'timeout'
      ? error('A resposta do pedido demorou. Consulte a mesma tentativa.', 504)
      : HttpResponse.json(order, { status: 202 });
  }),
  http.get('/api/orders/:id', ({ params }) => {
    const current = session();
    if (!current) return error('Sessão expirada. Entre novamente.', 401);
    const key = cartKey();
    const entry = settleOrders(current.id, key).find(entry => entry.order.id === params.id);
    if (entry) scheduleSettlement(current.id, key, entry);
    return entry ? HttpResponse.json(orderWithArtwork(entry.order)) : error('Pedido não encontrado.', 404);
  }),
];

