import { skipToken, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getRouteApi, Link, Navigate, useRouter } from '@tanstack/react-router';
import { errorMessage, errorStatus } from '../../adapters/http';
import { ChevronDown, Wallet as WalletIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { connectWallet, disconnectWallet, fetchOrder, submitOrder } from '../../adapters/checkoutApi';
import { CheckoutQuote } from '../../components/CheckoutQuote';
import { PageHeader } from '../../components/PageHeader';
import { Button } from '../../components/ui/Button';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useOrderUpdates } from '../../hooks/useOrderUpdates';
import { walletProviders } from '../../models/CheckoutModel';
import type { CheckoutInput, CheckoutScenario, CollectorDetails, Network, WalletProvider } from '../../models/CheckoutModel';
import type { CollectorSession } from '../../models/ShoppingModel';
import { cartOptions, cartQuoteOptions, walletsOptions } from '../../state/queries';
import { replaceSession, sessionOptions } from '../../state/session';
import { suggestedUsername, validateCheckout } from '../../utils/checkoutValidation';
import type { CheckoutErrors } from '../../utils/checkoutValidation';
import { CollectorForm } from './CollectorForm';
import { fieldIds, fieldOrder } from './checkoutFields';
import { OrderLines, ProviderOptions, QuoteTotals, WalletCards } from './PaymentAside';

const checkout = getRouteApi('/site/checkout');
const layout = 'grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,24rem)]';
/** Proporções do Figma: formulário de 763px, 32px de respiro e coluna de 405px. */
const paymentLayout = 'grid items-start gap-8 lg:grid-cols-[minmax(0,763fr)_minmax(0,405fr)]';

type Attempt = { key: string; input: CheckoutInput; scenario?: CheckoutScenario; id?: string };
type Draft = Pick<CheckoutInput, 'name' | 'email'> &
  Partial<Pick<CheckoutInput, 'walletId' | 'network' | 'provider'>> & { collector?: Partial<CollectorDetails> };

function initialCollector(session: CollectorSession, draft: Draft | null): CollectorDetails {
  return {
    username: suggestedUsername(session.email), profileName: session.name,
    secondaryWallet: '', referralCode: '', ensName: '', note: '',
    ...draft?.collector,
  };
}

function restoreCheckoutState<T>(key: string): T | null {
  try { return JSON.parse(sessionStorage.getItem(key) ?? 'null') as T | null; }
  catch { return null; }
}

