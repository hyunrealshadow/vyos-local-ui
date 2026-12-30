import {
  Outlet,
  createRootRouteWithContext,
  createRoute,
  createRouter,
  redirect,
} from '@tanstack/react-router';
import {
  validateBgpSearch,
  validateDashboardSearch,
  validateInterfacesSearch,
  validateLogsSearch,
  validateOpenVpnDetailSearch,
  validateOpenVpnSearch,
  validateRoutingSearch,
  validateVrfSearch,
} from '@/lib/urlSearch';
import { AppShell } from '@/components/layout/AppShell';
import { LoginPage } from '@/pages/LoginPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { RoutingPage } from '@/pages/RoutingPage';
import { VrfPage } from '@/pages/VrfPage';
import { InterfacesPage } from '@/pages/InterfacesPage';
import { AlertsPage } from '@/pages/AlertsPage';
import { BgpPage } from '@/pages/BgpPage';
import { LogsPage } from '@/pages/LogsPage';
import { OpenVpnPage } from '@/pages/OpenVpnPage';
import { OpenVpnServerDetailPage } from '@/pages/OpenVpnServerDetailPage';
import { SystemPage } from '@/pages/SystemPage';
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
  validateSearch: validateDashboardSearch,
  component: DashboardPage,
});

const alertsRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/alerts',
  component: AlertsPage,
});

const routingRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/routing',
  validateSearch: validateRoutingSearch,
  component: () => <RoutingPage family="inet" />,
});

const routingIpv6Route = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/routing/ipv6',
  validateSearch: validateRoutingSearch,
  component: () => <RoutingPage family="inet6" />,
});

const vrfRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/routing/vrf',
  validateSearch: validateVrfSearch,
  component: VrfPage,
});

const bgpRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/routing/bgp',
  validateSearch: validateBgpSearch,
  component: BgpPage,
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
  validateSearch: validateOpenVpnSearch,
  component: OpenVpnPage,
});

const openvpnServerDetailRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/vpn/openvpn/$vtun',
  validateSearch: validateOpenVpnDetailSearch,
  component: OpenVpnServerDetailPage,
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
  validateSearch: validateInterfacesSearch,
  component: InterfacesPage,
});

const logsRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/logs',
  validateSearch: validateLogsSearch,
  component: LogsPage,
});

const systemRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/system',
  component: SystemPage,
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
    openvpnServerDetailRoute,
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
