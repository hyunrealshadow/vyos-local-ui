import { useEffect, useState } from 'react';
import { Outlet, useLocation } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { InfoDrawerProvider } from '@/context/InfoDrawerContext';
import { RouterDataProvider, useRouterData } from '@/context/RouterDataContext';
import { Sidebar } from './Sidebar';
import { TopHeader } from './TopHeader';
import { InfoDrawer } from './InfoDrawer';

const ROUTE_TITLE_KEYS: Record<string, string> = {
  '/': 'nav.dashboard',
  '/alerts': 'nav.alerts',
  '/routing': 'nav.routing',
  '/routing/ipv6': 'nav.routing',
  '/routing/vrf': 'nav.vrf',
  '/routing/bgp': 'nav.bgp',
  '/vpn/ipsec': 'nav.ipsec',
  '/vpn/openvpn': 'nav.openvpn',
  '/vpn/l2tp': 'nav.l2tp',
  '/services/dhcp': 'nav.dhcp',
  '/interfaces': 'nav.interfaces',
  '/logs': 'nav.logs',
  '/system': 'nav.system',
};

const DOCUMENT_TITLE_KEYS: Record<string, string> = {
  ...ROUTE_TITLE_KEYS,
  '/routing': 'nav.routingIpv4',
  '/routing/ipv6': 'nav.routingIpv6',
};

function DocumentTitleSync({ pageTitle }: { pageTitle: string }) {
  const { data } = useRouterData();
  const domain = data?.router.hostname?.trim();

  useEffect(() => {
    document.title = domain ? `${pageTitle} - VyOS ${domain}` : `${pageTitle} - VyOS`;
  }, [pageTitle, domain]);

  return null;
}

export function AppShell() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const { t } = useTranslation();

  const titleKey = ROUTE_TITLE_KEYS[location.pathname] ?? 'nav.notFound';
  const ovpnDetailMatch = location.pathname.match(/^\/vpn\/openvpn\/([^/]+)$/);
  const ovpnVtun = ovpnDetailMatch ? decodeURIComponent(ovpnDetailMatch[1]) : undefined;
  const documentPageTitle = ovpnVtun
    ? `${t('openvpn.detail.headerPrefix')} ${ovpnVtun}`
    : t(DOCUMENT_TITLE_KEYS[location.pathname] ?? 'nav.notFound');
  const isViewportFitRoute = location.pathname === '/routing/bgp';

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.vyosShell = 'true';
    root.style.setProperty('--vyos-sidebar-width', sidebarCollapsed ? '88px' : '272px');
  }, [sidebarCollapsed]);

  useEffect(() => {
    return () => {
      const root = document.documentElement;
      delete root.dataset.vyosShell;
      root.style.removeProperty('--vyos-sidebar-width');
    };
  }, []);

  return (
    <InfoDrawerProvider>
      <RouterDataProvider>
        <DocumentTitleSync pageTitle={documentPageTitle} />
        <div
          className={`flex min-h-screen bg-white text-[#202027] dark:bg-[#202027] dark:text-white ${
            isViewportFitRoute ? 'md:h-dvh md:overflow-hidden' : ''
          }`}
        >
          <Sidebar
            collapsed={sidebarCollapsed}
            onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
            mobileOpen={mobileMenuOpen}
            onCloseMobile={() => setMobileMenuOpen(false)}
          />
          <div className="flex min-w-0 flex-1 flex-col md:min-h-0">
            <TopHeader
              title={ovpnVtun ? t('openvpn.detail.headerPrefix') : t(titleKey)}
              titleAccent={ovpnVtun}
              mobileTitle={ovpnVtun}
              backTo={ovpnVtun ? '/vpn/openvpn' : undefined}
              backAriaLabel={ovpnVtun ? t('openvpn.detail.backToList') : undefined}
              pathname={location.pathname}
              onOpenMobileMenu={() => setMobileMenuOpen(true)}
            />
            <main
              className={
                isViewportFitRoute
                  ? 'flex min-h-0 flex-1 flex-col px-5 pt-5 pb-6 sm:px-8 lg:px-10 md:overflow-y-auto'
                  : 'flex-1 px-5 pt-5 pb-10 sm:px-8 lg:px-10'
              }
            >
              <Outlet />
            </main>
          </div>
          <InfoDrawer />
        </div>
      </RouterDataProvider>
    </InfoDrawerProvider>
  );
}
