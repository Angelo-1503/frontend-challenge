import { useQuery } from '@tanstack/react-query';
import { getRouteApi, Link, Outlet } from '@tanstack/react-router';
import { ChevronDown, ChevronLeft, ChevronRight, Search, SlidersHorizontal, X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { useEffect, useRef } from 'react';
import type { FormEvent } from 'react';
import { fetchCatalog, fetchCatalogFacets, fetchFeaturedNfts } from '../../adapters/catalogApi';
import { CatalogFilters } from '../../components/CatalogFilters';
import { FeaturedNfts } from '../../components/FeaturedNfts';
import { NftCard } from '../../components/NftCard';
import { NftArtwork } from '../../components/NftArtwork';
import { MobileNavigation } from '../../components/SiteHeader';
import { Button } from '../../components/ui/Button';
import { sorts } from '../../models/NftModel';
import type { CatalogSearch, Nft } from '../../models/NftModel';
import { EditorialSections } from './EditorialSections';

const home = getRouteApi('/site/catalog');

const catalogViews = [
  ['all', 'Todos os NFTs'],
  ['new', 'Novos lançamentos'],
  ['trending', 'Em alta'],
] as const;

const sortLabels = {
  recent: 'Listados recentemente',
  'price-asc': 'Menor preço',
  'price-desc': 'Maior preço',
  popular: 'Mais populares',
};

function CatalogSort({ id, value, onChange }: {
  id: string;
  value: NonNullable<CatalogSearch['sort']>;
  onChange: (value: CatalogSearch['sort']) => void;
}) {
  return (
    <div className='flex min-h-10 items-center gap-1 text-[.9375rem] text-foreground'>
      <label htmlFor={id}>Ordenar por<span aria-hidden>:</span></label>
      <span className='relative inline-flex items-center'>
        <select
          id={id}
          value={value}
          onChange={event => onChange(sorts.find(sort => sort === event.target.value))}
          className='min-h-9 appearance-none rounded-sm bg-transparent pr-6 pl-1 text-[.9375rem] text-foreground [&>option]:bg-card'
        >
          {sorts.map(sort => <option key={sort} value={sort}>{sortLabels[sort]}</option>)}
        </select>
        <ChevronDown size={16} aria-hidden className='pointer-events-none absolute right-1 text-foreground' />
      </span>
    </div>
  );
}

function CatalogSkeleton() {
  return (
    <div className='grid grid-cols-2 gap-x-4 gap-y-6 sm:gap-x-8 sm:gap-y-18 lg:grid-cols-3' aria-hidden='true'>
      {Array.from({ length: 6 }, (_, index) => (
        <div key={index} className={index % 2 === 1 ? 'max-sm:translate-y-8' : ''}>
          <div className='skeleton aspect-[175/200] rounded-[20px] sm:aspect-[258/300] sm:rounded-none' />
          <div className='skeleton mt-3 h-4 w-3/4 rounded-sm' />
          <div className='skeleton mt-3 h-4 w-1/3 rounded-sm' />
        </div>
      ))}
    </div>
  );
}

function pageList(current: number, total: number) {
  const start = Math.max(1, Math.min(current - 1, total - 3));
  return Array.from({ length: Math.min(4, total) }, (_, index) => start + index);
}

function Pagination({ page, pages, onPage }: { page: number; pages: number; onPage: (page: number) => void }) {
  const box = 'grid size-8.75 place-items-center rounded-sm text-lg';
  return (
    <nav aria-label='Paginação do catálogo' className='mt-12 flex items-center justify-end gap-2 sm:mt-22'>
      <span className='sr-only'>Página {page} de {pages}</span>
      {page > 1 && (
        <button type='button' aria-label='Página anterior' onClick={() => onPage(page - 1)} className={box + ' border border-border hover:border-primary'}>
          <ChevronLeft size={18} aria-hidden />
        </button>
      )}
      {pageList(page, pages).map(number => (
        <button
          key={number}
          type='button'
          aria-label={'Página ' + number}
          aria-current={number === page ? 'page' : undefined}
          onClick={() => onPage(number)}
          className={box + (number === page ? ' bg-primary font-bold text-ink' : ' border border-border text-foreground hover:border-primary')}
        >
          {number}
        </button>
      ))}
      <button
        type='button'
        aria-label='Próxima página'
        disabled={page >= pages}
        onClick={() => onPage(page + 1)}
        className={box + ' border border-border hover:border-primary disabled:opacity-40'}
      >
        <ChevronRight size={18} aria-hidden />
      </button>
    </nav>
  );
}

function MobileSearch({ value, onSearch }: { value: string; onSearch: (value: string) => void }) {
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (input.current && document.activeElement !== input.current) input.current.value = value;
  }, [value]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSearch(String(new FormData(event.currentTarget).get('q') ?? ''));
  }

  return (
    <form id='busca' role='search' onSubmit={submit} className='flex h-11.25 min-w-0 flex-1 items-center gap-2 rounded-[10px] bg-card px-3'>
      <label htmlFor='mobile-market-search' className='sr-only'>Explorar coleções</label>
      <button type='submit' aria-label='Buscar NFTs' className='grid size-6 shrink-0 place-items-center text-secondary'>
        <Search size={20} aria-hidden />
      </button>
      <input
        id='mobile-market-search'
        ref={input}
        name='q'
        type='search'
        maxLength={100}
        defaultValue={value}
        placeholder='Explorar coleções'
        className='h-full min-w-0 flex-1 bg-transparent text-sm font-bold text-foreground placeholder:text-secondary'
      />
    </form>
  );
}

