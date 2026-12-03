import { createRootRoute, createRoute, createRouter, lazyRouteComponent, Link, Outlet, redirect, RouterProvider } from '@tanstack/react-router';
import { Home } from '../../pages/Home';
import { parseCatalogSearch } from '../../models/NftModel';
import type { CheckoutScenario } from '../../models/CheckoutModel';
import { queryClient } from '../../state/queryClient';
import { sessionOptions } from '../../state/session';
import { loginReturnTo } from '../../utils/loginReturnTo';

async function requireSession({ location }: { location: { href: string } }) {
  const session = await queryClient.ensureQueryData(sessionOptions);
  if (!session || session.expiresAt <= Date.now()) {
    throw redirect({ to: '/login', search: { returnTo: location.href }, replace: true });
  }
}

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
  beforeLoad: requireSession,
  validateSearch: (search: Record<string, unknown>): { scenario?: CheckoutScenario } => ({
    scenario: search.scenario === 'declined' || search.scenario === 'timeout' || search.scenario === 'connection-refused'
      ? search.scenario : undefined,
  }),
  component: lazyRouteComponent(() => import('../../pages/Checkout'), 'Checkout'),
});

const orderRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/orders/$orderId',
  beforeLoad: requireSession,
  component: lazyRouteComponent(() => import('../../pages/OrderConfirmation'), 'OrderConfirmation'),
});

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/login',
  validateSearch: (search: Record<string, unknown>): { returnTo?: string } => ({ returnTo: loginReturnTo(search.returnTo) }),
  component: lazyRouteComponent(() => import('../../pages/Login'), 'Login'),
});

const router = createRouter({
  routeTree: rootRoute.addChildren([homeRoute, nftRoute, cartRoute, checkoutRoute, orderRoute, loginRoute]),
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

