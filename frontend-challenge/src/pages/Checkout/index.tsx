import { skipToken, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getRouteApi, Link, Navigate, useRouter } from '@tanstack/react-router';
import axios from 'axios';
import { ChevronLeft, Wallet as WalletIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { connectWallet, disconnectWallet, fetchOrder, fetchWallets, submitOrder } from '../../adapters/checkoutApi';
import { fetchCartQuote, fetchSession } from '../../adapters/shoppingApi';
import { CheckoutQuote } from '../../components/CheckoutQuote';
import { Button } from '../../components/ui/Button';
import { useOrderUpdates } from '../../hooks/useOrderUpdates';
import { networks } from '../../models/CheckoutModel';
import type { CheckoutInput, CheckoutScenario, Network } from '../../models/CheckoutModel';
import type { CollectorSession, ShoppingError } from '../../models/ShoppingModel';
import { replaceSession } from '../../state/session';

const checkout = getRouteApi('/checkout');
const fieldClass = 'min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm';
const layout = 'grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,24rem)]';

type Attempt = { key: string; input: CheckoutInput; scenario?: CheckoutScenario; id?: string };
type Draft = Pick<CheckoutInput, 'name' | 'email' | 'walletId' | 'network'>;

function requestMessage(error: unknown, fallback: string) {
  return axios.isAxiosError<ShoppingError>(error) ? error.response?.data?.message ?? fallback : fallback;
}

function requestStatus(error: unknown) {
  return axios.isAxiosError(error) ? error.response?.status : undefined;
}

function restoreCheckoutState<T>(key: string): T | null {
  try { return JSON.parse(sessionStorage.getItem(key) ?? 'null') as T | null; }
  catch { return null; }
}

function Payment({ session, scenario }: { session: CollectorSession; scenario?: CheckoutScenario }) {
  const client = useQueryClient();
  const navigate = checkout.useNavigate();
  const quoteKey = ['cart-quote', session.id];
  const attemptKey = 'kurio:checkout:' + session.id;
  const draftKey = 'kurio:checkout-draft:' + session.id;
  const [attempt, setAttempt] = useState(() => restoreCheckoutState<Attempt>(attemptKey));
  const [draft] = useState(() => restoreCheckoutState<Draft>(draftKey));
  const [review, setReview] = useState<CheckoutInput | null>(null);
  const [name, setName] = useState(draft?.name ?? '');
  const [email, setEmail] = useState(draft?.email ?? session.email);
  const [walletId, setWalletId] = useState(draft?.walletId ?? 'primary');
  const [network, setNetwork] = useState<Network>(draft?.network ?? 'Ethereum');
  const [connected, setConnected] = useState(false);
  const [outdated, setOutdated] = useState(false);
  const sending = useRef(false);
  const orderId = attempt?.id;

  const quote = useQuery({
    queryKey: quoteKey, queryFn: ({ signal }) => fetchCartQuote(signal), enabled: !attempt,
  });
  const wallets = useQuery({
    queryKey: ['wallets', session.id], queryFn: ({ signal }) => fetchWallets(signal), enabled: !attempt,
  });
  const order = useQuery({
    queryKey: ['order', session.id, orderId],
    queryFn: orderId ? ({ signal }) => fetchOrder(orderId, signal) : skipToken,
    refetchInterval: query => query.state.data?.status === 'pending' ? 5000 : false,
  });
  const orderStatus = order.data?.status;
  useOrderUpdates(session.id, orderStatus === 'pending' ? orderId : undefined);

  function persist(next: Attempt | null) {
    if (next) sessionStorage.setItem(attemptKey, JSON.stringify(next));
    else sessionStorage.removeItem(attemptKey);
    setAttempt(next);
  }

  useEffect(() => {
    sessionStorage.setItem(draftKey, JSON.stringify({ name, email, walletId, network }));
  }, [draftKey, name, email, walletId, network]);

  useEffect(() => {
    if (orderStatus === 'confirmed' && orderId) {
      void client.invalidateQueries({ queryKey: ['cart', session.id] });
      void client.invalidateQueries({ queryKey: quoteKeyFor(session.id) });
      sessionStorage.removeItem(attemptKey);
      sessionStorage.removeItem(draftKey);
      void navigate({ to: '/orders/$orderId', params: { orderId }, replace: true });
    }
  }, [orderStatus, orderId, client, session.id, attemptKey, draftKey, navigate]);

  function recoverSession(error: unknown) {
    if (requestStatus(error) === 401) {
      replaceSession(client, null);
    }
  }

  useEffect(() => {
    if ([order.error, wallets.error].some(error => requestStatus(error) === 401)) {
      replaceSession(client, null);
    }
  }, [client, order.error, wallets.error]);

  const connection = useMutation({
    mutationFn: (action: 'connect' | 'disconnect') => action === 'connect'
      ? connectWallet(walletId, network, scenario) : disconnectWallet(walletId),
    onSuccess: (_result, action) => setConnected(action === 'connect'),
    onError: recoverSession,
  });

  const purchase = useMutation({
    mutationFn: (current: Attempt) => submitOrder(current.input, current.key, current.scenario),
    onSuccess: (result, current) => {
      client.setQueryData(['order', session.id, result.id], result);
      persist({ ...current, id: result.id });
    },
    onError: error => {
      const status = requestStatus(error);
      if (status === 401) {
        recoverSession(error);
      } else if (status && status < 500) {
        persist(null);
        setReview(null);
        setOutdated(true);
        void client.invalidateQueries({ queryKey: quoteKey });
      }
    },
    onSettled: () => { sending.current = false; },
  });

  function send(current: Attempt) {
    if (sending.current) return;
    sending.current = true;
    persist(current);
    purchase.mutate(current);
  }

  function handleReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const currentQuote = quote.data;
    if (!connected || !currentQuote || !currentQuote.items.length) return;
    purchase.reset();
    setOutdated(false);
    setReview({ name: name.trim(), email: email.trim(), walletId, network, quote: currentQuote });
  }

  function updateWallet(nextWallet: string, nextNetwork: Network) {
    setConnected(false);
    connection.reset();
    setWalletId(nextWallet);
    setNetwork(nextNetwork);
  }

  function restart() {
    purchase.reset();
    setReview(null);
    setOutdated(false);
    setConnected(false);
    persist(null);
  }

  if (attempt) {
    if (order.data) {
      const current = order.data;
      if (current.status === 'confirmed') return null;
      return (
        <div className={layout}>
          <section className='space-y-4 rounded-xl border border-border bg-card p-5'>
            <h2 className='text-xl font-bold' role='status'>
              {current.status === 'declined' ? 'Pagamento recusado' : 'Pedido em processamento'}
            </h2>
            <p className='text-sm text-text-secondary'>Pedido {current.id}</p>
            <p className='text-sm text-text-secondary'>Rede {current.network} · Carteira {current.wallet.label}</p>
            {current.status === 'pending' && (
              <p className='text-sm text-text-secondary'>
                {order.isRefetchError ? 'A conexão caiu. O pedido continua em processamento e será consultado novamente.' : 'Aguardando a confirmação da simulação.'}
              </p>
            )}
            {current.status === 'declined' && (
              <>
                <p className='text-sm text-text-secondary'>Seus NFTs continuam no carrinho.</p>
                <Button onClick={restart}>Revisar pagamento</Button>
              </>
            )}
          </section>
          <CheckoutQuote quote={current.quote} />
        </div>
      );
    }

    return (
      <section className='max-w-xl space-y-4 rounded-xl border border-border bg-card p-5'>
        <h2 className='text-lg font-bold'>{attempt.id ? 'Consultando pedido' : 'Enviando pedido'}</h2>
        <p role='status' className='text-sm text-text-secondary'>
          {attempt.id ? 'Consultando a situação do pagamento.' : purchase.isPending
            ? 'Aguardando a resposta da simulação.' : 'Recupere a tentativa para consultar o resultado.'}
        </p>
        {(purchase.isError || order.isError) && (
          <p role='alert' className='text-sm text-text-coral'>
            {requestMessage(purchase.error ?? order.error, 'Não foi possível consultar o pedido.')}
          </p>
        )}
        {!purchase.isPending && (!attempt.id || order.isError) && (
          <Button onClick={() => attempt.id ? void order.refetch() : send(attempt)}>Recuperar pedido</Button>
        )}
      </section>
    );
  }

  if (quote.isPending || wallets.isPending) {
    return <div role='status' className='skeleton h-72 rounded-xl'><span className='sr-only'>Carregando pagamento…</span></div>;
  }
  if (quote.isError || wallets.isError) {
    return (
      <div role='alert' className='space-y-3'>
        <p>Não foi possível carregar o pagamento.</p>
        <Button onClick={() => { void quote.refetch(); void wallets.refetch(); }}>Tentar novamente</Button>
      </div>
    );
  }
  if (!quote.data.items.length) return <p className='text-sm text-text-secondary'>Seu carrinho está vazio.</p>;

  const selectedWallet = wallets.data.find(wallet => wallet.id === walletId);
  const unavailable = quote.data.items.some(item => item.quantity > item.available);
  const changed = review !== null && JSON.stringify(review.quote) !== JSON.stringify(quote.data);
  const notice = outdated || changed;

  return (
    <div className={layout}>
      <div className='space-y-5'>
        {notice && <p role='alert' className='text-sm text-text-coral'>{requestMessage(purchase.error, 'A cotação mudou. Revise os valores antes de confirmar.')}</p>}
        {unavailable && <p role='alert' className='text-sm text-text-coral'>Revise a disponibilidade dos itens no carrinho antes de continuar.</p>}
        {review ? (
          <section className='space-y-4 rounded-xl border border-border bg-card p-5'>
            <h2 className='text-lg font-bold'>Revisar pagamento</h2>
            <p className='text-sm text-text-secondary'>{review.name} · {review.email}</p>
            <p className='text-sm text-text-secondary'>{selectedWallet?.label} · {review.network}</p>
            <div className='flex flex-wrap gap-3'>
              <Button variant='outline' onClick={() => { setReview(null); setOutdated(false); purchase.reset(); }}>Voltar e revisar</Button>
              <Button
                disabled={changed || unavailable || quote.isFetching || purchase.isPending}
                onClick={() => send({ key: crypto.randomUUID(), input: review, scenario })}
              >Confirmar pagamento</Button>
            </div>
          </section>
        ) : (
          <form className='space-y-5' onSubmit={handleReview}>
            <section className='space-y-4 rounded-xl border border-border bg-card p-5'>
              <h2 className='text-lg font-bold'>Carteira e rede</h2>
              <fieldset className='grid gap-3' disabled={connection.isPending}>
                <legend className='mb-2 text-sm text-text-secondary'>Carteiras cadastradas</legend>
                {wallets.data.map(wallet => (
                  <label key={wallet.id} className='flex items-center gap-3 rounded-lg border border-border-soft bg-background p-3 text-sm'>
                    <input type='radio' name='wallet' checked={wallet.id === walletId} onChange={() => updateWallet(wallet.id, wallet.network)} className='accent-primary' />
                    <span>
                      <strong>{wallet.label}</strong>
                      <span className='mt-1 block text-xs text-text-secondary'>{wallet.address} · {wallet.network}</span>
                    </span>
                  </label>
                ))}
              </fieldset>
              <div className='grid gap-2'>
                <label htmlFor='checkout-network' className='text-sm'>Rede do pagamento</label>
                <select id='checkout-network' className={fieldClass} disabled={connection.isPending} value={network} onChange={event => updateWallet(walletId, event.target.value as Network)}>
                  {networks.map(option => <option key={option}>{option}</option>)}
                </select>
              </div>
              <Button variant='outline' disabled={!selectedWallet || connection.isPending} onClick={() => connection.mutate(connected ? 'disconnect' : 'connect')}>
                <WalletIcon size={16} aria-hidden />
                {connection.isPending ? 'Aguarde…' : connected ? 'Desconectar carteira' : 'Conectar carteira'}
              </Button>
              {connected && <p role='status' className='text-sm text-text-accent'>Carteira conectada.</p>}
              {connection.isError && <p role='alert' className='text-sm text-text-coral'>{requestMessage(connection.error, 'Falha na conexão da carteira.')}</p>}
            </section>
            <section className='space-y-4 rounded-xl border border-border bg-card p-5'>
              <h2 className='text-lg font-bold'>Dados do comprador</h2>
              <div className='grid gap-2'>
                <label htmlFor='checkout-name' className='text-sm'>Nome completo</label>
                <input id='checkout-name' className={fieldClass} value={name} onChange={event => setName(event.target.value)} autoComplete='name' required minLength={2} maxLength={100} />
              </div>
              <div className='grid gap-2'>
                <label htmlFor='checkout-email' className='text-sm'>E-mail para o pedido</label>
                <input id='checkout-email' className={fieldClass} value={email} onChange={event => setEmail(event.target.value)} type='email' autoComplete='email' required maxLength={254} />
              </div>
            </section>
            <Button type='submit' disabled={!connected || unavailable || connection.isPending} className='w-full rounded-full'>Revisar pagamento</Button>
          </form>
        )}
      </div>
      <CheckoutQuote quote={quote.data} />
    </div>
  );
}

