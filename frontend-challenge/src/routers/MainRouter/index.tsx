import { createRootRoute, createRoute, createRouter, lazyRouteComponent, Link, Outlet, RouterProvider } from '@tanstack/react-router';
import { Home } from '../../pages/Home';
import { parseCatalogSearch } from '../../models/NftModel';
import type { CheckoutScenario } from '../../models/CheckoutModel';

const rootRoute = createRootRoute({
  component: Outlet,
  notFoundComponent: () => (
    <main className='mx-auto max-w-300 px-6 py-20'>
      <h1 className='mb-4 text-2xl font-bold'>Página não encontrada</h1>
      <Link to='/' className='text-primary underline'>Voltar ao catálogo</Link>
    </main>
  ),
});

const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  validateSearch: parseCatalogSearch,
  component: Home,
});

const nftRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/nfts/$nftId',
  component: lazyRouteComponent(() => import('../../pages/NftDetails'), 'NftDetails'),
});

const cartRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/cart',
  component: lazyRouteComponent(() => import('../../pages/Cart'), 'Cart'),
});

const checkoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/checkout',
  validateSearch: (search: Record<string, unknown>): { scenario?: CheckoutScenario } => ({
    scenario: search.scenario === 'declined' || search.scenario === 'timeout' || search.scenario === 'connection-refused'
      ? search.scenario : undefined,
  }),
  component: lazyRouteComponent(() => import('../../pages/Checkout'), 'Checkout'),
});

const router = createRouter({
  routeTree: rootRoute.addChildren([homeRoute, nftRoute, cartRoute, checkoutRoute]),
  scrollRestoration: true,
});

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

export function MainRouter() {
  return <RouterProvider router={router} />;
}

