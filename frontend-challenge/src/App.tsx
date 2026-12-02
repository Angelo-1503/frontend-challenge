import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import axios from 'axios';
import { lazy, Suspense } from 'react';
import { MainRouter } from './routers/MainRouter';

const MarketUpdates = lazy(() => import('./components/MarketUpdates').then(module => ({ default: module.MarketUpdates })));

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
      <Suspense fallback={null}><MarketUpdates /></Suspense>
      <MainRouter />
    </QueryClientProvider>
  );
}

