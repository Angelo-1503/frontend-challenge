import { ImageIcon } from 'lucide-react';
import { useState } from 'react';
import type { ArtworkFraming, Nft } from '../../models/NftModel';

interface NftArtworkProps {
  nft: Pick<Nft, 'image' | 'title'>;
  decorative?: boolean;
  priority?: boolean;
  lazy?: boolean;
  framing?: ArtworkFraming;
}

const framingClass: Record<ArtworkFraming, string> = {
  square: 'object-cover',
  wide: 'object-contain',
  medium: 'origin-[50%_40%] scale-[1.18] object-cover',
  close: 'origin-[50%_32%] scale-[1.45] object-cover',
};

export function NftArtwork({ nft, decorative, priority, lazy, framing = 'square' }: NftArtworkProps) {
  const [failedImage, setFailedImage] = useState<string | null>(null);

  if (!nft.image || failedImage === nft.image) {
    return (
      <div
        className='grid size-full min-h-0 place-content-center justify-items-center gap-2 bg-linear-to-br from-surface-raised to-ink text-text-muted'
        data-artwork-placeholder=''
        role={decorative ? undefined : 'img'}
        aria-label={decorative ? undefined : 'Arte indisponível: ' + nft.title}
        aria-hidden={decorative || undefined}
      >
        <ImageIcon size={28} aria-hidden />
      </div>
    );
  }

  return (
    <img
      src={nft.image}
      alt={decorative ? '' : nft.title}
      loading={lazy ? 'lazy' : 'eager'}
      fetchPriority={priority ? 'high' : undefined}
      decoding={priority ? undefined : 'async'}
      onError={() => setFailedImage(nft.image)}
      className={'block size-full ' + framingClass[framing]}
    />
  );
}

