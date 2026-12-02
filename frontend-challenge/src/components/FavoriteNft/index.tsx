import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { Heart, X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { fetchFavorites, setFavorite, signIn } from '../../adapters/shoppingApi';
import type { CollectorSession } from '../../models/ShoppingModel';
import { Button } from '../ui/Button';

const fieldClass = 'min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground';

export function FavoriteNft({ nftId, session }: { nftId: string; session: CollectorSession | null }) {
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const key = ['favorites', session?.id];

  const favorites = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => fetchFavorites(signal),
    enabled: session !== null,
  });

  const favorite = useMutation({
    mutationFn: (selected: boolean) => setFavorite(nftId, selected),
    onMutate: async (selected) => {
      await client.cancelQueries({ queryKey: key });
      const previous = client.getQueryData<string[]>(key) ?? [];
      client.setQueryData(key, selected ? [...new Set([...previous, nftId])] : previous.filter(id => id !== nftId));
      return previous;
    },
    onError: (error, _selected, previous) => {
      if (previous) client.setQueryData(key, previous);
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        client.setQueryData(['session'], null);
        client.removeQueries({ queryKey: key });
      }
    },
    onSuccess: (items) => client.setQueryData(key, items),
    onSettled: () => client.invalidateQueries({ queryKey: key }),
  });

  const login = useMutation({
    mutationFn: signIn,
    onSuccess: user => {
      client.removeQueries({ queryKey: ['favorites'] });
      client.removeQueries({ queryKey: ['cart'] });
      client.removeQueries({ queryKey: ['cart-quote'] });
      client.setQueryData(['session'], user);
      setOpen(false);
    },
  });

  function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    login.mutate({ email: String(form.get('email')), password: String(form.get('password')) });
  }

  if (session) {
    const selected = favorites.data?.includes(nftId) ?? false;
    return (
      <div className='grid justify-items-end gap-2'>
        <Button
          size='icon'
          variant='outline'
          aria-label={selected ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
          aria-pressed={selected}
          disabled={favorites.isPending || favorite.isPending}
          onClick={() => {
            if (favorites.isError) void favorites.refetch();
            else favorite.mutate(!selected);
          }}
        >
          <Heart aria-hidden size={20} className={selected ? 'fill-primary text-primary' : ''} />
        </Button>
        {(favorites.isError || favorite.isError) && <p role='alert' className='text-xs text-text-coral'>Favoritos indisponíveis. Tente novamente.</p>}
      </div>
    );
  }

  return (
    <Dialog.Root open={open} onOpenChange={next => {
      if (!login.isPending) {
        if (next) login.reset();
        setOpen(next);
      }
    }}>
      <Dialog.Trigger asChild>
        <Button size='icon' variant='outline' aria-label='Entrar para favoritar'><Heart size={20} aria-hidden /></Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className='fixed inset-0 z-20 bg-black/70' />
        <Dialog.Content className='fixed top-1/2 left-1/2 z-30 grid max-h-[90svh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 gap-4 overflow-auto rounded-xl border border-border-soft bg-card p-6'>
          <div className='flex items-center justify-between gap-4'>
            <Dialog.Title className='text-lg font-bold'>Entrar na Kurio</Dialog.Title>
            <Dialog.Close asChild>
              <Button size='icon' variant='ghost' aria-label='Fechar login' disabled={login.isPending}><X size={20} aria-hidden /></Button>
            </Dialog.Close>
          </div>
          <Dialog.Description className='text-sm text-text-secondary'>Entre com uma conta de demonstração para salvar este NFT nos favoritos.</Dialog.Description>
          <form onSubmit={handleLogin} className='grid gap-4'>
            <label className='grid gap-2 text-sm'>E-mail
              <input name='email' type='email' autoComplete='username' required className={fieldClass} />
            </label>
            <label className='grid gap-2 text-sm'>Senha
              <input name='password' type='password' autoComplete='current-password' required className={fieldClass} />
            </label>
            {login.isError && (
              <p role='alert' className='text-sm text-text-coral'>
                {axios.isAxiosError(login.error) && login.error.response?.status === 401
                  ? 'E-mail ou senha inválidos.'
                  : 'Não foi possível entrar. Tente novamente.'}
              </p>
            )}
            <Button type='submit' disabled={login.isPending}>{login.isPending ? 'Entrando…' : 'Entrar'}</Button>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