function SidebarFeatured({ nft }: { nft: Nft }) {
  return (
    <section aria-labelledby='sidebar-featured-title' className='overflow-hidden bg-linear-to-b from-primary/10 to-primary/3 pt-6'>
      <h2 id='sidebar-featured-title' className='px-5 text-2xl leading-8 font-bold text-text-accent'>NFT EM DESTAQUE</h2>
      <p className='px-5 pt-4 pb-4 text-center text-[1.375rem] leading-4 font-bold text-foreground'>OFERTA LIMITADA</p>
      <Link
        to='/nfts/$nftId'
        params={{ nftId: nft.id }}
        aria-label={'Ver NFT em destaque: ' + nft.title}
        className='block aspect-[310/368] overflow-hidden rounded-[22px] focus-visible:outline-offset-[-4px]'
      >
        <NftArtwork nft={{ title: nft.title, image: nft.featuredImage ?? nft.image }} decorative lazy />
      </Link>
    </section>
  );
}

export function Home() {
  const search = home.useSearch();
  const navigate = home.useNavigate();
  const page = search.page ?? 1;
  const view = search.view ?? 'all';

  const catalog = useQuery({
    queryKey: ['catalog', search],
    queryFn: ({ signal }) => fetchCatalog(search, signal),
  });
  const highlights = useQuery({
    queryKey: ['featured-nfts'],
    queryFn: ({ signal }) => fetchFeaturedNfts(signal),
  });
  const facets = useQuery({
    queryKey: ['catalog-facets'],
    queryFn: ({ signal }) => fetchCatalogFacets(signal),
  });

  function updateFilters(patch: Partial<CatalogSearch>) {
    void navigate({
      search: previous => ({ ...previous, ...patch, page: undefined }),
      resetScroll: false,
    });
  }

  function goToPage(nextPage: number) {
    void navigate({
      search: previous => ({ ...previous, page: nextPage === 1 ? undefined : nextPage }),
      resetScroll: false,
    });
    document.getElementById('catalogo')?.scrollIntoView({ block: 'start' });
  }

  const filters = { value: search, onChange: updateFilters, facets: facets.data };
  const sorting = {
    value: search.sort ?? (view === 'trending' ? 'popular' : 'recent'),
    onChange: (sort: CatalogSearch['sort']) => updateFilters({ sort }),
  } as const;
  const featured = highlights.data ?? [];
  const sidebarNft = featured.find(nft => nft.featuredImage) ?? featured[0];

  return (
    <div className='mx-auto max-w-[1264px] px-6 sm:px-8'>
      <a
        href='#catalogo'
        className='sr-only z-30 focus:not-sr-only focus:absolute focus:top-2 focus:rounded-md focus:bg-card focus:p-3'
      >
        Ir para o catálogo
      </a>
      <div className='flex items-center gap-2 pt-10 pb-4 sm:hidden'>
        <MobileSearch value={search.q ?? ''} onSearch={q => updateFilters({ q: q.trim() || undefined })} />
        <Dialog.Root>
          <Dialog.Trigger asChild>
            <Button size='icon' className='size-11.25 shrink-0 rounded-[14px] bg-linear-to-b from-primary-light to-primary-dark text-ink' aria-label='Abrir filtros'>
              <SlidersHorizontal size={20} aria-hidden />
            </Button>
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className='fixed inset-0 z-20 bg-black/70' />
            <Dialog.Content className='fixed inset-x-0 bottom-0 z-30 mx-auto grid max-h-[85svh] max-w-lg gap-5 overflow-y-auto rounded-t-2xl border border-border-soft bg-card p-6 shadow-xl'>
              <div className='flex items-center justify-between'>
                <Dialog.Title className='text-lg font-bold'>Filtros</Dialog.Title>
                <Dialog.Close asChild>
                  <Button size='icon' variant='ghost' aria-label='Fechar filtros'><X size={20} aria-hidden /></Button>
                </Dialog.Close>
              </div>
              <Dialog.Description className='sr-only'>Combine os filtros para refinar o catálogo de NFTs.</Dialog.Description>
              <CatalogSort id='mobile-catalog-sort' {...sorting} />
              <CatalogFilters {...filters} idPrefix='mobile' />
              <Dialog.Close asChild><Button>Ver resultados</Button></Dialog.Close>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </div>
      <main className='sm:pt-8'>
        <FeaturedNfts items={featured} loading={highlights.isPending} />
        <section id='catalogo' aria-labelledby='catalog-title' className='mt-4 grid scroll-mt-5 gap-4 sm:mt-24 lg:grid-cols-[310px_minmax(0,1fr)] lg:gap-12'>
          <aside aria-label='Filtros do catálogo' className='hidden self-start lg:grid lg:gap-6'>
            <div className='bg-card p-5'>
              <CatalogFilters {...filters} idPrefix='desktop' />
            </div>
            {sidebarNft && <SidebarFeatured nft={sidebarNft} />}
          </aside>
          <div className='min-w-0'>
            <div className='mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 sm:mb-8'>
              <h2 id='catalog-title' className='sr-only'>Catálogo de NFTs</h2>
              <div aria-label='Seleção do catálogo' className='flex flex-wrap gap-x-3 gap-y-1 max-[360px]:gap-x-2 sm:gap-x-5'>
                {catalogViews.map(([value, label]) => (
                  <button
                    key={value}
                    type='button'
                    aria-pressed={view === value}
                    onClick={() => updateFilters({ view: value === 'all' ? undefined : value })}
                    className={'min-h-8 border-b-2 text-sm sm:text-[.9375rem] sm:font-medium ' + (
                      view === value ? 'border-primary font-bold text-text-accent' : 'border-transparent text-foreground hover:text-text-accent'
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className='hidden sm:block'><CatalogSort id='catalog-sort' {...sorting} /></div>
            </div>
            <p role='status' className={catalog.isSuccess && !catalog.isFetching ? 'sr-only' : 'mb-3 text-xs text-text-muted'}>
              {catalog.isPending && 'Carregando NFTs…'}
              {catalog.isSuccess && (
                catalog.isFetching ? 'Atualizando catálogo…' :
                  catalog.data.total + (catalog.data.total === 1 ? ' NFT encontrado' : ' NFTs encontrados')
              )}
            </p>
            {catalog.isPending && <CatalogSkeleton />}
            {catalog.isError && (
              <div role='alert' className='grid justify-items-start gap-4 rounded-md border border-border bg-card p-6'>
                <p>Não foi possível carregar o catálogo.</p>
                <Button onClick={() => void catalog.refetch()} disabled={catalog.isFetching}>Tentar novamente</Button>
              </div>
            )}
            {catalog.isSuccess && (catalog.data.items.length > 0 ? (
              <div className={'grid grid-cols-2 gap-x-4 gap-y-6 pb-8 transition-opacity sm:gap-x-8 sm:gap-y-18 sm:pb-0 lg:grid-cols-3 max-sm:[&>*:nth-child(even)]:translate-y-8' + (
                catalog.isFetching ? ' opacity-60' : ''
              )}>
                {catalog.data.items.map((nft, index) => <NftCard key={nft.id} nft={nft} index={index} />)}
              </div>
            ) : (
              <div className='grid justify-items-start gap-4 rounded-md border border-border bg-card p-6'>
                <p>{page === 1 ? 'Nenhum NFT corresponde à busca.' : 'Esta página não tem resultados.'}</p>
                <Button
                  variant='outline'
                  onClick={() => updateFilters({
                    q: undefined, collection: undefined, network: undefined, rarity: undefined,
                    available: undefined, minPrice: undefined, maxPrice: undefined, view: undefined,
                  })}
                >
                  Ver todos os NFTs
                </Button>
              </div>
            ))}
            {catalog.isSuccess && catalog.data.pages > 1 && (
              <Pagination page={page} pages={catalog.data.pages} onPage={goToPage} />
            )}
          </div>
        </section>
        <EditorialSections />
      </main>
      <MobileNavigation />
      {/* Modais de login e cadastro (rotas filhas) abrem sobre o catálogo. */}
      <Outlet />
    </div>
  );
}
