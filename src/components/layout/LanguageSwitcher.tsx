import { Languages } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@unrealshadow/ui-kit/components/dropdown-menu';
import { changeLanguage, normalizeLocale, type SupportedLocale } from '@/i18n';

interface LanguageSwitcherProps {
  variant?: 'default' | 'floating';
}

export function LanguageSwitcher({ variant = 'default' }: LanguageSwitcherProps) {
  const { t, i18n } = useTranslation();
  const current = normalizeLocale(i18n.resolvedLanguage || i18n.language);

  const triggerClass =
    variant === 'floating'
      ? 'flex h-9 cursor-pointer items-center gap-1.5 rounded-[4px] border border-[#D5E0E7] bg-white/80 px-2.5 text-[#676D7C] backdrop-blur-sm transition-colors hover:bg-white hover:text-[#202027] dark:border-[#676D7C]/40 dark:bg-[#202027]/80 dark:text-[#A3AEB3] dark:hover:bg-[#202027] dark:hover:text-white'
      : 'flex h-8 cursor-pointer items-center gap-1.5 rounded-[4px] px-2 text-[#676D7C] transition-colors hover:bg-[#F3F5F8] hover:text-[#202027] dark:text-[#A3AEB3] dark:hover:bg-[#303237] dark:hover:text-white';

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={triggerClass}
        aria-label={t('common.language')}
        title={t('common.language')}
      >
        <Languages className="size-4 shrink-0" />
        <span className="font-sans text-[12px] font-semibold leading-none tracking-[-0.02em]">
          {current === 'zh-CN' ? '中' : 'EN'}
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[132px]">
        <DropdownMenuRadioGroup
          value={current}
          onValueChange={(value) => changeLanguage(value as SupportedLocale)}
        >
          <DropdownMenuRadioItem value="en">{t('common.english')}</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="zh-CN">{t('common.chinese')}</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
