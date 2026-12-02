import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import type { Nft } from '../../models/NftModel';
import { NftArtwork } from '../NftArtwork';
import { Button } from '../ui/Button';

export function FeaturedNfts({ items, loading }: { items: Nft[]; loading: boolean }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const active = items[activeIndex];

  return (
    <section
      aria-label='Destaques'
      className='relative grid grid-cols-[1fr_43%] items-center gap-3 overflow-hidden rounded-2xl bg-linear-to-br from-surface-dark via-card to-background p-4 sm:gap-8 sm:p-8 lg:min-h-107 lg:grid-cols-[1fr_46%] lg:bg-none lg:px-8'
    >
      <div className='flex flex-col items-start gap-2 py-3 sm:gap-4'>
        <p className='text-[.68rem] text-text-secondary sm:text-xs'>Bem-vindo à Kurio</p>
        <h1 className='max-w-2xl text-sm leading-relaxed font-bold text-text-primary uppercase sm:text-3xl lg:text-[2.75rem] lg:leading-tight'>
          Seja dono da <span className='sm:hidden'>cultura digital</span>
          <span className='hidden sm:inline'>arte digital do futuro</span>
        </h1>
        <p className='max-w-sm text-[.65rem] leading-relaxed text-text-secondary sm:text-sm'>
          Descubra NFTs selecionados de criadores do mundo todo.
        </p>
        <Button asChild className='mt-1 min-h-8 px-2 text-[.65rem] sm:min-h-10 sm:px-4 sm:text-sm'>
          <a href='#catalogo'>Explorar <ArrowRight size={14} aria-hidden /></a>
        </Button>
      </div>
      <div className={'aspect-square overflow-hidden rounded-xl bg-surface-raised' + (loading ? ' skeleton' : '')}>
        {active && <NftArtwork nft={active} priority />}
      </div>
      {items.length > 1 && (
        <div className='absolute inset-x-0 bottom-0 flex justify-center'>
          {items.slice(0, 3).map((item, index) => (
            <button
              key={item.id}
              type='button'
              aria-label={'Exibir ' + item.title}
              aria-pressed={index === activeIndex}
              onClick={() => setActiveIndex(index)}
              className='grid size-8 place-items-center rounded-full'
            >
              <span className={index === activeIndex ? 'size-2 rounded-full bg-primary' : 'size-2 rounded-full bg-text-muted'} />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

