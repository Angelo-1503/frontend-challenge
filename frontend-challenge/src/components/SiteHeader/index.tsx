import { useQuery } from '@tanstack/react-query';
import { Link, useLocation, useNavigate } from '@tanstack/react-router';
import { House, LayoutGrid, Search, ShoppingCart, UserRound } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { fetchCart } from '../../adapters/shoppingApi';
import { parseCatalogSearch } from '../../models/NftModel';
import { sessionOptions } from '../../state/session';
import { AccountAccess } from '../AccountAccess';

function useCartCount() {
  const session = useQuery(sessionOptions);
  const cart = useQuery({
    queryKey: ['cart', session.data?.id ?? 'guest'],
    queryFn: ({ signal }) => fetchCart(signal),
    enabled: session.isSuccess,
  });
  return cart.data?.reduce((total, item) => total + item.quantity, 0) ?? 0;
}

export function CartLink({ className = '' }: { className?: string }) {
  const count = useCartCount();
  const label = count === 0 ? 'Carrinho vazio' : 'Carrinho com ' + count + (count === 1 ? ' item' : ' itens');

  return (
    <Link to='/cart' aria-label={label} className={'relative grid size-11 place-items-center rounded-md text-foreground hover:text-text-accent ' + className}>
      <ShoppingCart size={24} strokeWidth={1.75} aria-hidden />
      {count > 0 && (
        <span aria-hidden className='absolute top-1.5 right-0.5 grid min-w-4 place-items-center rounded-full border-2 border-background bg-primary px-0.5 text-[.625rem] leading-3 font-medium text-ink'>
          {count > 99 ? '99+' : count}
        </span>
      )}
    </Link>
  );
}

/** Navega para o catálogo preservando os demais filtros quando já estiver na página inicial. */
function useCatalogSearch() {
  const navigate = useNavigate();
  const pathname = useLocation({ select: location => location.pathname });
  return (value: string) => void navigate({
    to: '/',
    search: previous => ({
      ...(pathname === '/' ? parseCatalogSearch(previous) : {}),
      q: value.trim() || undefined,
      page: undefined,
    }),
    hash: 'catalogo',
    resetScroll: false,
  });
}

function HeaderSearch({ mobile = false }: { mobile?: boolean }) {
  const query = useLocation({ select: location => location.pathname === '/' ? (location.search as { q?: string }).q ?? '' : '' });
  const [open, setOpen] = useState(query !== '');
  const input = useRef<HTMLInputElement>(null);
  const search = useCatalogSearch();
  const inputId = useId();
  const expanded = mobile || open || query !== '';

  useEffect(() => {
    if (input.current && document.activeElement !== input.current) input.current.value = query;
  }, [query]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    search(String(new FormData(event.currentTarget).get('q') ?? ''));
  }

  return (
    <form role='search' onSubmit={submit} className={mobile
      ? 'flex min-w-0 flex-1 flex-row-reverse items-center rounded-lg border border-border bg-card'
      : 'flex items-center'}>
      <label htmlFor={inputId} className='sr-only'>Explorar coleções</label>
      <input
        id={inputId}
        ref={input}
        name='q'
        type='search'
        maxLength={100}
        defaultValue={query}
        placeholder='Explorar coleções'
        hidden={!expanded}
        onKeyDown={event => {
          if (event.key === 'Escape' && !event.currentTarget.value) setOpen(false);
        }}
        className={mobile
          ? 'min-h-11 min-w-0 flex-1 rounded-r-lg bg-transparent pr-3 text-sm placeholder:text-text-muted'
          : 'h-9 w-48 rounded-md border border-border-soft bg-card px-3 text-sm placeholder:text-text-muted'}
      />
      <button
        // Sempre 'button': trocar para 'submit' no mesmo clique faria o formulário enviar a busca vazia.
        type='button'
        aria-label={expanded ? 'Buscar NFTs' : 'Abrir busca'}
        aria-expanded={mobile ? undefined : expanded}
        aria-controls={inputId}
        onClick={event => {
          if (expanded) {
            event.currentTarget.form?.requestSubmit();
            return;
          }
          setOpen(true);
          requestAnimationFrame(() => input.current?.focus());
        }}
        className='grid size-11 place-items-center rounded-md text-foreground hover:text-text-accent'
      >
        <Search size={20} strokeWidth={2} aria-hidden />
      </button>
    </form>
  );
}

