import { Link } from '@tanstack/react-router';
import { useId, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import type { CatalogCollection } from '../../models/NftModel';

const services = [
  ['W', 'Segurança da carteira', 'Proteja sua carteira e colecione arte digital verificada com confiança.'],
  ['C', 'Criadores em destaque', 'Conheça artistas, estúdios e comunidades que moldam a cultura digital na rede.'],
  ['D', 'Alertas de lançamentos', 'Receba calendários de cunhagem, novidades de listas de acesso e análises do mercado.'],
] as const;

const footerCollections: CatalogCollection[] = ['Arte digital', 'Fotografia', 'Música', 'Arte 3D', 'Utilidade'];

/** Ícones de marca simplificados: o lucide-react v1 não distribui logotipos. */
const socialIcons: [string, ReactNode][] = [
  ['Facebook', <path key='f' d='M10 3h2.5V0H10C7.8 0 6 1.8 6 4v2H4v3h2v7h3V9h2.5l.5-3H9V4c0-.6.4-1 1-1Z' />],
  ['Instagram', <path key='i' fillRule='evenodd' d='M4.5 1h7A3.5 3.5 0 0 1 15 4.5v7a3.5 3.5 0 0 1-3.5 3.5h-7A3.5 3.5 0 0 1 1 11.5v-7A3.5 3.5 0 0 1 4.5 1Zm0 1.5a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-7ZM8 4.75a3.25 3.25 0 1 1 0 6.5 3.25 3.25 0 0 1 0-6.5Zm0 1.5a1.75 1.75 0 1 0 0 3.5 1.75 1.75 0 0 0 0-3.5Zm3.6-2.6a.85.85 0 1 1 0 1.7.85.85 0 0 1 0-1.7Z' />],
  ['X (Twitter)', <path key='t' d='M12.2 1.5h2.3L9.5 7.2l5.9 7.8h-4.6L7.2 10.3 3 15H.7l5.4-6.1L.4 1.5h4.7l3.3 4.3 3.8-4.3Zm-.8 12.1h1.3L4.4 2.8H3l8.4 10.8Z' />],
  ['LinkedIn', <path key='l' d='M1.3 5.3h3V15h-3V5.3ZM2.8.6a1.7 1.7 0 1 1 0 3.5 1.7 1.7 0 0 1 0-3.5ZM6.2 5.3H9v1.3c.4-.8 1.4-1.5 2.9-1.5 3 0 3.6 2 3.6 4.6V15h-3v-4.7c0-1.1 0-2.6-1.6-2.6s-1.8 1.2-1.8 2.5V15h-3V5.3Z' />],
  ['YouTube', <path key='y' fillRule='evenodd' d='M15.6 4.2a2 2 0 0 0-1.4-1.4C13 2.5 8 2.5 8 2.5s-5 0-6.2.3A2 2 0 0 0 .4 4.2C.1 5.4.1 8 .1 8s0 2.6.3 3.8a2 2 0 0 0 1.4 1.4c1.2.3 6.2.3 6.2.3s5 0 6.2-.3a2 2 0 0 0 1.4-1.4c.3-1.2.3-3.8.3-3.8s0-2.6-.3-3.8ZM6.4 10.4V5.6L10.6 8l-4.2 2.4Z' />],
];

function Upcoming({ children }: { children: string }) {
  return (
    <li>
      <span title='Em breve' className='cursor-not-allowed text-foreground/70'>
        {children}<span className='sr-only'> (em breve)</span>
      </span>
    </li>
  );
}

function FooterColumn({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <nav aria-labelledby={id} className='min-w-0'>
      <h2 id={id} className='mb-2 text-lg leading-4 font-bold text-foreground'>{title}</h2>
      <ul className='grid gap-1 text-sm leading-7.5 text-foreground'>{children}</ul>
    </nav>
  );
}

function Newsletter() {
  const [message, setMessage] = useState('');
  const inputId = useId();
  const messageId = useId();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const field = event.currentTarget.elements.namedItem('email') as HTMLInputElement;
    setMessage(field.validity.valid && field.value
      ? 'A inscrição na newsletter não está disponível nesta demonstração.'
      : 'Informe um e-mail válido.');
  }

  return (
    <form onSubmit={submit} noValidate className='grid content-start gap-3 sm:px-4'>
      <h2 className='text-lg leading-8 font-bold text-foreground'>Antecipe-se ao próximo lançamento</h2>
      <div className='flex h-10 overflow-hidden rounded-md bg-surface-dark'>
        <label htmlFor={inputId} className='sr-only'>E-mail para a newsletter</label>
        <input
          id={inputId}
          name='email'
          type='email'
          autoComplete='email'
          placeholder='digite seu e-mail...'
          aria-describedby={message ? messageId : undefined}
          className='min-w-0 flex-1 bg-transparent px-3 text-sm text-foreground placeholder:text-secondary'
        />
        <button type='submit' className='rounded-l-md bg-primary px-4 text-lg font-bold text-ink hover:bg-primary-light'>Enviar</button>
      </div>
      <p id={messageId} role='status' className='text-[.8125rem] leading-[1.7] text-text-secondary'>
        {message || 'Receba lançamentos selecionados, histórias de criadores e novidades do mercado.'}
      </p>
    </form>
  );
}

