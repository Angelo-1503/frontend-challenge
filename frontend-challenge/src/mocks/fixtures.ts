import { catalogNetworks, collections, rarities } from '../models/NftModel';
import type { CatalogCollection, Nft } from '../models/NftModel';
import emerald from '../assets/nfts/emerald.webp';
import sage from '../assets/nfts/sage.webp';
import noir from '../assets/nfts/noir.webp';
import golden from '../assets/nfts/golden.webp';
import sageFeatured from '../assets/nfts/sage-featured.webp';

const portraits = [
  ['Emerald Ape', 'emerald', emerald],
  ['Sage Nomad', 'sage', sage],
  ['Noir Ape', 'noir', noir],
  ['Golden Beat', 'golden', golden],
] as const;

const catalogEntries: [price: string, catalogCollection: CatalogCollection][] = [
  ['1.19', 'Arte digital'],
  ['1.69', 'Fotografia'],
  ['2.49', 'Arte 3D'],
  ['1.89', 'Música'],
  ['0.89', 'Colecionáveis'],
  ['2.2', 'Generativa'],
  ['1.55', 'Jogos'],
  ['0.98', 'Assinaturas'],
  ['2.1', 'Utilidade'],
  ['3.2', 'Jogos'],
  ['0.95', 'Arte digital'],
  ['1.02', 'Música'],
  ['2.85', 'Arte digital'],
  ['1.12', 'Colecionáveis'],
  ['0.7', 'Música'],
  ['3.4', 'Música'],
  ['1.05', 'Utilidade'],
  ['1.8', 'Assinaturas'],
];

export const nfts: Nft[] = catalogEntries.map(([price, catalogCollection], index) => {
  const [name, portrait, image] = portraits[index % portraits.length];
  const edition = ['042', '009', '031'][index] ?? String(50 + index).padStart(3, '0');

  return {
    id: portrait + '-' + edition,
    title: name + ' #' + edition,
    collection: collections[index % collections.length],
    catalogCollection,
    network: catalogNetworks[index % 5 === 4 ? 2 : index % 3 === 2 ? 1 : 0],
    rarity: rarities[(index + 2) % rarities.length],
    image,
    featuredImage: index === 1 ? sageFeatured : undefined,
    price,
    available: index % 7 === 6 ? 0 : 3 + index,
    popularity: (index * 71) % 97,
  };
});

