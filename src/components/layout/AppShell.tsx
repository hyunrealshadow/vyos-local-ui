import { useState } from 'react';
import { Outlet, useLocation } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { TooltipProvider } from '@unrealshadow/ui-kit/components/tooltip';
import { InfoDrawerProvider } from '@/context/InfoDrawerContext';
import { RouterDataProvider } from '@/context/RouterDataContext';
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

export function AppShell() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const { t } = useTranslation();

  const titleKey = ROUTE_TITLE_KEYS[location.pathname] ?? 'nav.notFound';

  return (
    <TooltipProvider delay={150}>
      <InfoDrawerProvider>
        <RouterDataProvider>
          <div className="flex min-h-screen bg-white text-[#202027] dark:bg-[#202027] dark:text-white">
            <Sidebar
              collapsed={sidebarCollapsed}
              onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
              mobileOpen={mobileMenuOpen}
              onCloseMobile={() => setMobileMenuOpen(false)}
            />
            <div className="flex min-w-0 flex-1 flex-col">
              <TopHeader
                title={t(titleKey)}
                pathname={location.pathname}
                onOpenMobileMenu={() => setMobileMenuOpen(true)}
              />
              <main className="flex-1 px-5 pt-5 pb-10 sm:px-8 lg:px-10">
                <Outlet />
              </main>
            </div>
            <InfoDrawer />
          </div>
        </RouterDataProvider>
      </InfoDrawerProvider>
    </TooltipProvider>
  );
}
