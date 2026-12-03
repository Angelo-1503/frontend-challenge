import { Link } from '@tanstack/react-router';
import { Minus, Plus, Trash2 } from 'lucide-react';
import type { CartLine } from '../../models/ShoppingModel';
import { tokenIdFromTitle } from '../../utils/tokenId';
import { NftArtwork } from '../NftArtwork';

interface CartLineItemProps {
  line: CartLine;
  disabled: boolean;
  onChange: (quantity: number) => void;
  onRemove: () => void;
}

/** Colunas compartilhadas com o cabeçalho da tabela do carrinho (proporções do Figma: 311/139/136/148/24). */
export const cartColumns = 'sm:grid-cols-[minmax(0,2.24fr)_minmax(0,1fr)_minmax(0,0.98fr)_minmax(0,1.06fr)_1.5rem]';

const stepButton =
  'touch-target relative grid shrink-0 place-items-center transition-colors disabled:cursor-not-allowed ' +
  // Mobile: círculo de 24px; desktop: pílula laranja de 20×30, como no Figma.
  'size-6 rounded-full border border-border bg-surface-raised text-foreground disabled:text-border-soft ' +
  'sm:h-7.5 sm:w-5 sm:rounded-[20px] sm:border-ink sm:bg-primary sm:text-ink sm:hover:bg-primary-light sm:disabled:opacity-40';

export function CartLineItem({ line, disabled, onChange, onRemove }: CartLineItemProps) {
  const unavailable = line.quantity > line.available;

  return (
    <article
      className={
        'relative grid min-h-25 grid-cols-[6.25rem_minmax(0,1fr)] items-center gap-x-2 overflow-hidden rounded-[14px] ' +
        'bg-linear-to-r from-surface-raised to-card pr-3 sm:min-h-17.5 sm:gap-x-0 sm:rounded-none sm:bg-card sm:bg-none sm:pr-6 ' +
        cartColumns
      }
    >
      <div className='flex min-w-0 items-center gap-2 self-stretch max-sm:contents sm:gap-4'>
        <Link
          to='/nfts/$nftId'
          params={{ nftId: line.nftId }}
          aria-label={'Ver ' + line.title}
          className='size-25 shrink-0 self-start overflow-hidden rounded-[14px] focus-visible:outline-offset-[-3px] sm:size-17.5 sm:self-center sm:rounded-md'
        >
          <NftArtwork nft={line} decorative />
        </Link>
        <div className='min-w-0 py-3 pl-2 sm:py-2 sm:pl-0'>
          <h2 className='pr-8 text-[.9375rem] leading-4 font-bold text-foreground sm:pr-0 sm:text-base'>{line.title}</h2>
          <p className='mt-1.5 text-sm leading-4 text-text-secondary sm:text-secondary'>
            <span className='hidden sm:inline'>ID do token: {tokenIdFromTitle(line.title)}</span>
            <span className='sm:hidden'>Edição: {line.edition}</span>
          </p>
          <p className='mt-1 hidden text-xs leading-4 text-text-secondary sm:block'>Edição {line.edition}</p>
          <p className='mt-4 pr-24 text-lg leading-4 font-bold text-text-accent sm:hidden'>{line.total} ETH</p>
          {unavailable && (
            <p className='mt-1.5 text-xs text-text-coral'>
              {line.available === 0 ? 'Edição esgotada.' : 'Restam ' + line.available + ' unidades. Ajuste a quantidade.'}
            </p>
          )}
        </div>
      </div>

      <p className='hidden text-base font-bold text-text-secondary sm:block'>
        <span className='sr-only'>Preço unitário: </span>{line.unitPrice} ETH
      </p>

      {/* Mobile: lixeira no canto superior e quantidade na linha do preço, liberando a largura do nome. */}
      <div className='absolute top-2 right-2 bottom-3.5 flex flex-col items-end justify-between sm:static sm:contents'>
        <button
          type='button'
          aria-label={'Remover ' + line.title + ', edição ' + line.edition}
          disabled={disabled}
          onClick={onRemove}
          className='grid size-8 place-items-center rounded-md text-text-secondary hover:text-foreground disabled:opacity-50 sm:order-last sm:size-6 sm:text-foreground sm:hover:text-text-coral'
        >
          <Trash2 size={20} strokeWidth={1.75} aria-hidden />
        </button>
        <div role='group' aria-label={'Quantidade de ' + line.title + ', edição ' + line.edition} className='flex items-center gap-3'>
          <button
            type='button'
            aria-label='Diminuir quantidade'
            className={stepButton}
            disabled={disabled || line.available === 0 || line.quantity <= 1}
            onClick={() => onChange(Math.min(line.quantity - 1, line.available))}
          >
            <Minus size={14} strokeWidth={2.5} aria-hidden />
          </button>
          <output aria-label='Quantidade no carrinho' className='min-w-3 text-center text-base text-foreground sm:text-[1.0625rem]'>{line.quantity}</output>
          <button
            type='button'
            aria-label='Aumentar quantidade'
            className={stepButton}
            disabled={disabled || line.quantity >= line.available}
            onClick={() => onChange(line.quantity + 1)}
          >
            <Plus size={14} strokeWidth={2.5} aria-hidden />
          </button>
        </div>
        <strong className='hidden text-base text-text-accent sm:block'>
          <span className='sr-only'>Total do item: </span>{line.total} ETH
        </strong>
      </div>
    </article>
  );
}
