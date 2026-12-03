import { Link } from '@tanstack/react-router';
import { ArrowUpRight, House, Search, ShoppingCart } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Button } from '../ui/Button';
import { AccountAccess } from '../AccountAccess';

interface SiteHeaderProps {
  search: string;
  onSearch: (value: string) => void;
  filters?: ReactNode;
}

export function SiteHeader({ search, onSearch, filters }: SiteHeaderProps) {
  const searchInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchInput.current) searchInput.current.value = search;
  }, [search]);

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSearch(String(new FormData(event.currentTarget).get('q') ?? ''));
  }

  return (
    <header className='flex items-center gap-2 py-4 sm:gap-6 sm:py-6'>
      <Link to='/' className='hidden shrink-0 rounded-sm text-lg font-bold tracking-tight sm:inline-block' aria-label='Kurio, início'>
        KURIO<span className='text-primary'>.</span>
      </Link>
      <nav aria-label='Navegação principal' className='hidden items-center gap-6 text-xs lg:flex'>
        <Link to='/' className='text-text-accent'>Início</Link>
        <a href='#catalogo' className='text-text-secondary hover:text-foreground'>Coleções</a>
        <a href='#curadoria' className='text-text-secondary hover:text-foreground'>Curadoria</a>
      </nav>
      <form role='search' onSubmit={handleSearch} className='flex min-w-0 flex-1 items-center rounded-xl border border-border bg-card sm:ml-auto sm:max-w-80 sm:rounded-md'>
        <label htmlFor='market-search' className='sr-only'>Explorar coleções</label>
        <button type='submit' aria-label='Buscar NFTs' className='grid size-11 shrink-0 place-items-center rounded-l-xl text-text-secondary'>
          <Search size={18} aria-hidden />
        </button>
        <input
          id='market-search'
          ref={searchInput}
          name='q'
          type='search'
          maxLength={100}
          defaultValue={search}
          placeholder='Explorar coleções'
          className='min-h-11 min-w-0 flex-1 rounded-r-xl bg-transparent pr-3 text-sm placeholder:text-text-muted'
        />
      </form>
      {filters}
      <Button asChild size='icon' variant='ghost' className='hidden sm:inline-flex'>
        <Link to='/cart' aria-label='Carrinho'><ShoppingCart size={20} aria-hidden /></Link>
      </Button>
      <div className='hidden sm:block'><AccountAccess /></div>
    </header>
  );
}

export function MobileNavigation() {
  return (
    <nav
      aria-label='Navegação mobile'
      className='fixed inset-x-0 bottom-0 z-10 mx-auto flex max-w-125 justify-around rounded-t-3xl border border-border bg-card px-3 pt-2 pb-[max(.5rem,env(safe-area-inset-bottom))] sm:hidden'
    >
      <Button asChild size='icon' variant='ghost'>
        <Link to='/' aria-label='Início'><House size={20} aria-hidden /></Link>
      </Button>
      <Button asChild size='icon' variant='ghost'>
        <a href='#catalogo' aria-label='Catálogo'><Search size={20} aria-hidden /></a>
      </Button>
      <Button asChild size='icon' variant='ghost'>
        <a href='#curadoria' aria-label='Curadoria'><ArrowUpRight size={20} aria-hidden /></a>
      </Button>
      <Button asChild size='icon' variant='ghost'>
        <Link to='/cart' aria-label='Carrinho'><ShoppingCart size={20} aria-hidden /></Link>
      </Button>
      <AccountAccess />
    </nav>
  );
}


