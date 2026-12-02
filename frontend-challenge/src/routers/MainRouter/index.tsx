import { createRootRoute, createRoute, createRouter, Link, Outlet, RouterProvider } from '@tanstack/react-router';
import { Home } from '../../pages/Home';
import { NftDetails } from '../../pages/NftDetails';
import { parseCatalogSearch } from '../../models/NftModel';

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
  component: NftDetails,
});

const router = createRouter({
  routeTree: rootRoute.addChildren([homeRoute, nftRoute]),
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

