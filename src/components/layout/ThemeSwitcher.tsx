import { Monitor, Moon, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@unrealshadow/ui-kit/components/dropdown-menu';
import { useTheme, type ThemeMode } from '@/context/ThemeContext';

interface ThemeSwitcherProps {
  variant?: 'default' | 'floating' | 'segmented';
}

const THEME_OPTIONS: Array<{ value: ThemeMode; labelKey: string; icon: typeof Monitor }> = [
  { value: 'system', labelKey: 'common.themeSystem', icon: Monitor },
  { value: 'light', labelKey: 'common.themeLight', icon: Sun },
  { value: 'dark', labelKey: 'common.themeDark', icon: Moon },
];

export function ThemeSwitcher({ variant = 'default' }: ThemeSwitcherProps) {
  const { mode, setMode } = useTheme();
  const { t } = useTranslation();

  if (variant === 'segmented') {
    return (
      <div
        role="radiogroup"
        aria-label={t('common.theme')}
        className="inline-flex items-center gap-0.5 rounded-[6px] bg-[#E7ECF1] p-0.5 dark:bg-[#202027]"
      >
        {THEME_OPTIONS.map((option) => {
          const Icon = option.icon;
          const active = mode === option.value;
          const label = t(option.labelKey);
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={active}
              aria-label={label}
              title={label}
              onClick={() => setMode(option.value)}
              className={`flex size-7 cursor-pointer items-center justify-center rounded-[4px] transition-colors ${
                active
                  ? 'bg-white text-[#FF9101] shadow-xs dark:bg-[#303237]'
                  : 'text-[#676D7C] hover:text-[#202027] dark:text-[#A3AEB3] dark:hover:text-white'
              }`}
            >
              <Icon className="size-3.5" />
            </button>
          );
        })}
      </div>
    );
  }

  const ActiveIcon = mode === 'light' ? Sun : mode === 'dark' ? Moon : Monitor;

  const triggerClass =
    variant === 'floating'
      ? 'flex size-9 cursor-pointer items-center justify-center rounded-[4px] border border-[#D5E0E7] bg-white/80 text-[#676D7C] backdrop-blur-sm transition-colors hover:bg-white hover:text-[#202027] dark:border-[#676D7C]/40 dark:bg-[#202027]/80 dark:text-[#A3AEB3] dark:hover:bg-[#202027] dark:hover:text-white'
      : 'flex size-8 cursor-pointer items-center justify-center rounded-[4px] text-[#676D7C] transition-colors hover:bg-[#F3F5F8] hover:text-[#202027] dark:text-[#A3AEB3] dark:hover:bg-[#303237] dark:hover:text-white';

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={triggerClass}
        aria-label={t('common.theme')}
        title={t('common.theme')}
      >
        <ActiveIcon className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[132px]">
        <DropdownMenuRadioGroup
          value={mode}
          onValueChange={(value) => setMode(value as ThemeMode)}
        >
          {THEME_OPTIONS.map((option) => {
            const Icon = option.icon;
            return (
              <DropdownMenuRadioItem key={option.value} value={option.value}>
                <Icon className="size-3.5 shrink-0" />
                <span>{t(option.labelKey)}</span>
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
