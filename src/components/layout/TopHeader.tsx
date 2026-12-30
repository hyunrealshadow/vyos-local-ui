import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import {
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FileText,
  LayoutGrid,
  Menu,
  Network,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import { InterfaceIcon } from '@/components/common/InterfaceIcon';
import { RouteIcon } from '@/components/common/RouteIcon';
import { VrfIcon } from '@/components/common/VrfIcon';
import { useTranslation } from 'react-i18next';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@unrealshadow/ui-kit/components/dropdown-menu';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@unrealshadow/ui-kit/components/tooltip';
import {
  CounterBadge,
  VyosButton,
  vyosDropdownContentClass,
} from '@/components/vyos';
import { useAuth } from '@/context/AuthContext';
import { useAlertsData } from '@/hooks/useAlertsData';

interface TopHeaderProps {
  title: string;
  titleAccent?: string;
  mobileTitle?: string;
  backTo?: string;
  backAriaLabel?: string;
  pathname: string;
  onOpenMobileMenu: () => void;
}

const AVATAR_COLORS = ['#2F80ED', '#9B51E0', '#27AE60', '#F2994A'] as const;

function getAvatarColor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

function getPageIcon(pathname: string) {
  if (pathname === '/') return LayoutGrid;
  if (pathname.startsWith('/alerts')) return Bell;
  if (pathname.startsWith('/vpn')) return ShieldCheck;
  if (pathname.startsWith('/routing/vrf')) return VrfIcon;
  if (pathname.startsWith('/routing')) return RouteIcon;
  if (pathname.startsWith('/services')) return Network;
  if (pathname.startsWith('/interfaces')) return InterfaceIcon;
  if (pathname.startsWith('/logs')) return FileText;
  if (pathname.startsWith('/system')) return Settings;
  return LayoutGrid;
}

export function TopHeader({
  title,
  titleAccent,
  mobileTitle,
  backTo,
  backAriaLabel,
  pathname,
  onOpenMobileMenu,
}: TopHeaderProps) {
  const { user, logout } = useAuth();
  const { badgeCount, badgeTone } = useAlertsData();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const displayName = user?.fullName || user?.username || 'vyos';
  const username = user?.username || 'vyos';
  const avatarColor = getAvatarColor(user?.username || displayName);
  const alertsCount = badgeCount;
  const PageIcon = getPageIcon(pathname);
  const nameRef = useRef<HTMLSpanElement | null>(null);
  const [isOverflowing, setIsOverflowing] = useState(false);

  useEffect(() => {
    const el = nameRef.current;
    if (!el) return;
    const check = () => {
      setIsOverflowing(el.scrollWidth > el.clientWidth + 1);
    };
    check();
    const observer = new ResizeObserver(check);
    observer.observe(el);
    return () => observer.disconnect();
  }, [displayName]);

  const handleLogout = () => {
    logout();
    void navigate({ to: '/login', replace: true });
  };

  const userNameNode = (
    <div className="relative max-w-[140px] overflow-hidden md:max-w-[190px]">
      <span
        ref={nameRef}
        className="block overflow-hidden whitespace-nowrap font-sans text-[16px] font-medium tracking-[-0.04em] text-[#3A3E47] dark:text-white"
      >
        {displayName}
      </span>
      {isOverflowing && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-white to-transparent dark:from-[#202027] dark:to-transparent"
        />
      )}
    </div>
  );

  return (
    <header className="flex items-center justify-between gap-3 px-5 pt-4 pb-2 sm:px-8 sm:pt-6 lg:px-10 lg:pt-[34px]">
      <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label={t('common.openMenu')}
          className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-[4px] text-[#FF9101] transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] lg:hidden"
        >
          <Menu className="size-6" />
        </button>
        {backTo ? (
          <Link
            to={backTo}
            aria-label={backAriaLabel ?? t('common.back')}
            className="flex size-7 shrink-0 items-center justify-center rounded-[4px] text-[#303237] transition-colors hover:bg-[#F3F5F8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] lg:h-[28px] lg:w-[20px] lg:bg-[#FFF5DB] lg:text-[#FF9101] lg:hover:bg-[#FFBF12]/30 dark:text-white dark:hover:bg-[#303237] dark:lg:bg-[#FFBF12]/15 dark:lg:text-[#FF9101] dark:lg:hover:bg-[#FFBF12]/25"
          >
            <ChevronLeft className="size-5 lg:size-4" strokeWidth={2.25} />
          </Link>
        ) : (
          <PageIcon className="size-6 shrink-0 text-[#303237] lg:hidden dark:text-white" />
        )}
        <h1 className="truncate font-heading text-[22px] font-semibold leading-normal tracking-[-0.5px] text-[#303237] md:text-[24px] lg:text-[32px] dark:text-white">
          {mobileTitle ? (
            <>
              <span className="lg:hidden">{mobileTitle}</span>
              <span className="hidden lg:inline">
                {title}
                {titleAccent ? (
                  <>
                    {' '}
                    <span className="text-[#FF9101]">{titleAccent}</span>
                  </>
                ) : null}
              </span>
            </>
          ) : (
            <>
              {title}
              {titleAccent ? (
                <>
                  {' '}
                  <span className="text-[#FF9101]">{titleAccent}</span>
                </>
              ) : null}
            </>
          )}
        </h1>
        {alertsCount > 0 && (
          <>
            <ChevronRight className="size-4 shrink-0 text-[#A3AEB3] lg:hidden" />
            <Link to="/alerts" className="lg:hidden">
              <CounterBadge tone={badgeTone}>{alertsCount}</CounterBadge>
            </Link>
          </>
        )}
      </div>

      {/* Mobile compact User Menu (< md) */}
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={displayName}
          className="flex shrink-0 cursor-pointer items-center gap-1 rounded-[4px] py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] md:hidden"
        >
          <div
            className="flex size-8 shrink-0 items-center justify-center rounded-full font-heading text-[12px] font-semibold text-white"
            style={{ backgroundColor: avatarColor }}
          >
            {user?.initial ?? 'V'}
          </div>
          <ChevronDown className="size-4 text-[#676D7C] dark:text-[#A3AEB3]" />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          sideOffset={8}
          className={vyosDropdownContentClass(
            'w-auto min-w-[184px] max-w-[278px] p-0 dark:border-[#676D7C]/30',
          )}
        >
          <div className="border-b border-[#D5E0E7] px-4 py-3 dark:border-[#676D7C]/30">
            <div className="flex items-center gap-2">
              <div
                className="flex size-6 shrink-0 items-center justify-center rounded-full font-heading text-[10px] font-semibold text-white"
                style={{ backgroundColor: avatarColor }}
              >
                {user?.initial ?? 'V'}
              </div>
              <span className="truncate font-sans text-[14px] font-medium tracking-[-0.04em] text-[#676D7C] dark:text-[#D5E0E7]">
                {username}
              </span>
            </div>
            {user?.fullName && user.fullName !== username && (
              <div className="mt-1.5 break-words font-sans text-[14px] font-medium leading-[1.3] tracking-[-0.04em] text-[#303237] dark:text-white">
                {user.fullName}
              </div>
            )}
          </div>
          <DropdownMenuItem
            onClick={handleLogout}
            className="rounded-none px-4 py-2.5 font-sans text-[14px] font-medium tracking-[-0.04em] text-[#676D7C] focus:bg-[#F6F8FA] focus:text-[#202027] dark:text-[#D5E0E7] dark:focus:bg-[#202027]/60 dark:focus:text-white"
          >
            {t('common.logOut')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Tablet & Desktop NavigationUser (>= md) */}
      <div className="hidden shrink-0 items-center gap-2.5 md:flex md:gap-3">
        {isOverflowing ? (
          <Tooltip>
            <TooltipTrigger
              render={<div className="flex cursor-default items-center gap-2" />}
            >
              <div
                className="flex size-6 shrink-0 items-center justify-center rounded-full font-heading text-[10px] font-semibold text-white"
                style={{ backgroundColor: avatarColor }}
              >
                {user?.initial ?? 'V'}
              </div>
              {userNameNode}
            </TooltipTrigger>
            <TooltipContent side="bottom">{displayName}</TooltipContent>
          </Tooltip>
        ) : (
          <div className="flex items-center gap-2">
            <div
              className="flex size-6 shrink-0 items-center justify-center rounded-full font-heading text-[10px] font-semibold text-white"
              style={{ backgroundColor: avatarColor }}
            >
              {user?.initial ?? 'V'}
            </div>
            {userNameNode}
          </div>
        )}

        <div className="h-5 w-px bg-[#D5E0E7] dark:bg-[#454852]" />

        <VyosButton variant="outline" size="sm" onClick={handleLogout}>
          {t('common.logOut')}
        </VyosButton>
      </div>
    </header>
  );
}
