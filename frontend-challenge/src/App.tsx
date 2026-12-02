import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import axios from 'axios';
import { MainRouter } from './routers/MainRouter';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (count, error) => {
        const status = axios.isAxiosError(error) ? error.response?.status : undefined;
        return count < 1 && (status === undefined || status >= 500);
      },
    },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <MainRouter />
    </QueryClientProvider>
  );
}

