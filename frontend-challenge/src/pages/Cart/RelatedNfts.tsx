import { Link } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { NftArtwork } from '../../components/NftArtwork';
import type { Nft } from '../../models/NftModel';

/** "Colecionadores também viram": carrossel com rolagem nativa e indicadores de página, como no Figma. */
export function RelatedNfts({ items }: { items: Nft[] }) {
  const track = useRef<HTMLUListElement>(null);
  const [page, setPage] = useState(0);
  const [pages, setPages] = useState(1);

  function measure() {
    const element = track.current;
    if (!element) return;
    const total = Math.max(1, Math.ceil(element.scrollWidth / element.clientWidth - 0.05));
    setPages(total);
    setPage(Math.min(total - 1, Math.round(element.scrollLeft / element.clientWidth)));
  }

  useEffect(() => {
    const element = track.current;
    if (!element) return;
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [items.length]);

  function goTo(index: number) {
    const element = track.current;
    if (!element) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    element.scrollTo({ left: index * element.clientWidth, behavior: reduce ? 'auto' : 'smooth' });
  }

  return (
    <section aria-labelledby='cart-related' className='mt-24 hidden sm:block'>
      <h2 id='cart-related' className='border-b border-primary/30 pb-3 text-[1.0625rem] leading-4 font-bold text-text-accent'>
        Colecionadores também viram
      </h2>
      <ul
        ref={track}
        onScroll={measure}
        className='mt-8 grid snap-x snap-mandatory auto-cols-[calc((100%-4*1.625rem)/5)] grid-flow-col gap-6.5 overflow-x-auto pb-2 [scrollbar-width:none]'
      >
        {items.map((nft, index) => (
          <li key={nft.id} className='snap-start'>
            <Link to='/nfts/$nftId' params={{ nftId: nft.id }} className='group grid gap-2'>
              <div className='grid aspect-[219/255] place-items-center bg-card px-1'>
                <div className='aspect-square w-full overflow-hidden rounded-[17px] transition-transform group-hover:scale-[1.02] motion-reduce:transition-none'>
                  <NftArtwork nft={nft} decorative lazy={index > 4} />
                </div>
              </div>
              <h3 className='text-[.9375rem] leading-5 text-foreground'>{nft.title}</h3>
              <p className='text-base leading-4 font-bold text-text-accent'>{nft.price} ETH</p>
            </Link>
          </li>
        ))}
      </ul>
      {pages > 1 && (
        <div className='mt-8 flex justify-center gap-2' role='group' aria-label='Páginas do carrossel'>
          {Array.from({ length: pages }, (_, index) => (
            <button
              key={index}
              type='button'
              aria-label={'Página ' + (index + 1) + ' de ' + pages}
              aria-current={index === page ? 'true' : undefined}
              onClick={() => goTo(index)}
              className='grid size-6 place-items-center rounded-full'
            >
              <span className={'size-3 rounded-full border-[1.3px] border-primary' + (index === page ? ' bg-primary' : '')} />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
