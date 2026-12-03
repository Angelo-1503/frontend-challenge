import type { CartQuote } from './ShoppingModel';
import type { Wallet } from './WalletModel';

export const networks = ['Ethereum', 'Polygon'] as const;
export type Network = (typeof networks)[number];
export type CheckoutScenario = 'declined' | 'timeout' | 'connection-refused';

/** Aplicativo usado para assinar a compra; a conexão é simulada. */
export const walletProviders = ['WalletConnect', 'MetaMask', 'Coinbase Wallet'] as const;
export type WalletProvider = (typeof walletProviders)[number];

/** Campos do "Perfil do colecionador" no layout de pagamento. Opcionais chegam como string vazia. */
export interface CollectorDetails {
  username: string;
  profileName: string;
  secondaryWallet: string;
  referralCode: string;
  ensName: string;
  note: string;
}

export interface CheckoutInput {
  /** Nome de exibição do colecionador. */
  name: string;
  email: string;
  walletId: string;
  network: Network;
  provider: WalletProvider;
  collector: CollectorDetails;
  quote: CartQuote;
}
export interface Order {
  id: string;
  status: 'pending' | 'confirmed' | 'declined';
  quote: CartQuote;
  wallet: Wallet;
  network: Network;
  /** Ausente em pedidos criados antes do campo existir. */
  provider?: WalletProvider;
  transaction: string | null;
  /** Momento da criação no formato ISO 8601; faz parte do snapshot exibido no recibo. */
  createdAt: string;
}

