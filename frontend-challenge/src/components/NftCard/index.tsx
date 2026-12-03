import { Link } from '@tanstack/react-router';
import type { Nft } from '../../models/NftModel';
import { NftArtwork } from '../NftArtwork';

export function NftCard({ nft, index = 0, staggered = false }: { nft: Nft; index?: number; staggered?: boolean }) {
  return (
    <article className={'min-w-0' + (staggered ? ' max-sm:translate-y-6' : '')}>
      <Link
        to='/nfts/$nftId'
        params={{ nftId: nft.id }}
        className='group block rounded-xl'
      >
        <div className='relative overflow-hidden rounded-xl bg-card p-1.5 sm:p-2'>
          <div className='aspect-square overflow-hidden rounded-lg transition-transform group-hover:scale-[1.025] motion-reduce:transition-none'>
            <NftArtwork nft={nft} decorative lazy={index > 2} />
          </div>
          {nft.rarity === 'Raro' && (
            <span className='absolute top-2 left-2 rounded-sm bg-primary px-2 py-1 text-[.65rem] font-bold uppercase text-primary-foreground'>
              {nft.rarity}
            </span>
          )}
        </div>
        <div className='px-1 py-2 sm:px-2'>
          <h3 className='text-xs font-semibold text-text-primary sm:text-sm'>{nft.title}</h3>
          <p className='mt-1 text-xs font-semibold text-text-accent sm:text-sm'>{nft.price} ETH</p>
          {nft.available === 0 && <p className='mt-1 text-xs text-text-secondary'>Esgotado</p>}
        </div>
      </Link>
    </article>
  );
}
