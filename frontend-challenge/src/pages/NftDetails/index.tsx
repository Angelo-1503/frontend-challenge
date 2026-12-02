import { useQuery } from '@tanstack/react-query';
import { getRouteApi, Link } from '@tanstack/react-router';
import axios from 'axios';
import { fetchNft } from '../../adapters/catalogApi';
import { NftArtwork } from '../../components/NftArtwork';
import { Button } from '../../components/ui/Button';

const detail = getRouteApi('/nfts/$nftId');

export function NftDetails() {
  const { nftId } = detail.useParams();
  const result = useQuery({
    queryKey: ['nft', nftId],
    queryFn: ({ signal }) => fetchNft(nftId, signal),
  });

  const missing = axios.isAxiosError(result.error) && result.error.response?.status === 404;

  return (
    <main className='mx-auto max-w-300 px-6 py-8 sm:px-8'>
      <Link to='/' className='mb-8 inline-block rounded-sm text-sm text-text-accent underline'>Voltar ao catálogo</Link>
      {result.isPending && (
        <div role='status'>
          <span className='sr-only'>Carregando NFT…</span>
          <div className='skeleton aspect-square w-full max-w-lg rounded-2xl' aria-hidden='true' />
        </div>
      )}
      {result.isError && (
        <div role='alert' className='grid justify-items-start gap-4'>
          <h1 className='text-xl font-bold'>{missing ? 'NFT não encontrado' : 'Não foi possível carregar o NFT'}</h1>
          {!missing && <Button onClick={() => void result.refetch()}>Tentar novamente</Button>}
        </div>
      )}
      {result.isSuccess && (
        <article className='grid gap-8 md:grid-cols-2'>
          <div className='aspect-square overflow-hidden rounded-2xl'>
            <NftArtwork nft={result.data} priority />
          </div>
          <div className='self-center space-y-4'>
            <p className='text-sm text-text-secondary'>{result.data.collection}</p>
            <h1 className='text-3xl font-bold'>{result.data.title}</h1>
            <p className='text-text-accent'>{result.data.price} ETH</p>
            <p className='text-sm text-text-secondary'>{result.data.available > 0 ? 'Disponível' : 'Esgotado'}</p>
          </div>
        </article>
      )}
    </main>
  );
}

