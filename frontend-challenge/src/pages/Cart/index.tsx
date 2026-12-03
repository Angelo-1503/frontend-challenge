import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import axios from 'axios';
import { ShoppingCart } from 'lucide-react';
import { fetchCatalog } from '../../adapters/catalogApi';
import {
  fetchCartQuote, removeCartItem, updateCartCoupon, updateCartItem,
} from '../../adapters/shoppingApi';
import { sessionOptions } from '../../state/session';
import { CartLineItem, cartColumns } from '../../components/CartLineItem';
import { CartSummary } from '../../components/CartSummary';
import { PageHeader } from '../../components/PageHeader';
import { Button } from '../../components/ui/Button';
import type { CartSelection, ShoppingError } from '../../models/ShoppingModel';
import { RelatedNfts } from '../../components/RelatedNfts';

// Proporções do Figma: tabela de 782px, 86px de respiro e resumo de 332px.
const cartLayout = 'grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20.75rem] lg:gap-x-21.5';

type CartChange =
  | { action: 'quantity'; item: CartSelection }
  | { action: 'remove'; item: Pick<CartSelection, 'nftId' | 'editionId'> }
  | { action: 'coupon'; coupon: string | null };

function saveChange(change: CartChange) {
  switch (change.action) {
    case 'quantity': return updateCartItem(change.item);
    case 'remove': return removeCartItem(change.item);
    case 'coupon': return updateCartCoupon(change.coupon);
  }
}

function message(error: unknown) {
  return axios.isAxiosError<ShoppingError>(error)
    ? error.response?.data?.message ?? 'Não foi possível atualizar o carrinho.'
    : 'Não foi possível atualizar o carrinho.';
}

function CartSkeleton() {
  return (
    <div role='status' className={cartLayout}>
      <span className='sr-only'>Carregando carrinho…</span>
      <div aria-hidden className='grid gap-3'>
        {[0, 1, 2].map(index => <div key={index} className='skeleton h-25 rounded-[14px] sm:h-17.5 sm:rounded-none' />)}
      </div>
      <div aria-hidden className='skeleton h-80 rounded-t-[28px] sm:rounded-none' />
    </div>
  );
}

function CartContents({ owner }: { owner: string }) {
  const client = useQueryClient();
  const quoteKey = ['cart-quote', owner];
  const quote = useQuery({ queryKey: quoteKey, queryFn: ({ signal }) => fetchCartQuote(signal) });
  const suggestions = useQuery({
    queryKey: ['catalog', { sort: 'popular' }],
    queryFn: ({ signal }) => fetchCatalog({ sort: 'popular' }, signal),
    enabled: Boolean(quote.data?.items.length),
  });
  const change = useMutation({
    mutationFn: saveChange,
    onMutate: () => client.cancelQueries({ queryKey: quoteKey }),
    onSuccess: result => {
      client.setQueryData(quoteKey, result);
      client.setQueryData(['cart', owner], result.items.map(({ nftId, editionId, quantity }) => ({ nftId, editionId, quantity })));
    },
    onSettled: () => client.invalidateQueries({ queryKey: quoteKey }),
  });

  if (quote.isPending) return <CartSkeleton />;
  if (quote.isError && !quote.data) {
    return (
      <div role='alert' className='grid justify-items-start gap-4 rounded-md border border-border bg-card p-6'>
        <p>Não foi possível consultar o carrinho.</p>
        <Button onClick={() => void quote.refetch()} disabled={quote.isFetching}>Tentar novamente</Button>
      </div>
    );
  }
  if (!quote.data) return null;

  const { items } = quote.data;
  if (!items.length) {
    return (
      <section className='grid justify-items-center gap-4 rounded-md border border-border bg-card p-8 text-center sm:p-12'>
        <ShoppingCart size={28} aria-hidden className='text-text-accent' />
        <h2 className='text-lg font-bold'>Seu carrinho está vazio</h2>
        <Button asChild><Link to='/'>Explorar NFTs</Link></Button>
      </section>
    );
  }

  const couponError = change.isError && change.variables.action === 'coupon' ? message(change.error) : undefined;
  const recommendations = suggestions.data?.items.filter(nft => !items.some(item => item.nftId === nft.id)) ?? [];
  return (
    <div className={cartLayout}>
      <section aria-label='Itens no carrinho' aria-busy={change.isPending} className='grid gap-5 sm:gap-3'>
        <div aria-hidden className={'hidden border-b border-primary/30 pr-6 pb-3 text-base leading-4 text-foreground sm:grid ' + cartColumns}>
          <span className='font-bold'>NFTs</span>
          <span className='font-medium'>Preço</span>
          <span className='font-bold'>Edições</span>
          <span className='font-medium'>Total</span>
        </div>
        {items.map(line => (
          <CartLineItem
            key={JSON.stringify([line.nftId, line.editionId])}
            line={line}
            disabled={change.isPending}
            onChange={quantity => change.mutate({ action: 'quantity', item: { nftId: line.nftId, editionId: line.editionId, quantity } })}
            onRemove={() => change.mutate({ action: 'remove', item: { nftId: line.nftId, editionId: line.editionId } })}
          />
        ))}
        {change.isError && !couponError && <p role='alert' className='p-4 text-sm text-text-coral'>{message(change.error)}</p>}
      </section>
      <CartSummary quote={quote.data} disabled={change.isPending} couponError={couponError} onCouponChange={coupon => change.mutate({ action: 'coupon', coupon })} />
      <div role='status' className='col-span-full text-sm text-text-secondary'>
        {quote.isError ? 'A cotação não pôde ser atualizada. Tente novamente ao recuperar a conexão.' :
          items.some(item => item.marketVersion > 0) ? 'Preço ou estoque atualizado. Confira a cotação do carrinho.' : ''}
      </div>
      {recommendations.length > 0 && <div className='col-span-full mt-24'><RelatedNfts items={recommendations} title='Colecionadores também viram' hideOnMobile /></div>}
    </div>
  );
}

export function Cart() {
  const session = useQuery(sessionOptions);

  return (
    <main className='mx-auto max-w-[1264px] px-7 pb-12 sm:px-8 sm:pt-8'>
      <PageHeader current='Carrinho' title='Carrinho de NFTs' back={{ to: '/', label: 'Continuar explorando' }} />
      {session.isPending && <CartSkeleton />}
      {session.isError && (
        <div role='alert' className='grid justify-items-start gap-4 rounded-xl border border-border bg-card p-6'>
          <p>Não foi possível consultar a sessão.</p>
          <Button onClick={() => void session.refetch()} disabled={session.isFetching}>Tentar novamente</Button>
        </div>
      )}
      {session.isSuccess && <CartContents key={session.data?.id ?? 'guest'} owner={session.data?.id ?? 'guest'} />}
    </main>
  );
}

