import type { CartQuote } from './ShoppingModel';

export const networks = ['Ethereum', 'Polygon'] as const;
export type Network = (typeof networks)[number];
export type CheckoutScenario = 'declined' | 'timeout' | 'connection-refused';
export interface Wallet { id: string; label: string; address: string; network: Network }
export interface CheckoutInput {
  name: string;
  email: string;
  walletId: string;
  network: Network;
  quote: CartQuote;
}
export interface Order {
  id: string;
  status: 'pending' | 'confirmed' | 'declined';
  quote: CartQuote;
  wallet: Wallet;
  network: Network;
  transaction: string | null;
}

