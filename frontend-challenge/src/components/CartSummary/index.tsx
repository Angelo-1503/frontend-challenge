import type { FormEvent } from 'react';
import { Link } from '@tanstack/react-router';
import type { CartQuote } from '../../models/ShoppingModel';
import { Button } from '../ui/Button';

interface CartSummaryProps {
  quote: CartQuote;
  disabled: boolean;
  couponError?: string;
  onCouponChange: (coupon: string | null) => void;
}

export function CartSummary({ quote, disabled, couponError, onCouponChange }: CartSummaryProps) {
  function applyCoupon(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get('coupon') ?? '').trim();
    if (value) onCouponChange(value);
  }

  return (
    <aside aria-labelledby='summary-title' className='self-start space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6'>
      <h2 id='summary-title' className='text-lg font-bold'>Resumo da carteira</h2>
      {quote.coupon ? (
        <div className='flex items-center justify-between gap-2 text-sm'>
          <span>Cupom <strong className='text-text-accent'>{quote.coupon}</strong></span>
          <Button variant='ghost' disabled={disabled} onClick={() => onCouponChange(null)}>Remover cupom</Button>
        </div>
      ) : (
        <form onSubmit={applyCoupon} className='space-y-2'>
          <label htmlFor='cart-coupon' className='text-xs text-text-secondary'>Cupom de desconto</label>
          <div className='flex gap-2'>
            <input
              id='cart-coupon'
              name='coupon'
              type='text'
              required
              maxLength={32}
              autoComplete='off'
              placeholder='Código do cupom'
              aria-invalid={couponError ? true : undefined}
              aria-describedby={couponError ? 'cart-coupon-error' : undefined}
              className='min-h-11 min-w-0 flex-1 rounded-md border border-input bg-background px-3 text-xs text-foreground placeholder:text-text-muted'
            />
            <Button variant='outline' type='submit' disabled={disabled}>Aplicar</Button>
          </div>
          {couponError && <p id='cart-coupon-error' role='alert' className='text-xs text-text-coral'>{couponError}</p>}
        </form>
      )}
      <dl className='grid gap-3 border-t border-border pt-4 text-sm'>
        <div className='flex justify-between gap-3'><dt className='text-text-secondary'>Subtotal</dt><dd>{quote.subtotal} ETH</dd></div>
        <div className='flex justify-between gap-3'><dt className='text-text-secondary'>Desconto</dt><dd>{quote.discount === '0' ? '' : '−'}{quote.discount} ETH</dd></div>
        <div className='flex justify-between gap-3'><dt className='text-text-secondary'>Taxa de rede</dt><dd>{quote.networkFee} ETH</dd></div>
        <div className='flex justify-between gap-3 border-t border-border pt-4 font-bold text-text-accent'><dt>Total</dt><dd data-testid='cart-total'>{quote.total} ETH</dd></div>
      </dl>
      {quote.items.some(item => item.quantity > item.available) ? (
        <p className='text-xs text-text-coral'>Ajuste os itens indisponíveis para continuar.</p>
      ) : (
        <Button asChild className='w-full rounded-full'><Link to='/checkout'>Conectar e finalizar</Link></Button>
      )}
    </aside>
  );
}

