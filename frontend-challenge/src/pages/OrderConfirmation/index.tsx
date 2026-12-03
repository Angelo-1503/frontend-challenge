import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getRouteApi, Link, Navigate, useRouter } from '@tanstack/react-router';
import axios from 'axios';
import { CircleCheck } from 'lucide-react';
import { useEffect } from 'react';
import { fetchOrder } from '../../adapters/checkoutApi';
import { fetchSession } from '../../adapters/shoppingApi';
import { CheckoutQuote } from '../../components/CheckoutQuote';
import { Button } from '../../components/ui/Button';
import { useOrderUpdates } from '../../hooks/useOrderUpdates';
import { replaceSession } from '../../state/session';

const route = getRouteApi('/orders/$orderId');

function OrderLoading() {
  return <div role='status' className='skeleton h-80 rounded-xl'><span className='sr-only'>Carregando pedido…</span></div>;
}

function OrderResult({ owner, orderId }: { owner: string; orderId: string }) {
  const client = useQueryClient();
  const result = useQuery({
    queryKey: ['order', owner, orderId],
    queryFn: ({ signal }) => fetchOrder(orderId, signal),
    refetchInterval: query => query.state.data?.status === 'pending' ? 5000 : false,
  });
  const order = result.data;
  useOrderUpdates(owner, order?.status === 'pending' ? orderId : undefined);

  const expired = axios.isAxiosError(result.error) && result.error.response?.status === 401;
  useEffect(() => {
    if (expired) {
      replaceSession(client, null);
    }
  }, [client, expired]);

  if (result.isPending) return <OrderLoading />;
  if (result.isError && !order) {
    const missing = axios.isAxiosError(result.error) && result.error.response?.status === 404;
    return (
      <div role='alert' className='space-y-4 rounded-xl border border-border bg-card p-6'>
        <h1 className='text-xl font-semibold'>{missing ? 'Pedido não encontrado' : 'Não foi possível consultar o pedido'}</h1>
        {missing
          ? <Button asChild variant='outline'><Link to='/'>Voltar ao catálogo</Link></Button>
          : <Button onClick={() => void result.refetch()}>Tentar novamente</Button>}
      </div>
    );
  }
  if (!order) return null;

  if (order.status !== 'confirmed' || !order.transaction) {
    return (
      <section className='space-y-4 rounded-xl border border-border bg-card p-6'>
        <h1 className='text-xl font-semibold'>
          {order.status === 'declined' ? 'Pagamento recusado' : 'Pedido em processamento'}
        </h1>
        <p role='status' className='text-sm text-text-secondary'>
          {order.status === 'declined' ? 'Os itens continuam no seu carrinho.' : 'Aguardando a confirmação da simulação.'}
        </p>
        <Button asChild variant='outline'><Link to='/cart'>Voltar ao carrinho</Link></Button>
      </section>
    );
  }

  return (
    <article className='space-y-5 rounded-2xl border border-border bg-card p-4 sm:p-7'>
      <header className='grid justify-items-center gap-3 px-2 py-3 text-center'>
        <CircleCheck size={40} className='text-primary' aria-hidden />
        <h1 className='text-2xl font-bold text-text-primary'>Pedido confirmado</h1>
        <p className='text-sm text-text-secondary'>Seu pagamento foi confirmado na simulação.</p>
      </header>
      <dl className='grid gap-3 rounded-xl bg-background p-4 text-sm'>
        <div><dt className='text-xs text-text-muted'>Pedido</dt><dd className='mt-1 break-all'>{order.id}</dd></div>
        <div><dt className='text-xs text-text-muted'>Transação simulada</dt><dd className='mt-1 break-all'>{order.transaction}</dd></div>
        <div><dt className='text-xs text-text-muted'>Carteira e rede</dt><dd className='mt-1'>{order.wallet.label} · {order.network}</dd></div>
      </dl>
      <CheckoutQuote quote={order.quote} />
      <div className='grid gap-2'>
        <Button asChild className='rounded-full'><Link to='/'>Voltar ao catálogo</Link></Button>
        <Button asChild variant='ghost'><Link to='/cart'>Voltar ao carrinho</Link></Button>
      </div>
    </article>
  );
}

export function OrderConfirmation() {
  const { orderId } = route.useParams();
  const router = useRouter();
  const returnTo = router.buildLocation({ to: '/orders/$orderId', params: { orderId } }).href;
  const session = useQuery({ queryKey: ['session'], queryFn: ({ signal }) => fetchSession(signal) });

  return (
    <main className='mx-auto max-w-xl px-5 py-8 sm:py-16'>
      {session.isPending && <OrderLoading />}
      {session.isError && (
        <div role='alert' className='space-y-4'>
          <p>Não foi possível consultar a sessão.</p>
          <Button onClick={() => void session.refetch()}>Tentar novamente</Button>
        </div>
      )}
      {session.isSuccess && (session.data
        ? <OrderResult key={session.data.id + ':' + orderId} owner={session.data.id} orderId={orderId} />
        : <Navigate to='/login' search={{ returnTo }} replace />)}
    </main>
  );
}

