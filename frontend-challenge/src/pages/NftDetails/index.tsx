import { useQuery } from '@tanstack/react-query';
import { getRouteApi, Link } from '@tanstack/react-router';
import { errorStatus } from '../../adapters/http';
import { ChevronLeft, Star } from 'lucide-react';
import { Tabs } from 'radix-ui';
import { fetchNft } from '../../adapters/catalogApi';
import { sessionOptions } from '../../state/session';
import { FavoriteNft } from '../../components/FavoriteNft';
import { NftGallery } from '../../components/NftGallery';
import { NftPurchase } from '../../components/NftPurchase';
import { RelatedNfts } from '../../components/RelatedNfts';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { Button } from '../../components/ui/Button';
import type { NftDetails as NftDetailsModel } from '../../models/NftModel';
import { NftShare } from './NftShare';

const detail = getRouteApi('/site/nfts/$nftId');
const detailGrid = 'grid items-start gap-3 sm:gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.04fr)]';
const tabClass = 'min-h-11 border-b-2 border-transparent pr-2 text-left text-sm text-foreground sm:text-base data-[state=active]:border-primary data-[state=active]:font-bold data-[state=active]:text-text-accent';
const ratingFormat = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });

function DetailSkeleton() {
  return (
    // min-h-svh: o detalhe carregado é mais alto que a tela; reservar a altura evita o salto do rodapé.
    <div role='status' className={detailGrid + ' min-h-svh'}>
      <span className='sr-only'>Carregando NFT…</span>
      <div className='lg:pl-31' aria-hidden='true'>
        <div className='skeleton aspect-square w-full max-w-[448px] rounded-2xl' />
      </div>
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
  const paragraphs = nft.details?.paragraphs ?? [nft.description];
  const facts = nft.details?.facts ?? [{ label: 'Rede', text: nft.network }];

  return (
    <Tabs.Root defaultValue='details' className='mt-12 lg:mt-24'>
      <Tabs.List aria-label='Informações da obra' className='flex flex-wrap gap-x-4 border-b border-border sm:gap-x-8'>
        <Tabs.Trigger value='details' className={tabClass}>Detalhes do NFT</Tabs.Trigger>
        <Tabs.Trigger value='reviews' className={tabClass}>
          Avaliações de colecionadores ({nft.rating?.count ?? 0})
        </Tabs.Trigger>
      </Tabs.List>
      <Tabs.Content value='details' className='space-y-4 rounded-sm pt-3 text-sm leading-6 text-text-secondary sm:pt-4'>
        <div className='space-y-5 sm:space-y-6'>
          {paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
        </div>
        <dl className='space-y-3.5'>
          {facts.map(fact => (
            <div key={fact.label}>
              <dt className='font-bold text-foreground'>{fact.label}:</dt>
              <dd>{fact.text}</dd>
            </div>
          ))}
        </dl>
      </Tabs.Content>
      <Tabs.Content value='reviews' className='space-y-2 rounded-sm pt-4 text-sm leading-6 text-text-secondary'>
        {nft.rating ? (
          <>
            <p className='flex items-center gap-2'>
              <Star size={18} className='fill-primary text-primary' aria-hidden />
              <strong className='text-foreground'>{ratingFormat.format(nft.rating.average)} de 5</strong>
              <span>· {nft.rating.count} avaliações</span>
            </p>
            <p>Os comentários individuais não estão disponíveis nesta demonstração.</p>
          </>
        ) : <p>Este NFT ainda não tem avaliações.</p>}
      </Tabs.Content>
    </Tabs.Root>
  );
}

function NftRating({ rating, compact }: {
  rating: NonNullable<NftDetailsModel['rating']>;
  compact?: boolean;
}) {
  return (
    <span className={compact
      ? 'flex shrink-0 items-center gap-1 rounded-full border border-primary/60 px-1.5 py-0.5 text-xs sm:hidden'
      : 'hidden items-center gap-2 text-sm sm:flex'}>
      <span className='sr-only'>{rating.average} de 5 em {rating.count} avaliações</span>
      <span aria-hidden='true' className='flex items-center gap-1'>
        {Array.from({ length: compact ? 1 : 5 }, (_, index) => (
          <Star key={index} size={compact ? 12 : 16} className={index < Math.floor(rating.average)
            ? 'fill-primary text-primary'
            : 'fill-text-secondary text-text-secondary'} />
        ))}
        <span className='text-foreground'>
          {compact ? rating.average + '(' + rating.count + ')' : rating.count + ' avaliações de colecionadores'}
        </span>
      </span>
    </span>
  );
}

function NftMetadata({ nft }: { nft: NftDetailsModel }) {
  const attributes = nft.attributes.filter(attribute => attribute.name !== 'Estilo' && attribute.name !== 'Coleção');

  return (
    <dl aria-label='Dados do NFT' className='space-y-2 text-sm text-text-secondary'>
      <div className='flex flex-wrap gap-x-2'><dt>ID do token:</dt><dd>#{nft.tokenId}</dd></div>
      <div className='flex flex-wrap gap-x-2'><dt>Coleção:</dt><dd>{nft.collection}</dd></div>
      <div className='flex flex-wrap gap-x-2'><dt>Atributos:</dt><dd>{attributes.map(attribute => attribute.value).join(', ')}</dd></div>
      <div className='flex flex-wrap gap-x-2'><dt>Rede:</dt><dd>{nft.network}</dd></div>
    </dl>
  );
}

function DetailContent({ nft }: { nft: NftDetailsModel }) {
  const session = useQuery(sessionOptions);
  // Um único controle de favorito por vez: círculo sobre a imagem no mobile, botão "Favoritar" ao lado de COMPRAR no desktop.
  const mobile = useMediaQuery('(max-width: 639.98px)');
  const favorite = session.isSuccess
    ? <FavoriteNft nftId={nft.id} session={session.data} variant={mobile ? 'icon' : 'button'} />
    : null;

  return (
    <>
      <article aria-labelledby='nft-title'>
        <div className={detailGrid}>
          <NftGallery title={nft.title} gallery={nft.gallery} />
          {/* Mobile: folha de detalhes de largura total sobre a base da imagem, como no Figma. */}
          <div className='relative min-w-0 space-y-3.5 max-sm:-mx-6 max-sm:-mt-8 max-sm:rounded-t-[28px] max-sm:bg-card max-sm:px-6 max-sm:pt-8 max-sm:pb-6'>
            <div className='flex items-center justify-between gap-2'>
              <h1 id='nft-title' className='text-xl font-bold text-text-primary sm:text-[1.75rem] sm:leading-9'>{nft.title}</h1>
              {nft.rating && <NftRating rating={nft.rating} compact />}
            </div>
            <div className='hidden items-center justify-between gap-3 border-b border-border pb-3 sm:flex'>
              <span className='text-2xl font-bold text-text-accent'>{nft.price} ETH</span>
              {nft.rating && <NftRating rating={nft.rating} />}
            </div>
            <div className='space-y-1'>
              <h2 className='hidden text-sm font-bold text-foreground sm:block'>Sobre este NFT:</h2>
              <p className='max-w-prose text-sm leading-relaxed text-text-secondary'>{nft.description}</p>
            </div>
            <NftPurchase nft={nft} session={session.data} metadata={<NftMetadata nft={nft} />} favorite={mobile ? undefined : favorite} />
            <NftShare title={nft.title} />
            {session.isPending && <p role='status' className='sr-only'>Carregando sessão…</p>}
            {session.isError && (
              <p role='alert' className='text-sm text-text-coral'>
                Não foi possível consultar a sessão. <button type='button' className='underline' onClick={() => void session.refetch()}>Tentar novamente</button>
              </p>
            )}
          </div>
        </div>
        <NftDescription nft={nft} />
      </article>
      {nft.related.length > 0 && (
        <div className='mt-12 sm:mt-24'><RelatedNfts items={nft.related} title='Mais desta coleção' /></div>
      )}
      {mobile && favorite && <div className='absolute top-3.5 right-6 z-10'>{favorite}</div>}
    </>
  );
}

export function NftDetails() {
  const { nftId } = detail.useParams();
  const result = useQuery({
    queryKey: ['nft', nftId],
    queryFn: ({ signal }) => fetchNft(nftId, signal),
  });

  const missing = errorStatus(result.error) === 404;

  return (
    <main className='relative mx-auto max-w-[1264px] px-6 pb-12 sm:px-8'>
      {/* Mobile: fundo em degradê atrás do topo (voltar, favorito e imagem), como no Figma. */}
      <div aria-hidden className='absolute inset-x-0 top-0 -z-10 h-126.5 bg-linear-to-b from-surface-raised to-background sm:hidden' />
      <nav aria-label='Navegação do detalhe' className='py-3.5 sm:pt-7 sm:pb-2'>
        <Link to='/' aria-label='Voltar ao catálogo' className='touch-target relative inline-flex size-8.75 items-center justify-center rounded-full border border-border bg-surface-raised text-foreground hover:text-text-accent sm:hidden'>
          <ChevronLeft size={18} aria-hidden />
        </Link>
        <div className='hidden items-center gap-2 text-sm text-foreground sm:flex'>
          <Link to='/' className='rounded-sm hover:text-text-accent'>Início</Link>
          <span aria-hidden='true'>/</span>
          <Link to='/' hash='catalogo' className='rounded-sm hover:text-text-accent'>Mercado</Link>
        </div>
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

