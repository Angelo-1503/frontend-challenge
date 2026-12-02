import { collections, rarities } from '../models/NftModel';
import type { Nft } from '../models/NftModel';

const portraits = [
  ['Emerald Ape', 'emerald'],
  ['Sage Nomad', 'sage'],
  ['Noir Ape', 'noir'],
  ['Golden Beat', 'golden'],
] as const;

const prices = [
  '1.19', '1.69', '2.49', '1.89', '0.89', '2.2', '1.55', '0.98', '2.1',
  '3.2', '0.95', '1.02', '2.85', '1.12', '0.7', '3.4', '1.05', '1.8',
];

export const artworkFiles = import.meta.glob<string>('../assets/nfts/*.webp', {
  eager: true,
  import: 'default',
  query: '?url',
});

export const nfts: Nft[] = prices.map((price, index) => {
  const [name, portrait] = portraits[index % portraits.length];
  const edition = ['042', '009', '031'][index] ?? String(50 + index).padStart(3, '0');

  return {
    id: portrait + '-' + edition,
    title: name + ' #' + edition,
    collection: collections[index % collections.length],
    rarity: rarities[(index + 2) % rarities.length],
    image: artworkFiles['../assets/nfts/' + portrait + '.webp'] ?? null,
    price,
    available: index % 7 === 6 ? 0 : 3 + index,
    popularity: (index * 71) % 97,
  };
});

