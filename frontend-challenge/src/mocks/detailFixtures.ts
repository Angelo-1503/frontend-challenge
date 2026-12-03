import type { Nft, NftDetails } from '../models/NftModel';
import emeraldWide from '../assets/nfts/emerald-wide.webp';
import sageWide from '../assets/nfts/sage-wide.webp';
import noirWide from '../assets/nfts/noir-wide.webp';
import goldenWide from '../assets/nfts/golden-wide.webp';
import { nfts } from './fixtures';
import { getMarketEdition } from './marketState';

const wideArtwork = new Map([
  ['emerald', emeraldWide],
  ['sage', sageWide],
  ['noir', noirWide],
  ['golden', goldenWide],
]);

const portraitAttributes = new Map([
  ['emerald', [{ name: 'Acessório', value: 'Óculos' }, { name: 'Cor', value: 'Esmeralda' }]],
  ['sage', [{ name: 'Acessório', value: 'Chapéu' }, { name: 'Cor', value: 'Violeta' }]],
  ['noir', [{ name: 'Traje', value: 'Terno' }, { name: 'Cor', value: 'Marfim' }]],
  ['golden', [{ name: 'Acessório', value: 'Fones' }, { name: 'Cor', value: 'Dourado' }]],
]);

const emeraldDetails: NonNullable<NftDetails['details']> = {
  paragraphs: [
    'Emerald Ape #042 é uma obra digital 1/50 finalizada à mão da coleção Kurio Editions. Cada atributo fica armazenado nos metadados do token e verificado na Ethereum. A obra explora identidade, movimento e luz em um mundo digital sem fronteiras.',
    'A propriedade inclui a arte em alta resolução, lançamentos exclusivos para colecionadores e um registro permanente de procedência registrada na rede. Nova Sato recebe 5% de direitos autorais nas vendas secundárias, apoiando novos trabalhos e lançamentos da comunidade.',
  ],
  facts: [
    { label: 'Rede', text: 'Cunhado na Ethereum com procedência imutável e metadados armazenados no IPFS.' },
    { label: 'Contrato', text: 'Direitos autorais do criador: 5% nas vendas secundárias, pagos automaticamente pelos mercados compatíveis.' },
    { label: 'Direitos autorais', text: '0x7A42...19E8 • Contrato inteligente ERC-721 verificado.' },
  ],
};

export function marketCatalogItem(nft: Nft): Nft {
  const { price, available } = getMarketEdition(nft.id, { ...nft, id: 'limited-50', label: '1/50' });
  return { ...nft, price, available };
}

export function findNftDetails(id: string): NftDetails | undefined {
  const nft = nfts.find(nft => nft.id === id);
  if (!nft) return undefined;

  const portrait = id.split('-')[0];
  const editions = [
    { id: 'limited-10', label: '1/10', price: nft.price, available: 0 },
    { id: 'limited-25', label: '1/25', price: nft.price, available: Math.min(1, nft.available) },
    { id: 'limited-50', label: '1/50', price: nft.price, available: nft.available },
    { id: 'open', label: 'Aberta', price: nft.price, available: nft.available > 0 ? 10 : 0 },
  ].map(edition => getMarketEdition(id, edition));

  return {
    ...nft,
    description: 'Um colecionável digital da coleção ' + nft.collection + ', que explora identidade e estilo por meio de retratos na ' + nft.network + '.',
    details: id === 'emerald-042' ? emeraldDetails : undefined,
    tokenId: id.slice(id.lastIndexOf('-') + 1).padStart(4, '0'),
    rating: id === 'emerald-042' ? { average: 4.8, count: 19 } : undefined,
    gallery: [
      { id: 'cover', label: 'Vista principal', image: nft.image, framing: 'square' },
      { id: 'view-2', label: 'Perfil', image: wideArtwork.get(portrait) ?? nft.image, framing: 'wide' },
      { id: 'view-3', label: 'Enquadramento', image: nft.image, framing: 'medium' },
      { id: 'view-4', label: 'Detalhe', image: nft.image, framing: 'close' },
    ],
    price: editions[2].price,
    available: editions[2].available,
    editions,
    attributes: [
      ...(portraitAttributes.get(portrait) ?? []),
      { name: 'Raridade', value: nft.rarity },
      { name: 'Estilo', value: 'Retrato digital' },
    ],
    related: [
      ...nfts.filter(item => item.id !== id && item.collection === nft.collection),
      ...nfts.filter(item => item.collection !== nft.collection),
    ].slice(0, 5).map(marketCatalogItem),
  };
}

