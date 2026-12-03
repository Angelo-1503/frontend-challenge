import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getRouteApi, Link, Navigate, useNavigate, useRouter } from '@tanstack/react-router';
import axios from 'axios';
import { CircleAlert, CircleX, Clock3, HandHeart, X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { fetchOrder } from '../../adapters/checkoutApi';
import { NftArtwork } from '../../components/NftArtwork';
import { Button } from '../../components/ui/Button';
import { useOrderUpdates } from '../../hooks/useOrderUpdates';
import type { Order } from '../../models/CheckoutModel';
import { replaceSession, sessionOptions } from '../../state/session';
import { tokenIdFromTitle } from '../../utils/tokenId';

const route = getRouteApi('/site/orders/$orderId');

const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const explorers = { Ethereum: 'Etherscan', Polygon: 'Polygonscan' } as const;

/** "29 Jul, 2026", como no layout. */
function formatOrderDate(iso: string | undefined) {
  const date = iso ? new Date(iso) : undefined;
  if (!date || Number.isNaN(date.getTime())) return '—';
  return date.getDate() + ' ' + months[date.getMonth()] + ', ' + date.getFullYear();
}

function shortHash(hash: string) {
  return hash.length > 12 ? hash.slice(0, 6) + '…' + hash.slice(-4) : hash;
}

function StatusPanel({ icon, title, message, alert = false, children }: {
  icon: ReactNode;
  title: string;
  message: string;
  alert?: boolean;
  children: ReactNode;
}) {
  return (
    <div role={alert ? 'alert' : undefined} className='grid justify-items-center gap-4 px-6 pt-16 pb-12 text-center sm:px-11'>
      {icon}
      <Dialog.Title asChild><h1 className='text-xl font-bold text-foreground'>{title}</h1></Dialog.Title>
      <p role={alert ? undefined : 'status'} className='text-sm text-text-secondary'>{message}</p>
      <div className='mt-2 flex flex-wrap justify-center gap-3'>{children}</div>
    </div>
  );
}

function Receipt({ order }: { order: Order & { transaction: string } }) {
  const [explorerOpen, setExplorerOpen] = useState(false);
  const explorer = explorers[order.network];
  const { quote } = order;
  const meta: [string, ReactNode][] = [
    ['ID da transação', <>
      <span aria-hidden>{shortHash(order.transaction)}</span>
      <span className='sr-only'>{order.transaction}</span>
    </>],
    ['Data', <time dateTime={order.createdAt}>{formatOrderDate(order.createdAt)}</time>],
    ['Total', quote.total + ' ETH'],
    ['Carteira', order.provider ? order.provider + ' · ' + order.wallet.label : order.wallet.label],
  ];

  return (
    <article>
      <header className='grid justify-items-center gap-4 px-6 pt-14 pb-6 text-center sm:pt-5.5'>
        <HandHeart size={80} strokeWidth={1.25} className='text-primary' aria-hidden />
        <Dialog.Title className='sr-only'>Pedido confirmado</Dialog.Title>
        <p className='text-base leading-4 font-bold text-text-secondary'>Seus NFTs agora estão na sua carteira</p>
      </header>

      <dl className='grid grid-cols-2 gap-y-4 border-y border-primary px-6 py-4 text-text-secondary sm:flex sm:items-center sm:justify-between sm:gap-0 sm:px-9 sm:py-2.75'>
        {meta.map(([label, value], index) => (
          <div key={label} className='flex items-center gap-4.5'>
            {index > 0 && <span aria-hidden className='hidden h-7.5 w-px bg-primary sm:block' />}
            <div className='min-w-0'>
              <dt className={'text-sm leading-4 ' + (index === 0 || index === 3 ? 'font-bold' : '')}>{label}</dt>
              <dd className='text-[.9375rem] leading-5 break-all'>{value}</dd>
            </div>
          </div>
        ))}
      </dl>

      <section aria-labelledby='receipt-details' className='px-6 pt-5 pb-10 sm:px-11 sm:pb-12'>
        <h2 id='receipt-details' className='text-[.9375rem] leading-4 font-bold text-foreground'>Detalhes da transação</h2>
        <table className='mt-3 w-full text-left'>
          <thead>
            <tr className='border-b border-primary/30 text-base leading-4 text-foreground'>
              <th scope='col' className='pb-3 font-bold'>NFTs</th>
              <th scope='col' className='hidden pb-3 font-bold sm:table-cell'>Edições</th>
              <th scope='col' className='pb-3 text-right font-medium'>Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {quote.items.map(item => (
              <tr key={item.nftId + ':' + item.editionId}>
                <td className='pt-3'>
                  <div className='flex items-center gap-3'>
                    <div className='size-17.5 shrink-0 overflow-hidden rounded-lg bg-surface-raised'>
                      <NftArtwork nft={{ title: item.title, image: item.image }} decorative lazy />
                    </div>
                    <div className='grid gap-1.5'>
                      <p className='text-base leading-4 font-bold text-foreground'>{item.title}</p>
                      <p className='text-sm leading-4 text-secondary'>ID do token: {tokenIdFromTitle(item.title)}</p>
                      <p className='text-sm leading-4 text-text-secondary sm:hidden'>{item.edition} (x {item.quantity})</p>
                    </div>
                  </div>
                </td>
                <td className='hidden pt-3 text-sm text-text-secondary sm:table-cell'>
                  <span className='sr-only'>Edição </span>{item.edition} (x {item.quantity})
                </td>
                <td className='pt-3 text-right text-lg leading-4 font-bold whitespace-nowrap text-text-accent'>{item.total} ETH</td>
              </tr>
            ))}
          </tbody>
        </table>

        <dl className='mt-3 ml-auto grid max-w-80.25 gap-3 border-b border-primary/30 pb-3 text-foreground sm:border-0 sm:pb-0'>
          {quote.discount !== '0' && (
            <div className='flex items-center justify-between'>
              <dt className='text-[.9375rem]'>Desconto{quote.coupon ? ' (' + quote.coupon + ')' : ''}</dt>
              <dd className='text-lg leading-4'>-{quote.discount} ETH</dd>
            </div>
          )}
          <div className='flex items-center justify-between'>
            <dt className='text-[.9375rem]'>Taxa de rede</dt><dd className='text-lg leading-4'>{quote.networkFee} ETH</dd>
          </div>
          <div className='flex items-center justify-between'>
            <dt className='text-base font-bold'>Total</dt><dd data-testid='order-total' className='text-lg leading-4 font-bold text-text-accent'>{quote.total} ETH</dd>
          </div>
        </dl>
        <hr aria-hidden className='mt-3 hidden border-primary/30 sm:block' />

        <p className='mt-3 text-center text-sm leading-5.5 text-text-secondary'>
          Transação confirmada na {order.network}. A propriedade foi transferida para sua carteira conectada e registrada na rede.
        </p>
        <div className='mt-8 grid justify-items-center gap-4 sm:mt-5'>
          <Button
            className='h-12 min-h-12 rounded-[5px] px-4 text-base font-bold text-ink'
            aria-expanded={explorerOpen}
            aria-controls='simulated-explorer'
            onClick={() => setExplorerOpen(open => !open)}
          >
            Ver no {explorer}
          </Button>
          {explorerOpen && (
            <section id='simulated-explorer' aria-label={'Explorador simulado (' + explorer + ')'} className='w-full rounded-md border border-border-soft bg-surface-dark p-4 text-left text-xs text-text-secondary'>
              <p className='font-bold text-foreground'>Explorador simulado</p>
              <p className='mt-1'>Nesta demonstração não há transação real na {order.network}. Referência registrada pela simulação:</p>
              <p className='mt-2 font-bold break-all text-text-accent'>{order.transaction}</p>
              <p className='mt-1'>Status: confirmada · Pedido {order.id}</p>
            </section>
          )}
          <nav aria-label='Depois da compra' className='flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm whitespace-nowrap'>
            <Link to='/' className='text-text-accent hover:underline'>Continuar explorando</Link>
            <Link to='/cart' className='text-text-secondary hover:text-foreground hover:underline'>Voltar ao carrinho</Link>
          </nav>
        </div>
      </section>
    </article>
  );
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
      <StatusPanel
        alert
        icon={<CircleAlert size={56} strokeWidth={1.5} className='text-text-coral' aria-hidden />}
        title={missing ? 'Pedido não encontrado' : 'Não foi possível consultar o pedido'}
        message={missing ? 'Este pedido não existe ou pertence a outra conta.' : 'Verifique a conexão e tente novamente.'}
      >
        {missing
          ? <Button asChild variant='outline'><Link to='/'>Voltar ao catálogo</Link></Button>
          : <Button onClick={() => void result.refetch()}>Tentar novamente</Button>}
      </StatusPanel>
    );
  }
  if (!order) return null;

  if (order.status !== 'confirmed' || !order.transaction) {
    const declined = order.status === 'declined';
    return (
      <StatusPanel
        icon={declined
          ? <CircleX size={56} strokeWidth={1.5} className='text-text-coral' aria-hidden />
          : <Clock3 size={56} strokeWidth={1.5} className='text-primary motion-safe:animate-pulse' aria-hidden />}
        title={declined ? 'Pagamento recusado' : 'Pedido em processamento'}
        message={declined ? 'Os itens continuam no seu carrinho.' : 'Aguardando a confirmação da simulação.'}
      >
        <Button asChild variant='outline'><Link to='/cart'>Voltar ao carrinho</Link></Button>
      </StatusPanel>
    );
  }

  return <Receipt order={{ ...order, transaction: order.transaction }} />;
}

