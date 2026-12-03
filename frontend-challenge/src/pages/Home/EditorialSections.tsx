import { Link } from '@tanstack/react-router';
import { ArrowRight } from 'lucide-react';
import emeraldPromo from '../../assets/nfts/emerald-promo.webp';
import noirPromo from '../../assets/nfts/noir-promo.webp';
import emeraldWide from '../../assets/nfts/emerald-wide.webp';
import goldenWide from '../../assets/nfts/golden-wide.webp';
import noirWide from '../../assets/nfts/noir-wide.webp';
import sageWide from '../../assets/nfts/sage-wide.webp';
import { Button } from '../../components/ui/Button';
import type { CatalogSearch } from '../../models/NftModel';

const promos = [
  {
    title: 'Lançamentos gênesis de edição limitada',
    description: 'Colecione edições escassas diretamente dos criadores antes da revelação pública.',
    image: emeraldPromo,
    search: { view: 'new' },
  },
  {
    title: 'Arte digital selecionada e muito mais',
    description: 'Explore novos artistas, coleções verificadas e obras digitais que definem a cultura.',
    image: noirPromo,
    search: { collection: 'Arte digital' },
  },
] satisfies { title: string; description: string; image: string; search: Pick<CatalogSearch, 'view' | 'collection'> }[];

const journal = [
  {
    title: 'Como funciona a propriedade de NFTs',
    day: 12,
    readTime: 6,
    image: noirWide,
    summary: 'Aprenda a colecionar, negociar e verificar ativos digitais.',
    content: 'Um NFT identifica um token em uma rede. O histórico registra qual carteira possui o token e as transferências que ocorreram. Para verificar uma obra, confira a rede, o endereço do contrato e o identificador do token. A licença da coleção diz quais usos da imagem o autor permite.',
  },
  {
    title: '10 artistas digitais para acompanhar',
    day: 13,
    readTime: 2,
    image: emeraldWide,
    summary: 'Conheça criadores que moldam a cultura digital.',
    content: 'Comece por dez artistas com abordagens variadas: Beeple, Pak, Refik Anadol, Tyler Hobbs, Dmitri Cherniak, IX Shells, Sofia Crespo, Krista Kim, Snowfro e Matt DesLauriers. Ao explorar seus portfólios, observe os materiais, os algoritmos e os estilos que dão identidade a cada obra.',
  },
  {
    title: 'Raridade, atributos e procedência',
    day: 15,
    readTime: 3,
    image: sageWide,
    summary: 'Entenda raridade, procedência, direitos autorais e utilidade.',
    content: 'A raridade descreve a frequência de um atributo dentro de uma coleção. A procedência registra a origem do token e as transferências. Consulte os metadados e as regras de uso da coleção para entender o que acompanha cada edição.',
  },
  {
    title: 'Como proteger sua carteira',
    day: 15,
    readTime: 2,
    image: goldenWide,
    summary: 'Proteja sua carteira, seus ativos e sua identidade.',
    content: 'Guarde sua frase de recuperação em local seguro e mantenha-a privada. Ao conectar uma carteira, confira o endereço do site e revise as permissões antes de aprovar. Use os canais oficiais do provedor para verificar pedidos de suporte ou de atualização.',
  },
];

function Promos() {
  return (
    <section aria-labelledby='promos-title' className='mt-14 grid gap-5 sm:mt-16 md:grid-cols-2 lg:gap-7'>
      <h2 id='promos-title' className='sr-only'>Promoções</h2>
      {promos.map(promo => (
        <article key={promo.title} className='grid min-w-0 grid-cols-[minmax(0,49%)_minmax(0,1fr)] bg-card'>
          <div className='relative min-h-full overflow-hidden rounded-xl sm:rounded-2xl'>
            <img
              src={promo.image}
              alt=''
              width={287}
              height={250}
              loading='lazy'
              decoding='async'
              className='absolute inset-0 size-full object-cover'
            />
          </div>
          <div className='flex min-w-0 flex-col items-end justify-center gap-2 px-3 py-5 text-right md:min-h-48 lg:min-h-62.5 lg:py-7 lg:pr-7 lg:pl-2'>
            <h3 className='text-sm leading-snug font-bold text-foreground lg:text-lg'>{promo.title}</h3>
            <p className='text-xs leading-relaxed text-text-secondary lg:text-sm'>{promo.description}</p>
            <Button asChild className='min-h-8 px-2 text-xs sm:min-h-10 sm:px-6 sm:text-sm'>
              <Link to='/' search={promo.search} hash='catalogo' aria-label={'Explorar: ' + promo.title}>
                Explorar <ArrowRight size={14} aria-hidden />
              </Link>
            </Button>
          </div>
        </article>
      ))}
    </section>
  );
}

function MintingJournal() {
  return (
    <section aria-labelledby='journal-title' className='mt-16 mb-14 sm:mt-24 sm:mb-10'>
      <div className='mb-6 text-center sm:mb-9'>
        <h2 id='journal-title' className='text-xl font-bold text-foreground sm:text-[1.75rem]'>Diário da Cunhagem</h2>
        <p className='mt-2 text-xs leading-relaxed text-text-secondary sm:text-sm'>
          Histórias, guias e insights para colecionadores sobre o universo da propriedade digital.
        </p>
      </div>
      <div className='grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-[repeat(4,minmax(0,268px))]'>
        {journal.map(article => (
          <article key={article.title} className='flex min-w-0 flex-col overflow-hidden rounded-t-lg bg-card'>
            <img
              src={article.image}
              alt=''
              width={268}
              height={195}
              loading='lazy'
              decoding='async'
              className='block aspect-[268/195] w-full object-cover'
            />
            <div className='flex flex-1 flex-col gap-2.5 p-3 sm:px-4 sm:py-3.5'>
              <p className='text-[.6875rem] leading-snug text-text-secondary sm:text-xs'>
                <time dateTime={'09-' + article.day}>{article.day} de setembro</time>
                <span aria-hidden='true'> | </span>Leitura de {article.readTime} min
              </p>
              <h3 className='text-sm leading-snug font-bold text-foreground sm:text-base'>{article.title}</h3>
              <p className='text-xs leading-relaxed text-text-secondary'>{article.summary}</p>
              <details className='group mt-auto text-xs'>
                <summary className='flex min-h-6 w-fit cursor-pointer list-none items-center gap-1 rounded-sm font-semibold text-text-accent [&::-webkit-details-marker]:hidden'>
                  <span className='group-open:hidden'>Ler mais</span>
                  <span className='hidden group-open:inline'>Mostrar menos</span>
                  <span className='sr-only'> sobre {article.title}</span>
                  <ArrowRight size={12} aria-hidden className='group-open:rotate-180' />
                </summary>
                <p className='mt-2 leading-relaxed text-text-secondary'>{article.content}</p>
              </details>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export function EditorialSections() {
  return (
    <>
      <Promos />
      <MintingJournal />
    </>
  );
}
