import type { Wallet, WalletSlot, WalletUpdate } from '../models/WalletModel';
import { http } from './http';

export async function fetchWallets(signal: AbortSignal) {
  const { data } = await http.get<Wallet[]>('/wallets', { signal });
  return data;
}

export async function removeSecondaryWallet() {
  const { data } = await http.delete<Wallet[]>('/wallets/reserve');
  return data;
}

export async function saveWallet(slot: WalletSlot, input: WalletUpdate) {
  const { data } = await http.put<Wallet[]>('/wallets/' + slot, input);
  return data;
}

