import { defaultConfig, desktopConfig } from 'lighthouse';

export const profiles = { mobile: defaultConfig, desktop: desktopConfig };
export const pages = {
  home: { path: '/', heading: 'Catálogo de NFTs' },
  nft: { path: '/nfts/emerald-042', heading: 'Emerald Ape #042' },
};
export const repetitions = 3;
export const targets = { performance: 90, accessibility: 95, 'best-practices': 95, seo: 90 };
export const metrics = {
  lcp: 'largest-contentful-paint',
  cls: 'cumulative-layout-shift',
  tbt: 'total-blocking-time',
};

