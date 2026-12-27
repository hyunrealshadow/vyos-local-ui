import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import {
  Bell,
  ChevronDown,
  ChevronLeft,
  FileText,
  LayoutGrid,
  Network,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';
import vyosLogoWhite from '@/assets/figma/vyos-logo-white.svg';
import { InfoIcon } from '@/components/common/InfoIcon';
import { InterfaceIcon } from '@/components/common/InterfaceIcon';
import { RouteIcon } from '@/components/common/RouteIcon';
import { useInfoDrawer } from '@/context/InfoDrawerContext';
import { useRouterData } from '@/context/RouterDataContext';
import { LanguageSwitcher } from './LanguageSwitcher';
import { ThemeSwitcher } from './ThemeSwitcher';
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
  | '/routing/ipv6'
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
  icon: typeof ShieldCheck | typeof RouteIcon;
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
    icon: RouteIcon,
    children: [
      { labelKey: 'nav.routingIpv4', to: '/routing' },
      { labelKey: 'nav.routingIpv6', to: '/routing/ipv6' },
      { labelKey: 'nav.bgp', to: '/routing/bgp' },
      { labelKey: 'nav.vrf', to: '/routing/vrf' },
    ],
  },
  {
    key: 'services',
    labelKey: 'nav.services',
    icon: Network,
    children: [{ labelKey: 'nav.dhcp', to: '/services/dhcp' }],
  },
];