export function SiteFooter() {
  return (
    <footer className='mt-12 sm:mt-24'>
      {/* Os frames mobile do Figma não têm rodapé: abaixo de 640px fica só a linha de direitos. */}
      <div className='hidden sm:contents'>
      <div className='grid gap-8 bg-card p-6 sm:grid-cols-2 sm:p-8 lg:grid-cols-[repeat(3,minmax(0,1fr))_minmax(0,1.35fr)] lg:gap-0'>
        {services.map(([mark, title, text]) => (
          <section key={title} className='grid content-start gap-3 sm:px-4 lg:border-r lg:border-primary'>
            <span aria-hidden className='grid size-18.5 place-items-center rounded-full bg-primary text-2xl font-bold text-ink'>{mark}</span>
            <h2 className='text-[1.0625rem] font-bold text-foreground'>{title}</h2>
            <p className='max-w-51 text-sm leading-[1.55] text-text-secondary'>{text}</p>
          </section>
        ))}
        <Newsletter />
      </div>
      <div className='grid gap-4 bg-surface-dark p-6 text-sm text-foreground sm:grid-cols-2 sm:p-8 lg:grid-cols-4 lg:items-center'>
        <span className='text-sm font-bold'>KURIO</span>
        <span className='leading-snug'>Feito para colecionadores,<br />criadores e cultura</span>
        <span>contato@email.com</span>
        <span>+55 11 4002 8922</span>
      </div>
      <div className='grid gap-8 bg-card p-6 sm:grid-cols-2 sm:p-8 lg:grid-cols-4'>
        <FooterColumn title='Meu perfil'>
          <li><Link to='/profile' className='hover:text-text-accent'>Meu perfil</Link></li>
          <Upcoming>Minha coleção</Upcoming>
          <Upcoming>Atividade</Upcoming>
          <Upcoming>Estúdio do criador</Upcoming>
          <Upcoming>Lista de interesse</Upcoming>
        </FooterColumn>
        <FooterColumn title='Central de ajuda'>
          <Upcoming>Central de ajuda</Upcoming>
          <Upcoming>Como comprar NFTs</Upcoming>
          <Upcoming>Carteira e segurança</Upcoming>
          <Upcoming>Política do mercado</Upcoming>
          <Upcoming>Denunciar item</Upcoming>
        </FooterColumn>
        <FooterColumn title='Coleções'>
          {footerCollections.map(collection => (
            <li key={collection}>
              <Link to='/' search={{ collection }} hash='catalogo' className='hover:text-text-accent'>{collection}</Link>
            </li>
          ))}
        </FooterColumn>
        <div className='grid content-start gap-8'>
          <section>
            <h2 className='mb-5 text-lg leading-4 font-bold text-foreground'>Redes sociais</h2>
            <ul className='flex gap-2.5' aria-label='Redes sociais (em breve)'>
              {socialIcons.map(([name, icon]) => (
                <li key={name}>
                  <span title={name + ' — em breve'} className='grid size-7.5 place-items-center rounded-sm border border-primary text-primary'>
                    <svg viewBox='0 0 16 16' className='size-4' fill='currentColor' role='img' aria-label={name}>{icon}</svg>
                  </span>
                </li>
              ))}
            </ul>
          </section>
          <section>
            <h2 className='mb-3 text-lg leading-4 font-bold text-foreground'>Carteiras compatíveis</h2>
            <p className='inline-block rounded-md border border-border-soft bg-surface-dark px-2 py-1.5 text-[.5625rem] font-bold tracking-wide text-text-accent'>
              METAMASK  •  WALLETCONNECT  •  COINBASE
            </p>
          </section>
        </div>
      </div>
      </div>
      <p className='px-6 py-2 text-center text-sm leading-7.5 text-foreground'>© 2026 Kurio. Propriedade digital para todos.</p>
    </footer>
  );
}
