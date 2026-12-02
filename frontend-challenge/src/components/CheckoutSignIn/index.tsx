import { useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import type { FormEvent } from 'react';
import { signIn } from '../../adapters/shoppingApi';
import { Button } from '../ui/Button';

const inputClass = 'min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm';

export function CheckoutSignIn() {
  const client = useQueryClient();
  const login = useMutation({
    mutationFn: signIn,
    onSuccess: session => {
      for (const key of ['cart', 'cart-quote', 'favorites', 'wallets', 'order']) {
        client.removeQueries({ queryKey: [key] });
      }
      client.setQueryData(['session'], session);
    },
  });

  function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (login.isPending) return;
    const form = new FormData(event.currentTarget);
    login.mutate({ email: String(form.get('email')), password: String(form.get('password')) });
  }

  return (
    <form onSubmit={handleLogin} className='max-w-md space-y-4 rounded-xl border border-border bg-card p-5'>
      <h2 className='text-lg font-bold'>Entre para finalizar</h2>
      <p className='text-sm text-text-secondary'>Os itens do visitante serão levados para sua conta.</p>
      <div className='grid gap-2'>
        <label htmlFor='checkout-login-email' className='text-sm'>E-mail da conta</label>
        <input id='checkout-login-email' className={inputClass} type='email' name='email' autoComplete='username' required />
      </div>
      <div className='grid gap-2'>
        <label htmlFor='checkout-login-password' className='text-sm'>Senha</label>
        <input id='checkout-login-password' className={inputClass} type='password' name='password' autoComplete='current-password' required />
      </div>
      {login.isError && (
        <p role='alert' className='text-sm text-text-coral'>
          {axios.isAxiosError(login.error) && login.error.response?.status === 401
            ? 'E-mail ou senha inválidos.'
            : 'Não foi possível entrar. Tente novamente.'}
        </p>
      )}
      <Button type='submit' disabled={login.isPending}>{login.isPending ? 'Entrando…' : 'Entrar'}</Button>
    </form>
  );
}