function quoteKeyFor(owner: string) {
  return ['cart-quote', owner];
}

export function Checkout() {
  const { scenario } = checkout.useSearch();
  const router = useRouter();
  const returnTo = router.buildLocation({ to: '/checkout', search: { scenario } }).href;
  const session = useQuery({ queryKey: ['session'], queryFn: ({ signal }) => fetchSession(signal) });

  return (
    <main className='mx-auto max-w-300 px-5 pb-12 sm:px-8'>
      <header className='py-6 sm:py-8'>
        <Link to='/cart' className='mb-4 inline-flex min-h-10 items-center gap-2 rounded-md text-sm text-text-accent'>
          <ChevronLeft size={18} aria-hidden /> Voltar ao carrinho
        </Link>
        <h1 className='text-2xl font-bold sm:text-4xl'>Pagamento</h1>
      </header>
      {session.isPending && <div role='status' className='skeleton h-48 rounded-xl'><span className='sr-only'>Carregando sessão…</span></div>}
      {session.isError && <div role='alert' className='space-y-3'><p>Não foi possível carregar a sessão.</p><Button onClick={() => void session.refetch()}>Tentar novamente</Button></div>}
      {session.isSuccess && (session.data
        ? <Payment key={session.data.id} session={session.data} scenario={scenario} />
        : <Navigate to='/login' search={{ returnTo }} replace />)}
    </main>
  );
}

