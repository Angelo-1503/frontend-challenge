import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import axios from 'axios';
import { ChevronLeft, ShoppingCart } from 'lucide-react';
import { fetchFeaturedNfts } from '../../adapters/catalogApi';
import {
  fetchCartQuote, fetchSession, removeCartItem, updateCartCoupon, updateCartItem,
} from '../../adapters/shoppingApi';
import { CartLineItem } from '../../components/CartLineItem';
import { CartSummary } from '../../components/CartSummary';
import { NftCard } from '../../components/NftCard';
import { Button } from '../../components/ui/Button';
import type { CartSelection, ShoppingError } from '../../models/ShoppingModel';

const cartLayout = 'grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,24rem)] lg:gap-8';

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
      <div aria-hidden className='skeleton h-56 rounded-xl' />
      <div aria-hidden className='skeleton h-64 rounded-xl' />
    </div>
  );
}

function CartContents({ owner }: { owner: string }) {
  const client = useQueryClient();
  const quoteKey = ['cart-quote', owner];
  const quote = useQuery({ queryKey: quoteKey, queryFn: ({ signal }) => fetchCartQuote(signal) });
  const suggestions = useQuery({
    queryKey: ['featured-nfts'],
    queryFn: ({ signal }) => fetchFeaturedNfts(signal),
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
      <div role='alert' className='grid justify-items-start gap-4 rounded-xl border border-border bg-card p-6'>
        <p>Não foi possível consultar o carrinho.</p>
        <Button onClick={() => void quote.refetch()} disabled={quote.isFetching}>Tentar novamente</Button>
      </div>
    );
  }
  if (!quote.data) return null;

  const { items } = quote.data;
  if (!items.length) {
    return (
      <section className='grid justify-items-center gap-4 rounded-xl border border-border bg-card p-8 text-center sm:p-12'>
        <ShoppingCart size={28} aria-hidden className='text-text-accent' />
        <h2 className='text-lg font-bold'>Seu carrinho está vazio</h2>
        <Button asChild><Link to='/'>Explorar NFTs</Link></Button>
      </section>
    );
  }

  const couponError = change.isError && change.variables.action === 'coupon' ? message(change.error) : undefined;
  const recommendations = suggestions.data?.filter(nft => !items.some(item => item.nftId === nft.id)) ?? [];
  return (
    <div className={cartLayout}>
      <section aria-label='Itens no carrinho' aria-busy={change.isPending} className='grid gap-3'>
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
      {recommendations.length > 0 && (
        <section aria-labelledby='cart-recommendations' className='col-span-full hidden border-t border-border pt-8 lg:block'>
          <h2 id='cart-recommendations' className='mb-5 text-lg font-semibold text-text-accent'>Mais NFTs para explorar</h2>
          <div className='grid grid-cols-4 gap-4'>
            {recommendations.map(nft => <NftCard key={nft.id} nft={nft} index={6} />)}
          </div>
        </section>
      )}
    </div>
  );
}

export function Cart() {
  const session = useQuery({ queryKey: ['session'], queryFn: ({ signal }) => fetchSession(signal) });

  return (
    <main className='mx-auto max-w-300 px-5 pb-12 sm:px-8'>
      <header className='relative flex min-h-20 items-center justify-center sm:block sm:pb-6'>
        <Link to='/' aria-label='Continuar explorando' className='absolute left-0 inline-flex size-10 items-center justify-center gap-2 rounded-full bg-card text-sm text-text-accent hover:text-foreground sm:static sm:my-5 sm:w-auto sm:rounded-md sm:bg-transparent'>
          <ChevronLeft size={18} aria-hidden />
          <span className='hidden sm:inline'>Continuar explorando</span>
        </Link>
        <h1 className='px-12 text-center text-base font-bold text-text-primary sm:px-0 sm:text-left sm:text-4xl'>Carrinho de NFTs</h1>
      </header>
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

