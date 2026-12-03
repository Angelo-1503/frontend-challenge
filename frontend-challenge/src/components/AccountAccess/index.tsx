import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useLocation } from '@tanstack/react-router';
import { LogOut, UserRound } from 'lucide-react';
import { signOut } from '../../adapters/shoppingApi';
import { replaceSession, sessionOptions } from '../../state/session';
import { Button } from '../ui/Button';

export function AccountAccess() {
  const { data, isSuccess } = useQuery(sessionOptions);
  const current = useLocation({ select: location => location.href });
  const client = useQueryClient();
  const logout = useMutation({ mutationFn: signOut, onSuccess: () => replaceSession(client, null) });

  if (!isSuccess) return null;
  if (!data) {
    return (
      <Button asChild size='icon' variant='ghost'>
        <Link to='/login' search={{ returnTo: current }} aria-label='Entrar na conta'><UserRound size={20} aria-hidden /></Link>
      </Button>
    );
  }
  return (
    <div>
      <Button size='icon' variant='ghost' aria-label='Sair da conta' disabled={logout.isPending} onClick={() => logout.mutate()}>
        <LogOut size={20} aria-hidden />
      </Button>
      {logout.isError && <span role='alert' className='sr-only'>Não foi possível sair. Tente novamente.</span>}
    </div>
  );
}

