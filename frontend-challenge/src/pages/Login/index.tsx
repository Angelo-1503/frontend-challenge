import { useMutation, useQueryClient } from '@tanstack/react-query';
import { getRouteApi, Link } from '@tanstack/react-router';
import axios from 'axios';
import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { signIn } from '../../adapters/shoppingApi';
import { AuthModal, authInputClass, authSubmitClass } from '../../components/AuthModal';
import { Button } from '../../components/ui/Button';
import { replaceSession } from '../../state/session';

const route = getRouteApi('/site/catalog/login');

export function Login() {
  const { returnTo } = route.useSearch();
  const navigate = route.useNavigate();
  const client = useQueryClient();
  const [visible, setVisible] = useState(false);
  const [recoveryNotice, setRecoveryNotice] = useState(false);

  const login = useMutation({
    mutationFn: signIn,
    gcTime: 0,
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
    <AuthModal
      mode='login'
      title='Entrar na Kurio'
      mobileTitle='Entrar'
      description='Entre para gerenciar sua carteira, coleção e perfil de criador.'
      returnTo={returnTo}
      footer={<>Novo na Kurio? <Link to='/register' search={{ returnTo }} className='text-text-accent underline-offset-4 hover:underline'>Crie uma conta</Link></>}
    >
      <form className='grid gap-3' onSubmit={submit}>
        <label htmlFor='login-email' className='sr-only'>E-mail da conta</label>
        <input
          id='login-email'
          name='email'
          type='email'
          autoComplete='username'
          placeholder='contato@email.com'
          maxLength={254}
          required
          className={authInputClass}
          aria-invalid={invalid || undefined}
          aria-describedby={errorId}
        />
        <div className='relative'>
          <label htmlFor='login-password' className='sr-only'>Senha</label>
          <input
            id='login-password'
            name='password'
            type={visible ? 'text' : 'password'}
            autoComplete='current-password'
            placeholder='Senha'
            maxLength={128}
            required
            className={authInputClass + ' pr-12'}
            aria-invalid={invalid || undefined}
            aria-describedby={errorId}
          />
          <button
            type='button'
            className='absolute inset-y-0 right-1 my-auto grid size-10 place-items-center rounded-md text-secondary hover:text-foreground'
            aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'}
            aria-pressed={visible}
            onClick={() => setVisible(!visible)}
          >
            {visible ? <Eye size={20} aria-hidden /> : <EyeOff size={20} aria-hidden />}
          </button>
        </div>
        <div className='grid justify-items-end gap-2'>
          <button type='button' className='text-sm leading-4 text-text-accent hover:underline' onClick={() => setRecoveryNotice(true)}>
            Esqueceu a senha?
          </button>
          <p role='status' className={recoveryNotice ? 'text-right text-xs text-text-secondary' : 'sr-only'}>
            {recoveryNotice && 'A recuperação de senha não está disponível nesta demonstração. Use uma das credenciais fictícias do README.'}
          </p>
        </div>
        {login.isError && (
          <p id='login-error' role='alert' className='text-sm text-text-coral'>
            {invalid ? 'E-mail ou senha inválidos.' : 'Não foi possível entrar. Tente novamente.'}
          </p>
        )}
        <Button type='submit' className={authSubmitClass + ' mt-7 sm:mt-3'} disabled={login.isPending}>
          {login.isPending ? 'Entrando…' : 'Entrar'}
        </Button>
      </form>
    </AuthModal>
  );
}
