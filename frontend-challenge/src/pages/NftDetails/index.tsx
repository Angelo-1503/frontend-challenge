import { useQuery } from '@tanstack/react-query';
import { getRouteApi, Link } from '@tanstack/react-router';
import axios from 'axios';
import { ChevronLeft } from 'lucide-react';
import { Tabs } from 'radix-ui';
import { fetchNft } from '../../adapters/catalogApi';
import { fetchSession } from '../../adapters/shoppingApi';
import { FavoriteNft } from '../../components/FavoriteNft';
import { NftCard } from '../../components/NftCard';
import { NftGallery } from '../../components/NftGallery';
import { NftPurchase } from '../../components/NftPurchase';
import { Button } from '../../components/ui/Button';
import type { NftDetails as NftDetailsModel } from '../../models/NftModel';

const detail = getRouteApi('/nfts/$nftId');
const detailGrid = 'grid items-start gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-12';
const tabClass = 'min-h-11 border-b-2 border-transparent px-2 text-sm text-text-secondary data-[state=active]:border-primary data-[state=active]:text-text-accent';

function DetailSkeleton() {
  return (
    <div role='status' className={detailGrid}>
      <span className='sr-only'>Carregando NFT…</span>
      <div className='skeleton aspect-square rounded-2xl' aria-hidden='true' />
      <div className='grid gap-4' aria-hidden='true'>
        <div className='skeleton h-8 w-3/4 rounded-md' />
        <div className='skeleton h-5 w-1/3 rounded-md' />
        <div className='skeleton h-24 rounded-xl' />
        <div className='skeleton h-14 rounded-xl' />
      </div>
    </div>
  );
}

function NftDescription({ nft }: { nft: NftDetailsModel }) {
  return (
    <Tabs.Root defaultValue='details' className='mt-10 lg:mt-16'>
      <Tabs.List aria-label='Informações da obra' className='flex flex-wrap gap-3 border-b border-border'>
        <Tabs.Trigger value='details' className={tabClass}>Sobre o NFT</Tabs.Trigger>
        <Tabs.Trigger value='attributes' className={tabClass}>Atributos do colecionável</Tabs.Trigger>
      </Tabs.List>
      <Tabs.Content value='details' className='rounded-md py-6'>
        <h2 className='mb-3 text-lg font-bold'>Sobre a obra</h2>
        <p className='max-w-3xl text-sm leading-relaxed text-text-secondary'>{nft.description}</p>
      </Tabs.Content>
      <Tabs.Content value='attributes' className='rounded-md py-6'>
        <dl className='grid gap-3 sm:grid-cols-3'>
          {nft.attributes.map(attribute => (
            <div key={attribute.name} className='rounded-lg border border-border bg-card p-4'>
              <dt className='text-xs text-text-muted'>{attribute.name}</dt>
              <dd className='mt-2 text-sm font-semibold'>{attribute.value}</dd>
            </div>
          ))}
        </dl>
      </Tabs.Content>
    </Tabs.Root>
  );
}

function DetailContent({ nft }: { nft: NftDetailsModel }) {
  const session = useQuery({ queryKey: ['session'], queryFn: ({ signal }) => fetchSession(signal) });

  return (
    <>
      <article aria-labelledby='nft-title'>
        <div className={detailGrid}>
          <NftGallery title={nft.title} gallery={nft.gallery} />
          <div className='min-w-0 space-y-5'>
            <div className='flex items-start justify-between gap-3'>
              <div>
                <p className='text-xs text-text-secondary'>{nft.collection}</p>
                <h1 id='nft-title' className='mt-2 text-xl font-bold text-text-primary sm:text-3xl'>{nft.title}</h1>
              </div>
              {session.isSuccess && <FavoriteNft nftId={nft.id} session={session.data} />}
            </div>
            <p className='font-semibold text-text-accent'>{nft.price} ETH</p>
            <p className='max-w-prose text-sm leading-relaxed text-text-secondary'>{nft.description}</p>
            <dl className='grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 border-y border-border py-4 text-sm'>
              <dt className='text-text-muted'>ID do token</dt><dd>#{nft.tokenId}</dd>
              <dt className='text-text-muted'>Coleção</dt><dd>{nft.collection}</dd>
              <dt className='text-text-muted'>Rede</dt><dd>{nft.network}</dd>
            </dl>
            {session.isPending && <div role='status' className='skeleton h-32 rounded-xl'><span className='sr-only'>Carregando sessão…</span></div>}
            {session.isError && (
              <p role='alert' className='text-sm text-text-coral'>
                Não foi possível consultar a sessão. <button type='button' className='underline' onClick={() => void session.refetch()}>Tentar novamente</button>
              </p>
            )}
            {session.isSuccess && <NftPurchase nft={nft} session={session.data} />}
          </div>
        </div>
        <NftDescription nft={nft} />
      </article>
      {nft.related.length > 0 && (
        <section aria-labelledby='related-title' className='mt-8 border-t border-border pt-8'>
          <h2 id='related-title' className='mb-5 text-lg font-bold'>Mais desta coleção</h2>
          <div className='grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5'>
            {nft.related.map(item => <NftCard key={item.id} nft={item} index={6} />)}
          </div>
        </section>
      )}
    </>
  );
}

export function NftDetails() {
  const { nftId } = detail.useParams();
  const result = useQuery({
    queryKey: ['nft', nftId],
    queryFn: ({ signal }) => fetchNft(nftId, signal),
  });

  const missing = axios.isAxiosError(result.error) && result.error.response?.status === 404;

  return (
    <main className='mx-auto max-w-300 px-5 pb-12 sm:px-8'>
      <nav aria-label='Navegação do detalhe' className='py-5 sm:py-8'>
        <Link to='/' className='inline-flex min-h-10 items-center gap-2 rounded-md text-sm text-text-accent hover:text-foreground'>
          <ChevronLeft size={18} aria-hidden />
          Voltar ao catálogo
        </Link>
      </nav>
      {result.isPending && <DetailSkeleton />}
      {result.isError && (
        <div role='alert' className='grid justify-items-start gap-4 rounded-xl border border-border bg-card p-6'>
          <h1 className='text-xl font-bold'>{missing ? 'NFT não encontrado' : 'Não foi possível carregar o NFT'}</h1>
          {!missing && <Button onClick={() => void result.refetch()} disabled={result.isFetching}>Tentar novamente</Button>}
        </div>
      )}
      {result.isSuccess && <DetailContent key={result.data.id} nft={result.data} />}
    </main>
  );
}

