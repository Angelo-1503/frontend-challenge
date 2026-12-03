import { useMutation, useQueryClient } from '@tanstack/react-query';
import { getRouteApi, Link } from '@tanstack/react-router';
import axios from 'axios';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { signIn } from '../../adapters/shoppingApi';
import { Button } from '../../components/ui/Button';
import { replaceSession } from '../../state/session';

const route = getRouteApi('/login');
const inputClass = 'min-h-12 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground';

export function Login() {
  const { returnTo } = route.useSearch();
  const navigate = route.useNavigate();
  const client = useQueryClient();
  const [visible, setVisible] = useState(false);

  const login = useMutation({
    mutationFn: signIn,
    onSuccess: session => {
      replaceSession(client, session);
      return navigate({ href: returnTo ?? '/', replace: true });
    },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (login.isPending) return;
    const fields = new FormData(event.currentTarget);
    login.mutate({ email: String(fields.get('email')).trim(), password: String(fields.get('password')) });
  }

  const invalid = axios.isAxiosError(login.error) && login.error.response?.status === 401;
  const errorId = login.isError ? 'login-error' : undefined;

  return (
    <main className='mx-auto grid min-h-svh max-w-300 content-center gap-8 px-5 py-8 md:grid-cols-2 md:items-center md:px-10'>
      <div className='space-y-4 md:max-w-md'>
        <Link to='/' className='inline-flex min-h-11 items-center gap-2 text-sm text-text-accent'>
          <ArrowLeft size={16} aria-hidden /> Voltar ao catálogo
        </Link>
        <p className='text-lg font-bold text-text-primary'>KURIO<span className='text-primary'>.</span></p>
        <p className='hidden text-3xl leading-tight font-bold text-text-primary uppercase md:block'>Seja dono do futuro da arte digital</p>
      </div>
      <section aria-labelledby='login-title' className='w-full max-w-md space-y-5 rounded-xl border border-border-soft bg-card p-5 sm:p-7'>
        <h1 id='login-title' className='text-xl font-bold sm:text-2xl'>Entrar na Kurio</h1>
        <form className='grid gap-4' onSubmit={submit}>
          <div className='grid gap-2'>
            <label htmlFor='login-email' className='text-sm'>E-mail da conta</label>
            <input id='login-email' name='email' type='email' autoComplete='username' maxLength={254} required className={inputClass} aria-invalid={invalid || undefined} aria-describedby={errorId} />
          </div>
          <div className='grid gap-2'>
            <label htmlFor='login-password' className='text-sm'>Senha</label>
            <div className='relative'>
              <input id='login-password' name='password' type={visible ? 'text' : 'password'} autoComplete='current-password' maxLength={128} required className={inputClass + ' pr-12'} aria-invalid={invalid || undefined} aria-describedby={errorId} />
              <Button variant='ghost' size='icon' className='absolute inset-y-0 right-0 my-auto' aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'} aria-pressed={visible} onClick={() => setVisible(!visible)}>
                {visible ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
              </Button>
            </div>
          </div>
          {login.isError && <p id='login-error' role='alert' className='text-sm text-text-coral'>{invalid ? 'E-mail ou senha inválidos.' : 'Não foi possível entrar. Tente novamente.'}</p>}
          <Button type='submit' className='mt-1 w-full rounded-full' disabled={login.isPending}>{login.isPending ? 'Entrando…' : 'Entrar'}</Button>
        </form>
      </section>
    </main>
  );
}

