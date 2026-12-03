import { X, ZoomIn } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { useState } from 'react';
import type { NftDetails } from '../../models/NftModel';
import { NftArtwork } from '../NftArtwork';

export function NftGallery({ title, gallery }: Pick<NftDetails, 'title' | 'gallery'>) {
  const [selectedId, setSelectedId] = useState<string>();
  const active = gallery.find(view => view.id === selectedId) ?? gallery[0];

  if (!active) return null;
  const artwork = { title: title + ' — ' + active.label, image: active.image };

  return (
    <section aria-label='Galeria do NFT' className='grid gap-3 sm:grid-cols-[4.5rem_minmax(0,1fr)] lg:grid-cols-[6.25rem_minmax(0,1fr)] lg:gap-6'>
      <div className='relative aspect-square w-full max-w-[448px] overflow-hidden rounded-2xl bg-card sm:col-start-2 sm:row-start-1 sm:rounded-md sm:p-4 lg:p-5'>
        <div className='size-full overflow-hidden rounded-2xl'>
          <NftArtwork nft={artwork} framing={active.framing} priority={active === gallery[0]} />
        </div>
        {active.image && (
          <Dialog.Root>
            <Dialog.Trigger asChild>
              <button type='button' aria-label='Ampliar imagem do NFT' className='absolute top-2 right-2 grid size-10 place-items-center rounded-full bg-ink/85 text-foreground hover:bg-card sm:top-4 sm:right-4'>
                <ZoomIn size={20} aria-hidden />
              </button>
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className='fixed inset-0 z-30 bg-black/80' />
              <Dialog.Content className='fixed top-1/2 left-1/2 z-40 w-[min(90vw,75svh,45rem)] -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-card p-2'>
                <Dialog.Title className='sr-only'>Imagem ampliada do NFT</Dialog.Title>
                <Dialog.Description className='sr-only'>{artwork.title}</Dialog.Description>
                <div className='aspect-square overflow-hidden rounded-xl'>
                  <NftArtwork nft={artwork} framing={active.framing} />
                </div>
                <Dialog.Close asChild>
                  <button type='button' aria-label='Fechar imagem ampliada' className='absolute top-3 right-3 grid size-10 place-items-center rounded-full bg-ink/85 text-foreground hover:bg-card'>
                    <X size={20} aria-hidden />
                  </button>
                </Dialog.Close>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        )}
      </div>
      <div role='group' aria-label='Vistas disponíveis' className='flex flex-wrap gap-2 sm:col-start-1 sm:row-start-1 sm:flex-col lg:gap-4'>
        {gallery.map(view => (
          <button
            key={view.id}
            type='button'
            aria-label={'Exibir ' + view.label.toLowerCase()}
            aria-pressed={view.id === active.id}
            onClick={() => setSelectedId(view.id)}
            className={'size-12 overflow-hidden rounded-lg bg-card ring-1 ring-inset sm:size-17 lg:size-25 ' +
              (view.id === active.id ? 'ring-primary' : 'ring-border')}
          >
            <NftArtwork nft={{ title: view.label, image: view.image }} framing={view.framing} decorative />
          </button>
        ))}
      </div>
    </section>
  );
}

