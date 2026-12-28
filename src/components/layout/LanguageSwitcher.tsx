import { useState, useSyncExternalStore } from 'react';
import { Languages } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@unrealshadow/ui-kit/components/dropdown-menu';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@unrealshadow/ui-kit/components/tooltip';
import {
  getLanguagePreference,
  normalizeLocale,
  setLanguagePreference,
  subscribeLanguagePreference,
  type LanguagePreference,
} from '@/i18n';

interface LanguageSwitcherProps {
  variant?: 'default' | 'floating';
}

export function LanguageSwitcher({ variant = 'default' }: LanguageSwitcherProps) {
  const { t, i18n } = useTranslation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [tooltipOpen, setTooltipOpen] = useState(false);
  const preference = useSyncExternalStore(
    subscribeLanguagePreference,
    getLanguagePreference,
    getLanguagePreference,
  );
  const resolved = normalizeLocale(i18n.resolvedLanguage || i18n.language);

  const triggerClass =
    variant === 'floating'
      ? 'flex h-9 cursor-pointer items-center gap-1.5 rounded-[4px] border border-[#D5E0E7] bg-white/80 px-2.5 text-[#676D7C] backdrop-blur-sm transition-colors hover:bg-white hover:text-[#202027] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] dark:border-[#676D7C]/40 dark:bg-[#202027]/80 dark:text-[#A3AEB3] dark:hover:bg-[#202027] dark:hover:text-white'
      : 'flex h-8 cursor-pointer items-center gap-1.5 rounded-[4px] px-2 text-[#676D7C] transition-colors hover:bg-[#F3F5F8] hover:text-[#202027] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] dark:text-[#A3AEB3] dark:hover:bg-[#303237] dark:hover:text-white';

  return (
    <DropdownMenu
      open={menuOpen}
      onOpenChange={(next) => {
        setMenuOpen(next);
        if (next) setTooltipOpen(false);
      }}
    >
      <Tooltip open={!menuOpen && tooltipOpen} onOpenChange={setTooltipOpen}>
        <TooltipTrigger
          render={
            <DropdownMenuTrigger
              className={triggerClass}
              aria-label={t('common.language')}
            />
          }
        >
          <Languages className="size-4 shrink-0" />
          <span className="font-sans text-[12px] font-semibold leading-none tracking-[-0.02em]">
            {resolved === 'zh-CN' ? '中' : 'EN'}
          </span>
        </TooltipTrigger>
        <TooltipContent side="bottom" sideOffset={6}>
          {t('common.language')}
        </TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end" className="min-w-[144px] shadow-[var(--vyos-shadow-dropdown)]">
        <DropdownMenuRadioGroup
          value={preference}
          onValueChange={(value) => setLanguagePreference(value as LanguagePreference)}
        >
          <DropdownMenuRadioItem value="auto">{t('common.languageAuto')}</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="en">{t('common.english')}</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="zh-CN">{t('common.chinese')}</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
