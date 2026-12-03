import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { Activity, Download, Heart, LogOut, ShoppingBag, TriangleAlert, UserRound, Wallet } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { signOut } from '../../adapters/shoppingApi';
import { replaceSession } from '../../state/session';

const itemClass = 'flex min-h-11.25 shrink-0 items-center gap-3 px-4 text-[.9375rem] whitespace-nowrap text-text-accent';
const activeClass = ' border-l-6 border-primary pl-2.5 max-lg:border-l-0 max-lg:border-b-2 max-lg:pl-4';

/** Itens do Figma fora do escopo da entrega: aparecem esmaecidos e marcados como "em breve". */
const upcoming: [string, LucideIcon][] = [
  ['Atividade', ShoppingBag],
  ['Lista de interesse', Heart],
  ['Ofertas', Activity],
  ['Arquivos baixados', Download],
  ['Suporte', TriangleAlert],
];

/** "Meu perfil": navegação da conta compartilhada por Perfil e Carteiras. No mobile vira uma faixa rolável. */
export function AccountSidebar({ active }: { active: 'profile' | 'wallets' }) {
  const client = useQueryClient();
  const logout = useMutation({ mutationFn: signOut, onSuccess: () => replaceSession(client, null) });

  return (
    <nav aria-labelledby='account-nav-title' className='min-w-0 self-start bg-card py-2'>
      <div className='flex items-center justify-between gap-3 pr-2'>
        <h2 id='account-nav-title' className='p-2.5 text-lg leading-4 font-bold text-foreground'>Meu perfil</h2>
        {/* Mobile/tablet: "Sair" fica visível ao lado do título em vez de escondido no fim da faixa rolável. */}
        <button
          type='button'
          disabled={logout.isPending}
          onClick={() => logout.mutate()}
          className='flex min-h-11 items-center gap-2 px-2 text-sm font-bold text-text-accent hover:text-foreground disabled:opacity-50 lg:hidden'
        >
          <LogOut size={18} aria-hidden /> Sair
        </button>
      </div>
      {/* relative: os textos sr-only (absolutos) ficam contidos na faixa rolável em vez de alargar a página.
          A máscara esmaece a borda direita no mobile para indicar que há mais itens ao rolar. */}
      <ul className='relative flex overflow-x-auto [scrollbar-width:none] max-lg:mask-r-from-85% lg:block'>
        <li>
          <Link to='/profile' aria-current={active === 'profile' ? 'page' : undefined} className={itemClass + (active === 'profile' ? activeClass : ' hover:text-foreground')}>
            <UserRound size={18} aria-hidden /> Dados do perfil
          </Link>
        </li>
        <li>
          <Link to='/wallets' aria-current={active === 'wallets' ? 'page' : undefined} className={itemClass + (active === 'wallets' ? activeClass : ' hover:text-foreground')}>
            <Wallet size={18} aria-hidden /> Carteiras
          </Link>
        </li>
        {upcoming.map(([label, Icon]) => (
          <li key={label}>
            <span title='Em breve' className={itemClass + ' cursor-not-allowed whitespace-nowrap opacity-60'}>
              <Icon size={18} aria-hidden /> {label}<span className='sr-only'> (em breve)</span>
            </span>
          </li>
        ))}
        <li className='max-lg:hidden lg:mt-0 lg:border-t lg:border-primary/30'>
          <button
            type='button'
            disabled={logout.isPending}
            onClick={() => logout.mutate()}
            className={itemClass + ' min-h-10 gap-2 font-bold hover:text-foreground disabled:opacity-50'}
          >
            <LogOut size={20} aria-hidden /> Sair
          </button>
        </li>
      </ul>
      {logout.isError && <p role='alert' className='px-4 pt-2 text-xs text-text-coral'>Não foi possível sair. Tente novamente.</p>}
    </nav>
  );
}
