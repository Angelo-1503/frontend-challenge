import type { NftDetails } from '../models/NftModel';
import { nfts, artworkFiles } from './fixtures';

export function findNftDetails(id: string): NftDetails | undefined {
  const nft = nfts.find(nft => nft.id === id);
  if (!nft) return undefined;

  const portrait = id.split('-')[0];
  const alternate = ['Perfil', 'Enquadramento', 'Detalhe'].map((label, index) => ({
    id: 'view-' + (index + 2),
    label,
    image: artworkFiles['../assets/nfts/' + portrait + '-' + (index + 2) + '.webp'] ?? null,
  }));

  return {
    ...nft,
    description: 'Um colecionável digital da coleção ' + nft.collection + ', que explora identidade e estilo por meio de retratos na Ethereum.',
    tokenId: nft.title.split('#')[1],
    network: 'Ethereum',
    gallery: [{ id: 'cover', label: 'Vista principal', image: nft.image }, ...alternate],
    editions: [
      { id: 'limited-10', label: '1/10', price: nft.price, available: 0 },
      { id: 'limited-25', label: '1/25', price: nft.price, available: Math.min(1, nft.available) },
      { id: 'limited-50', label: '1/50', price: nft.price, available: nft.available },
      { id: 'open', label: 'Aberta', price: nft.price, available: nft.available > 0 ? 10 : 0 },
    ],
    attributes: [
      { name: 'Coleção', value: nft.collection },
      { name: 'Raridade', value: nft.rarity },
      { name: 'Estilo', value: 'Retrato digital' },
    ],
    related: [
      ...nfts.filter(item => item.id !== id && item.collection === nft.collection),
      ...nfts.filter(item => item.collection !== nft.collection),
    ].slice(0, 5),
  };
}

