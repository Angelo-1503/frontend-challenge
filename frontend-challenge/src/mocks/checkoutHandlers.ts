import { delay, http, HttpResponse } from 'msw';
import { networks } from '../models/CheckoutModel';
import type { CheckoutInput, Network, Order, Wallet } from '../models/CheckoutModel';
import type { CartSelection } from '../models/ShoppingModel';
import { cartKey, error, getCartQuote, readList, sameEdition, session, writeList } from './shoppingHandlers';
import { publishOrderUpdate } from './marketHandlers';

interface StoredOrder {
  key: string;
  input: CheckoutInput;
  outcome: 'confirmed' | 'declined';
  settleAt: number;
  order: Order;
}

const settlementTimers = new Map<string, ReturnType<typeof setTimeout>>();

function walletsFor(owner: string): Wallet[] {
  return [
    { id: 'primary', label: 'Principal', address: owner === 'ana' ? '0xA91F…E02C' : '0x7B42…C11A', network: 'Ethereum' },
    { id: 'reserve', label: 'Reserva', address: owner + '.kurio.eth', network: 'Polygon' },
  ];
}

function connectionKey(owner: string) {
  return 'kurio:wallet-connection:' + owner;
}

function ordersKey(owner: string) {
  return 'kurio:orders:' + owner;
}

function validNetwork(value: unknown): value is Network {
  return networks.some(network => network === value);
}

function validInput(input: Partial<CheckoutInput> | null): input is CheckoutInput {
  return typeof input?.name === 'string' && input.name.trim().length >= 2 && input.name.length <= 100 &&
    typeof input.email === 'string' && input.email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email) &&
    typeof input.walletId === 'string' && validNetwork(input.network) && Boolean(input.quote);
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
  http.get('/api/wallets', () => {
    const current = session();
    return current ? HttpResponse.json(walletsFor(current.id)) : error('Entre para acessar suas carteiras.', 401);
  }),
  http.post('/api/wallets/connect', async ({ request }) => {
    const payload = await request.json().catch(() => null) as { walletId?: unknown; network?: unknown } | null;
    await delay(150);
    const current = session();
    if (!current) return error('Sessão expirada. Entre novamente.', 401);
    const wallet = walletsFor(current.id).find(wallet => wallet.id === payload?.walletId);
    if (!wallet || !validNetwork(payload?.network)) return error('Selecione a carteira e a rede.', 422);
    if (new URL(request.url).searchParams.get('scenario') === 'connection-refused') {
      return error('A carteira recusou a conexão.', 409);
    }
    sessionStorage.setItem(connectionKey(current.id), JSON.stringify([wallet.id, payload.network]));
    return new HttpResponse(null, { status: 204 });
  }),
  http.post('/api/wallets/disconnect', () => {
    const current = session();
    if (!current) return error('Sessão expirada. Entre novamente.', 401);
    sessionStorage.removeItem(connectionKey(current.id));
    return new HttpResponse(null, { status: 204 });
  }),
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
        ? HttpResponse.json(existing.order)
        : error('Esta tentativa já está vinculada a outro pedido.', 409);
    }
    if (entries.some(entry => entry.order.status === 'pending')) return error('Já existe um pedido pendente.', 409);

    const wallet = walletsFor(current.id).find(wallet => wallet.id === input.walletId);
    if (!wallet || sessionStorage.getItem(connectionKey(current.id)) !== JSON.stringify([wallet.id, input.network])) {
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
      transaction: null,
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
    return entry ? HttpResponse.json(entry.order) : error('Pedido não encontrado.', 404);
  }),
];

