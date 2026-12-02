export const collections = ['Kurio Apes', 'Kurio Editions'] as const;
export const rarities = ['Comum', 'Raro', 'Épico'] as const;
export const sorts = ['recent', 'price-asc', 'price-desc', 'popular'] as const;
export const views = ['all', 'new', 'trending'] as const;
const scenarios = ['slow', 'empty', 'error', 'offline'] as const;

export interface CatalogSearch {
  q?: string;
  collection?: (typeof collections)[number];
  rarity?: (typeof rarities)[number];
  available?: boolean;
  sort?: (typeof sorts)[number];
  view?: (typeof views)[number];
  maxPrice?: number;
  page?: number;
  scenario?: (typeof scenarios)[number];
}

export interface Nft {
  id: string;
  title: string;
  collection: (typeof collections)[number];
  rarity: (typeof rarities)[number];
  image: string | null;
  price: string;
  available: number;
  popularity: number;
}

export interface Catalog {
  items: Nft[];
  total: number;
  pages: number;
}

export interface NftEdition {
  id: string;
  label: string;
  price: string;
  available: number;
}

export interface NftDetails extends Nft {
  description: string;
  tokenId: string;
  network: string;
  gallery: { id: string; label: string; image: string | null }[];
  editions: NftEdition[];
  attributes: { name: string; value: string }[];
  related: Nft[];
}

function option<T extends string>(options: readonly T[], value: unknown) {
  return options.find(option => option === value);
}

function positiveInteger(value: unknown) {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0
    ? value
    : undefined;
}

export function parseCatalogSearch(search: Record<string, unknown>): CatalogSearch {
  const page = positiveInteger(search.page);
  const sort = option(sorts, search.sort);
  const view = option(views, search.view);

  return {
    q: typeof search.q === 'string' ? search.q.trim().slice(0, 100) || undefined : undefined,
    collection: option(collections, search.collection),
    rarity: option(rarities, search.rarity),
    available: search.available === true || undefined,
    sort,
    view: view === 'all' ? undefined : view,
    maxPrice: positiveInteger(search.maxPrice),
    page: page === 1 ? undefined : page,
    scenario: option(scenarios, search.scenario),
  };
}