const navItem = 'relative flex h-full items-center text-base';
const activeNav = navItem + ' font-bold text-text-accent after:absolute after:inset-x-0 after:-bottom-px after:h-0.75 after:bg-primary';
const idleNav = navItem + ' text-foreground hover:text-text-accent';

function UpcomingNavItem({ children }: { children: string }) {
  return (
    <span className={idleNav + ' cursor-not-allowed text-foreground/70 hover:text-foreground/70'} title='Em breve'>
      {children}<span className='sr-only'> (em breve)</span>
    </span>
  );
}

export function CatalogHeader({ filters }: { filters: ReactNode }) {
  return (
    <div className='flex items-center gap-2 pt-9 pb-3 sm:justify-end sm:pt-3 lg:hidden'>
      <div className='flex min-w-0 flex-1 sm:hidden'><HeaderSearch mobile /></div>
      {filters}
    </div>
  );
}

export function SiteHeader() {
  const pathname = useLocation({ select: location => location.pathname });
  const market = pathname.startsWith('/nfts');

  return (
    <header className='hidden border-b border-primary/30 sm:block'>
      <div className='flex h-11.25 items-stretch gap-6'>
        <Link to='/' className='flex w-40 shrink-0 items-center text-sm font-bold text-foreground' aria-label='Kurio, início'>
          KURIO
        </Link>
        <nav aria-label='Navegação principal' className='mx-auto hidden items-stretch gap-10 lg:flex'>
          <Link to='/' className={pathname === '/' ? activeNav : idleNav} aria-current={pathname === '/' ? 'page' : undefined}>Início</Link>
          <Link to='/' hash='catalogo' className={market ? activeNav : idleNav} aria-current={market ? 'page' : undefined}>Mercado</Link>
          <UpcomingNavItem>Criadores</UpcomingNavItem>
          <UpcomingNavItem>Aprenda</UpcomingNavItem>
        </nav>
        <div className='ml-auto flex items-center gap-2 pb-2 lg:ml-0 lg:gap-3'>
          <HeaderSearch />
          <CartLink />
          <AccountAccess />
        </div>
      </div>
    </header>
  );
}

export function MobileNavigation() {
  const pathname = useLocation({ select: location => location.pathname });
  const item = 'grid size-11 place-items-center rounded-full';
  const tone = (active: boolean) => item + (active ? ' text-text-accent' : ' text-text-secondary');

  return (
    <nav
      aria-label='Navegação mobile'
      className='fixed inset-x-0 bottom-0 z-10 mx-auto flex max-w-125 items-end justify-between bg-card px-6 pt-2 pb-[max(.75rem,env(safe-area-inset-bottom))] sm:hidden'
    >
      <Link to='/' aria-label='Início' className={tone(pathname === '/')}><House size={20} aria-hidden /></Link>
      <Link to='/' hash='catalogo' aria-label='Catálogo' className={tone(false)}><Search size={20} aria-hidden /></Link>
      <Link
        to='/'
        hash='catalogo'
        aria-label='Coleções'
        className='-mt-9 grid size-16 place-items-center rounded-full bg-linear-to-b from-primary-light to-primary-dark text-foreground shadow-lg shadow-black/40'
      >
        <LayoutGrid size={24} aria-hidden />
      </Link>
      <CartLink className={tone(pathname === '/cart')} />
      <MobileAccountLink className={tone(pathname === '/profile')} />
    </nav>
  );
}

function MobileAccountLink({ className }: { className: string }) {
  const session = useQuery(sessionOptions);
  const current = useLocation({ select: location => location.href });

  // Logado: perfil e "Sair da conta" ficam acessíveis também no mobile, onde o header não aparece.
  if (session.data) return <AccountAccess />;
  return (
    <Link to='/login' search={{ returnTo: current }} aria-label='Entrar na conta' className={className}>
      <UserRound size={20} aria-hidden />
    </Link>
  );
}
