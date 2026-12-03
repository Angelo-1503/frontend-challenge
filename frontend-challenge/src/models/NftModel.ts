export const collections = ['Kurio Apes', 'Kurio Editions'] as const;
export const catalogCollections = [
  'Arte digital', 'Fotografia', 'Música', 'Arte 3D', 'Colecionáveis',
  'Generativa', 'Jogos', 'Assinaturas', 'Utilidade',
] as const;
export type CatalogCollection = (typeof catalogCollections)[number];

export const catalogNetworks = ['Ethereum', 'Polygon', 'Solana'] as const;
export type CatalogNetwork = (typeof catalogNetworks)[number];

export interface CatalogCollectionCount {
  name: CatalogCollection;
  total: number;
}

/** Agregados do catálogo usados pelos filtros (contagens e limites de preço em ETH decimal). */
export interface CatalogFacets {
  collections: CatalogCollectionCount[];
  networks: { name: CatalogNetwork; total: number }[];
  price: { min: string; max: string };
}

export const rarities = ['Comum', 'Raro', 'Épico'] as const;
export const sorts = ['recent', 'price-asc', 'price-desc', 'popular'] as const;
export const views = ['all', 'new', 'trending'] as const;
const scenarios = ['slow', 'empty', 'error', 'offline'] as const;

export interface CatalogSearch {
  q?: string;
  collection?: CatalogCollection | (typeof collections)[number];
  rarity?: (typeof rarities)[number];
  network?: CatalogNetwork;
  available?: boolean;
  sort?: (typeof sorts)[number];
  view?: (typeof views)[number];
  minPrice?: number;
  maxPrice?: number;
  page?: number;
  scenario?: (typeof scenarios)[number];
}

export interface Nft {
  id: string;
  title: string;
  collection: (typeof collections)[number];
  catalogCollection: CatalogCollection;
  network: CatalogNetwork;
  rarity: (typeof rarities)[number];
  image: string | null;
  featuredImage?: string;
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

export type ArtworkFraming = 'square' | 'wide' | 'medium' | 'close';

export interface NftDetails extends Nft {
  description: string;
  details?: { paragraphs: string[]; facts: { label: string; text: string }[] };
  tokenId: string;
  rating?: { average: number; count: number };
  gallery: { id: string; label: string; image: string | null; framing: ArtworkFraming }[];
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

function price(value: unknown) {
  if (typeof value !== 'number' && typeof value !== 'string') return undefined;
  return /^\d{1,12}(\.\d{1,2})?$/.test(String(value)) ? Number(value) : undefined;
}

export function parseCatalogSearch(search: Record<string, unknown>): CatalogSearch {
  const page = positiveInteger(search.page);
  const sort = option(sorts, search.sort);
  const view = option(views, search.view);

  return {
    q: typeof search.q === 'string' ? search.q.trim().slice(0, 100) || undefined : undefined,
    collection: option(catalogCollections, search.collection) ?? option(collections, search.collection),
    rarity: option(rarities, search.rarity),
    network: option(catalogNetworks, search.network),
    available: search.available === true || undefined,
    sort,
    view: view === 'all' ? undefined : view,
    minPrice: price(search.minPrice),
    maxPrice: price(search.maxPrice),
    page: page === 1 ? undefined : page,
    scenario: option(scenarios, search.scenario),
  };
}

