import { delay, http, HttpResponse } from 'msw';
import { setupWorker } from 'msw/browser';
import { parseCatalogSearch } from '../models/NftModel';
import { nfts } from './fixtures';

const pageSize = 9;
const failuresByRequest = new Map<string, number>();

const weiPerEth = 10n ** 18n;

function priceInWei(price: string) {
  const [whole, fraction = ''] = price.split('.');
  return BigInt(whole) * weiPerEth + BigInt(fraction.padEnd(18, '0'));
}

const handlers = [
  http.get('/api/nfts', async ({ request }) => {
    const params = new URL(request.url).searchParams;
    const search = parseCatalogSearch({
      ...Object.fromEntries(params),
      available: params.get('available') === 'true',
      page: Number(params.get('page')),
      maxPrice: Number(params.get('maxPrice')),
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
    const maxPrice = search.maxPrice === undefined ? undefined : BigInt(search.maxPrice) * weiPerEth;

    const matches = (scenario === 'empty' ? [] : nfts).filter((nft, index) =>
      (!query || (nft.title + ' ' + nft.collection).toLocaleLowerCase('pt-BR').includes(query)) &&
      (!search.collection || nft.collection === search.collection) &&
      (!search.rarity || nft.rarity === search.rarity) &&
      (!search.available || nft.available > 0) &&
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
  http.get('/api/nfts/featured', () => HttpResponse.json(nfts.slice(0, 4))),
  http.get('/api/nfts/:id', async ({ params }) => {
    await delay(180);
    const nft = nfts.find(nft => nft.id === params.id);
    return nft
      ? HttpResponse.json(nft)
      : HttpResponse.json({ message: 'NFT não encontrado.' }, { status: 404 });
  }),
];

export const worker = setupWorker(...handlers);

