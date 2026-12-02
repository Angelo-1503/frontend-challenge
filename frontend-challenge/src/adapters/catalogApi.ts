import axios from 'axios';
import type { Catalog, CatalogSearch, Nft } from '../models/NftModel';

const http = axios.create({ baseURL: '/api', timeout: 8000 });

export async function fetchCatalog(params: CatalogSearch, signal: AbortSignal) {
  const { data } = await http.get<Catalog>('/nfts', { params, signal });
  return data;
}

export async function fetchFeaturedNfts(signal: AbortSignal) {
  const { data } = await http.get<Nft[]>('/nfts/featured', { signal });
  return data;
}

export async function fetchNft(id: string, signal: AbortSignal) {
  const { data } = await http.get<Nft>('/nfts/' + encodeURIComponent(id), { signal });
  return data;
}

