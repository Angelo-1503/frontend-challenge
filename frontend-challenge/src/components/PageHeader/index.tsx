import { Link } from '@tanstack/react-router';
import type { LinkProps } from '@tanstack/react-router';
import { ChevronLeft } from 'lucide-react';

interface PageHeaderProps {
  /** Último item da trilha "Início / Mercado / …" no desktop. */
  current: string;
  /** Título visível no mobile e nome acessível da página no desktop. */
  title: string;
  back: { to: LinkProps['to']; label: string };
}

/** Desktop: trilha de navegação, como no Figma. Mobile: botão de voltar circular e título centralizado. */
export function PageHeader({ current, title, back }: PageHeaderProps) {
  return (
    <header className='relative mt-8 mb-4 flex min-h-11 items-center justify-center sm:m-0 sm:block sm:min-h-0 sm:pb-3'>
      <Link
        to={back.to}
        aria-label={back.label}
        className='touch-target absolute top-1/2 left-0 grid size-8.75 -translate-y-1/2 place-items-center rounded-full border border-border bg-surface-raised text-foreground hover:text-text-accent sm:hidden'
      >
        <ChevronLeft size={18} aria-hidden />
      </Link>
      <nav aria-label='Trilha de navegação' className='hidden sm:block'>
        <ol className='flex text-[.9375rem] leading-4 font-bold text-foreground'>
          <li><Link to='/' className='hover:text-text-accent'>Início</Link><span aria-hidden className='mx-1.5'>/</span></li>
          <li><Link to='/' hash='catalogo' className='hover:text-text-accent'>Mercado</Link><span aria-hidden className='mx-1.5'>/</span></li>
          <li aria-current='page'>{current}</li>
        </ol>
      </nav>
      {/* O Figma desktop mostra só a trilha; o título fica disponível para leitores de tela. */}
      <h1 className='px-11 text-center text-xl leading-5 font-bold text-foreground max-[400px]:text-lg sm:sr-only'>{title}</h1>
    </header>
  );
}
