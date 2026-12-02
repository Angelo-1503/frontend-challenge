import type { CheckoutInput, CheckoutScenario, Network, Order, Wallet } from '../models/CheckoutModel';
import { http } from './http';

export async function fetchWallets(signal: AbortSignal) {
  const { data } = await http.get<Wallet[]>('/wallets', { signal });
  return data;
}

export async function connectWallet(walletId: string, network: Network, scenario?: CheckoutScenario) {
  await http.post('/wallets/connect', { walletId, network }, { params: { scenario } });
}

export async function disconnectWallet(walletId: string) {
  await http.post('/wallets/disconnect', { walletId });
}

export async function submitOrder(input: CheckoutInput, key: string, scenario?: CheckoutScenario) {
  const { data } = await http.post<Order>('/orders', input, {
    headers: { 'Idempotency-Key': key }, params: { scenario },
  });
  return data;
}

export async function fetchOrder(id: string, signal: AbortSignal) {
  const { data } = await http.get<Order>('/orders/' + encodeURIComponent(id), { signal });
  return data;
}

