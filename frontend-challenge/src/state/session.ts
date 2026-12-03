import { queryOptions } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';
import { fetchSession } from '../adapters/shoppingApi';
import type { CollectorSession } from '../models/ShoppingModel';

export const sessionOptions = queryOptions({
  queryKey: ['session'],
  queryFn: ({ signal }) => fetchSession(signal),
});

export function replaceSession(client: QueryClient, session: CollectorSession | null) {
  void client.cancelQueries({ queryKey: sessionOptions.queryKey });
  for (const key of ['cart', 'cart-quote', 'favorites', 'wallets', 'order']) {
    client.removeQueries({ queryKey: [key] });
  }
  client.setQueryData(sessionOptions.queryKey, session);
}

