import { Link } from '@tanstack/react-router';
import { Minus, Plus, Trash2 } from 'lucide-react';
import type { CartLine } from '../../models/ShoppingModel';
import { NftArtwork } from '../NftArtwork';
import { Button } from '../ui/Button';

interface CartLineItemProps {
  line: CartLine;
  disabled: boolean;
  onChange: (quantity: number) => void;
  onRemove: () => void;
}

export function CartLineItem({ line, disabled, onChange, onRemove }: CartLineItemProps) {
  const unavailable = line.quantity > line.available;

  return (
    <article className='grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 rounded-xl bg-card p-3 sm:gap-4 sm:p-4'>
      <Link to='/nfts/$nftId' params={{ nftId: line.nftId }} aria-label={'Ver ' + line.title} className='size-16 overflow-hidden rounded-lg sm:size-20'>
        <NftArtwork nft={line} decorative />
      </Link>
      <div className='min-w-0 space-y-1'>
        <h2 className='text-xs font-semibold text-text-primary sm:text-sm'>{line.title}</h2>
        <p className='text-xs text-text-secondary'>Edição {line.edition}</p>
        <p className='text-xs font-semibold text-text-accent sm:hidden'>{line.total} ETH</p>
        <p className='hidden text-xs text-text-muted sm:block'>{line.unitPrice} ETH por unidade</p>
        {unavailable && (
          <p className='text-xs text-text-coral'>
            {line.available === 0 ? 'Edição esgotada.' : 'Restam ' + line.available + ' unidades. Ajuste a quantidade.'}
          </p>
        )}
      </div>
      <div className='flex flex-col items-end gap-1 sm:flex-row sm:items-center sm:gap-3'>
        <div role='group' aria-label={'Quantidade de ' + line.title + ', edição ' + line.edition} className='flex items-center gap-1'>
          <Button variant='outline' size='icon' aria-label='Diminuir quantidade' className='size-8 min-h-8 rounded-full sm:size-10' disabled={disabled || line.available === 0 || line.quantity <= 1} onClick={() => onChange(Math.min(line.quantity - 1, line.available))}>
            <Minus size={14} aria-hidden />
          </Button>
          <output aria-label='Quantidade no carrinho' className='min-w-6 text-center text-sm'>{line.quantity}</output>
          <Button variant='outline' size='icon' aria-label='Aumentar quantidade' className='size-8 min-h-8 rounded-full sm:size-10' disabled={disabled || line.quantity >= line.available} onClick={() => onChange(line.quantity + 1)}>
            <Plus size={14} aria-hidden />
          </Button>
        </div>
        <strong className='hidden min-w-24 text-right text-sm text-text-accent sm:block'>{line.total} ETH</strong>
        <Button variant='ghost' size='icon' className='size-8 min-h-8 sm:size-11' aria-label={'Remover ' + line.title + ', edição ' + line.edition} disabled={disabled} onClick={onRemove}>
          <Trash2 size={16} aria-hidden />
        </Button>
      </div>
    </article>
  );
}

