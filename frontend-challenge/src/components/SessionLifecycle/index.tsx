import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { fetchSession } from '../../adapters/shoppingApi';
import { replaceSession, sessionOptions } from '../../state/session';

export function SessionLifecycle() {
  const client = useQueryClient();
  const { data: session } = useQuery(sessionOptions);

  useEffect(() => {
    if (!session?.expiresAt) return;
    const timeout = setTimeout(() => replaceSession(client, null), Math.max(0, session.expiresAt - Date.now()));
    return () => clearTimeout(timeout);
  }, [client, session]);

  useEffect(() => {
    let controller: AbortController | undefined;
    function sync(event: StorageEvent) {
      if (event.storageArea !== localStorage || (event.key && event.key !== 'kurio:session')) return;
      controller?.abort();
      const request = new AbortController();
      controller = request;
      replaceSession(client, null);
      void fetchSession(request.signal).then(session => {
        if (!request.signal.aborted) replaceSession(client, session);
      }).catch(() => {
        if (!request.signal.aborted) void client.invalidateQueries({ queryKey: sessionOptions.queryKey });
      });
    }
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('storage', sync);
      controller?.abort();
    };
  }, [client]);

  return null;
}

