import { useEffect, useRef, useState } from 'react';
import { Menu, Moon, Sun } from 'lucide-react';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Button } from '@unrealshadow/ui-kit/components/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@unrealshadow/ui-kit/components/tooltip';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { LanguageSwitcher } from './LanguageSwitcher';

interface TopHeaderProps {
  title: string;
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

export function TopHeader({ title, onOpenMobileMenu }: TopHeaderProps) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const displayName = user?.fullName || user?.username || 'vyos';
  const avatarColor = getAvatarColor(user?.username || displayName);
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

  const themeLabel = theme === 'light' ? t('common.switchToDark') : t('common.switchToLight');

  const userNameNode = (
    <div className="relative max-w-[140px] overflow-hidden sm:max-w-[190px]">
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
    <header className="flex flex-wrap items-center justify-between gap-4 px-5 pt-6 pb-2 sm:px-8 lg:px-10 lg:pt-[34px]">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label={t('common.openMenu')}
          className="flex size-9 cursor-pointer items-center justify-center rounded-[4px] border border-[#D5E0E7] text-[#303237] hover:bg-[#F6F8FA] lg:hidden dark:border-[#454852] dark:text-white dark:hover:bg-[#303237]"
        >
          <Menu className="size-5" />
        </button>
        <h1 className="font-heading text-[26px] font-semibold leading-normal tracking-[-0.5px] text-[#303237] sm:text-[32px] dark:text-white">
          {title}
        </h1>
      </div>

      {/* NavigationUser */}
      <div className="flex items-center gap-2.5 sm:gap-3">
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

        <LanguageSwitcher />

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={themeLabel}
          title={themeLabel}
          className="flex size-8 cursor-pointer items-center justify-center rounded-[4px] text-[#676D7C] transition-colors hover:bg-[#F3F5F8] hover:text-[#202027] dark:text-[#A3AEB3] dark:hover:bg-[#303237] dark:hover:text-white"
        >
          {theme === 'light' ? <Moon className="size-4" /> : <Sun className="size-4" />}
        </button>

        <div className="h-5 w-px bg-[#D5E0E7] dark:bg-[#454852]" />

        <Button
          type="button"
          variant="outline"
          onClick={handleLogout}
          className="h-auto rounded-[4px] border-2 border-[#A3AEB3] bg-white px-2.5 py-[6px] font-sans text-[14px] font-semibold leading-[20px] tracking-[-0.02em] text-[#303237] shadow-none hover:border-[#676D7C] hover:bg-[#F6F8FA] dark:border-[#676D7C] dark:bg-[#202027] dark:text-white dark:hover:border-[#A3AEB3] dark:hover:bg-[#303237]"
        >
          {t('common.logOut')}
        </Button>
      </div>
    </header>
  );
}
