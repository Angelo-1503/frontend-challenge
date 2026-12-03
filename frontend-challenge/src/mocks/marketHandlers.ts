import { toSocketIo } from '@mswjs/socket.io-binding';
import { http, HttpResponse, ws } from 'msw';
import type { MarketEvent } from '../models/MarketModel';
import { findNftDetails } from './detailFixtures';
import { updateMarket } from './marketState';
import { session } from './shoppingHandlers';
import type { Order } from '../models/CheckoutModel';

const marketUrl = new URL('/', location.origin);
marketUrl.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
// O MSW remove o prefixo /socket.io/ antes de comparar a URL.
const marketSocket = ws.link(marketUrl.href);
const subscribers = new Set<(event: MarketEvent) => void>();
const orderSubscribers = new Set<(owner: string, event: MarketEvent) => void>();

export function publishOrderUpdate(owner: string, order: Order) {
  const event = { id: order.id + ':2', resource: order.id, version: 2 };
  for (const send of orderSubscribers) send(owner, event);
}

export const marketHandlers = [
  marketSocket.addEventListener('connection', connection => {
    const { client } = toSocketIo(connection);
    const send = (event: MarketEvent) => client.emit('nft.updated', event);
    let subscription: { owner: string; orderId: string } | undefined;
    client.on('order.subscribe', (_event, orderId: unknown) => {
      const current = session();
      subscription = current && typeof orderId === 'string' ? { owner: current.id, orderId } : undefined;
    });
    const sendOrder = (owner: string, event: MarketEvent) => {
      if (subscription?.owner === owner && subscription.orderId === event.resource && session()?.id === owner) {
        client.emit('order.updated', event);
      }
    };
    const heartbeat = setInterval(() => connection.client.send('2'), 25_000);
    subscribers.add(send);
    orderSubscribers.add(sendOrder);
    connection.client.addEventListener('close', () => {
      clearInterval(heartbeat);
      subscribers.delete(send);
      orderSubscribers.delete(sendOrder);
    }, { once: true });
  }),
  http.patch('/api/mock/nfts/:id/editions/:editionId', async ({ request, params }) => {
    const nft = typeof params.id === 'string' ? findNftDetails(params.id) : undefined;
    const edition = nft?.editions.find(item => item.id === params.editionId);
    if (!nft || !edition) {
      return HttpResponse.json({ message: 'Edição não encontrada.' }, { status: 404 });
    }

    const payload = await request.json().catch(() => null) as { price?: unknown; available?: unknown } | null;
    const { price, available } = payload ?? {};
    if ((price === undefined && available === undefined) ||
      (price !== undefined && (typeof price !== 'string' || !/^\d{1,18}(\.\d{1,18})?$/.test(price))) ||
      (available !== undefined && (typeof available !== 'number' || !Number.isSafeInteger(available) || available < 0))) {
      return HttpResponse.json({ message: 'Preço ou estoque inválido.' }, { status: 422 });
    }

    const event = updateMarket({
      nftId: nft.id,
      editionId: edition.id,
      ...(price === undefined ? {} : { price }),
      ...(available === undefined ? {} : { available }),
    });
    for (const send of subscribers) send(event);
    return HttpResponse.json(event);
  }),
];