function VersionLabel({
  text,
  isCollapsed,
}: {
  text: string;
  isCollapsed: boolean;
}) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const [isOverflowing, setIsOverflowing] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => {
      setIsOverflowing(el.scrollWidth > el.clientWidth + 1);
    };
    check();
    const observer = new ResizeObserver(check);
    observer.observe(el);
    return () => observer.disconnect();
  }, [text, isCollapsed]);

  const spanClass =
    'min-w-0 truncate font-sans text-[14px] font-medium tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]';

  if (isOverflowing && !isCollapsed) {
    return (
      <Tooltip>
        <TooltipTrigger
          render={<span ref={ref} className={`${spanClass} cursor-default`} />}
        >
          {text}
        </TooltipTrigger>
        <TooltipContent side="bottom">{text}</TooltipContent>
      </Tooltip>
    );
  }

  return (
    <span ref={ref} className={spanClass}>
      {text}
    </span>
  );
}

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
    'group relative flex h-[38px] w-full items-center gap-[10px] rounded-[6px] px-[10px] font-heading text-[16px] font-semibold tracking-[-0.04em] transition-colors';
  const itemActive =
    'bg-white text-[#202027] shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:bg-[#202027] dark:text-white';
  const itemInactive =
    'text-[#676D7C] hover:bg-white/60 hover:text-[#202027] dark:text-[#A3AEB3] dark:hover:bg-[#202027]/50 dark:hover:text-white dark:[&>svg:first-child]:text-[#D5E0E7] dark:hover:[&>svg:first-child]:text-white';

  const labelTransition = (isCollapsed: boolean) =>
    `whitespace-nowrap transition-[opacity,transform] ease-out ${
      isCollapsed
        ? 'pointer-events-none -translate-x-1 opacity-0 duration-100'
        : 'translate-x-0 opacity-100 duration-200 delay-75'
    }`;

  const renderSidebarBody = (isCollapsed: boolean, isMobile = false) => (
    <div className="flex h-full flex-col overflow-x-hidden bg-[#F6F8FA] dark:bg-[#303237]">
      {/* Brand header — fixed left padding so the logo never jumps */}
      <div className="flex items-center justify-between px-6 pt-[33px]">
        <div className="flex min-w-0 flex-1 items-center gap-[10px]">
          <div
            className="flex size-[38px] shrink-0 items-center justify-center rounded-[6px]"
            style={{
              backgroundImage: 'linear-gradient(135deg, #FFBF12 0%, #FF9000 100%)',
            }}
          >
            <img src={vyosLogoWhite} alt="VyOS" className="size-[28px]" />
          </div>
          <div
            aria-hidden={isCollapsed}
            className={`min-w-0 flex-1 overflow-hidden leading-tight ${labelTransition(isCollapsed)}`}
          >
            <div className="truncate font-sans text-[14px] font-semibold tracking-[-0.04em] text-[#3A3E47] dark:text-white">
              {routerData?.router.hostname ?? 'VyOS'}
            </div>
            <div className="mt-0.5 flex min-w-0 items-center gap-1.5">
              <VersionLabel
                text={routerData?.router.versionLabel ?? '—'}
                isCollapsed={isCollapsed}
              />
              <button
                type="button"
                tabIndex={isCollapsed ? -1 : 0}
                onClick={openBuildInfo}
                disabled={!routerData}
                aria-label={t('nav.showBuildInfo')}
                className="inline-flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-[4px] text-[#A3AEB3] transition-colors hover:text-[#FF9101] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] disabled:cursor-default disabled:opacity-40"
              >
                <InfoIcon className="size-3.5" />
              </button>
            </div>
          </div>
        </div>
        {isMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label={t('common.closeMenu')}
            className="flex size-8 shrink-0 items-center justify-center rounded-[6px] text-[#676D7C] hover:bg-white/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] dark:text-[#A3AEB3] dark:hover:bg-[#202027]"
          >
            <X className="size-5" />
          </button>
        )}
      </div>

      {/* Navigation — fixed px-6 so 88px - 48px = 40px centers 20px icons cleanly */}
      <nav
        aria-label="Sidebar navigation"
        className="mt-[33px] flex-1 overflow-x-hidden overflow-y-auto px-6 pb-6"
      >
        <div className="flex flex-col gap-2">
          {/* Dashboard */}
          <Tooltip>
            <TooltipTrigger
              render={
                <Link
                  to="/"
                  onClick={isMobile ? onCloseMobile : undefined}
                  className={`${itemBase} overflow-hidden ${
                    isPathActive('/', true) ? itemActive : itemInactive
                  }`}
                />
              }
            >
              <LayoutGrid className="size-5 shrink-0" />
              <span aria-hidden={isCollapsed} className={labelTransition(isCollapsed)}>
                {t('nav.dashboard')}
              </span>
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
                    alertsCount > 0 && isCollapsed ? 'overflow-visible' : 'overflow-hidden'
                  } ${isPathActive('/alerts') ? itemActive : itemInactive}`}
                />
              }
            >
              <Bell className="size-5 shrink-0" />
              <span
                aria-hidden={isCollapsed}
                className={`flex-1 ${labelTransition(isCollapsed)}`}
              >
                {t('nav.alerts')}
              </span>
              {alertsCount > 0 && (
                <>
                  {/* Expanded inline badge */}
                  <span
                    aria-hidden={isCollapsed}
                    className={`mr-0.5 flex h-[18px] min-w-[20px] shrink-0 items-center justify-center rounded-full bg-[#EB5757] px-[7px] font-heading text-[12px] font-semibold leading-none text-white transition-opacity ${
                      isCollapsed ? 'pointer-events-none opacity-0 duration-100' : 'opacity-100 duration-200 delay-75'
                    }`}
                  >
                    {alertsCount}
                  </span>
                  {/* Collapsed corner badge */}
                  <span
                    aria-hidden={!isCollapsed}
                    className={`absolute -top-1.5 -right-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#EB5757] px-1.5 font-heading text-[11px] font-semibold leading-none text-white transition-opacity ${
                      isCollapsed ? 'opacity-100 duration-200 delay-100' : 'pointer-events-none opacity-0 duration-75'
                    }`}
                  >
                    {alertsCount}
                  </span>
                </>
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

            return (
              <div
                key={group.key}
                className={`flex flex-col rounded-[6px] transition-colors ${
                  !isCollapsed && isOpen
                    ? 'bg-[#202027]/[0.05] pb-2 dark:bg-[#202027]/35'
                    : ''
                }`}
              >
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <button
                        type="button"
                        onClick={() => {
                          if (isCollapsed && !isMobile) {
                            setExpandedGroups((prev) => ({ ...prev, [group.key]: true }));
                            onToggleCollapse();
                            return;
                          }
                          toggleGroup(group.key);
                        }}
                        aria-expanded={!isCollapsed && isOpen}
                        className={`${itemBase} cursor-pointer overflow-hidden ${
                          hasActiveChild && (isCollapsed || !isOpen)
                            ? itemActive
                            : itemInactive
                        }`}
                      />
                    }
                  >
                    <Icon className="size-5 shrink-0" />
                    <span
                      aria-hidden={isCollapsed}
                      className={`flex-1 text-left ${labelTransition(isCollapsed)}`}
                    >
                      {groupLabel}
                    </span>
                    <ChevronDown
                      aria-hidden={isCollapsed}
                      className={`size-4 shrink-0 text-[#FF9101] transition-[opacity,transform] duration-200 ${
                        isCollapsed
                          ? 'pointer-events-none opacity-0'
                          : `opacity-100 delay-75 ${isOpen ? 'rotate-180' : ''}`
                      }`}
                    />
                  </TooltipTrigger>
                  {isCollapsed && <TooltipContent side="right">{groupLabel}</TooltipContent>}
                </Tooltip>

                {/* Animated submenu */}
                <div
                  className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
                    !isCollapsed && isOpen
                      ? 'grid-rows-[1fr] opacity-100'
                      : 'pointer-events-none grid-rows-[0fr] opacity-0'
                  }`}
                >
                  <div className="overflow-hidden">
                    <div className="mt-1 flex flex-col gap-1 px-2">
                      {group.children.map((child) => {
                        const active =
                          child.to === '/routing'
                            ? isPathActive('/routing', true)
                            : isPathActive(child.to);
                        return (
                          <Link
                            key={child.to}
                            to={child.to}
                            tabIndex={!isCollapsed && isOpen ? 0 : -1}
                            onClick={isMobile ? onCloseMobile : undefined}
                            className={`flex h-[38px] items-center whitespace-nowrap rounded-[6px] pl-[29px] pr-2.5 font-sans text-[14px] font-medium tracking-[-0.03em] transition-colors ${
                              active
                                ? 'bg-white text-[#202027] shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:bg-[#202027] dark:text-white'
                                : 'text-[#676D7C] hover:text-[#202027] dark:text-[#A3AEB3] dark:hover:text-white'
                            }`}
                          >
                            {t(child.labelKey)}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                </div>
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
                  className={`${itemBase} overflow-hidden ${
                    isPathActive('/interfaces') ? itemActive : itemInactive
                  }`}
                />
              }
            >
              <InterfaceIcon className="size-5 shrink-0" />
              <span
                aria-hidden={isCollapsed}
                className={`truncate ${labelTransition(isCollapsed)}`}
              >
                {t('nav.interfaces')}
              </span>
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
                  className={`${itemBase} overflow-hidden ${
                    isPathActive('/logs') ? itemActive : itemInactive
                  }`}
                />
              }
            >
              <FileText className="size-5 shrink-0" />
              <span aria-hidden={isCollapsed} className={labelTransition(isCollapsed)}>
                {t('nav.logs')}
              </span>
            </TooltipTrigger>
            {isCollapsed && <TooltipContent side="right">{t('nav.logs')}</TooltipContent>}
          </Tooltip>
        </div>

        {/* Divider */}
        <div className="my-4 h-px w-full bg-[#D5E0E7] dark:bg-[#202027]" />

        {/* System */}
        <Tooltip>
          <TooltipTrigger
            render={
              <Link
                to="/system"
                onClick={isMobile ? onCloseMobile : undefined}
                className={`${itemBase} overflow-hidden ${
                  isPathActive('/system') ? itemActive : itemInactive
                }`}
              />
            }
          >
            <Settings className="size-5 shrink-0" />
            <span aria-hidden={isCollapsed} className={labelTransition(isCollapsed)}>
              {t('nav.system')}
            </span>
          </TooltipTrigger>
          {isCollapsed && <TooltipContent side="right">{t('nav.system')}</TooltipContent>}
        </Tooltip>
      </nav>

      {/* Mobile / Tablet footer: 3-mode ThemeSwitcher (+ LanguageSwitcher on mobile) */}
      {isMobile && (
        <div className="flex items-center justify-between border-t border-[#D5E0E7] px-6 py-4 dark:border-[#202027]">
          <div className="flex items-center gap-2.5">
            <span className="font-sans text-[14px] font-medium tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
              {t('common.theme')}
            </span>
            <ThemeSwitcher variant="segmented" />
          </div>
          <div className="md:hidden">
            <LanguageSwitcher />
          </div>
        </div>
      )}

      {/* Collapse toggle (desktop only) — stays centered in 88px with px-6 */}
      {!isMobile && (
        <div className="flex justify-end px-6 pb-[21px]">
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={isCollapsed ? t('nav.expandSidebar') : t('nav.collapseSidebar')}
            className="flex size-[40px] shrink-0 cursor-pointer items-center justify-center rounded-[6px] bg-white text-[#FF9101] shadow-[0_1px_3px_rgba(0,0,0,0.06)] transition-colors hover:bg-[#FFF8EF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] dark:bg-[#202027] dark:hover:bg-[#2A2C34]"
          >
            <ChevronLeft
              className={`size-5 transition-transform duration-250 ease-out ${
                isCollapsed ? 'rotate-180' : 'rotate-0'
              }`}
            />
          </button>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 overflow-x-hidden transition-[width] duration-250 ease-out lg:block ${
          collapsed ? 'w-[88px]' : 'w-[272px]'
        }`}
      >
        <div
          className={`fixed inset-y-0 left-0 z-20 overflow-x-hidden transition-[width] duration-250 ease-out ${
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
