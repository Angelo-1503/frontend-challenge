import { http } from './http';
import type { CartSelection, CollectorSession, Credentials } from '../models/ShoppingModel';

export async function fetchSession(signal: AbortSignal) {
  const { data } = await http.get<CollectorSession | null>('/session', { signal });
  return data;
}

export async function signIn(credentials: Credentials) {
  const { data } = await http.post<CollectorSession>('/session/login', credentials);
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

