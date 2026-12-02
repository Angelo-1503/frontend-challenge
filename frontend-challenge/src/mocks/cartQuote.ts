import type { CartLine, CartQuote, CartSelection } from '../models/ShoppingModel';
import { formatWei, priceInWei } from '../utils/eth';
import { findNftDetails } from './detailFixtures';
import { getMarketVersion } from './marketState';

export const activeCoupon = 'KURIO10';
const networkFee = priceInWei('0.016');

export function quoteCart(selections: CartSelection[], coupon: string | null): CartQuote {
  const items = selections.flatMap<CartLine>(selection => {
    const nft = findNftDetails(selection.nftId);
    const edition = nft?.editions.find(option => option.id === selection.editionId);
    if (!nft || !edition) return [];

    return [{
      ...selection,
      title: nft.title,
      image: nft.image,
      edition: edition.label,
      available: edition.available,
      unitPrice: edition.price,
      total: formatWei(priceInWei(edition.price) * BigInt(selection.quantity)),
      marketVersion: getMarketVersion(selection.nftId, selection.editionId),
    }];
  });

  const subtotal = items.reduce((sum, item) => sum + priceInWei(item.total), 0n);
  const discount = coupon === activeCoupon ? subtotal / 10n : 0n;
  const fee = items.length ? networkFee : 0n;

  return {
    items,
    coupon,
    subtotal: formatWei(subtotal),
    discount: formatWei(discount),
    networkFee: formatWei(fee),
    total: formatWei(subtotal - discount + fee),
  };
}

