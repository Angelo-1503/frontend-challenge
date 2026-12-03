import { QueryCache, QueryClient } from '@tanstack/react-query';
import { errorStatus } from '../adapters/http';
import { replaceSession, sessionOptions } from './session';

export const queryClient: QueryClient = new QueryClient({
  // Consulta privada com 401 durante uma sessão ativa = sessão expirada: limpa os dados do usuário
  // e as rotas protegidas levam ao login com o contexto preservado.
  queryCache: new QueryCache({
    onError: error => {
      if (errorStatus(error) === 401 && queryClient.getQueryData(sessionOptions.queryKey)) {
        replaceSession(queryClient, null);
      }
    },
  }),
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (count, error) => {
        const status = errorStatus(error);
        return count < 1 && (status === undefined || status >= 500);
      },
    },
  },
});
