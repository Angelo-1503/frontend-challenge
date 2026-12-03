import type { Catalog, CatalogFacets, CatalogSearch, Nft, NftDetails } from '../models/NftModel';
import { http } from './http';

export async function fetchCatalog(params: CatalogSearch, signal: AbortSignal) {
  const { data } = await http.get<Catalog>('/nfts', { params, signal });
  return data;
}

export async function fetchFeaturedNfts(signal: AbortSignal) {
  const { data } = await http.get<Nft[]>('/nfts/featured', { signal });
  return data;
}

export async function fetchCatalogFacets(signal: AbortSignal) {
  const { data } = await http.get<CatalogFacets>('/nfts/facets', { signal });
  return data;
}

export async function fetchNft(id: string, signal: AbortSignal) {
  const { data } = await http.get<NftDetails>('/nfts/' + encodeURIComponent(id), { signal });
  return data;
}

