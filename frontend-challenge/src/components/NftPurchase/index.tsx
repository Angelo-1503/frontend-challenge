import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { errorStatus } from '../../adapters/http';
import { Minus, Plus, ShoppingCart } from 'lucide-react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { addCartItem } from '../../adapters/shoppingApi';
import { cartOptions, cartQuoteOptions } from '../../state/queries';
import type { NftDetails } from '../../models/NftModel';
import type { CollectorSession } from '../../models/ShoppingModel';
import { formatWei, priceInWei } from '../../utils/eth';
import { Button } from '../ui/Button';

// Pílulas do Figma: 20×30 no mobile e 33×50 no desktop, laranja com borda escura.
// A pílula mantém o tamanho do Figma; o botão ao redor tem 40px de largura para facilitar o toque.
const quantityButton = 'h-11 min-h-11 w-10 rounded-full px-0 hover:bg-transparent sm:h-12.5 sm:min-h-12.5 sm:w-8.25';
const quantityPill = 'grid h-7.5 w-5 place-items-center rounded-[20px] border border-ink bg-primary text-ink sm:h-12.5 sm:w-8.25';

export function NftPurchase({ nft, session, metadata, favorite }: {
  nft: NftDetails;
  session: CollectorSession | null | undefined;
  metadata: ReactNode;
  /** Botão "Favoritar" ao lado de COMPRAR no desktop. */
  favorite?: ReactNode;
}) {
  const [editionId, setEditionId] = useState<string>();
  const [requestedQuantity, setQuantity] = useState(1);
  const client = useQueryClient();
  const owner = session?.id ?? 'guest';
  const cart = useQuery({ ...cartOptions(owner), enabled: session !== undefined });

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
      client.setQueryData(cartOptions(owner).queryKey, items);
      setQuantity(1);
      return client.invalidateQueries(cartQuoteOptions(owner));
    },
    onError: () => client.invalidateQueries(cartOptions(owner)),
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
                <span className={option.available === 0 ? 'text-text-muted line-through' : undefined}>{option.label}</span>
                {option.available === 0 && <span className='sr-only'> (esgotada)</span>}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className='order-2 sm:order-3'>{metadata}</div>
      {/* Mobile: barra de compra fixa no rodapé, como no Figma. */}
      <div
        data-mobile-buy-bar=''
        className={
          'order-3 grid gap-2 sm:order-2 ' +
          'max-sm:fixed max-sm:inset-x-0 max-sm:bottom-0 max-sm:z-20 max-sm:rounded-t-[28px] max-sm:bg-card max-sm:px-6 max-sm:pt-5 ' +
          'max-sm:pb-[max(2.25rem,env(safe-area-inset-bottom))] max-sm:shadow-[0_-12px_32px_rgb(0_0_0/0.45)]'
        }
      >
        <p className='text-xs text-text-secondary'>
          {edition.available === 0 ? 'Esta edição está esgotada.' : remaining === 0
            ? 'Você já atingiu o limite desta edição no carrinho.'
            : remaining + (remaining === 1 ? ' unidade disponível' : ' unidades disponíveis')}
        </p>
        <div className='grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2'>
          <div role='group' aria-label='Quantidade' className='flex items-center'>
            <span className='mr-2 text-[.9375rem] font-medium text-text-secondary sm:sr-only'>Qtd.</span>
            <Button variant='ghost' size='icon' className={quantityButton} aria-label='Diminuir quantidade' disabled={quantity <= 1 || add.isPending} onClick={() => changeQuantity(quantity - 1)}>
              <span className={quantityPill}><Minus size={17} aria-hidden /></span>
            </Button>
            <output aria-label='Quantidade selecionada' aria-live='polite' className='min-w-5 text-center text-lg font-medium sm:min-w-9 sm:text-xl sm:font-normal'>{quantity}</output>
            <Button variant='ghost' size='icon' className={quantityButton} aria-label='Aumentar quantidade' disabled={quantity >= remaining || add.isPending} onClick={() => changeQuantity(quantity + 1)}>
              <span className={quantityPill}><Plus size={17} aria-hidden /></span>
            </Button>
          </div>
          {quantity > 0 && (
            <p className={'text-right text-xl font-bold text-text-accent sm:col-start-1 sm:row-start-2 sm:text-left sm:text-sm' +
              (quantity === 1 && edition.price === nft.price ? ' sm:hidden' : '')}>
              <span className='sr-only sm:not-sr-only'>Total </span><strong>{total} ETH</strong>
            </p>
          )}
          <div className='col-span-2 mt-3 flex items-center gap-3 sm:col-span-1 sm:col-start-2 sm:row-start-1 sm:mt-0 sm:gap-2'>
            <Button
              disabled={session === undefined || quantity < 1 || !cart.isSuccess || add.isPending}
              className={
                'h-15 w-49 rounded-full bg-linear-to-r from-primary-light to-primary-dark text-base font-bold text-ink ' +
                'sm:h-10 sm:min-h-10 sm:w-32.5 sm:rounded-md sm:bg-primary sm:bg-none sm:text-sm sm:uppercase sm:hover:bg-primary-light'
              }
              onClick={() => add.mutate({ nftId: nft.id, editionId: edition.id, quantity })}
            >
              {add.isPending ? 'Adicionando…' : <>Comprar<span className='sm:sr-only'> NFT</span></>}
            </Button>
            {favorite && <div className='max-sm:hidden'>{favorite}</div>}
            <Button asChild variant='outline' size='icon' className='size-15 shrink-0 rounded-full border-border bg-surface-raised text-foreground sm:hidden'>
              <Link to='/cart' aria-label='Abrir carrinho'><ShoppingCart size={20} aria-hidden /></Link>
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
            {errorStatus(add.error) === 409
              ? 'A quantidade ficou indisponível. Confira o limite e tente novamente.'
              : 'Não foi possível adicionar ao carrinho. Tente novamente.'}
          </p>
        )}
      </div>
    </section>
  );
}

