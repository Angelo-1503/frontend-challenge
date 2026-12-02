import type { Nft, NftDetails } from '../models/NftModel';
import { nfts, artworkFiles } from './fixtures';
import { getMarketEdition } from './marketState';

export function marketCatalogItem(nft: Nft): Nft {
  const { price, available } = getMarketEdition(nft.id, { ...nft, id: 'limited-50', label: '1/50' });
  return { ...nft, price, available };
}

export function findNftDetails(id: string): NftDetails | undefined {
  const nft = nfts.find(nft => nft.id === id);
  if (!nft) return undefined;

  const portrait = id.split('-')[0];
  const alternate = ['Perfil', 'Enquadramento', 'Detalhe'].map((label, index) => ({
    id: 'view-' + (index + 2),
    label,
    image: artworkFiles['../assets/nfts/' + portrait + '-' + (index + 2) + '.webp'] ?? null,
  }));

  const editions = [
    { id: 'limited-10', label: '1/10', price: nft.price, available: 0 },
    { id: 'limited-25', label: '1/25', price: nft.price, available: Math.min(1, nft.available) },
    { id: 'limited-50', label: '1/50', price: nft.price, available: nft.available },
    { id: 'open', label: 'Aberta', price: nft.price, available: nft.available > 0 ? 10 : 0 },
  ].map(edition => getMarketEdition(id, edition));

  return {
    ...nft,
    description: 'Um colecionável digital da coleção ' + nft.collection + ', que explora identidade e estilo por meio de retratos na Ethereum.',
    tokenId: nft.title.split('#')[1],
    network: 'Ethereum',
    gallery: [{ id: 'cover', label: 'Vista principal', image: nft.image }, ...alternate],
    price: editions[2].price,
    available: editions[2].available,
    editions,
    attributes: [
      { name: 'Coleção', value: nft.collection },
      { name: 'Raridade', value: nft.rarity },
      { name: 'Estilo', value: 'Retrato digital' },
    ],
    related: [
      ...nfts.filter(item => item.id !== id && item.collection === nft.collection),
      ...nfts.filter(item => item.collection !== nft.collection),
    ].slice(0, 5).map(marketCatalogItem),
  };
}

