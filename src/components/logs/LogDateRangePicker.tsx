import { useEffect, useMemo, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Calendar } from '@unrealshadow/ui-kit/components/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@unrealshadow/ui-kit/components/popover';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@unrealshadow/ui-kit/components/sheet';
import { CloseCircleButton, VyosButton, vyosDropdownContentClass } from '@/components/vyos';
import { useMediaQuery } from '@/hooks/useMediaQuery';

export interface LogDateRange {
  from?: Date;
  to?: Date;
}

interface LogDateRangePickerProps {
  value: LogDateRange | undefined;
  onChange: (range: LogDateRange | undefined) => void;
  disabled?: boolean;
}

function startOfDay(date: Date): Date {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

function addDays(date: Date, delta: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + delta);
  return next;
}

export function formatLogDateRange(
  range: LogDateRange | undefined,
  locale: string,
  includeWeekday = false,
): string {
  if (!range?.from) return '';
  const fmt = new Intl.DateTimeFormat(locale, {
    ...(includeWeekday ? { weekday: 'short' } : {}),
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const start = fmt.format(range.from);
  if (!range.to) return start;
  const end = fmt.format(range.to);
  return start === end ? start : `${start} - ${end}`;
}

type PresetKey =
  | 'today'
  | 'yesterday'
  | 'last7Days'
  | 'lastWeek'
  | 'last2Weeks'
  | 'thisMonth'
  | 'lastMonth';

function buildPresetRange(key: PresetKey): LogDateRange {
  const today = startOfDay(new Date());
  switch (key) {
    case 'today':
      return { from: today, to: today };
    case 'yesterday': {
      const y = addDays(today, -1);
      return { from: y, to: y };
    }
    case 'last7Days':
      return { from: addDays(today, -6), to: today };
    case 'lastWeek': {
      const dayOfWeek = (today.getDay() + 6) % 7; // Monday = 0
      const startOfThisWeek = addDays(today, -dayOfWeek);
      const from = addDays(startOfThisWeek, -7);
      const to = addDays(startOfThisWeek, -1);
      return { from, to };
    }
    case 'last2Weeks':
      return { from: addDays(today, -13), to: today };
    case 'thisMonth': {
      const from = new Date(today.getFullYear(), today.getMonth(), 1);
      return { from, to: today };
    }
    case 'lastMonth': {
      const from = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      const to = new Date(today.getFullYear(), today.getMonth(), 0);
      return { from, to };
    }
  }
}

const PRESET_KEYS: PresetKey[] = [
  'today',
  'yesterday',
  'last7Days',
  'lastWeek',
  'last2Weeks',
  'thisMonth',
  'lastMonth',
];

const CALENDAR_CLASS_NAMES = {
  months: 'relative flex flex-col gap-5 md:flex-row md:gap-6',
  button_previous:
    'inline-flex size-7 cursor-pointer items-center justify-center rounded-[4px] bg-[#FFF5DB] p-0 text-[#FF9101] transition-colors hover:bg-[#FFBF12]/30 dark:bg-[#FF9101]/20 dark:hover:bg-[#FF9101]/30',
  button_next:
    'inline-flex size-7 cursor-pointer items-center justify-center rounded-[4px] bg-[#FFF5DB] p-0 text-[#FF9101] transition-colors hover:bg-[#FFBF12]/30 dark:bg-[#FF9101]/20 dark:hover:bg-[#FF9101]/30',
  month_caption: 'flex h-7 w-full items-center justify-center px-8',
  caption_label:
    'font-sans text-[14px] font-semibold tracking-[-0.02em] text-[#202027] dark:text-white',
  weekday:
    'flex-1 text-center font-sans text-[12px] font-medium text-[#FF9101] select-none',
  day_button:
    'group-data-[focused=true]/day:ring-0 group-data-[focused=true]/day:border-transparent focus-visible:border-transparent focus-visible:ring-2 focus-visible:ring-[#FF9101] focus-visible:ring-offset-1 data-[range-start=true]:rounded-[4px] data-[range-end=true]:rounded-[4px] data-[range-start=true]:not-data-[range-end=true]:rounded-r-none data-[range-end=true]:not-data-[range-start=true]:rounded-l-none',
  today:
    'rounded-[4px] [&:not(.rdp-outside)]:bg-[#F3F5F8] dark:[&:not(.rdp-outside)]:bg-[#303237] data-[selected=true]:rounded-none',
  outside:
    'rdp-outside [&>button:not([data-range-start=true]):not([data-range-end=true]):not([data-selected-single=true])]:text-[#A3AEB3] dark:[&>button:not([data-range-start=true]):not([data-range-end=true]):not([data-selected-single=true])]:text-[#676D7C]',
  range_start:
    'relative isolate z-0 rounded-l-[4px] bg-[#FFF5DB] dark:bg-[#FF9101]/20',
  range_middle: 'rounded-none bg-[#FFF5DB] dark:bg-[#FF9101]/20',
  range_end:
    'relative isolate z-0 rounded-r-[4px] bg-[#FFF5DB] dark:bg-[#FF9101]/20',
};

export function LogDateRangePicker({
  value,
  onChange,
  disabled = false,
}: LogDateRangePickerProps) {
  const { t, i18n } = useTranslation();
  const isTabletOrDesktop = useMediaQuery('(min-width: 768px)');
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<LogDateRange | undefined>(value);

  useEffect(() => {
    if (open) {
      setDraft(value);
    }
  }, [open, value]);

  const hasValue = Boolean(value?.from);
  const triggerLabel = useMemo(
    () => (hasValue ? formatLogDateRange(value, i18n.language) : t('logs.allDates')),
    [hasValue, value, i18n.language, t],
  );
  const draftPreview = useMemo(
    () =>
      draft?.from
        ? formatLogDateRange(draft, i18n.language, true)
        : t('logs.allDates'),
    [draft, i18n.language, t],
  );
  const calendarFormatters = useMemo(() => {
    const isZh = i18n.language.startsWith('zh');
    const captionFmt = new Intl.DateTimeFormat(isZh ? 'zh-CN' : 'en-US', {
      year: 'numeric',
      month: 'long',
    });
    const weekdayFmt = new Intl.DateTimeFormat(isZh ? 'zh-CN' : 'en-US', {
      weekday: isZh ? 'narrow' : 'short',
    });
    return {
      formatCaption: (month: Date) => captionFmt.format(month),
      formatWeekdayName: (day: Date) => {
        const label = weekdayFmt.format(day);
        return isZh ? label : label.slice(0, 2);
      },
    };
  }, [i18n.language]);

  const handleApply = () => {
    if (draft?.from) {
      onChange({
        from: draft.from,
        to: draft.to ?? draft.from,
      });
    } else {
      onChange(undefined);
    }
    setOpen(false);
  };

  const handleClear = () => {
    setDraft(undefined);
    onChange(undefined);
    setOpen(false);
  };

  const calendarPanel = (
    <div className="flex flex-col">
      <div className="flex flex-col gap-4 md:flex-row md:gap-5">
        <div className="flex justify-center overflow-x-auto">
          <Calendar
            mode="range"
            weekStartsOn={1}
            numberOfMonths={isTabletOrDesktop ? 2 : 1}
            defaultMonth={draft?.from ?? value?.from ?? new Date()}
            selected={draft ? { from: draft.from, to: draft.to } : undefined}
            onSelect={(next) => {
              setDraft(next ? { from: next.from, to: next.to } : undefined);
            }}
            formatters={calendarFormatters}
            className="bg-transparent p-0 [&_[data-range-end=true]]:bg-[#FF9101] [&_[data-range-end=true]]:text-white [&_[data-range-middle=true]]:bg-[#FFF5DB] [&_[data-range-middle=true]]:text-[#202027] dark:[&_[data-range-middle=true]]:bg-[#FF9101]/20 dark:[&_[data-range-middle=true]]:text-white [&_[data-range-start=true]]:bg-[#FF9101] [&_[data-range-start=true]]:text-white [&_[data-selected-single=true]]:bg-[#FF9101] [&_[data-selected-single=true]]:text-white"
            classNames={CALENDAR_CLASS_NAMES}
          />
        </div>

        <div className="flex flex-wrap gap-1.5 md:w-[116px] md:shrink-0 md:flex-col md:border-l md:border-[#EAEBED] md:pl-4 dark:md:border-[#454852]">
          {PRESET_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setDraft(buildPresetRange(key))}
              className="cursor-pointer rounded-[4px] bg-[#F3F5F8] px-2.5 py-1.5 text-center font-sans text-[12px] font-medium tracking-[-0.02em] text-[#303237] transition-colors hover:bg-[#FFF5DB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] md:w-full dark:bg-[#202027] dark:text-[#D5E0E7] dark:hover:bg-[#FF9101]/15"
            >
              {t(`logs.presets.${key}`)}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#EAEBED] pt-3.5 dark:border-[#454852]">
        <span className="font-sans text-[12px] font-medium tracking-[-0.02em] text-[#676D7C] dark:text-[#A3AEB3]">
          {draftPreview}
        </span>

        <div className="flex items-center gap-2">
          {(draft?.from || hasValue) && (
            <button
              type="button"
              onClick={handleClear}
              className="h-8 cursor-pointer rounded-[4px] px-2.5 font-sans text-[13px] font-medium text-[#676D7C] transition-colors hover:text-[#F65555] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] dark:text-[#A3AEB3] dark:hover:text-[#F65555]"
            >
              {t('logs.actions.clear')}
            </button>
          )}
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="h-8 cursor-pointer rounded-[4px] px-3 font-sans text-[13px] font-semibold text-[#303237] transition-colors hover:text-[#FF9101] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] dark:text-white"
          >
            {t('logs.actions.cancel')}
          </button>
          <VyosButton size="sm" onClick={handleApply}>
            {t('logs.actions.apply')}
          </VyosButton>
        </div>
      </div>
    </div>
  );

  if (!isTabletOrDesktop) {
    return (
      <>
        <button
          type="button"
          disabled={disabled}
          aria-label={t('logs.dateRange')}
          onClick={() => setOpen(true)}
          className={`flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-[4px] border bg-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] disabled:cursor-not-allowed disabled:bg-[#F3F5F8] disabled:text-[#A3AEB3] dark:bg-[#303237] dark:disabled:bg-[#303237]/60 ${
            hasValue
              ? 'border-[#FF9101] text-[#FF9101]'
              : 'border-[#D5E0E7] text-[#676D7C] hover:border-[#FFBF12] dark:border-[#676D7C]/50 dark:text-[#A3AEB3]'
          }`}
        >
          <CalendarDays className="size-4" />
        </button>

        <Sheet open={open} onOpenChange={setOpen}>
          <SheetContent
            side="bottom"
            showCloseButton={false}
            className="max-h-[90vh] gap-0 overflow-y-auto rounded-t-[12px] border-t border-[#D5E0E7] bg-white p-0 dark:border-[#454852] dark:bg-[#262830]"
          >
            <SheetHeader className="flex-row items-center justify-between border-b border-[#EAEBED] px-5 py-3.5 dark:border-[#454852]">
              <SheetTitle className="font-heading text-[16px] font-semibold tracking-[-0.03em] text-[#202027] dark:text-white">
                {t('logs.dateRange')}
              </SheetTitle>
              <CloseCircleButton
                size="sm"
                onClick={() => setOpen(false)}
                ariaLabel={t('common.close')}
              />
            </SheetHeader>
            <div className="p-4">{calendarPanel}</div>
          </SheetContent>
        </Sheet>
      </>
    );
  }

  return (
    <div className="flex flex-col">
      <span className="mb-1 font-sans text-[14px] font-medium leading-[16px] tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
        {t('logs.dateRange')}
      </span>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          disabled={disabled}
          className={`flex h-10 w-full cursor-pointer items-center justify-between gap-3 rounded-[4px] border bg-white pr-1.5 pl-3.5 font-sans text-[14px] font-medium tracking-[-0.04em] text-[#303237] transition-colors not-disabled:hover:border-[#FFBF12] not-disabled:hover:ring-1 not-disabled:hover:ring-inset not-disabled:hover:ring-[#FFBF12] focus-visible:border-[#FF9101] focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[#FF9101] focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-[#F3F5F8] disabled:text-[#A3AEB3] md:w-[252px] dark:bg-[#303237] dark:text-[#F3F5F8] dark:not-disabled:hover:border-[#FFBF12] dark:disabled:bg-[#303237]/60 dark:disabled:text-[#676D7C] ${
            open
              ? 'border-[#FF9101] ring-1 ring-inset ring-[#FF9101]'
              : hasValue
                ? 'border-[#FF9101]'
                : 'border-[#D5E0E7] dark:border-[#676D7C]/50'
          }`}
        >
          <span
            className={`truncate ${
              hasValue
                ? 'text-[#303237] dark:text-[#F3F5F8]'
                : 'text-[#A3AEB3] dark:text-[#676D7C]'
            }`}
          >
            {triggerLabel}
          </span>
          <span className="flex size-7 shrink-0 items-center justify-center rounded-[4px] bg-[#FFF5DB] text-[#FF9101] dark:bg-[#FF9101]/20">
            <CalendarDays className="size-4" />
          </span>
        </PopoverTrigger>
        <PopoverContent
          align="end"
          sideOffset={8}
          className={vyosDropdownContentClass('w-auto max-w-[calc(100vw-32px)] p-4')}
        >
          {calendarPanel}
        </PopoverContent>
      </Popover>
    </div>
  );
}
