import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import type { MarketEvent } from '../models/MarketModel';

export function useOrderUpdates(owner: string, orderId?: string) {
  const client = useQueryClient();
  const [connection, setConnection] = useState<{ orderId: string; connected: boolean }>();

  useEffect(() => {
    if (!orderId) return;
    const queryKey = ['order', owner, orderId];
    const socket = io({ transports: ['websocket'], autoConnect: false, forceNew: true });
    let version = 0;

    function reconcile() {
      void client.invalidateQueries({ queryKey, exact: true });
    }

    socket.on('connect', () => {
      setConnection({ orderId, connected: true });
      socket.emit('order.subscribe', orderId);
      reconcile();
    });
    function disconnected() {
      if (orderId) setConnection({ orderId, connected: false });
    }
    socket.on('disconnect', disconnected);
    socket.on('connect_error', disconnected);
    socket.on('order.updated', (event: MarketEvent) => {
      if (!event?.id || event.resource !== orderId || !Number.isSafeInteger(event.version) || event.version <= version) return;
      version = event.version;
      reconcile();
    });
    socket.connect();
    return () => {
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, [client, owner, orderId]);

  return Boolean(orderId && connection?.orderId === orderId && !connection.connected);
}

