import { useLocation } from '@tanstack/react-router';
import { Link2, Mail } from 'lucide-react';
import { useState } from 'react';

const actionClass = 'inline-grid size-8 place-items-center rounded-full text-foreground hover:bg-surface-raised hover:text-text-accent';

export function NftShare({ title }: { title: string }) {
  const pathname = useLocation({ select: location => location.pathname });
  const url = new URL(pathname, window.location.origin).href;
  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'manual'>('idle');

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setCopyState('copied');
    } catch {
      setCopyState('manual');
    }
  }

  return (
    <div>
      <div className='flex flex-wrap items-center gap-x-1 text-sm font-bold text-foreground' aria-label='Compartilhar este NFT' role='group'>
        <span className='mr-1 basis-full sm:basis-auto'>Compartilhar este NFT:</span>
        <a
          href={'https://www.linkedin.com/sharing/share-offsite/?url=' + encodedUrl}
          target='_blank'
          rel='noopener noreferrer'
          aria-label='Compartilhar no LinkedIn'
          className={actionClass}
        >
          <span aria-hidden='true' className='font-sans text-xl font-bold'>in</span>
        </a>
        <a href={'mailto:?subject=' + encodedTitle + '&body=' + encodedUrl} aria-label='Compartilhar por e-mail' className={actionClass}>
          <Mail size={19} aria-hidden />
        </a>
        <a
          href={'https://x.com/intent/tweet?text=' + encodedTitle + '&url=' + encodedUrl}
          target='_blank'
          rel='noopener noreferrer'
          aria-label='Compartilhar no X'
          className={actionClass}
        >
          <span aria-hidden='true' className='font-sans text-lg'>𝕏</span>
        </a>
        <button type='button' aria-label='Copiar link do NFT' className={actionClass} onClick={() => void copyLink()}>
          <Link2 size={19} aria-hidden />
        </button>
      </div>
      <p role='status' className={copyState === 'idle' ? 'sr-only' : 'mt-1 text-xs text-text-accent'}>
        {copyState === 'copied' ? 'Link copiado.' : copyState === 'manual' ? 'Selecione o endereço para copiar.' : ''}
      </p>
      {copyState === 'manual' && (
        <input
          aria-label='Link do NFT'
          className='mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs'
          readOnly
          value={url}
          onFocus={event => event.currentTarget.select()}
        />
      )}
    </div>
  );
}
