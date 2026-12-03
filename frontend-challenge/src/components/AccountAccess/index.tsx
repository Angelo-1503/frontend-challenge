import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useLocation } from '@tanstack/react-router';
import { LogIn, LogOut, UserRound } from 'lucide-react';
import { signOut } from '../../adapters/shoppingApi';
import { replaceSession, sessionOptions } from '../../state/session';
import { Button } from '../ui/Button';

export function AccountAccess() {
  const { data, isSuccess } = useQuery(sessionOptions);
  const current = useLocation({ select: location => location.href });
  const client = useQueryClient();
  const logout = useMutation({ mutationFn: signOut, onSuccess: () => replaceSession(client, null) });

  if (!isSuccess) return <span aria-hidden className='block h-9 w-25' />;
  if (!data) {
    return (
      <Button asChild className='h-9 min-h-9 w-25 gap-1 px-2 text-base font-medium'>
        <Link to='/login' search={{ returnTo: current }} aria-label='Entrar na conta'>
          <LogIn size={20} strokeWidth={1.75} aria-hidden /> Entrar
        </Link>
      </Button>
    );
  }
  return (
    <div className='flex items-center'>
      <Button asChild size='icon' variant='ghost' className='text-foreground'>
        <Link to='/profile' aria-label='Meu perfil'><UserRound size={22} aria-hidden /></Link>
      </Button>
      <Button size='icon' variant='ghost' className='text-foreground' aria-label='Sair da conta' disabled={logout.isPending} onClick={() => logout.mutate()}>
        <LogOut size={20} aria-hidden />
      </Button>
      {logout.isError && <span role='alert' className='sr-only'>Não foi possível sair. Tente novamente.</span>}
    </div>
  );
}
