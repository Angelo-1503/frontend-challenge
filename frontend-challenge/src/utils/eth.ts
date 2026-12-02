export const weiPerEth = 10n ** 18n;

export function priceInWei(price: string) {
  const [whole, fraction = ''] = price.split('.');
  return BigInt(whole) * weiPerEth + BigInt(fraction.padEnd(18, '0'));
}

export function formatWei(wei: bigint) {
  const fraction = (wei % weiPerEth).toString().padStart(18, '0').replace(/0+$/, '');
  return fraction ? wei / weiPerEth + '.' + fraction : String(wei / weiPerEth);
}

