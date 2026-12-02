import { useState } from 'react';
import type { NftDetails } from '../../models/NftModel';
import { NftArtwork } from '../NftArtwork';

export function NftGallery({ title, gallery }: Pick<NftDetails, 'title' | 'gallery'>) {
  const [selectedId, setSelectedId] = useState<string>();
  const active = gallery.find(view => view.id === selectedId) ?? gallery[0];

  if (!active) return null;

  return (
    <section aria-label='Galeria do NFT' className='grid gap-3 sm:grid-cols-[4.5rem_minmax(0,1fr)]'>
      <div className='aspect-square overflow-hidden rounded-2xl bg-card sm:col-start-2 sm:row-start-1'>
        <NftArtwork nft={{ title: title + ' — ' + active.label, image: active.image }} priority={active === gallery[0]} />
      </div>
      <div role='group' aria-label='Vistas disponíveis' className='flex flex-wrap gap-2 sm:col-start-1 sm:row-start-1 sm:flex-col'>
        {gallery.map(view => (
          <button
            key={view.id}
            type='button'
            aria-label={'Exibir ' + view.label.toLowerCase()}
            aria-pressed={view.id === active.id}
            onClick={() => setSelectedId(view.id)}
            className={'size-14 overflow-hidden rounded-lg border-2 bg-card p-0.5 sm:size-17 ' +
              (view.id === active.id ? 'border-primary' : 'border-border')}
          >
            <NftArtwork nft={{ title: view.label, image: view.image }} decorative />
          </button>
        ))}
      </div>
    </section>
  );
}

