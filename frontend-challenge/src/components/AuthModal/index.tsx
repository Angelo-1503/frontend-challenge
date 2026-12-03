import { getRouteApi, Link } from '@tanstack/react-router';
import type { CatalogSearch } from '../../models/NftModel';
import { X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { useState } from 'react';
import type { ReactNode } from 'react';

type AuthMode = 'login' | 'register';

/** Login e cadastro são rotas filhas da Home: o estado do catálogo ao fundo é preservado ao alternar ou fechar. */
const home = getRouteApi('/site/catalog');

function catalogSearch(search: CatalogSearch & { returnTo?: string }): CatalogSearch {
  const catalog = { ...search };
  delete catalog.returnTo;
  return catalog;
}

interface AuthModalProps {
  mode: AuthMode;
  /** Nome acessível do diálogo; o layout mostra as abas "Entrar | Criar conta" no lugar de um título. */
  title: string;
  mobileTitle: string;
  description: string;
  returnTo?: string;
  children: ReactNode;
  footer: ReactNode;
}

export const authInputClass =
  'h-12.5 w-full rounded-[10px] border border-border bg-transparent px-4 text-sm text-foreground placeholder:text-secondary ' +
  'focus:border-primary focus:outline-none focus-visible:outline-none aria-invalid:border-text-coral sm:h-10 sm:rounded-[5px]';

export const authSubmitClass = 'h-15 w-full rounded-[10px] text-base font-bold text-ink sm:h-11.25 sm:rounded-[5px]';

function GoogleIcon() {
  return (
    <svg viewBox='0 0 20 20' className='size-5' aria-hidden>
      <path fill='#4086f4' d='M19.6 10.2c0-.7-.1-1.4-.2-2H10v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3Z' />
      <path fill='#59c36a' d='M10 20c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H1.1v2.6A10 10 0 0 0 10 20Z' />
      <path fill='#ffda2d' d='M4.4 12a6 6 0 0 1 0-3.9V5.4H1.1a10 10 0 0 0 0 9.1L4.4 12Z' />
      <path fill='#ff641a' d='M10 4c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 1.1 5.4l3.3 2.6C5.2 5.8 7.4 4 10 4Z' />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg viewBox='0 0 10 20' className='h-5 w-2.5' aria-hidden>
      <path fill='#3b5999' d='M6.5 20v-9h3l.5-3.5H6.5V5.3c0-1 .3-1.7 1.8-1.7H10V.4A24 24 0 0 0 7.4.3C4.9.3 3.1 1.8 3.1 4.6v2.9H0V11h3.1v9h3.4Z' />
    </svg>
  );
}

/** Login social não faz parte da entrega: exibe um aviso em vez de simular sucesso. */
function SocialSignIn({ onUnavailable }: { onUnavailable: (message: string) => void }) {
  const button = 'flex h-10 w-full items-center justify-center gap-3 rounded-[5px] border border-border text-[.8125rem] font-medium text-text-secondary hover:border-primary hover:text-foreground';
  const unavailable = (provider: string) => () => onUnavailable('O acesso com ' + provider + ' não está disponível nesta demonstração. Use e-mail e senha.');

  return (
    <div className='grid gap-3 sm:pt-6'>
      <div className='flex items-center gap-3 text-[.8125rem] text-foreground'>
        <span aria-hidden className='h-px flex-1 bg-border' />
        Ou continue com
        <span aria-hidden className='h-px flex-1 bg-border' />
      </div>
      <div className='grid gap-4 sm:gap-3 sm:px-20'>
        <button type='button' className={button} onClick={unavailable('Google')}><GoogleIcon /> Continuar com Google</button>
        <button type='button' className={button} onClick={unavailable('Facebook')}><FacebookIcon /> Continuar com Facebook</button>
      </div>
    </div>
  );
}

export function AuthModal({ mode, title, mobileTitle, description, returnTo, children, footer }: AuthModalProps) {
  const navigate = home.useNavigate();
  const catalog = catalogSearch(home.useSearch());
  const [notice, setNotice] = useState('');
  const tab = 'text-xl leading-4 font-medium';

  function close() {
    void navigate({ to: '/', search: catalog, resetScroll: false });
  }

  return (
    <Dialog.Root open onOpenChange={open => { if (!open) close(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className='fixed inset-0 z-40 bg-black/60' />
        <Dialog.Content
          aria-describedby='auth-description'
          onOpenAutoFocus={event => {
            // Foco inicial no primeiro campo do formulário, não no botão de fechar.
            const field = (event.currentTarget as HTMLElement).querySelector<HTMLInputElement>('form input');
            if (field) {
              event.preventDefault();
              field.focus();
            }
          }}
          className={
            'fixed inset-0 z-50 overflow-y-auto bg-background px-7 pt-20 pb-6 focus:outline-none ' +
            'sm:inset-auto sm:top-1/2 sm:left-1/2 sm:max-h-[calc(100svh-2rem)] sm:w-125 sm:-translate-x-1/2 sm:-translate-y-1/2 ' +
            'sm:overflow-x-hidden sm:rounded-lg sm:bg-card sm:px-0 sm:pt-12 sm:pb-0 sm:shadow-2xl sm:shadow-black/50'
          }
        >
          <Dialog.Close
            aria-label='Fechar'
            className='absolute top-4 right-4 grid size-10 place-items-center rounded-md text-primary hover:text-primary-light sm:top-1.5 sm:right-1.5'
          >
            <X size={20} strokeWidth={2.25} aria-hidden />
          </Dialog.Close>

          <p aria-hidden className='grid h-34 place-items-center text-[2rem] font-bold text-foreground sm:hidden'>KURIO</p>
          <Dialog.Title className='sr-only'>{title}</Dialog.Title>
          <p aria-hidden className='mt-10 text-center text-xl leading-4 font-bold text-foreground sm:hidden'>{mobileTitle}</p>

          <nav aria-label='Acesso à conta' className='hidden items-center justify-center gap-2 sm:flex'>
            <Link
              to='/login'
              search={{ ...catalog, returnTo }}
              aria-current={mode === 'login' ? 'page' : undefined}
              className={tab + (mode === 'login' ? ' text-text-accent' : ' text-foreground hover:text-text-accent')}
            >
              Entrar
            </Link>
            <span aria-hidden className='h-5 w-px bg-text-coral' />
            <Link
              to='/register'
              search={{ ...catalog, returnTo }}
              aria-current={mode === 'register' ? 'page' : undefined}
              className={tab + (mode === 'register' ? ' text-text-accent' : ' text-foreground hover:text-text-accent')}
            >
              Criar conta
            </Link>
          </nav>
          <p id='auth-description' className='max-sm:sr-only sm:mt-10 sm:px-12 sm:text-center sm:text-[.8125rem] sm:leading-4 sm:text-foreground'>
            {description}
          </p>

          <div className='mt-10 sm:mt-0 sm:px-20 sm:pt-6'>{children}</div>

          <div className='mt-10 sm:mt-0 sm:pb-21'>
            <SocialSignIn onUnavailable={setNotice} />
            <p role='status' className={notice ? 'mt-4 text-center text-xs text-text-secondary sm:px-20' : 'sr-only'}>{notice}</p>
          </div>

          <div className='mt-10 text-center text-[.9375rem] text-text-secondary sm:hidden'>{footer}</div>
          <span aria-hidden className='hidden h-2.5 bg-primary sm:block' />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
