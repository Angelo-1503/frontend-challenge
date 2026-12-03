import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { io } from 'socket.io-client';
import type { MarketEvent } from '../../models/MarketModel';

export function MarketUpdates() {
  const client = useQueryClient();

  useEffect(() => {
    const socket = io({ transports: ['websocket'], autoConnect: false });
    const versions = new Map<string, number>();

    function reconcile(resource?: string) {
      void client.invalidateQueries({ queryKey: ['catalog'] });
      void client.invalidateQueries({ queryKey: ['catalog-facets'] });
      void client.invalidateQueries({ queryKey: ['featured-nfts'] });
      void client.invalidateQueries({ queryKey: resource ? ['nft', resource] : ['nft'] });
      void client.invalidateQueries({ queryKey: ['cart-quote'] });
    }

    function onConnect() {
      reconcile();
    }

    function onUpdate(event: MarketEvent) {
      if (!event?.id || typeof event.resource !== 'string' ||
        !Number.isSafeInteger(event.version) || event.version <= (versions.get(event.resource) ?? 0)) return;
      versions.set(event.resource, event.version);
      reconcile(event.resource);
    }

    socket.on('connect', onConnect);
    socket.on('nft.updated', onUpdate);
    socket.connect();

    return () => {
      socket.off('connect', onConnect);
      socket.off('nft.updated', onUpdate);
      socket.disconnect();
    };
  }, [client]);

  return null;
}

