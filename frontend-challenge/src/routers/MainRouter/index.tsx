import { createRootRoute, createRoute, createRouter, lazyRouteComponent, Link, Outlet, redirect, RouterProvider, useRouter } from '@tanstack/react-router';
import type { ErrorComponentProps } from '@tanstack/react-router';
import { Home } from '../../pages/Home';
import { Button } from '../../components/ui/Button';
import { SiteFooter } from '../../components/SiteFooter';
import { SiteHeader } from '../../components/SiteHeader';
import { parseCatalogSearch } from '../../models/NftModel';
import type { CheckoutScenario } from '../../models/CheckoutModel';
import { queryClient } from '../../state/queryClient';
import { readSessionForRoute } from '../../state/session';
import { loginReturnTo } from '../../utils/loginReturnTo';

async function requireSession({ location }: { location: { href: string } }) {
  const session = await readSessionForRoute(queryClient);
  if (!session || session.expiresAt <= Date.now()) {
    throw redirect({ to: '/login', search: { returnTo: location.href }, replace: true });
  }
}

function RouteError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <main role='alert' className='mx-auto grid max-w-300 justify-items-start gap-4 px-6 py-20'>
      <h1 className='text-2xl font-bold'>Não foi possível abrir esta página</h1>
      <Button onClick={() => void router.invalidate().then(reset)}>Tentar novamente</Button>
      <Link to='/' className='text-primary underline'>Voltar ao catálogo</Link>
    </main>
  );
}

function SiteLayout() {
  return (
    <div className='group/site flex min-h-svh flex-col'>
      <div className='mx-auto w-full max-w-[1264px] px-5 sm:px-8 sm:pt-6'><SiteHeader /></div>
      <div className='flex-1'><Outlet /></div>
      {/* Só páginas com barra fixa no mobile (navegação da Home, compra do detalhe) reservam espaço para o rodapé não ficar coberto. */}
      <div className='mx-auto w-full max-w-[1264px] px-0 pb-6 group-has-[[data-mobile-nav]]/site:max-sm:pb-24 group-has-[[data-mobile-buy-bar]]/site:max-sm:pb-56 sm:px-8'><SiteFooter /></div>
    </div>
  );
}

const rootRoute = createRootRoute({
  component: Outlet,
  errorComponent: RouteError,
  notFoundComponent: () => (
    <main className='mx-auto max-w-300 px-6 py-20'>
      <h1 className='mb-4 text-2xl font-bold'>Página não encontrada</h1>
      <Link to='/' className='text-primary underline'>Voltar ao catálogo</Link>
    </main>
  ),
});


const siteRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'site',
  component: SiteLayout,
});

// Layout sem path: a Home fica montada no índice e ao fundo dos modais de login e cadastro.
const catalogRoute = createRoute({
  getParentRoute: () => siteRoute,
  id: 'catalog',
  validateSearch: parseCatalogSearch,
  component: Home,
});

const homeRoute = createRoute({
  getParentRoute: () => catalogRoute,
  path: '/',
});

const nftRoute = createRoute({
  getParentRoute: () => siteRoute,
  path: '/nfts/$nftId',
  component: lazyRouteComponent(() => import('../../pages/NftDetails'), 'NftDetails'),
});

const cartRoute = createRoute({
  getParentRoute: () => siteRoute,
  path: '/cart',
  component: lazyRouteComponent(() => import('../../pages/Cart'), 'Cart'),
});

const checkoutRoute = createRoute({
  getParentRoute: () => siteRoute,
  path: '/checkout',
  beforeLoad: requireSession,
  validateSearch: (search: Record<string, unknown>): { scenario?: CheckoutScenario } => ({
    scenario: search.scenario === 'declined' || search.scenario === 'timeout' || search.scenario === 'connection-refused'
      ? search.scenario : undefined,
  }),
  component: lazyRouteComponent(() => import('../../pages/Checkout'), 'Checkout'),
});

const orderRoute = createRoute({
  getParentRoute: () => siteRoute,
  path: '/orders/$orderId',
  beforeLoad: requireSession,
  component: lazyRouteComponent(() => import('../../pages/OrderConfirmation'), 'OrderConfirmation'),
});

const loginRoute = createRoute({
  // Filha da Home: o modal de acesso abre sobre o marketplace, como no Figma.
  getParentRoute: () => catalogRoute,
  path: '/login',
  validateSearch: (search: Record<string, unknown>): { returnTo?: string } => ({ returnTo: loginReturnTo(search.returnTo) }),
  component: lazyRouteComponent(() => import('../../pages/Login'), 'Login'),
});

const registerRoute = createRoute({
  // Filha da Home: o modal de acesso abre sobre o marketplace, como no Figma.
  getParentRoute: () => catalogRoute,
  path: '/register',
  validateSearch: (search: Record<string, unknown>): { returnTo?: string } => ({ returnTo: loginReturnTo(search.returnTo) }),
  component: lazyRouteComponent(() => import('../../pages/Register'), 'Register'),
});

const profileRoute = createRoute({
  getParentRoute: () => siteRoute,
  path: '/profile',
  beforeLoad: requireSession,
  component: lazyRouteComponent(() => import('../../pages/Profile'), 'Profile'),
});

const walletsRoute = createRoute({
  getParentRoute: () => siteRoute,
  path: '/wallets',
  beforeLoad: requireSession,
  validateSearch: (search: Record<string, unknown>): { returnTo?: string } => {
    const destination = loginReturnTo(search.returnTo);
    return { returnTo: /^\/checkout\/?(?:[?#]|$)/.test(destination) ? destination : undefined };
  },
  component: lazyRouteComponent(() => import('../../pages/Wallets'), 'Wallets'),
});

const router = createRouter({
  routeTree: rootRoute.addChildren([
    siteRoute.addChildren([
      catalogRoute.addChildren([homeRoute, loginRoute, registerRoute]),
      nftRoute, cartRoute, checkoutRoute, orderRoute, profileRoute, walletsRoute,
    ]),
  ]),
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

