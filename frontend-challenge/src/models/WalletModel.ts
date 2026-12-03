import { networks, walletProviders } from './CheckoutModel';
import type { Network, WalletProvider } from './CheckoutModel';

export const walletSlots = ['primary', 'reserve'] as const;
export type WalletSlot = (typeof walletSlots)[number];
export const walletLabels: Record<WalletSlot, string> = { primary: 'Principal', reserve: 'Reserva' };
/** Títulos das seções, como no Figma. */
export const walletTitles: Record<WalletSlot, string> = { primary: 'Carteira principal', reserve: 'Carteira secundária' };

export interface WalletUpdate {
  /** Apelido da carteira. */
  label: string;
  address: string;
  network: Network;
  /** Tipo de carteira: aplicativo usado para assinar; vira o padrão no pagamento. */
  provider: WalletProvider;
  /** "ENS ou carteira secundária (opcional)": vazio quando não informado. */
  alias: string;
}

export interface Wallet extends WalletUpdate {
  id: WalletSlot;
}

export type WalletErrors = Partial<Record<keyof WalletUpdate, string>>;

export function isNetwork(value: unknown): value is Network {
  return networks.some(network => network === value);
}

export function isWalletSlot(value: unknown): value is WalletSlot {
  return walletSlots.some(slot => slot === value);
}

/** Endereço 0x com 40 dígitos hexadecimais ou nome .eth. */
export function isWalletAddress(value: string) {
  return value.length <= 255 &&
    (/^0x[0-9a-f]{40}$/i.test(value) || /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+eth$/i.test(value));
}

export function isWalletProvider(value: unknown): value is WalletProvider {
  return walletProviders.some(provider => provider === value);
}

export function validateWallet(input: { label: string; address: string; network: unknown; provider: unknown; alias: string }): WalletErrors {
  const errors: WalletErrors = {};
  const label = input.label.trim();
  const address = input.address.trim();
  if (label.length < 2 || label.length > 40) errors.label = 'Informe um nome com 2 a 40 caracteres.';
  if (!isWalletAddress(address)) {
    errors.address = 'Informe um endereço 0x com 40 dígitos hexadecimais ou um nome .eth.';
  }
  if (!isNetwork(input.network)) errors.network = 'Selecione uma rede válida.';
  if (!isWalletProvider(input.provider)) errors.provider = 'Selecione o tipo de carteira.';
  const alias = input.alias.trim();
  if (alias && !isWalletAddress(alias)) errors.alias = 'Informe um nome .eth ou um endereço 0x com 40 dígitos hexadecimais.';
  else if (alias && alias.toLowerCase() === address.toLowerCase()) errors.alias = 'Use um endereço diferente do principal desta carteira.';
  return errors;
}