function OrderLoading() {
  return (
    <div role='status' className='grid justify-items-center gap-4 px-6 pt-14 pb-12 sm:px-11'>
      <Dialog.Title className='sr-only'>Carregando pedido</Dialog.Title>
      <span className='sr-only'>Carregando pedido…</span>
      <div aria-hidden className='skeleton size-20 rounded-full' />
      <div aria-hidden className='skeleton h-4 w-3/5 rounded-sm' />
      <div aria-hidden className='skeleton mt-4 h-14 w-full rounded-sm' />
      <div aria-hidden className='skeleton h-64 w-full rounded-sm' />
    </div>
  );
}

export function OrderConfirmation() {
  const { orderId } = route.useParams();
  const router = useRouter();
  const navigate = useNavigate();
  const returnTo = router.buildLocation({ to: '/orders/$orderId', params: { orderId } }).href;
  const session = useQuery(sessionOptions);

  return (
    <Dialog.Root open onOpenChange={open => { if (!open) void navigate({ to: '/' }); }}>
      <Dialog.Portal>
        {/* No Figma o recibo aparece sobre um fundo opaco, sem a página de pagamento visível. */}
        <Dialog.Overlay className='fixed inset-0 z-40 bg-background' />
        <Dialog.Content
          aria-describedby={undefined}
          className={
            'fixed inset-0 z-50 overflow-y-auto bg-card focus:outline-none ' +
            'sm:inset-auto sm:top-1/2 sm:left-1/2 sm:max-h-[calc(100svh-2rem)] sm:w-144.5 sm:-translate-x-1/2 sm:-translate-y-1/2'
          }
        >
          <Dialog.Close
            aria-label='Fechar'
            className='absolute top-3 right-3 grid size-10 place-items-center rounded-md text-primary hover:text-primary-light'
          >
            <X size={20} strokeWidth={2.25} aria-hidden />
          </Dialog.Close>
          <main>
            {session.isPending && <OrderLoading />}
            {session.isError && (
              <StatusPanel
                alert
                icon={<CircleAlert size={56} strokeWidth={1.5} className='text-text-coral' aria-hidden />}
                title='Não foi possível consultar a sessão'
                message='Tente novamente em instantes.'
              >
                <Button onClick={() => void session.refetch()}>Tentar novamente</Button>
              </StatusPanel>
            )}
            {session.isSuccess && (session.data
              ? <OrderResult key={session.data.id + ':' + orderId} owner={session.data.id} orderId={orderId} />
              : <Navigate to='/login' search={{ returnTo }} replace />)}
          </main>
          <span aria-hidden className='block h-2.5 bg-primary' />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
