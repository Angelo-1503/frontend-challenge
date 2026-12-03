import { queryOptions } from '@tanstack/react-query';
import { fetchCart, fetchCartQuote } from '../adapters/shoppingApi';
import { fetchWallets } from '../adapters/walletApi';

/**
 * Consultas compartilhadas entre telas. O dono (id da sessão ou 'guest') faz parte da chave,
 * isolando o cache por usuário; `replaceSession` remove essas chaves no login, logout e troca de conta.
 */
export const cartOptions = (owner: string) => queryOptions({
  queryKey: ['cart', owner],
  queryFn: ({ signal }) => fetchCart(signal),
});

export const cartQuoteOptions = (owner: string) => queryOptions({
  queryKey: ['cart-quote', owner],
  queryFn: ({ signal }) => fetchCartQuote(signal),
});

export const walletsOptions = (owner: string) => queryOptions({
  queryKey: ['wallets', owner],
  queryFn: ({ signal }) => fetchWallets(signal),
});
