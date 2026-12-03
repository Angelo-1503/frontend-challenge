import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { errorStatus } from '../../adapters/http';
import { Heart } from 'lucide-react';
import { Link, useLocation } from '@tanstack/react-router';

import { fetchFavorites, setFavorite } from '../../adapters/shoppingApi';
import type { CollectorSession } from '../../models/ShoppingModel';
import { Button } from '../ui/Button';
import { replaceSession } from '../../state/session';

/** Desktop: botão "Favoritar" com contorno (130×40). Mobile: círculo de 35px sobre a imagem, como no Figma. */
const styles = {
  button: 'h-10 min-h-10 w-32.5 gap-2 rounded-md border border-primary px-3 text-sm font-medium text-text-accent hover:bg-accent',
  icon: 'touch-target relative size-8.75 min-h-8.75 rounded-full border border-border bg-surface-raised px-0 text-foreground hover:bg-accent',
} as const;

export function FavoriteNft({ nftId, session, variant = 'button' }: {
  nftId: string;
  session: CollectorSession | null;
  variant?: keyof typeof styles;
}) {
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
      if (errorStatus(error) === 401) {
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
          variant='outline'
          className={styles[variant]}
          aria-label={variant === 'icon' ? 'Favoritar' : undefined}
          aria-pressed={selected}
          disabled={favorites.isPending || favorite.isPending}
          onClick={() => {
            if (favorites.isError) void favorites.refetch();
            else favorite.mutate(!selected);
          }}
        >
          <Heart aria-hidden size={variant === 'icon' ? 18 : 20} className={selected ? 'fill-primary text-primary' : ''} />
          {variant === 'button' && 'Favoritar'}
        </Button>
        {(favorites.isError || favorite.isError) && <p role='alert' className='text-xs text-text-coral'>Favoritos indisponíveis. Tente novamente.</p>}
      </div>
    );
  }

  return (
    <Button asChild variant='outline' className={styles[variant]}>
      <Link to='/login' search={{ returnTo }} aria-label='Entrar para favoritar'>
        <Heart size={variant === 'icon' ? 18 : 20} aria-hidden />{variant === 'button' && 'Favoritar'}
      </Link>
    </Button>
  );
}
