import type { FormEvent, ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import type { CartQuote } from '../../models/ShoppingModel';

interface CartSummaryProps {
  quote: CartQuote;
  disabled: boolean;
  couponError?: string;
  onCouponChange: (coupon: string | null) => void;
}

/** Pílula em degradê usada nos botões do resumo no mobile. */
const mobileGradient = 'max-sm:rounded-full max-sm:bg-linear-to-b max-sm:from-primary-light max-sm:to-primary-dark';

function Row({ label, value, note }: { label: ReactNode; value: ReactNode; note?: string }) {
  return (
    <div className='grid grid-cols-[1fr_auto] items-center gap-x-3'>
      <dt className='text-[.9375rem] leading-5 text-foreground'>{label}</dt>
      <dd className='text-base leading-4 text-foreground sm:text-lg'>{value}</dd>
      {note && <dd className='col-span-full mt-1 text-right text-xs leading-4 text-text-accent'>{note}</dd>}
    </div>
  );
}

export function CartSummary({ quote, disabled, couponError, onCouponChange }: CartSummaryProps) {
  const blocked = quote.items.some(item => item.quantity > item.available);

  function applyCoupon(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get('coupon') ?? '').trim();
    if (value) onCouponChange(value);
  }

  return (
    <aside
      aria-labelledby='summary-title'
      className={
        'grid gap-6 self-start ' +
        // No mobile o resumo é uma folha de largura total com cantos superiores arredondados.
        'max-sm:-mx-7 max-sm:gap-3 max-sm:rounded-t-[28px] max-sm:bg-card max-sm:px-6 max-sm:pt-6 max-sm:pb-9'
      }
    >
      <div className='max-sm:sr-only'>
        <h2 id='summary-title' className='border-b border-primary/30 pb-3 text-lg leading-4 font-bold text-foreground'>Resumo da carteira</h2>
      </div>

      {quote.coupon ? (
        <div className='flex items-center justify-between gap-2 text-sm text-foreground'>
          <span>Cupom <strong className='text-text-accent'>{quote.coupon}</strong> aplicado</span>
          <button type='button' disabled={disabled} onClick={() => onCouponChange(null)} className='min-h-10 px-2 font-bold text-text-accent hover:underline disabled:opacity-50'>
            Remover cupom
          </button>
        </div>
      ) : (
        <form onSubmit={applyCoupon} className='grid gap-2'>
          <label htmlFor='cart-coupon' className='text-sm leading-4 font-bold text-foreground max-sm:sr-only'>Código promocional</label>
          <div className={
            'flex h-10 overflow-hidden rounded-[3px] border border-primary focus-within:ring-1 focus-within:ring-ring ' +
            'max-sm:h-12.5 max-sm:rounded-full max-sm:border-border max-sm:bg-card'
          }>
            <input
              id='cart-coupon'
              name='coupon'
              type='text'
              required
              maxLength={32}
              autoComplete='off'
              placeholder='Digite o código promocional...'
              aria-invalid={couponError ? true : undefined}
              aria-describedby={couponError ? 'cart-coupon-error' : undefined}
              className='min-w-0 flex-1 bg-transparent px-2 text-xs text-foreground placeholder:text-secondary focus:outline-none max-sm:px-4 max-sm:text-[.8125rem]'
            />
            <button
              type='submit'
              disabled={disabled}
              className={'w-25.5 shrink-0 bg-primary text-[.9375rem] font-bold text-ink hover:bg-primary-light disabled:opacity-50 max-sm:w-24.25 max-sm:text-foreground ' + mobileGradient}
            >
              Aplicar
            </button>
          </div>
          {couponError && <p id='cart-coupon-error' role='alert' className='text-xs text-text-coral'>{couponError}</p>}
        </form>
      )}

      <dl className='grid gap-3'>
        <Row label='Subtotal' value={quote.subtotal + ' ETH'} />
        <Row
          label={'Desconto' + (quote.coupon ? ' (' + quote.coupon + ')' : '')}
          value={<span className='text-[.9375rem]'>(-) {quote.discount} ETH</span>}
        />
        <Row label='Taxa de rede' value={quote.networkFee + ' ETH'} note='Taxa estimada' />
        <div className='mt-3 flex items-center justify-between gap-3 font-bold'>
          <dt className='text-base leading-4 text-foreground'>Total</dt>
          <dd data-testid='cart-total' className='text-lg leading-4 text-text-accent'>{quote.total} ETH</dd>
        </div>
      </dl>

      <div className='grid gap-3 max-sm:mt-5'>
        {blocked ? (
          <p role='status' className='text-sm text-text-coral'>Ajuste os itens indisponíveis para continuar.</p>
        ) : (
          <Link
            to='/checkout'
            className={
              'grid h-10 place-items-center rounded-[3px] bg-primary text-[.9375rem] font-bold text-ink hover:bg-primary-light ' +
              'max-sm:h-15 max-sm:text-base ' + mobileGradient
            }
          >
            Conectar e finalizar
          </Link>
        )}
        <Link to='/' className='hidden text-center text-[.9375rem] text-text-accent hover:underline sm:block'>Continuar explorando</Link>
      </div>
    </aside>
  );
}
