import { isCancelledError, queryOptions } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';
import { fetchSession } from '../adapters/shoppingApi';
import type { CollectorSession } from '../models/ShoppingModel';

export const sessionOptions = queryOptions({
  queryKey: ['session'],
  // O guard do Router também espera esta consulta durante a remontagem do StrictMode.
  queryFn: () => fetchSession(),
});

export async function readSessionForRoute(client: QueryClient) {
  try {
    return await client.ensureQueryData(sessionOptions);
  } catch (error) {
    if (!isCancelledError(error)) throw error;
    return client.ensureQueryData(sessionOptions);
  }
}

export function replaceSession(client: QueryClient, session: CollectorSession | null) {
  void client.cancelQueries({ queryKey: sessionOptions.queryKey });
  for (const key of ['cart', 'cart-quote', 'favorites', 'wallets', 'order', 'profile']) {
    client.removeQueries({ queryKey: [key] });
  }
  client.setQueryData(sessionOptions.queryKey, session);
}

