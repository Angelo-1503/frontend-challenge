import { delay, http, HttpResponse } from 'msw';
import type { CartSelection, Registration } from '../models/ShoppingModel';
import { validateRegistration } from '../utils/registration';
import { findNftDetails } from './detailFixtures';
import { activeCoupon, quoteCart } from './cartQuote';
import { authenticate, endSession, registerAccount, session, startSession } from './collectorAccounts';

const guestCartKey = 'kurio:cart:guest';
const pendingFavoriteFailures = new Set<string>();

export function readList<T>(key: string): T[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

export function writeList<T>(key: string, values: T[]) {
  localStorage.setItem(key, JSON.stringify(values));
}

export function cartKey() {
  const current = session();
  return current ? 'kurio:cart:' + current.id : guestCartKey;
}

export function error(message: string, status: number) {
  return HttpResponse.json({ message }, { status });
}

export function sameEdition(first: CartSelection, second: CartSelection) {
  return first.nftId === second.nftId && first.editionId === second.editionId;
}

function mergeGuestCart() {
  const key = cartKey();
  const cart = readList<CartSelection>(key);
  const remaining: CartSelection[] = [];
  for (const item of readList<CartSelection>(guestCartKey)) {
    const stock = findNftDetails(item.nftId)?.editions.find(edition => edition.id === item.editionId)?.available ?? 0;
    const index = cart.findIndex(existing => sameEdition(existing, item));
    const previous = cart[index]?.quantity ?? 0;
    const added = Math.max(0, Math.min(item.quantity, stock - previous));

    if (added > 0) {
      const merged = { ...item, quantity: previous + added };
      if (index < 0) cart.push(merged);
      else cart[index] = merged;
    }
    if (added < item.quantity) remaining.push({ ...item, quantity: item.quantity - added });
  }
  writeList(key, cart);
  writeList(guestCartKey, remaining);
}

function isCartSelection(value: unknown): value is CartSelection {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Partial<CartSelection>;
  return typeof item.nftId === 'string' && typeof item.editionId === 'string' &&
    typeof item.quantity === 'number' && Number.isSafeInteger(item.quantity) && item.quantity > 0;
}

export function getCartQuote(key: string) {
  return quoteCart(readList<CartSelection>(key), localStorage.getItem(key + ':coupon'));
}

function saveCartItem(selection: CartSelection, increment: boolean) {
  const nft = findNftDetails(selection.nftId);
  if (!nft) return error('NFT não encontrado.', 404);
  const edition = nft.editions.find(edition => edition.id === selection.editionId);
  if (!edition) return error('Edição não encontrada.', 404);

  const key = cartKey();
  const cart = readList<CartSelection>(key);
  const index = cart.findIndex(item => sameEdition(item, selection));
  if (!increment && index < 0) return error('Item não encontrado no carrinho.', 404);
  const quantity = selection.quantity + (increment ? cart[index]?.quantity ?? 0 : 0);
  if (quantity > edition.available) return error('Quantidade indisponível para esta edição.', 409);

  const item = { ...selection, quantity };
  if (index < 0) cart.push(item);
  else cart[index] = item;
  writeList(key, cart);
  return HttpResponse.json(increment ? cart : getCartQuote(key));
}

export const shoppingHandlers = [
  http.get('/api/session', () => HttpResponse.json(session())),
  http.post('/api/session/register', async ({ request }) => {
    const body = await request.json().catch(() => null) as Partial<Record<keyof Registration, unknown>> | null;
    function field(name: keyof Registration) {
      const value = body?.[name];
      return typeof value === 'string' ? value : '';
    }
    const input = {
      name: field('name'), email: field('email'), password: field('password'), confirmPassword: field('confirmPassword'),
    };
    const fields = validateRegistration(input);
    if (Object.keys(fields).length) {
      return HttpResponse.json({ message: 'Revise os dados do cadastro.', fields }, { status: 422 });
    }

    const account = await registerAccount(input);
    if (!account) {
      const message = 'Já existe uma conta com este e-mail.';
      return HttpResponse.json({ message, fields: { email: message } }, { status: 409 });
    }

    const current = startSession(account);
    mergeGuestCart();
    return HttpResponse.json(current, { status: 201 });
  }),
  http.post('/api/session/login', async ({ request }) => {
    const credentials = await request.json().catch(() => null) as { email?: unknown; password?: unknown } | null;
    if (typeof credentials?.email !== 'string' || typeof credentials.password !== 'string') {
      return error('Informe e-mail e senha.', 422);
    }

    const user = credentials.email.length <= 254 && credentials.password.length <= 128
      ? await authenticate(credentials.email, credentials.password) : null;
    if (!user) {
      return error('E-mail ou senha inválidos.', 401);
    }

    const current = startSession(user);
    mergeGuestCart();
    return HttpResponse.json(current);
  }),
  http.post('/api/session/logout', () => {
    endSession();
    return new HttpResponse(null, { status: 204 });
  }),
  http.get('/api/favorites', () => {
    const current = session();
    if (!current) return error('Entre para acessar seus favoritos.', 401);
    return HttpResponse.json(readList<string>('kurio:favorites:' + current.id));
  }),
  http.post('/api/mock/favorites/fail-next', () => {
    const current = session();
    if (!current) return error('Entre para simular a falha de favoritos.', 401);
    pendingFavoriteFailures.add(current.id);
    return new HttpResponse(null, { status: 204 });
  }),
  http.put('/api/favorites/:id', async ({ params, request }) => {
    const payload = await request.json().catch(() => null) as { selected?: unknown } | null;
    const current = session();
    if (!current) return error('Entre para alterar seus favoritos.', 401);
    if (typeof params.id !== 'string' || !findNftDetails(params.id)) return error('NFT não encontrado.', 404);
    if (typeof payload?.selected !== 'boolean') return error('Seleção inválida.', 422);
    if (pendingFavoriteFailures.delete(current.id)) {
      await delay(300);
      return error('Favoritos temporariamente indisponíveis.', 503);
    }

    const key = 'kurio:favorites:' + current.id;
    const favorites = new Set(readList<string>(key));
    if (payload.selected) favorites.add(params.id);
    else favorites.delete(params.id);
    const next = [...favorites];
    writeList(key, next);
    return HttpResponse.json(next);
  }),
  http.get('/api/cart', () => HttpResponse.json(readList<CartSelection>(cartKey()))),
  http.post('/api/cart/items', async ({ request }) => {
    const selection: unknown = await request.json().catch(() => null);
    if (!isCartSelection(selection)) return error('Seleção inválida.', 422);
    return saveCartItem(selection, true);
  }),
  http.patch('/api/cart/items', async ({ request }) => {
    const selection: unknown = await request.json().catch(() => null);
    if (!isCartSelection(selection)) return error('Seleção inválida.', 422);
    return saveCartItem(selection, false);
  }),
  http.delete('/api/cart/items/:nftId/:editionId', ({ params }) => {
    const key = cartKey();
    const cart = readList<CartSelection>(key);
    writeList(key, cart.filter(item => item.nftId !== params.nftId || item.editionId !== params.editionId));
    return HttpResponse.json(getCartQuote(key));
  }),
  http.get('/api/cart/quote', () => HttpResponse.json(getCartQuote(cartKey()))),
  http.put('/api/cart/coupon', async ({ request }) => {
    const payload = await request.json().catch(() => null) as { coupon?: unknown } | null;
    if (payload?.coupon !== null && typeof payload?.coupon !== 'string') return error('Informe um cupom válido.', 422);
    const coupon = payload.coupon?.trim().toUpperCase();
    if (coupon === 'EXPIRADO') return error('Este cupom expirou.', 422);
    if (coupon && coupon !== activeCoupon) return error('Cupom inválido.', 422);

    const key = cartKey();
    if (coupon) localStorage.setItem(key + ':coupon', coupon);
    else localStorage.removeItem(key + ':coupon');
    return HttpResponse.json(getCartQuote(key));
  }),
];

