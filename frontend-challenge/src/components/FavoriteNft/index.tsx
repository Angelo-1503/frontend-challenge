import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { Heart } from 'lucide-react';
import { Link, useLocation } from '@tanstack/react-router';

import { fetchFavorites, setFavorite } from '../../adapters/shoppingApi';
import type { CollectorSession } from '../../models/ShoppingModel';
import { Button } from '../ui/Button';
import { replaceSession } from '../../state/session';

export function FavoriteNft({ nftId, session }: { nftId: string; session: CollectorSession | null }) {
  const client = useQueryClient();
  const returnTo = useLocation({ select: location => location.href });
  const key = ['favorites', session?.id];
  function belongsToCurrentSession() {
    const current = client.getQueryData<CollectorSession | null>(['session']);
    return !!session && current?.id === session.id && current.expiresAt === session.expiresAt;
  }

  const favorites = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => fetchFavorites(signal),
    enabled: session !== null,
  });

  const favorite = useMutation({
    mutationFn: (selected: boolean) => setFavorite(nftId, selected),
    onMutate: async (selected) => {
      await client.cancelQueries({ queryKey: key });
      if (!belongsToCurrentSession()) return undefined;
      const previous = client.getQueryData<string[]>(key) ?? [];
      client.setQueryData(key, selected ? [...new Set([...previous, nftId])] : previous.filter(id => id !== nftId));
      return previous;
    },
    onError: (error, _selected, previous) => {
      if (!belongsToCurrentSession()) return;
      if (previous) client.setQueryData(key, previous);
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        replaceSession(client, null);
      }
    },
    onSuccess: items => {
      if (belongsToCurrentSession()) client.setQueryData(key, items);
    },
    onSettled: () => belongsToCurrentSession() ? client.invalidateQueries({ queryKey: key }) : undefined,
  });

  if (session) {
    const selected = favorites.data?.includes(nftId) ?? false;
    return (
      <div className='grid justify-items-end gap-2'>
        <Button
          size='icon'
          variant='outline'
          className='rounded-full'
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
    <Button asChild size='icon' variant='outline' className='rounded-full'>
      <Link to='/login' search={{ returnTo }} aria-label='Entrar para favoritar'><Heart size={20} aria-hidden /></Link>
    </Button>
  );
}
