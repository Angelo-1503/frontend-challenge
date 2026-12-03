import { Link } from '@tanstack/react-router';
import type { Nft } from '../../models/NftModel';
import { NftArtwork } from '../NftArtwork';

/**
 * Card do catálogo no padrão do Figma.
 * Desktop: bloco de 258×300 sem cantos arredondados, imagem de 250px com cantos de 15px, nome em 16px e preço em 18px negrito.
 * Mobile: bloco de 175×200 em degradê com cantos de 20px, imagem de 168px, nome em 15px e preço em 16px negrito.
 */
export function NftCard({ nft, index = 0 }: { nft: Nft; index?: number }) {
  return (
    <article className='min-w-0'>
      <Link to='/nfts/$nftId' params={{ nftId: nft.id }} className='group block rounded-[20px] sm:rounded-none'>
        <div className='relative grid aspect-[175/200] place-items-center overflow-hidden rounded-[20px] bg-linear-to-b from-surface-raised to-card px-1 sm:aspect-[258/300] sm:rounded-none sm:bg-card sm:bg-none'>
          <div className='aspect-square w-full overflow-hidden rounded-2xl transition-transform group-hover:scale-[1.02] motion-reduce:transition-none sm:rounded-[15px]'>
            <NftArtwork nft={nft} decorative lazy={index > 2} />
          </div>
          {/* O selo de raridade aparece só nos cards mobile do Figma. */}
          {nft.rarity === 'Raro' && (
            <span className='absolute top-4 left-0 bg-primary px-2 py-1.5 text-[.8125rem] leading-none font-medium uppercase text-ink sm:hidden'>
              {nft.rarity}
            </span>
          )}
        </div>
        <div className='grid gap-1.5 pt-2 pl-2 sm:gap-3 sm:pt-3 sm:pl-0'>
          <h3 className='text-[.9375rem] leading-5 text-foreground sm:text-base sm:leading-4'>{nft.title}</h3>
          <p className='text-base leading-4 font-bold text-text-accent sm:text-lg'>{nft.price} ETH</p>
          {nft.available === 0 && <p className='text-xs text-text-secondary'>Esgotado</p>}
        </div>
      </Link>
    </article>
  );
}
