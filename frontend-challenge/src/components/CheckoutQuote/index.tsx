import type { CartQuote } from '../../models/ShoppingModel';
import { NftArtwork } from '../NftArtwork';

export function CheckoutQuote({ quote }: { quote: CartQuote }) {
  return (
    <section aria-label='Resumo do pagamento' className='space-y-4 rounded-xl border border-border bg-card p-5'>
      <h2 className='text-lg font-bold'>Resumo do pedido</h2>
      <ul className='grid gap-3'>
        {quote.items.map(item => (
          <li key={JSON.stringify([item.nftId, item.editionId])} className='grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-b border-border pb-3 text-xs'>
            <div className='size-10 overflow-hidden rounded-md'><NftArtwork nft={item} decorative /></div>
            <div><p>{item.title}</p><p className='mt-1 text-text-muted'>Edição {item.edition} · {item.quantity} un.</p></div>
            <span className='text-right text-text-accent'>{item.total} ETH</span>
          </li>
        ))}
      </ul>
      <dl className='grid gap-2 text-sm'>
        <div className='flex justify-between gap-3'><dt className='text-text-secondary'>Subtotal</dt><dd>{quote.subtotal} ETH</dd></div>
        {quote.coupon && <div className='flex justify-between gap-3'><dt className='text-text-secondary'>Desconto ({quote.coupon})</dt><dd>−{quote.discount} ETH</dd></div>}
        <div className='flex justify-between gap-3'><dt className='text-text-secondary'>Taxa de rede</dt><dd>{quote.networkFee} ETH</dd></div>
        <div className='flex justify-between gap-3 border-t border-border pt-3 font-bold text-text-accent'><dt>Total</dt><dd>{quote.total} ETH</dd></div>
      </dl>
    </section>
  );
}

