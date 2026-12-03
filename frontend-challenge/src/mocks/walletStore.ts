import type { Network } from '../models/CheckoutModel';
import type { Wallet, WalletSlot, WalletUpdate } from '../models/WalletModel';
import { isWalletProvider, walletSlots } from '../models/WalletModel';
import { readList, writeList } from './shoppingHandlers';

function walletKey(owner: string) {
  return 'kurio:wallets:' + owner;
}

function connectionKey(owner: string) {
  return 'kurio:wallet-connection:' + owner;
}

function demoWallets(owner: string): Wallet[] {
  if (owner !== 'ana' && owner !== 'rui') return [];
  return [
    { id: 'primary', label: 'Principal', address: owner === 'ana'
      ? '0xa91f09876543210987654321098765432100e02c'
      : '0x7b4209876543210987654321098765432100c11a', network: 'Ethereum', provider: 'MetaMask', alias: '' },
    { id: 'reserve', label: 'Reserva', address: owner + '.kurio.eth', network: 'Polygon', provider: 'Coinbase Wallet', alias: '' },
  ];
}

/** Carteiras salvas antes dos campos "tipo" e "ENS" existirem recebem valores padrão. */
function withDefaults(wallet: Wallet): Wallet {
  return { ...wallet, provider: isWalletProvider(wallet.provider) ? wallet.provider : 'MetaMask', alias: wallet.alias ?? '' };
}

export function walletsFor(owner: string) {
  const key = walletKey(owner);
  return (localStorage.getItem(key) === null ? demoWallets(owner) : readList<Wallet>(key)).map(withDefaults);
}

export function removeWallet(owner: string, id: WalletSlot) {
  const next = walletsFor(owner).filter(wallet => wallet.id !== id);
  writeList(walletKey(owner), next);
  return next;
}

export function storeWallet(owner: string, id: WalletSlot, update: WalletUpdate) {
  const current = walletsFor(owner);
  const address = update.address.trim();
  if (current.some(wallet =>
    wallet.id !== id && wallet.network === update.network && wallet.address.toLowerCase() === address.toLowerCase(),
  )) return null;

  const updated: Wallet = {
    id, label: update.label.trim(), address, network: update.network, provider: update.provider, alias: update.alias.trim(),
  };
  const next = walletSlots.flatMap(slot => {
    const wallet = slot === id ? updated : current.find(item => item.id === slot);
    return wallet ? [wallet] : [];
  });
  writeList(walletKey(owner), next);
  return next;
}

function connectionSignature(wallet: Wallet, network: Network) {
  return JSON.stringify([wallet.id, wallet.address, wallet.network, network]);
}

export function setWalletConnection(owner: string, wallet: Wallet, network: Network) {
  sessionStorage.setItem(connectionKey(owner), connectionSignature(wallet, network));
}

export function hasWalletConnection(owner: string, wallet: Wallet, network: Network) {
  return sessionStorage.getItem(connectionKey(owner)) === connectionSignature(wallet, network);
}

export function clearWalletConnection(owner: string) {
  sessionStorage.removeItem(connectionKey(owner));
}

