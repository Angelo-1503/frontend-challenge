import { delay, http, HttpResponse } from 'msw';
import { setupWorker } from 'msw/browser';
import { catalogCollections, catalogNetworks, parseCatalogSearch } from '../models/NftModel';
import type { CatalogFacets } from '../models/NftModel';
import { formatWei, priceInWei } from '../utils/eth';
import { nfts } from './fixtures';
import { findNftDetails } from './detailFixtures';
import { shoppingHandlers } from './shoppingHandlers';
import { marketHandlers } from './marketHandlers';
import { checkoutHandlers } from './checkoutHandlers';
import { profileHandlers } from './profileHandlers';
import { walletHandlers } from './walletHandlers';
import { marketCatalogItem } from './detailFixtures';

const pageSize = 9;
const failuresByRequest = new Map<string, number>();

const handlers = [
  http.get('/api/nfts', async ({ request }) => {
    const params = new URL(request.url).searchParams;
    const search = parseCatalogSearch({
      ...Object.fromEntries(params),
      available: params.get('available') === 'true',
      page: Number(params.get('page')),
    });
    const { scenario } = search;

    await delay(scenario === 'slow' ? (search.q?.length === 1 ? 1600 : 600) : 180);
    if (scenario === 'offline') return HttpResponse.error();
    const failures = failuresByRequest.get(request.url) ?? 0;
    if (scenario === 'error' && failures < 2) {
      failuresByRequest.set(request.url, failures + 1);
      return HttpResponse.json({ message: 'Catálogo temporariamente indisponível.' }, { status: 503 });
    }

    const query = search.q?.toLocaleLowerCase('pt-BR');
    const minPrice = search.minPrice === undefined ? undefined : priceInWei(String(search.minPrice));
    const maxPrice = search.maxPrice === undefined ? undefined : priceInWei(String(search.maxPrice));

    const matches = (scenario === 'empty' ? [] : nfts.map(marketCatalogItem)).filter((nft, index) =>
      (!query || (nft.title + ' ' + nft.collection).toLocaleLowerCase('pt-BR').includes(query)) &&
      (!search.collection || nft.catalogCollection === search.collection || nft.collection === search.collection) &&
      (!search.rarity || nft.rarity === search.rarity) &&
      (!search.network || nft.network === search.network) &&
      (!search.available || nft.available > 0) &&
      (minPrice === undefined || priceInWei(nft.price) >= minPrice) &&
      (maxPrice === undefined || priceInWei(nft.price) <= maxPrice) &&
      (search.view !== 'new' || index < 9) &&
      (search.view !== 'trending' || nft.popularity >= 45),
    );

    const sort = search.sort ?? (search.view === 'trending' ? 'popular' : 'recent');
    if (sort === 'popular') {
      matches.sort((first, second) => second.popularity - first.popularity);
    }
    if (sort === 'price-asc' || sort === 'price-desc') {
      matches.sort((first, second) => {
        const difference = priceInWei(first.price) - priceInWei(second.price);
        const direction = sort === 'price-asc' ? 1 : -1;
        return difference === 0n ? 0 : difference > 0n ? direction : -direction;
      });
    }

    const offset = ((search.page ?? 1) - 1) * pageSize;
    return HttpResponse.json({
      items: matches.slice(offset, offset + pageSize),
      total: matches.length,
      pages: Math.ceil(matches.length / pageSize),
    });
  }),
  http.get('/api/nfts/facets', () => {
    const prices = nfts.map(marketCatalogItem).map(nft => priceInWei(nft.price));
    const min = prices.reduce((lowest, price) => price < lowest ? price : lowest, prices[0] ?? 0n);
    const max = prices.reduce((highest, price) => price > highest ? price : highest, 0n);
    return HttpResponse.json<CatalogFacets>({
      collections: catalogCollections.map(name => ({ name, total: nfts.filter(nft => nft.catalogCollection === name).length })),
      networks: catalogNetworks.map(name => ({ name, total: nfts.filter(nft => nft.network === name).length })),
      price: { min: formatWei(min), max: formatWei(max) },
    });
  }),
  http.get('/api/nfts/featured', () => HttpResponse.json(nfts.slice(0, 4).map(marketCatalogItem))),
  http.get('/api/nfts/:id', async ({ params }) => {
    await delay(180);
    const nft = typeof params.id === 'string' ? findNftDetails(params.id) : undefined;
    return nft
      ? HttpResponse.json(nft)
      : HttpResponse.json({ message: 'NFT não encontrado.' }, { status: 404 });
  }),
  ...shoppingHandlers,
  ...marketHandlers,
  ...checkoutHandlers,
  ...profileHandlers,
  ...walletHandlers,
];

export const worker = setupWorker(...handlers);