function Payment({ session, scenario }: { session: CollectorSession; scenario?: CheckoutScenario }) {
  const client = useQueryClient();
  const navigate = checkout.useNavigate();
  const router = useRouter();
  const { queryKey: quoteKey } = cartQuoteOptions(session.id);
  const attemptKey = 'kurio:checkout:' + session.id;
  const draftKey = 'kurio:checkout-draft:' + session.id;
  const [attempt, setAttempt] = useState(() => restoreCheckoutState<Attempt>(attemptKey));
  const [draft] = useState(() => restoreCheckoutState<Draft>(draftKey));
  const [review, setReview] = useState<CheckoutInput | null>(null);
  const [name, setName] = useState(draft?.name ?? session.name);
  const [email, setEmail] = useState(draft?.email ?? session.email);
  const [walletChoice, setWalletId] = useState(draft?.walletId);
  const [networkChoice, setNetwork] = useState<Network | undefined>(draft?.network);
  const [providerChoice, setProvider] = useState<WalletProvider | undefined>(
    walletProviders.find(option => option === draft?.provider),
  );
  const [collector, setCollector] = useState(() => initialCollector(session, draft));
  const [errors, setErrors] = useState<CheckoutErrors>({});
  // Abaixo de 640px o layout mobile mostra só a linha "Total:" acima do botão.
  const mobile = useMediaQuery('(max-width: 639.98px)');
  const [connected, setConnected] = useState(false);
  const [outdated, setOutdated] = useState(false);
  const sending = useRef(false);
  const orderId = attempt?.id;

  const quote = useQuery({
    ...cartQuoteOptions(session.id), enabled: !attempt,
  });
  const wallets = useQuery({
    ...walletsOptions(session.id), enabled: !attempt,
  });
  const selectedWallet = wallets.data?.find(wallet => wallet.id === walletChoice) ?? wallets.data?.[0];
  const walletId = selectedWallet?.id ?? '';
  const network = networkChoice ?? selectedWallet?.network ?? 'Ethereum';
  // O "Tipo de carteira" cadastrado é o aplicativo padrão; o colecionador pode trocar no pagamento.
  const provider = providerChoice ?? selectedWallet?.provider ?? 'MetaMask';
  const order = useQuery({
    queryKey: ['order', session.id, orderId],
    queryFn: orderId ? ({ signal }) => fetchOrder(orderId, signal) : skipToken,
    refetchInterval: query => query.state.data?.status === 'pending' ? 5000 : false,
  });
  const orderStatus = order.data?.status;
  const realtimeInterrupted = useOrderUpdates(session.id, orderStatus === 'pending' ? orderId : undefined);

  function persist(next: Attempt | null) {
    if (next) sessionStorage.setItem(attemptKey, JSON.stringify(next));
    else sessionStorage.removeItem(attemptKey);
    setAttempt(next);
  }

  useEffect(() => {
    const next: Draft = { name, email, walletId: walletChoice, network: networkChoice, provider: providerChoice, collector };
    sessionStorage.setItem(draftKey, JSON.stringify(next));
  }, [draftKey, name, email, walletChoice, networkChoice, providerChoice, collector]);

  useEffect(() => {
    if (orderStatus === 'confirmed' && orderId) {
      void client.invalidateQueries(cartOptions(session.id));
      void client.invalidateQueries(cartQuoteOptions(session.id));
      sessionStorage.removeItem(attemptKey);
      sessionStorage.removeItem(draftKey);
      void navigate({ to: '/orders/$orderId', params: { orderId }, replace: true });
    }
  }, [orderStatus, orderId, client, session.id, attemptKey, draftKey, navigate]);

  function recoverSession(error: unknown) {
    if (errorStatus(error) === 401) {
      replaceSession(client, null);
    }
  }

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
      const status = errorStatus(error);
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
    const details = {
      name: name.trim(), email: email.trim(), walletId, network, provider,
      collector: {
        username: collector.username.trim(), profileName: collector.profileName.trim(),
        secondaryWallet: collector.secondaryWallet.trim(), referralCode: collector.referralCode.trim().toUpperCase(),
        ensName: collector.ensName.trim().toLowerCase(), note: collector.note.trim(),
      },
    };
    const found = validateCheckout(details);
    setErrors(found);
    const first = fieldOrder.find(field => found[field]);
    if (first) {
      document.getElementById(fieldIds[first])?.focus();
      return;
    }
    purchase.reset();
    setOutdated(false);
    setReview({ ...details, quote: currentQuote });
  }

  function updateCollector(patch: Partial<CollectorDetails>) {
    setCollector(previous => ({ ...previous, ...patch }));
    setErrors(previous => {
      const next = { ...previous };
      for (const field of Object.keys(patch) as (keyof CollectorDetails)[]) delete next[field];
      return next;
    });
  }

  function updateProvider(next: WalletProvider) {
    setConnected(false);
    connection.reset();
    setProvider(next);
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
                {realtimeInterrupted || order.isRefetchError ? 'Conexão interrompida. O pedido continua em processamento.' : 'Aguardando a confirmação da simulação.'}
              </p>
            )}
            {current.status === 'declined' && (
              <>
                <p className='text-sm text-text-secondary'>Seus NFTs continuam no carrinho.</p>
                <div className='flex flex-wrap gap-3'>
                  <Button onClick={restart}>Revisar pagamento</Button>
                  <Button asChild variant='outline'><Link to='/cart'>Voltar ao carrinho</Link></Button>
                </div>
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
            {errorMessage(purchase.error ?? order.error, 'Não foi possível consultar o pedido.')}
          </p>
        )}
        {!purchase.isPending && (!attempt.id || order.isError) && (
          <Button onClick={() => attempt.id ? void order.refetch() : send(attempt)}>Recuperar pedido</Button>
        )}
      </section>
    );
  }

  if (quote.isPending || wallets.isPending) {
    return (
      <div role='status' className={paymentLayout}>
        <span className='sr-only'>Carregando pagamento…</span>
        <div aria-hidden className='skeleton h-120 rounded-md' />
        <div aria-hidden className='skeleton h-120 rounded-md' />
      </div>
    );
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

  const unavailable = quote.data.items.some(item => item.quantity > item.available);
  const changed = review !== null && JSON.stringify(review.quote) !== JSON.stringify(quote.data);
  const notice = outdated || changed;
  const manageWallets = {
    to: '/wallets',
    search: { returnTo: router.buildLocation({ to: '/checkout', search: { scenario } }).href },
  } as const;
  const locked = connection.isPending || review !== null;

  return (
    <div className={paymentLayout + ' lg:grid-rows-[auto_1fr]'}>
      <div className='grid gap-5 lg:row-span-2'>
        {notice && <p role='alert' className='text-sm text-text-coral'>{errorMessage(purchase.error, 'A cotação mudou. Revise os valores antes de confirmar.')}</p>}
        {unavailable && <p role='alert' className='text-sm text-text-coral'>Revise a disponibilidade dos itens no carrinho antes de continuar.</p>}
        {review ? (
          <section aria-labelledby='review-title' className='grid gap-5 rounded-md border border-border bg-card p-5 sm:p-6'>
            <h2 id='review-title' className='text-lg font-bold text-foreground'>Revisar pagamento</h2>
            <dl className='grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2'>
              {([
                ['Nome de exibição', review.name],
                ['E-mail', review.email],
                ['Nome de usuário', review.collector.username],
                ['Nome do perfil', review.collector.profileName],
                ['Carteira', (selectedWallet?.label ?? '') + ' · ' + (selectedWallet?.address ?? '')],
                ['Aplicativo e rede', review.provider + ' · ' + review.network],
                ['ENS ou carteira secundária', review.collector.secondaryWallet],
                ['Código de indicação', review.collector.referralCode],
                ['Nome ENS', review.collector.ensName && review.collector.ensName + '.eth'],
                ['Observação', review.collector.note],
              ] as const).filter(([, value]) => value).map(([label, value]) => (
                <div key={label} className='min-w-0'>
                  <dt className='text-xs text-text-secondary'>{label}</dt>
                  <dd className='mt-1 break-all text-foreground'>{value}</dd>
                </div>
              ))}
            </dl>
            <div className='flex flex-wrap gap-3'>
              <Button variant='outline' onClick={() => { setReview(null); setOutdated(false); purchase.reset(); }}>Voltar e revisar</Button>
              <Button
                className='font-bold text-ink'
                disabled={changed || unavailable || quote.isFetching || purchase.isPending}
                onClick={() => send({ key: crypto.randomUUID(), input: review, scenario })}
              >Confirmar pagamento</Button>
            </div>
          </section>
        ) : (
          <form id='checkout-form' onSubmit={handleReview} noValidate>
            <CollectorForm
              name={name}
              email={email}
              network={network}
              walletId={walletId}
              wallets={wallets.data}
              collector={collector}
              errors={errors}
              disabled={connection.isPending}
              manageWallets={manageWallets}
              onName={value => { setName(value); setErrors(previous => ({ ...previous, name: undefined })); }}
              onEmail={value => { setEmail(value); setErrors(previous => ({ ...previous, email: undefined })); }}
              onNetwork={value => updateWallet(walletId, value)}
              onWallet={id => {
                const wallet = wallets.data.find(item => item.id === id);
                if (wallet) {
                  updateWallet(wallet.id, wallet.network);
                  setProvider(wallet.provider);
                }
              }}
              onCollector={updateCollector}
            />
          </form>
        )}
      </div>

      {/* No mobile, a escolha de carteira vem antes do formulário, como no frame mobile. */}
      <div className='grid gap-6 max-lg:order-first lg:col-start-2'>
        <WalletCards
          wallets={wallets.data}
          walletId={walletId}
          disabled={locked}
          manageWallets={manageWallets}
          onSelect={wallet => {
            updateWallet(wallet.id, wallet.network);
            setProvider(wallet.provider);
          }}
        />
        {wallets.data.length === 0 && (
          <p className='text-sm text-text-secondary'>Sua conta ainda não tem uma carteira cadastrada.</p>
        )}
        {!mobile && <OrderLines quote={quote.data} />}
        {!mobile && <QuoteTotals quote={quote.data} />}
        <ProviderOptions provider={provider} disabled={locked} onSelect={updateProvider} />
        <div className='grid gap-2'>
          <Button
            variant='outline'
            className='h-11.25 rounded-[3px] border-primary'
            disabled={!selectedWallet || locked}
            onClick={() => connection.mutate(connected ? 'disconnect' : 'connect')}
          >
            <WalletIcon size={16} aria-hidden />
            {connection.isPending ? 'Aguarde…' : connected ? 'Desconectar carteira' : 'Conectar carteira'}
          </Button>
          {connected && <p role='status' className='text-sm text-text-accent'>Carteira conectada.</p>}
          {connection.isError && <p role='alert' className='text-sm text-text-coral'>{errorMessage(connection.error, 'Falha na conexão da carteira.')}</p>}
        </div>
      </div>

      <div className='grid gap-4 lg:col-start-2'>
        {mobile && (
          // O frame mobile mostra só o total; itens, desconto e taxa ficam num resumo expansível,
          // aberto na revisão e quando a cotação muda, para o usuário ver o que está confirmando.
          <details
            key={review || notice ? 'open' : 'closed'}
            open={Boolean(review) || notice}
            className='group rounded-md border border-border bg-card'
          >
            <summary className='flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 px-4 [&::-webkit-details-marker]:hidden'>
              <span className='flex items-center gap-1.5 text-sm whitespace-nowrap text-text-secondary'>
                <ChevronDown size={16} aria-hidden className='shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none' />
                Resumo
              </span>
              <span className='text-base font-bold whitespace-nowrap text-foreground'>
                Total: <span className='text-lg text-text-accent'>{quote.data.total} ETH</span>
              </span>
            </summary>
            <div className='grid gap-6 border-t border-border px-4 pt-4 pb-5'>
              <OrderLines quote={quote.data} />
              <QuoteTotals quote={quote.data} showTotal={false} />
            </div>
          </details>
        )}
        {!review && !connected && !connection.isPending && (
          <p id='checkout-review-hint' className='text-center text-sm text-text-secondary'>
            Conecte a carteira para revisar o pagamento.
          </p>
        )}
        {!review && (
          <Button
            type='submit'
            form='checkout-form'
            aria-describedby={!connected ? 'checkout-review-hint' : undefined}
            disabled={!connected || unavailable || connection.isPending}
            className={
              'h-11.25 rounded-lg text-[.9375rem] font-bold text-ink ' +
              'max-sm:h-15 max-sm:rounded-full max-sm:bg-linear-to-b max-sm:from-primary-light max-sm:to-primary-dark'
            }
          >
            Revisar pagamento
          </Button>
        )}
      </div>
    </div>
  );
}

export function Checkout() {
  const { scenario } = checkout.useSearch();
  const router = useRouter();
  const returnTo = router.buildLocation({ to: '/checkout', search: { scenario } }).href;
  const session = useQuery(sessionOptions);

  return (
    <main className='mx-auto max-w-[1264px] px-7 pb-12 sm:px-8 sm:pt-8'>
      <div className='sm:mb-5'>
        <PageHeader current='Pagamento' title='Pagamento com carteira' back={{ to: '/cart', label: 'Voltar para o carrinho' }} />
      </div>
      {session.isPending && <div role='status' className='skeleton h-48 rounded-xl'><span className='sr-only'>Carregando sessão…</span></div>}
      {session.isError && <div role='alert' className='space-y-3'><p>Não foi possível carregar a sessão.</p><Button onClick={() => void session.refetch()}>Tentar novamente</Button></div>}
      {session.isSuccess && (session.data
        ? <Payment key={session.data.id} session={session.data} scenario={scenario} />
        : <Navigate to='/login' search={{ returnTo }} replace />)}
    </main>
  );
}

