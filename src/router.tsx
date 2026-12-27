import {
  Outlet,
  createRootRouteWithContext,
  createRoute,
  createRouter,
  redirect,
} from '@tanstack/react-router';
import { AppShell } from '@/components/layout/AppShell';
import { LoginPage } from '@/pages/LoginPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { RoutingPage } from '@/pages/RoutingPage';
import { VrfPage } from '@/pages/VrfPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { PlaceholderPage } from '@/pages/PlaceholderPage';

export interface RouterContext {
  auth: {
    getIsAuthenticated: () => boolean;
  };
}

const rootRoute = createRootRouteWithContext<RouterContext>()({
  component: () => <Outlet />,
  notFoundComponent: NotFoundPage,
});

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/login',
  beforeLoad: ({ context }) => {
    if (context.auth.getIsAuthenticated()) {
      throw redirect({ to: '/' });
    }
  },
  component: LoginPage,
});

const authenticatedRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: '_authenticated',
  beforeLoad: ({ context }) => {
    if (!context.auth.getIsAuthenticated()) {
      throw redirect({ to: '/login' });
    }
  },
  component: AppShell,
  notFoundComponent: NotFoundPage,
});

const indexRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/',
  component: DashboardPage,
});

const alertsRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/alerts',
  component: () => (
    <PlaceholderPage
      titleKey="placeholder.alerts.title"
      descriptionKey="placeholder.alerts.description"
    />
  ),
});

const routingSearchSchema = (search: Record<string, unknown>): { table?: number; vrf?: string } => {
  const rawTable = search.table;
  const num =
    typeof rawTable === 'number'
      ? rawTable
      : typeof rawTable === 'string' && /^\d+$/.test(rawTable)
        ? Number(rawTable)
        : undefined;
  return {
    ...(num !== undefined && Number.isInteger(num) && num > 0 ? { table: num } : {}),
    ...(typeof search.vrf === 'string' && search.vrf.trim() ? { vrf: search.vrf.trim() } : {}),
  };
};

const routingRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/routing',
  validateSearch: routingSearchSchema,
  component: () => <RoutingPage family="inet" />,
});

const routingIpv6Route = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/routing/ipv6',
  validateSearch: routingSearchSchema,
  component: () => <RoutingPage family="inet6" />,
});

const vrfRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/routing/vrf',
  component: VrfPage,
});

const bgpRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/routing/bgp',
  component: () => (
    <PlaceholderPage
      titleKey="placeholder.bgp.title"
      descriptionKey="placeholder.bgp.description"
    />
  ),
});

const ipsecRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/vpn/ipsec',
  component: () => (
    <PlaceholderPage
      titleKey="placeholder.ipsec.title"
      descriptionKey="placeholder.ipsec.description"
    />
  ),
});

const openvpnRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/vpn/openvpn',
  component: () => (
    <PlaceholderPage
      titleKey="placeholder.openvpn.title"
      descriptionKey="placeholder.openvpn.description"
    />
  ),
});

const l2tpRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/vpn/l2tp',
  component: () => (
    <PlaceholderPage
      titleKey="placeholder.l2tp.title"
      descriptionKey="placeholder.l2tp.description"
    />
  ),
});

const dhcpRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/services/dhcp',
  component: () => (
    <PlaceholderPage
      titleKey="placeholder.dhcp.title"
      descriptionKey="placeholder.dhcp.description"
    />
  ),
});

const interfacesRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/interfaces',
  component: () => (
    <PlaceholderPage
      titleKey="placeholder.interfaces.title"
      descriptionKey="placeholder.interfaces.description"
    />
  ),
});

const logsRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/logs',
  component: () => (
    <PlaceholderPage
      titleKey="placeholder.logs.title"
      descriptionKey="placeholder.logs.description"
    />
  ),
});

const systemRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/system',
  component: () => (
    <PlaceholderPage
      titleKey="placeholder.system.title"
      descriptionKey="placeholder.system.description"
    />
  ),
});

const notFoundSplatRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '$',
  component: NotFoundPage,
});

const routeTree = rootRoute.addChildren([
  loginRoute,
  authenticatedRoute.addChildren([
    indexRoute,
    alertsRoute,
    routingRoute,
    routingIpv6Route,
    vrfRoute,
    bgpRoute,
    ipsecRoute,
    openvpnRoute,
    l2tpRoute,
    dhcpRoute,
    interfacesRoute,
    logsRoute,
    systemRoute,
    notFoundSplatRoute,
  ]),
]);

export const router = createRouter({
  routeTree,
  context: {
    auth: undefined!,
  },
  defaultPreload: 'intent',
});

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
