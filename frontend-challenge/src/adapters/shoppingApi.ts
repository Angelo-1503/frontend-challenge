import { http } from './http';
import type { CartQuote, CartSelection, CollectorSession, Credentials, Registration } from '../models/ShoppingModel';

export async function fetchSession(signal?: AbortSignal) {
  const { data } = await http.get<CollectorSession | null>('/session', { signal });
  return data;
}

export async function signIn(credentials: Credentials) {
  const { data } = await http.post<CollectorSession>('/session/login', credentials);
  return data;
}

export async function signOut() {
  await http.post('/session/logout');
}

export async function registerCollector(input: Registration) {
  const { data } = await http.post<CollectorSession>('/session/register', input);
  return data;
}

export async function fetchFavorites(signal: AbortSignal) {
  const { data } = await http.get<string[]>('/favorites', { signal });
  return data;
}

export async function setFavorite(nftId: string, selected: boolean) {
  const { data } = await http.put<string[]>('/favorites/' + encodeURIComponent(nftId), { selected });
  return data;
}

export async function addCartItem(selection: CartSelection) {
  const { data } = await http.post<CartSelection[]>('/cart/items', selection);
  return data;
}

export async function fetchCart(signal: AbortSignal) {
  const { data } = await http.get<CartSelection[]>('/cart', { signal });
  return data;
}

export async function fetchCartQuote(signal: AbortSignal) {
  const { data } = await http.get<CartQuote>('/cart/quote', { signal });
  return data;
}

export async function updateCartItem(selection: CartSelection) {
  const { data } = await http.patch<CartQuote>('/cart/items', selection);
  return data;
}

export async function removeCartItem({ nftId, editionId }: Pick<CartSelection, 'nftId' | 'editionId'>) {
  const { data } = await http.delete<CartQuote>('/cart/items/' + encodeURIComponent(nftId) + '/' + encodeURIComponent(editionId));
  return data;
}

export async function updateCartCoupon(coupon: string | null) {
  const { data } = await http.put<CartQuote>('/cart/coupon', { coupon });
  return data;
}

