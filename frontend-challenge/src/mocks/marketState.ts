import type { NftEdition } from '../models/NftModel';

interface MarketUpdate {
  nftId: string;
  editionId: string;
  price?: string;
  available?: number;
  version: number;
}

const storageKey = 'kurio:market';

function restoreUpdates() {
  try {
    return new Map<string, MarketUpdate>(JSON.parse(sessionStorage.getItem(storageKey) ?? '[]'));
  } catch {
    return new Map<string, MarketUpdate>();
  }
}

const updates = restoreUpdates();
let version = Math.max(0, ...Array.from(updates.values(), update => update.version));

function key(nftId: string, editionId: string) {
  return JSON.stringify([nftId, editionId]);
}

export function getMarketEdition(nftId: string, edition: NftEdition): NftEdition {
  const update = updates.get(key(nftId, edition.id));
  return update ? { ...edition, price: update.price ?? edition.price, available: update.available ?? edition.available } : edition;
}

export function getMarketVersion(nftId: string, editionId: string) {
  return updates.get(key(nftId, editionId))?.version ?? 0;
}

export function updateMarket(change: Omit<MarketUpdate, 'version'>) {
  const id = key(change.nftId, change.editionId);
  const previous = updates.get(id);
  const update = { ...previous, ...change, version: ++version };
  updates.set(id, update);
  sessionStorage.setItem(storageKey, JSON.stringify([...updates]));
  return { id: 'market-' + update.version, resource: update.nftId, version: update.version };
}

