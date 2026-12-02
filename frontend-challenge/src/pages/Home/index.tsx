import { useQuery } from '@tanstack/react-query';
import { getRouteApi } from '@tanstack/react-router';
import { ChevronLeft, ChevronRight, SlidersHorizontal, X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { fetchCatalog, fetchFeaturedNfts } from '../../adapters/catalogApi';
import { CatalogFilters } from '../../components/CatalogFilters';
import { FeaturedNfts } from '../../components/FeaturedNfts';
import { NftCard } from '../../components/NftCard';
import { MobileNavigation, SiteHeader } from '../../components/SiteHeader';
import { Button } from '../../components/ui/Button';
import { sorts } from '../../models/NftModel';
import type { CatalogSearch } from '../../models/NftModel';

const home = getRouteApi('/');

const catalogViews = [
  ['all', 'Todos os NFTs'],
  ['new', 'Novos lançamentos'],
  ['trending', 'Em alta'],
] as const;

const sortLabels = {
  recent: 'Mais recentes',
  'price-asc': 'Menor preço',
  'price-desc': 'Maior preço',
  popular: 'Mais populares',
};

function CatalogSkeleton() {
  return (
    <div className='grid grid-cols-2 gap-4 lg:grid-cols-3' aria-hidden='true'>
      {Array.from({ length: 6 }, (_, index) => (
        <div key={index}>
          <div className='skeleton aspect-square rounded-xl' />
          <div className='skeleton mt-3 h-4 w-3/4 rounded-sm' />
          <div className='skeleton mt-2 h-3 w-1/3 rounded-sm' />
        </div>
      ))}
    </div>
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

  function updateFilters(patch: Partial<CatalogSearch>) {
    void navigate({
      search: previous => ({ ...previous, ...patch, page: undefined }),
      resetScroll: false,
    });
  }

  function clearFilters() {
    updateFilters({ collection: undefined, rarity: undefined, maxPrice: undefined, available: undefined });
  }

  function goToPage(nextPage: number) {
    void navigate({
      search: previous => ({ ...previous, page: nextPage === 1 ? undefined : nextPage }),
      resetScroll: false,
    });
  }

  const filters = { value: search, onChange: updateFilters, onClear: clearFilters };
  const featured = highlights.data ?? [];

  return (
    <div className='mx-auto max-w-300 px-5 pb-24 sm:px-8 sm:pb-0'>
      <a
        href='#catalogo'
        className='sr-only z-30 focus:not-sr-only focus:absolute focus:top-2 focus:rounded-md focus:bg-card focus:p-3'
      >
        Ir para o catálogo
      </a>
      <SiteHeader search={search.q ?? ''} onSearch={q => updateFilters({ q: q.trim() || undefined })} filters={
        <Dialog.Root>
          <Dialog.Trigger asChild>
            <Button size='icon' className='rounded-xl lg:hidden' aria-label='Abrir filtros'>
              <SlidersHorizontal size={18} aria-hidden />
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
              <CatalogFilters {...filters} idPrefix='mobile' />
              <Dialog.Close asChild><Button>Ver resultados</Button></Dialog.Close>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      } />
      <main>
        <FeaturedNfts items={featured} loading={highlights.isPending} />
        <section id='catalogo' aria-labelledby='catalog-title' className='mt-5 grid scroll-mt-5 gap-6 lg:mt-16 lg:grid-cols-[13rem_minmax(0,1fr)]'>
          <aside aria-label='Filtros do catálogo' className='hidden self-start rounded-xl border border-border bg-card p-4 lg:block'>
            <h2 className='mb-5 text-base font-bold'>Filtros</h2>
            <CatalogFilters {...filters} idPrefix='desktop' />
          </aside>
          <div className='min-w-0'>
            <div className='mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2'>
              <h2 id='catalog-title' className='sr-only'>Catálogo de NFTs</h2>
              <div aria-label='Seleção do catálogo' className='flex flex-wrap gap-x-3 gap-y-1 sm:gap-x-5'>
                {catalogViews.map(([value, label]) => (
                  <button
                    key={value}
                    type='button'
                    aria-pressed={view === value}
                    onClick={() => updateFilters({ view: value === 'all' ? undefined : value })}
                    className={'min-h-10 border-b-2 text-[.69rem] font-semibold sm:text-sm ' + (
                      view === value ? 'border-primary text-text-accent' : 'border-transparent text-text-secondary hover:text-foreground'
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className='flex min-h-10 items-center gap-2 text-xs text-text-secondary'>
                <label htmlFor='catalog-sort'>Ordenar por</label>
                <select
                  id='catalog-sort'
                  value={search.sort ?? (view === 'trending' ? 'popular' : 'recent')}
                  onChange={event => updateFilters({ sort: sorts.find(sort => sort === event.target.value) })}
                  className='min-h-9 rounded-md border border-input bg-background px-2 text-xs text-foreground'
                >
                  {sorts.map(sort => <option key={sort} value={sort}>{sortLabels[sort]}</option>)}
                </select>
              </div>
            </div>
            <p role='status' className='mb-3 text-xs text-text-muted'>
              {catalog.isPending && 'Carregando NFTs…'}
              {catalog.isSuccess && (
                catalog.isFetching ? 'Atualizando catálogo…' :
                  catalog.data.total + (catalog.data.total === 1 ? ' NFT encontrado' : ' NFTs encontrados')
              )}
            </p>
            {catalog.isPending && <CatalogSkeleton />}
            {catalog.isError && (
              <div role='alert' className='grid justify-items-start gap-4 rounded-xl border border-border bg-card p-6'>
                <p>Não foi possível carregar o catálogo.</p>
                <Button onClick={() => void catalog.refetch()} disabled={catalog.isFetching}>Tentar novamente</Button>
              </div>
            )}
            {catalog.isSuccess && (catalog.data.items.length > 0 ? (
              <div className='grid grid-cols-2 gap-x-3 gap-y-4 sm:gap-5 lg:grid-cols-3'>
                {catalog.data.items.map((nft, index) => <NftCard key={nft.id} nft={nft} index={index} />)}
              </div>
            ) : (
              <div className='grid justify-items-start gap-4 rounded-xl border border-border bg-card p-6'>
                <p>{page === 1 ? 'Nenhum NFT corresponde à busca.' : 'Esta página não tem resultados.'}</p>
                <Button
                  variant='outline'
                  onClick={() => updateFilters({ q: undefined, collection: undefined, rarity: undefined, available: undefined, maxPrice: undefined, view: undefined })}
                >
                  Ver todos os NFTs
                </Button>
              </div>
            ))}
            {catalog.isSuccess && catalog.data.pages > 1 && (
              <nav aria-label='Paginação do catálogo' className='mt-6 flex items-center justify-end gap-2'>
                <Button variant='outline' size='icon' aria-label='Página anterior' disabled={page <= 1} onClick={() => goToPage(page - 1)}>
                  <ChevronLeft size={18} aria-hidden />
                </Button>
                <span className='min-w-20 text-center text-xs text-text-secondary'>Página {page} de {catalog.data.pages}</span>
                <Button variant='outline' size='icon' aria-label='Próxima página' disabled={page >= catalog.data.pages} onClick={() => goToPage(page + 1)}>
                  <ChevronRight size={18} aria-hidden />
                </Button>
              </nav>
            )}
          </div>
        </section>
        {featured.length > 0 && (
          <section id='curadoria' aria-labelledby='curation-title' className='mt-12 scroll-mt-8 border-t border-border py-10 lg:mt-20'>
            <h2 id='curation-title' className='mb-5 text-xl font-bold'>Seleção da curadoria</h2>
            <div className='grid grid-cols-2 gap-4 sm:grid-cols-4'>
              {featured.map(nft => <NftCard key={nft.id} nft={nft} index={6} />)}
            </div>
          </section>
        )}
      </main>
      <footer className='mt-8 flex flex-wrap justify-between gap-4 border-t border-border py-6 text-xs text-text-secondary'>
        <span className='font-bold text-text-primary'>KURIO.</span>
        <span>Marketplace de arte digital</span>
      </footer>
      <MobileNavigation />
    </div>
  );
}

