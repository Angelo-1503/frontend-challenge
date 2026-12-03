import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, Navigate } from '@tanstack/react-router';
import { ChevronLeft } from 'lucide-react';
import { useEffect } from 'react';
import { fetchProfile } from '../../adapters/profileApi';
import { AccountSidebar } from '../../components/AccountSidebar';
import { Button } from '../../components/ui/Button';
import type { CollectorSession } from '../../models/ShoppingModel';
import { replaceSession, sessionOptions } from '../../state/session';
import { ProfileForm } from './ProfileForm';
import { profileFailure } from './formSupport';

function LoadingProfile() {
  return (
    <div role='status' className='grid gap-6'>
      <span className='sr-only'>Carregando perfil…</span>
      <div aria-hidden className='skeleton h-4 w-52 rounded-sm' />
      <div aria-hidden className='grid gap-6 sm:grid-cols-2'>
        {Array.from({ length: 6 }, (_, index) => <div key={index} className='skeleton h-19.75 rounded-sm' />)}
      </div>
      <div aria-hidden className='skeleton h-56 rounded-sm sm:w-1/2' />
    </div>
  );
}

function ProfileContent({ session }: { session: CollectorSession }) {
  const client = useQueryClient();
  const profile = useQuery({ queryKey: ['profile', session.id], queryFn: ({ signal }) => fetchProfile(signal) });
  const expired = profileFailure(profile.error)?.status === 401;

  useEffect(() => {
    if (expired) replaceSession(client, null);
  }, [client, expired]);

  if (profile.isPending) return <LoadingProfile />;
  if (profile.isError) {
    return (
      <div role='alert' className='space-y-3'>
        <p>Não foi possível carregar o perfil.</p>
        <Button onClick={() => void profile.refetch()}>Tentar novamente</Button>
      </div>
    );
  }
  return <ProfileForm profile={profile.data} session={session} />;
}

export function Profile() {
  const session = useQuery(sessionOptions);
  if (session.isSuccess && !session.data) return <Navigate to='/login' search={{ returnTo: '/profile' }} replace />;

  return (
    <main className='mx-auto max-w-[1264px] px-7 pb-12 sm:px-8 sm:pt-8'>
      <Link
        to='/'
        aria-label='Voltar ao catálogo'
        className='mt-8 mb-4 grid size-8.75 place-items-center rounded-full border border-border bg-surface-raised text-foreground hover:text-text-accent sm:hidden'
      >
        <ChevronLeft size={18} aria-hidden />
      </Link>
      {/* Proporções do Figma: barra lateral de 310px, 28px de respiro e formulário de 862px. */}
      <div className='grid grid-cols-[minmax(0,1fr)] items-start gap-7 lg:grid-cols-[310px_minmax(0,1fr)]'>
        <AccountSidebar active='profile' />
        {session.isPending && <LoadingProfile />}
        {session.isError && (
          <div role='alert' className='space-y-3'>
            <p>Não foi possível consultar a sessão.</p>
            <Button onClick={() => void session.refetch()}>Tentar novamente</Button>
          </div>
        )}
        {session.data && <ProfileContent key={session.data.id} session={session.data} />}
      </div>
    </main>
  );
}
