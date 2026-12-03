import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getRouteApi, Link, Navigate, useRouter } from '@tanstack/react-router';
import axios from 'axios';
import { ChevronLeft } from 'lucide-react';
import { useEffect } from 'react';
import { fetchWallets } from '../../adapters/walletApi';
import { AccountSidebar } from '../../components/AccountSidebar';
import { Button } from '../../components/ui/Button';
import type { CollectorSession } from '../../models/ShoppingModel';
import { walletSlots } from '../../models/WalletModel';
import { replaceSession, sessionOptions } from '../../state/session';
import { WalletForm } from './WalletForm';

const route = getRouteApi('/site/wallets');

function LoadingWallets() {
  return (
    <div role='status' className='grid gap-6'>
      <span className='sr-only'>Carregando carteiras…</span>
      <div aria-hidden className='skeleton h-10 w-2/3 rounded-sm' />
      <div aria-hidden className='grid gap-6 sm:grid-cols-2'>
        {Array.from({ length: 5 }, (_, index) => <div key={index} className='skeleton h-19.75 rounded-sm' />)}
      </div>
    </div>
  );
}

function WalletList({ session }: { session: CollectorSession }) {
  const client = useQueryClient();
  const wallets = useQuery({ queryKey: ['wallets', session.id], queryFn: ({ signal }) => fetchWallets(signal) });
  const expired = axios.isAxiosError(wallets.error) && wallets.error.response?.status === 401;

  useEffect(() => {
    if (expired) replaceSession(client, null);
  }, [client, expired]);

  if (wallets.isPending) return <LoadingWallets />;
  if (wallets.isError) {
    return (
      <div role='alert' className='space-y-3'>
        <p>Não foi possível carregar as carteiras.</p>
        <Button onClick={() => void wallets.refetch()}>Tentar novamente</Button>
      </div>
    );
  }

  return (
    <div className='grid content-start gap-12'>
      {walletSlots.map(slot => (
        <WalletForm key={slot} slot={slot} wallet={wallets.data.find(wallet => wallet.id === slot)} session={session} />
      ))}
    </div>
  );
}

export function Wallets() {
  const { returnTo } = route.useSearch();
  const router = useRouter();
  const session = useQuery(sessionOptions);
  const backToCheckout = Boolean(returnTo);
  const current = router.buildLocation({ to: '/wallets', search: { returnTo } }).href;

  if (session.isSuccess && !session.data) return <Navigate to='/login' search={{ returnTo: current }} replace />;

  return (
    <main className='mx-auto max-w-[1264px] px-7 pb-12 sm:px-8 sm:pt-8'>
      {backToCheckout ? (
        <Link to='/checkout' href={returnTo} className='mt-8 mb-4 inline-flex min-h-10 items-center gap-2 text-sm text-text-accent sm:mt-0'>
          <ChevronLeft size={18} aria-hidden /> Voltar ao pagamento
        </Link>
      ) : (
        <Link
          to='/profile'
          aria-label='Voltar ao perfil'
          className='mt-8 mb-4 grid size-8.75 place-items-center rounded-full border border-border bg-surface-raised text-foreground hover:text-text-accent sm:hidden'
        >
          <ChevronLeft size={18} aria-hidden />
        </Link>
      )}
      <div className='grid grid-cols-[minmax(0,1fr)] items-start gap-7 lg:grid-cols-[310px_minmax(0,1fr)]'>
        <AccountSidebar active='wallets' />
        <div className='grid min-w-0 content-start gap-8'>
          <h1 className='sr-only'>Carteiras</h1>
          {session.isPending && <LoadingWallets />}
          {session.isError && (
            <div role='alert' className='space-y-3'>
              <p>Não foi possível consultar a sessão.</p>
              <Button onClick={() => void session.refetch()}>Tentar novamente</Button>
            </div>
          )}
          {session.data && <WalletList key={session.data.id} session={session.data} />}
        </div>
      </div>
    </main>
  );
}

