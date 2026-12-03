import { toSocketIo } from '@mswjs/socket.io-binding';
import { http, HttpResponse, ws } from 'msw';
import type { MarketEvent } from '../models/MarketModel';
import { findNftDetails } from './detailFixtures';
import { updateMarket } from './marketState';
import { session } from './collectorAccounts';
import type { Order } from '../models/CheckoutModel';

const marketUrl = new URL('/', location.origin);
marketUrl.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
// O MSW remove o prefixo /socket.io/ antes de comparar a URL.
const marketSocket = ws.link(marketUrl.href);
const subscribers = new Set<(event: MarketEvent) => void>();
const orderSubscribers = new Set<(owner: string, event: MarketEvent) => void>();
const disconnects = new Set<() => void>();
const recentEvents = new Map<string, MarketEvent>();
let paused = false;

function publishNftUpdate(event: MarketEvent) {
  for (const send of subscribers) send(event);
}

export function publishOrderUpdate(owner: string, order: Order) {
  const event = { id: order.id + ':2', resource: order.id, version: 2 };
  for (const send of orderSubscribers) send(owner, event);
}

export const marketHandlers = [
  marketSocket.addEventListener('connection', connection => {
    if (paused) {
      connection.client.close(1012, 'Simulação pausada');
      return;
    }
    const { client } = toSocketIo(connection);
    const send = (event: MarketEvent) => client.emit('nft.updated', event);
    let subscription: { owner: string; expiresAt: number; orderId: string } | undefined;
    client.on('order.subscribe', (_event, orderId: unknown) => {
      const current = session();
      subscription = current && typeof orderId === 'string'
        ? { owner: current.id, expiresAt: current.expiresAt, orderId }
        : undefined;
    });
    const sendOrder = (owner: string, event: MarketEvent) => {
      const current = session();
      if (subscription?.owner === owner && subscription.orderId === event.resource &&
        current?.id === owner && current.expiresAt === subscription.expiresAt) {
        client.emit('order.updated', event);
      }
    };
    const heartbeat = setInterval(() => connection.client.send('2'), 25_000);
    subscribers.add(send);
    orderSubscribers.add(sendOrder);
    const disconnect = () => connection.client.close(1012, 'Simulação pausada');
    disconnects.add(disconnect);
    connection.client.addEventListener('close', () => {
      clearInterval(heartbeat);
      subscribers.delete(send);
      orderSubscribers.delete(sendOrder);
      disconnects.delete(disconnect);
    }, { once: true });
  }),
  http.put('/api/mock/realtime', async ({ request }) => {
    const body = await request.json().catch(() => null) as { paused?: unknown } | null;
    if (typeof body?.paused !== 'boolean') return HttpResponse.json({ message: 'Informe o estado da conexão.' }, { status: 422 });
    paused = body.paused;
    if (paused) for (const close of disconnects) close();
    return new HttpResponse(null, { status: 204 });
  }),
  http.post('/api/mock/events/nft/:id/replay', ({ params }) => {
    const event = typeof params.id === 'string' ? recentEvents.get(params.id) : undefined;
    if (!event) return HttpResponse.json({ message: 'Evento não encontrado nesta aba.' }, { status: 404 });
    publishNftUpdate(event);
    return new HttpResponse(null, { status: 204 });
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
    if (recentEvents.size >= 64) {
      const first = recentEvents.keys().next().value;
      if (first) recentEvents.delete(first);
    }
    recentEvents.set(event.id, event);
    publishNftUpdate(event);
    return HttpResponse.json(event);
  }),
];

