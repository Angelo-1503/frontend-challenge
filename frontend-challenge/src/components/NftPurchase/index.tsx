import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import axios from 'axios';
import { Minus, Plus, ShoppingCart } from 'lucide-react';
import { useState } from 'react';
import { addCartItem, fetchCart } from '../../adapters/shoppingApi';
import type { NftDetails } from '../../models/NftModel';
import type { CollectorSession } from '../../models/ShoppingModel';
import { formatWei, priceInWei } from '../../utils/eth';
import { Button } from '../ui/Button';

export function NftPurchase({ nft, session }: { nft: NftDetails; session: CollectorSession | null }) {
  const [editionId, setEditionId] = useState<string>();
  const [requestedQuantity, setQuantity] = useState(1);
  const client = useQueryClient();
  const cartKey = ['cart', session?.id ?? 'guest'];
  const cart = useQuery({ queryKey: cartKey, queryFn: ({ signal }) => fetchCart(signal) });

  const edition = nft.editions.find(option => option.id === editionId) ??
    nft.editions.find(option => option.id === 'limited-50' && option.available > 0) ??
    nft.editions.find(option => option.available > 0) ?? nft.editions[0];
  const inCart = cart.data?.find(item => item.nftId === nft.id && item.editionId === edition?.id)?.quantity ?? 0;
  const remaining = Math.max(0, (edition?.available ?? 0) - inCart);
  const quantity = Math.min(requestedQuantity, remaining);
  const total = edition ? formatWei(priceInWei(edition.price) * BigInt(quantity)) : '0';

  const add = useMutation({
    mutationFn: addCartItem,
    onSuccess: items => {
      client.setQueryData(cartKey, items);
      setQuantity(1);
      return client.invalidateQueries({ queryKey: ['cart-quote', session?.id ?? 'guest'] });
    },
    onError: () => client.invalidateQueries({ queryKey: cartKey }),
  });

  if (!edition) return <p className='text-sm text-text-coral'>Nenhuma edição disponível.</p>;

  function changeQuantity(next: number) {
    add.reset();
    setQuantity(next);
  }

  return (
    <section aria-label='Compra do NFT' className='space-y-5'>
      <fieldset className='space-y-2' disabled={add.isPending}>
        <legend className='text-sm font-semibold'>Edição</legend>
        <div className='flex flex-wrap gap-2'>
          {nft.editions.map(option => (
            <label key={option.id} className='relative inline-flex'>
              <input
                type='radio'
                name='edition'
                value={option.id}
                checked={edition.id === option.id}
                onChange={() => {
                  setEditionId(option.id);
                  changeQuantity(1);
                }}
                className='peer sr-only'
              />
              <span className='cursor-pointer rounded-full border border-border-soft px-3 py-2 text-xs text-text-secondary peer-checked:border-primary peer-checked:text-text-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring'>
                {option.label}{option.available === 0 && <span className='ml-1 text-text-muted'>(esgotada)</span>}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <p className='text-sm text-text-secondary'>
        {edition.available === 0 ? 'Esta edição está esgotada.' : remaining === 0
          ? 'Você já atingiu o limite desta edição no carrinho.'
          : remaining + (remaining === 1 ? ' unidade disponível' : ' unidades disponíveis')}
      </p>
      <div className='flex flex-wrap items-center gap-4'>
        <div role='group' aria-label='Quantidade' className='flex items-center gap-2'>
          <span className='mr-1 text-sm text-text-secondary'>Qtd.</span>
          <Button variant='outline' size='icon' aria-label='Diminuir quantidade' disabled={quantity <= 1 || add.isPending} onClick={() => changeQuantity(quantity - 1)}>
            <Minus size={16} aria-hidden />
          </Button>
          <output aria-label='Quantidade selecionada' aria-live='polite' className='min-w-5 text-center'>{quantity}</output>
          <Button variant='outline' size='icon' aria-label='Aumentar quantidade' disabled={quantity >= remaining || add.isPending} onClick={() => changeQuantity(quantity + 1)}>
            <Plus size={16} aria-hidden />
          </Button>
        </div>
        {quantity > 0 && <p className='text-sm text-text-secondary'>Total <strong className='text-text-accent'>{total} ETH</strong></p>}
      </div>
      <Button
        disabled={quantity < 1 || !cart.isSuccess || add.isPending}
        className='min-h-12 w-full rounded-full sm:w-auto sm:px-8'
        onClick={() => add.mutate({ nftId: nft.id, editionId: edition.id, quantity })}
      >
        <ShoppingCart size={16} aria-hidden />
        {add.isPending ? 'Adicionando…' : 'Comprar NFT'}
      </Button>
      {cart.isError && (
        <p role='alert' className='text-sm text-text-coral'>
          Não foi possível consultar o carrinho. <button type='button' onClick={() => void cart.refetch()} className='underline'>Tentar novamente</button>
        </p>
      )}
      {add.isSuccess && (
        <div className='flex flex-wrap items-center gap-3 text-sm text-text-accent'>
          <p role='status'>NFT adicionado ao carrinho.</p>
          <Link to='/cart' className='underline underline-offset-4'>Ver carrinho</Link>
        </div>
      )}
      {add.isError && (
        <p role='alert' className='text-sm text-text-coral'>
          {axios.isAxiosError(add.error) && add.error.response?.status === 409
            ? 'A quantidade ficou indisponível. Confira o limite e tente novamente.'
            : 'Não foi possível adicionar ao carrinho. Tente novamente.'}
        </p>
      )}
    </section>
  );
}

