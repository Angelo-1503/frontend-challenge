export function loginReturnTo(value: unknown) {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return '/';

  const base = 'https://kurio.example';
  try {
    const url = new URL(value, base);
    if (url.origin !== base || !/^\/(?:(?:cart|checkout|profile|wallets)\/?|(?:nfts|orders)\/[\w-]+\/?)?$/.test(url.pathname)) return '/';
    return url.pathname + url.search + url.hash;
  } catch {
    return '/';
  }
}

