import { QueryClientProvider } from '@tanstack/react-query';
import { lazy, Suspense } from 'react';
import { MainRouter } from './routers/MainRouter';
import { SessionLifecycle } from './components/SessionLifecycle';
import { queryClient } from './state/queryClient';

const MarketUpdates = lazy(() => import('./components/MarketUpdates').then(module => ({ default: module.MarketUpdates })));

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <SessionLifecycle />
      <Suspense fallback={null}><MarketUpdates /></Suspense>
      <MainRouter />
    </QueryClientProvider>
  );
}

