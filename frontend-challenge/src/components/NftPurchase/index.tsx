import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import axios from 'axios';
import { Minus, Plus, ShoppingCart } from 'lucide-react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { addCartItem, fetchCart } from '../../adapters/shoppingApi';
import type { NftDetails } from '../../models/NftModel';
import type { CollectorSession } from '../../models/ShoppingModel';
import { formatWei, priceInWei } from '../../utils/eth';
import { Button } from '../ui/Button';

const quantityButton = 'h-11 min-h-11 w-8 rounded-full hover:bg-transparent sm:w-9';
const quantityPill = 'grid h-7 w-5 place-items-center rounded-full bg-linear-to-b from-primary-light to-primary-dark text-ink sm:h-11 sm:w-8';

export function NftPurchase({ nft, session, metadata }: {
  nft: NftDetails;
  session: CollectorSession | null | undefined;
  metadata: ReactNode;
}) {
  const [editionId, setEditionId] = useState<string>();
  const [requestedQuantity, setQuantity] = useState(1);
  const client = useQueryClient();
  const cartKey = ['cart', session?.id ?? 'guest'];
  const cart = useQuery({
    queryKey: cartKey, queryFn: ({ signal }) => fetchCart(signal), enabled: session !== undefined,
  });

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

  if (!edition) {
    return <>{metadata}<p className='text-sm text-text-coral'>Nenhuma edição disponível.</p></>;
  }

  function changeQuantity(next: number) {
    add.reset();
    setQuantity(next);
  }

  return (
    <section aria-label='Compra do NFT' className='grid gap-3 sm:gap-4'>
      <fieldset className='order-1' disabled={add.isPending}>
        <legend className='mb-1 text-sm font-bold text-foreground'>Edição:</legend>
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
              <span className='flex min-h-7 cursor-pointer items-center gap-1 rounded-full border border-border-soft px-2 text-xs text-text-secondary uppercase peer-checked:border-primary peer-checked:text-text-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring'>
                <span className={option.available === 0 ? 'opacity-60' : undefined}>{option.label}</span>
                {option.available === 0 && <span className='sr-only'> (esgotada)</span>}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className='order-2 sm:order-3'>{metadata}</div>
      <div className='order-3 grid gap-2 border-t border-border-soft pt-3 sm:order-2 sm:border-0 sm:pt-0'>
        <p className='text-xs text-text-secondary'>
          {edition.available === 0 ? 'Esta edição está esgotada.' : remaining === 0
            ? 'Você já atingiu o limite desta edição no carrinho.'
            : remaining + (remaining === 1 ? ' unidade disponível' : ' unidades disponíveis')}
        </p>
        <div className='grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2'>
          <div role='group' aria-label='Quantidade' className='flex items-center'>
            <span className='mr-1 text-sm text-text-secondary sm:sr-only'>Qtd.</span>
            <Button variant='ghost' size='icon' className={quantityButton} aria-label='Diminuir quantidade' disabled={quantity <= 1 || add.isPending} onClick={() => changeQuantity(quantity - 1)}>
              <span className={quantityPill}><Minus size={17} aria-hidden /></span>
            </Button>
            <output aria-label='Quantidade selecionada' aria-live='polite' className='min-w-5 text-center sm:text-lg'>{quantity}</output>
            <Button variant='ghost' size='icon' className={quantityButton} aria-label='Aumentar quantidade' disabled={quantity >= remaining || add.isPending} onClick={() => changeQuantity(quantity + 1)}>
              <span className={quantityPill}><Plus size={17} aria-hidden /></span>
            </Button>
          </div>
          {quantity > 0 && (
            <p className={'text-right text-base font-bold text-text-accent sm:col-start-1 sm:row-start-2 sm:text-left sm:text-sm' +
              (quantity === 1 && edition.price === nft.price ? ' sm:hidden' : '')}>
              <span className='sr-only sm:not-sr-only'>Total </span><strong>{total} ETH</strong>
            </p>
          )}
          <div className='col-span-2 flex items-center gap-2 sm:col-span-1 sm:col-start-2 sm:row-start-1'>
            <Button
              disabled={session === undefined || quantity < 1 || !cart.isSuccess || add.isPending}
              className='min-h-12 rounded-full bg-linear-to-r from-primary-light to-primary-dark px-6 text-ink sm:rounded-md sm:px-8 sm:uppercase'
              onClick={() => add.mutate({ nftId: nft.id, editionId: edition.id, quantity })}
            >
              {add.isPending ? 'Adicionando…' : 'Comprar NFT'}
            </Button>
            <Button asChild variant='outline' size='icon' className='size-12 shrink-0 rounded-full sm:hidden'>
              <Link to='/cart' aria-label='Abrir carrinho'><ShoppingCart size={18} aria-hidden /></Link>
            </Button>
          </div>
        </div>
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
      </div>
    </section>
  );
}

