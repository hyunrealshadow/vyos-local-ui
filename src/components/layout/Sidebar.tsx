import { useState } from 'react';
import { Link, useLocation } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import {
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Cpu,
  FileText,
  Info,
  LayoutGrid,
  Network,
  Route,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';
import vyosLogoWhite from '@/assets/figma/vyos-logo-white.svg';
import { useInfoDrawer } from '@/context/InfoDrawerContext';
import { useRouterData } from '@/context/RouterDataContext';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@unrealshadow/ui-kit/components/tooltip';

type NavPath =
  | '/'
  | '/alerts'
  | '/vpn/ipsec'
  | '/vpn/openvpn'
  | '/vpn/l2tp'
  | '/routing'
  | '/routing/vrf'
  | '/routing/bgp'
  | '/services/dhcp'
  | '/interfaces'
  | '/logs'
  | '/system';

interface NavChild {
  labelKey: string;
  to: NavPath;
}

interface NavGroup {
  key: 'vpn' | 'routing' | 'services';
  labelKey: string;
  icon: typeof ShieldCheck;
  children: NavChild[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    key: 'vpn',
    labelKey: 'nav.vpn',
    icon: ShieldCheck,
    children: [
      { labelKey: 'nav.ipsec', to: '/vpn/ipsec' },
      { labelKey: 'nav.openvpn', to: '/vpn/openvpn' },
      { labelKey: 'nav.l2tp', to: '/vpn/l2tp' },
    ],
  },
  {
    key: 'routing',
    labelKey: 'nav.routing',
    icon: Route,
    children: [
      { labelKey: 'nav.routes', to: '/routing' },
      { labelKey: 'nav.vrf', to: '/routing/vrf' },
      { labelKey: 'nav.bgp', to: '/routing/bgp' },
    ],
  },
  {
    key: 'services',
    labelKey: 'nav.services',
    icon: Network,
    children: [{ labelKey: 'nav.dhcp', to: '/services/dhcp' }],
  },
];

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const location = useLocation();
  const { t } = useTranslation();
  const { openDrawer } = useInfoDrawer();
  const { data: routerData } = useRouterData();
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    vpn: false,
    routing: false,
    services: false,
  });

  const alertsCount = routerData?.router.alertsCount ?? 0;

  const isPathActive = (to: NavPath, exact = false) =>
    exact
      ? location.pathname === to
      : location.pathname === to || location.pathname.startsWith(`${to}/`);

  const toggleGroup = (key: string) => {
    setExpandedGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const openBuildInfo = () => {
    if (!routerData) return;
    openDrawer({
      title: t('dashboard.buildInfoTitle'),
      subtitle: routerData.buildInfoSubtitle,
      items: routerData.buildInfo,
    });
  };

  const itemBase =
    'group relative flex h-[38px] items-center rounded-[6px] font-heading text-[16px] font-semibold tracking-[-0.04em] transition-colors';
  const itemActive =
    'bg-white text-[#202027] shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:bg-[#202027] dark:text-white';
  const itemInactive =
    'text-[#676D7C] hover:bg-white/60 hover:text-[#202027] dark:text-[#A3AEB3] dark:hover:bg-[#202027]/50 dark:hover:text-white';

  const renderSidebarBody = (isCollapsed: boolean, isMobile = false) => (
    <div className="flex h-full flex-col bg-[#F6F8FA] dark:bg-[#303237]">
      {/* Brand header */}
      <div
        className={`flex items-center pt-[33px] ${
          isCollapsed ? 'justify-center px-0' : 'justify-between px-6'
        }`}
      >
        <div className="flex items-center gap-[10px]">
          <div
            className="flex size-[38px] shrink-0 items-center justify-center rounded-[6px]"
            style={{
              backgroundImage: 'linear-gradient(135deg, #FFBF12 0%, #FF9000 100%)',
            }}
          >
            <img src={vyosLogoWhite} alt="VyOS" className="size-[28px]" />
          </div>
          {!isCollapsed && (
            <div className="min-w-0 leading-tight">
              <div className="truncate font-sans text-[14px] font-semibold tracking-[-0.04em] text-[#3A3E47] dark:text-white">
                {routerData?.router.hostname ?? 'VyOS'}
              </div>
              <div className="mt-0.5 flex items-center gap-1.5">
                <span className="truncate font-sans text-[14px] font-medium tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
                  {routerData?.router.versionLabel ?? '—'}
                </span>
                <button
                  type="button"
                  onClick={openBuildInfo}
                  disabled={!routerData}
                  aria-label={t('nav.showBuildInfo')}
                  className="inline-flex size-4 cursor-pointer items-center justify-center text-[#A3AEB3] transition-colors hover:text-[#FF9101] disabled:cursor-default disabled:opacity-40"
                >
                  <Info className="size-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
        {isMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label={t('common.closeMenu')}
            className="flex size-8 items-center justify-center rounded-[6px] text-[#676D7C] hover:bg-white/70 dark:text-[#A3AEB3] dark:hover:bg-[#202027]"
          >
            <X className="size-5" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav aria-label="Sidebar navigation" className="mt-[33px] flex-1 overflow-y-auto px-6 pb-6">
        <div className="flex flex-col gap-2">
          {/* Dashboard */}
          <Tooltip>
            <TooltipTrigger
              render={
                <Link
                  to="/"
                  onClick={isMobile ? onCloseMobile : undefined}
                  className={`${itemBase} ${
                    isCollapsed ? 'w-[40px] justify-center px-0' : 'w-full gap-[10px] px-[10px]'
                  } ${isPathActive('/', true) ? itemActive : itemInactive}`}
                />
              }
            >
              <LayoutGrid className="size-5 shrink-0" />
              {!isCollapsed && <span>{t('nav.dashboard')}</span>}
            </TooltipTrigger>
            {isCollapsed && <TooltipContent side="right">{t('nav.dashboard')}</TooltipContent>}
          </Tooltip>

          {/* Alerts */}
          <Tooltip>
            <TooltipTrigger
              render={
                <Link
                  to="/alerts"
                  onClick={isMobile ? onCloseMobile : undefined}
                  className={`${itemBase} ${
                    isCollapsed ? 'w-[40px] justify-center px-0' : 'w-full gap-[10px] px-[10px]'
                  } ${isPathActive('/alerts') ? itemActive : itemInactive}`}
                />
              }
            >
              <Bell className="size-5 shrink-0" />
              {!isCollapsed && <span className="flex-1">{t('nav.alerts')}</span>}
              {alertsCount > 0 && (
                <span
                  className={
                    isCollapsed
                      ? 'absolute -top-1.5 -right-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#EB5757] px-1.5 font-heading text-[11px] font-semibold leading-none text-white'
                      : 'mr-0.5 flex h-[18px] min-w-[20px] items-center justify-center rounded-full bg-[#EB5757] px-[7px] font-heading text-[12px] font-semibold leading-none text-white'
                  }
                >
                  {alertsCount}
                </span>
              )}
            </TooltipTrigger>
            {isCollapsed && (
              <TooltipContent side="right">
                {t('nav.alerts')} ({alertsCount})
              </TooltipContent>
            )}
          </Tooltip>

          {/* Collapsible groups: VPN, Routing, Services */}
          {NAV_GROUPS.map((group) => {
            const Icon = group.icon;
            const hasActiveChild = group.children.some((c) =>
              c.to === '/routing' ? isPathActive('/routing', true) : isPathActive(c.to),
            );
            const isOpen = Boolean(expandedGroups[group.key] || hasActiveChild);
            const groupLabel = t(group.labelKey);

            if (isCollapsed) {
              return (
                <Tooltip key={group.key}>
                  <TooltipTrigger
                    render={
                      <Link
                        to={group.children[0].to}
                        onClick={isMobile ? onCloseMobile : undefined}
                        className={`${itemBase} w-[40px] justify-center px-0 ${
                          hasActiveChild ? itemActive : itemInactive
                        }`}
                      />
                    }
                  >
                    <Icon className="size-5 shrink-0" />
                  </TooltipTrigger>
                  <TooltipContent side="right">{groupLabel}</TooltipContent>
                </Tooltip>
              );
            }

            return (
              <div key={group.key} className="flex flex-col">
                <button
                  type="button"
                  onClick={() => toggleGroup(group.key)}
                  aria-expanded={isOpen}
                  className={`${itemBase} w-full cursor-pointer gap-[10px] px-[10px] ${
                    hasActiveChild ? itemActive : itemInactive
                  }`}
                >
                  <Icon className="size-5 shrink-0" />
                  <span className="flex-1 text-left">{groupLabel}</span>
                  <ChevronDown
                    className={`size-4 shrink-0 text-[#FF9101] transition-transform duration-150 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="mt-1 flex flex-col gap-0.5 pl-[37px]">
                    {group.children.map((child) => {
                      const active =
                        child.to === '/routing'
                          ? isPathActive('/routing', true)
                          : isPathActive(child.to);
                      return (
                        <Link
                          key={child.to}
                          to={child.to}
                          onClick={isMobile ? onCloseMobile : undefined}
                          className={`flex h-[32px] items-center rounded-[6px] px-2.5 font-sans text-[14px] font-medium tracking-[-0.03em] transition-colors ${
                            active
                              ? 'bg-white text-[#202027] dark:bg-[#202027] dark:text-white'
                              : 'text-[#676D7C] hover:text-[#202027] dark:text-[#A3AEB3] dark:hover:text-white'
                          }`}
                        >
                          {t(child.labelKey)}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}

          {/* Network Interfaces */}
          <Tooltip>
            <TooltipTrigger
              render={
                <Link
                  to="/interfaces"
                  onClick={isMobile ? onCloseMobile : undefined}
                  className={`${itemBase} ${
                    isCollapsed ? 'w-[40px] justify-center px-0' : 'w-full gap-[10px] px-[10px]'
                  } ${isPathActive('/interfaces') ? itemActive : itemInactive}`}
                />
              }
            >
              <Cpu className="size-5 shrink-0" />
              {!isCollapsed && <span className="truncate">{t('nav.interfaces')}</span>}
            </TooltipTrigger>
            {isCollapsed && <TooltipContent side="right">{t('nav.interfaces')}</TooltipContent>}
          </Tooltip>

          {/* Logs */}
          <Tooltip>
            <TooltipTrigger
              render={
                <Link
                  to="/logs"
                  onClick={isMobile ? onCloseMobile : undefined}
                  className={`${itemBase} ${
                    isCollapsed ? 'w-[40px] justify-center px-0' : 'w-full gap-[10px] px-[10px]'
                  } ${isPathActive('/logs') ? itemActive : itemInactive}`}
                />
              }
            >
              <FileText className="size-5 shrink-0" />
              {!isCollapsed && <span>{t('nav.logs')}</span>}
            </TooltipTrigger>
            {isCollapsed && <TooltipContent side="right">{t('nav.logs')}</TooltipContent>}
          </Tooltip>
        </div>

        {/* Divider */}
        <div className="my-4 h-px w-full bg-[#D5E0E7] dark:bg-[#454852]" />

        {/* System */}
        <Tooltip>
          <TooltipTrigger
            render={
              <Link
                to="/system"
                onClick={isMobile ? onCloseMobile : undefined}
                className={`${itemBase} ${
                  isCollapsed ? 'w-[40px] justify-center px-0' : 'w-full gap-[10px] px-[10px]'
                } ${isPathActive('/system') ? itemActive : itemInactive}`}
              />
            }
          >
            <Settings className="size-5 shrink-0" />
            {!isCollapsed && <span>{t('nav.system')}</span>}
          </TooltipTrigger>
          {isCollapsed && <TooltipContent side="right">{t('nav.system')}</TooltipContent>}
        </Tooltip>
      </nav>

      {/* Collapse toggle (desktop only) */}
      {!isMobile && (
        <div className={`flex pb-[21px] ${isCollapsed ? 'justify-center' : 'justify-end px-6'}`}>
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={isCollapsed ? t('nav.expandSidebar') : t('nav.collapseSidebar')}
            className="flex size-[40px] cursor-pointer items-center justify-center rounded-[6px] bg-white text-[#FF9101] shadow-[0_1px_3px_rgba(0,0,0,0.06)] transition-colors hover:bg-[#FFF8EF] dark:bg-[#202027] dark:hover:bg-[#2A2C34]"
          >
            {isCollapsed ? (
              <ChevronRight className="size-5" />
            ) : (
              <ChevronLeft className="size-5" />
            )}
          </button>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 transition-[width] duration-200 lg:block ${
          collapsed ? 'w-[88px]' : 'w-[272px]'
        }`}
      >
        <div
          className={`fixed inset-y-0 left-0 z-20 transition-[width] duration-200 ${
            collapsed ? 'w-[88px]' : 'w-[272px]'
          }`}
        >
          {renderSidebarBody(collapsed)}
        </div>
      </aside>

      {/* Mobile / Tablet Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label={t('common.closeOverlay')}
            onClick={onCloseMobile}
            className="fixed inset-0 bg-[#A3AEB3]/30 backdrop-blur-[1px] dark:bg-black/50"
          />
          <aside className="relative z-10 h-full w-[272px] shadow-xl">
            {renderSidebarBody(false, true)}
          </aside>
        </div>
      )}
    </>
  );
}
