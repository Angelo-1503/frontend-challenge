import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import type { Nft } from '../../models/NftModel';
import { NftArtwork } from '../NftArtwork';
import { Button } from '../ui/Button';

export function FeaturedNfts({ items, loading }: { items: Nft[]; loading: boolean }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const active = items[activeIndex];
  const next = items[activeIndex + 1] ?? items[0];

  return (
    <section
      aria-label='Destaques'
      className='relative grid grid-cols-[minmax(0,1fr)_40%] items-start gap-2 overflow-hidden rounded-4xl bg-[radial-gradient(ellipse_at_20%_15%,color-mix(in_srgb,var(--primary)_55%,var(--card))_0%,var(--card)_72%)] px-4 pt-2 pb-7 sm:grid-cols-[minmax(0,1fr)_43%] sm:items-center sm:gap-8 sm:rounded-2xl sm:bg-none sm:py-8 sm:pl-10 sm:pr-0 lg:grid-cols-[minmax(0,1fr)_450px]'
    >
      <div className='relative flex flex-col items-start gap-1.5 sm:gap-4'>
        <p className='text-[.68rem] tracking-wider text-text-primary sm:text-xs'>Bem-vindo à Kurio</p>
        <h1 className='text-base leading-relaxed font-bold text-text-primary uppercase sm:text-[clamp(1.5rem,3vw,2.75rem)]'>
          <span className='sm:hidden'>Seja dono da cultura digital</span>
          <span className='hidden sm:inline'>Seja dono do futuro<br />da arte digital</span>
        </h1>
        <p className='max-w-[35rem] text-xs leading-relaxed text-text-secondary sm:text-sm'>
          <span className='sm:hidden'>Descubra NFTs selecionados de criadores do mundo todo.</span>
          <span className='hidden sm:inline'>Descubra NFTs selecionados de criadores emergentes e consagrados. Colecione arte digital rara, apoie artistas e tenha uma parte da cultura da internet.</span>
        </p>
        <Button asChild className='h-auto min-h-7 bg-transparent px-0 text-xs uppercase text-text-accent hover:bg-transparent sm:mt-3 sm:min-h-10 sm:bg-primary sm:px-7 sm:text-sm sm:text-primary-foreground sm:hover:bg-primary-light'>
          <a href='#catalogo'>Explorar <ArrowRight size={14} className='sm:hidden' aria-hidden /></a>
        </Button>
      </div>
      <div className='relative mt-0.5 w-full max-w-[450px] justify-self-end sm:mt-0'>
        <div className={'aspect-square overflow-hidden rounded-2xl bg-surface-raised sm:rounded-3xl' + (loading ? ' skeleton' : '')}>
          {active && <NftArtwork nft={active} priority />}
        </div>
        {items.length > 1 && next && (
          <div className='absolute -bottom-1.5 left-2 aspect-square w-2/5 overflow-hidden rounded-xl sm:hidden'>
            <NftArtwork nft={next} decorative />
          </div>
        )}
      </div>
      {items.length > 1 && (
        <div className='absolute inset-x-0 bottom-0 flex justify-center sm:right-[46%] sm:left-auto sm:bottom-14 lg:right-[34rem]'>
          {items.slice(0, 3).map((item, index) => (
            <button
              key={item.id}
              type='button'
              aria-label={'Exibir ' + item.title}
              aria-pressed={index === activeIndex}
              onClick={() => setActiveIndex(index)}
              className='grid size-6 place-items-center rounded-full'
            >
              <span className={index === activeIndex ? 'size-2 rounded-full bg-primary' : 'size-2 rounded-full bg-text-muted'} />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

