import { useTranslation } from 'react-i18next';
import { Skeleton } from '@unrealshadow/ui-kit/components/skeleton';
import type { LogEntry } from '@/api/types';
import { InfoIcon } from '@/components/common/InfoIcon';
import { ActionTooltip } from '@/components/vyos';

interface LogsTableProps {
  items: LogEntry[];
  loading: boolean;
  onSelect: (entry: LogEntry) => void;
}

function formatLogTime(timestampMs: number, locale: string): string {
  if (!timestampMs) return '—';
  try {
    if (locale.startsWith('zh')) {
      return new Intl.DateTimeFormat('zh-CN', {
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      })
        .format(new Date(timestampMs))
        .replace(/\//g, '-');
    }
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    })
      .format(new Date(timestampMs))
      .replace(',', '');
  } catch {
    return new Date(timestampMs).toISOString();
  }
}

export function LogsTable({ items, loading, onSelect }: LogsTableProps) {
  const { t, i18n } = useTranslation();

  return (
    <>
      {/* Desktop & Tablet bordered table */}
      <div className="hidden md:block">
        <div className="grid grid-cols-[144px_168px_minmax(0,1fr)_44px] items-center pb-2.5 font-sans text-[14px] font-medium leading-[16px] tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
          <span className="px-4">{t('logs.columns.time')}</span>
          <span className="px-4">{t('logs.columns.components')}</span>
          <span className="px-4">{t('logs.columns.message')}</span>
          <span aria-hidden="true" />
        </div>

        <div className="overflow-hidden rounded-[4px] border border-[#D5E0E7] bg-white dark:border-[#454852] dark:bg-[#202027]">
          {loading ? (
            <div className="divide-y divide-[#D5E0E7] dark:divide-[#303237]" aria-busy="true">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="grid h-10 grid-cols-[144px_168px_minmax(0,1fr)] divide-x divide-[#D5E0E7] dark:divide-[#303237]"
                >
                  <div className="flex items-center px-4">
                    <Skeleton className="h-3.5 w-[96px] rounded-[3px]" />
                  </div>
                  <div className="flex items-center px-4">
                    <Skeleton className="h-3.5 w-[108px] rounded-[3px]" />
                  </div>
                  <div className="flex items-center px-4">
                    <Skeleton
                      className={`h-3.5 rounded-[3px] ${
                        idx === 1 ? 'w-[65%]' : idx === 2 ? 'w-[35%]' : 'w-[48%]'
                      }`}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="divide-y divide-[#D5E0E7] dark:divide-[#303237]">
              {items.map((entry) => (
                <div
                  key={entry.id}
                  onClick={() => onSelect(entry)}
                  className="group grid min-h-[40px] cursor-pointer grid-cols-[144px_168px_minmax(0,1fr)_44px] items-center transition-colors hover:bg-[#F6F8FA] dark:hover:bg-[#303237]/50"
                >
                  <div className="self-stretch border-r border-[#D5E0E7] px-4 py-2.5 font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em] text-[#303237] tabular-nums dark:border-[#303237] dark:text-[#F3F5F8]">
                    {formatLogTime(entry.timestampMs, i18n.language)}
                  </div>
                  <div className="min-w-0 self-stretch truncate border-r border-[#D5E0E7] px-4 py-2.5 font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em] text-[#303237] dark:border-[#303237] dark:text-[#F3F5F8]">
                    {entry.component}
                  </div>
                  <div className="min-w-0 truncate px-4 py-2.5 font-sans text-[14px] font-normal leading-[20px] tracking-[-0.03em] text-[#303237] dark:text-[#D5E0E7]">
                    {entry.message}
                  </div>
                  <div className="flex items-center justify-center pr-2">
                    <ActionTooltip content={t('logs.detailedInfo')} side="left">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelect(entry);
                        }}
                        aria-label={t('logs.detailedInfo')}
                        className="flex size-7 cursor-pointer items-center justify-center rounded-[4px] text-[#A3AEB3] transition-colors hover:text-[#FF9101] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] dark:text-[#676D7C] dark:hover:text-[#FF9101]"
                      >
                        <InfoIcon className="size-4" />
                      </button>
                    </ActionTooltip>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile card list */}
      <div className="overflow-hidden rounded-[4px] border border-[#D5E0E7] bg-white md:hidden dark:border-[#454852] dark:bg-[#202027]">
        {loading ? (
          <div className="divide-y divide-[#D5E0E7] dark:divide-[#303237]" aria-busy="true">
            {[0, 1, 2].map((idx) => (
              <div key={idx} className="flex flex-col gap-2 px-4 py-3.5">
                <div className="flex items-center gap-2">
                  <Skeleton className="h-3.5 w-[96px] rounded-[3px]" />
                  <Skeleton className="h-3.5 w-[88px] rounded-[3px]" />
                </div>
                <Skeleton className="h-3.5 w-[80%] rounded-[3px]" />
              </div>
            ))}
          </div>
        ) : (
          <div className="divide-y divide-[#D5E0E7] dark:divide-[#303237]">
            {items.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => onSelect(entry)}
                className="flex w-full cursor-pointer flex-col gap-1.5 px-4 py-3 text-left transition-colors hover:bg-[#F6F8FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] focus-visible:ring-inset dark:hover:bg-[#303237]/50"
              >
                <div className="flex items-center gap-2 font-sans text-[12px] font-medium leading-[16px] tracking-[-0.03em] text-[#676D7C] dark:text-[#A3AEB3]">
                  <span className="shrink-0 tabular-nums">
                    {formatLogTime(entry.timestampMs, i18n.language)}
                  </span>
                  <span aria-hidden="true" className="h-3 w-px bg-[#D5E0E7] dark:bg-[#454852]" />
                  <span className="truncate">{entry.component}</span>
                  <InfoIcon className="size-3.5 shrink-0 text-[#A3AEB3] dark:text-[#676D7C]" />
                </div>
                <p className="break-words font-sans text-[14px] font-normal leading-[20px] tracking-[-0.03em] text-[#303237] dark:text-[#F3F5F8]">
                  {entry.message}
                </p>
              </button>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
