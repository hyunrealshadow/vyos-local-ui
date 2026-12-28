import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Skeleton } from '@unrealshadow/ui-kit/components/skeleton';
import type { AlertItem, AlertSeverity } from '@/api/types';
import { ConfirmAction } from '@/components/vyos';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { AlertCard } from './AlertCard';

interface AlertsColumnProps {
  severity: AlertSeverity;
  title: string;
  items: AlertItem[];
  loading: boolean;
  defaultMobileVisible: number;
  onClear: () => void;
  isLast?: boolean;
}

export function AlertsColumn({
  severity,
  title,
  items,
  loading,
  defaultMobileVisible,
  onClear,
  isLast = false,
}: AlertsColumnProps) {
  const { t } = useTranslation();
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const [expanded, setExpanded] = useState(false);

  const canExpand = !isDesktop && items.length > defaultMobileVisible;
  const visibleItems =
    isDesktop || expanded ? items : items.slice(0, defaultMobileVisible);
  const hiddenCount = items.length - defaultMobileVisible;

  return (
    <section
      aria-label={title}
      className="flex min-w-0 flex-col gap-5"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <h2 className="truncate font-sans text-[18px] font-semibold leading-[21px] tracking-[-0.04em] text-[#202027] dark:text-white">
            {title}
          </h2>
          {severity === 'alert' && !loading && items.length > 0 && (
            <span
              aria-hidden="true"
              className="size-1.5 shrink-0 rounded-full bg-[#EB5757]"
            />
          )}
        </div>

        <ConfirmAction
          confirmTone="danger"
          side="bottom"
          hideTooltip
          disabled={loading || items.length === 0}
          ariaLabel={t('alerts.clearListAria', { list: t(`alerts.lists.${severity}`) })}
          message={
            <>
              {t('alerts.confirmClearPrefix')}{' '}
              <strong className="font-semibold text-[#202027] dark:text-white">
                {t(`alerts.lists.${severity}`)}
              </strong>{' '}
              {t('alerts.confirmClearSuffix')}
            </>
          }
          confirmLabel={t('alerts.clear')}
          cancelLabel={t('alerts.cancel')}
          onConfirm={onClear}
          triggerClassName="cursor-pointer rounded-[4px] px-1.5 py-0.5 font-sans text-[14px] font-medium leading-[16px] tracking-[-0.04em] text-[#A3AEB3] transition-colors hover:text-[#F65555] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:text-[#A3AEB3] dark:text-[#676D7C] dark:hover:text-[#FF7070] dark:disabled:hover:text-[#676D7C]"
        >
          {t('alerts.clear')}
        </ConfirmAction>
      </div>

      {loading ? (
        <div className="flex flex-col gap-2">
          <Skeleton className="h-[74px] w-full rounded-[4px] lg:h-[98px]" />
          <Skeleton className="h-[74px] w-full rounded-[4px] lg:h-[98px]" />
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-[4px] border border-dashed border-[#D5E0E7] px-4 py-6 text-center font-sans text-[14px] font-medium tracking-[-0.03em] text-[#A3AEB3] dark:border-[#454852] dark:text-[#676D7C]">
          {t(`alerts.empty.${severity}`)}
        </div>
      ) : (
        <div className="flex flex-col gap-2.5 lg:gap-2">
          {visibleItems.map((item) => (
            <AlertCard key={item.id} item={item} />
          ))}
        </div>
      )}

      {canExpand ? (
        <div className="relative mt-1 flex items-center justify-center lg:hidden">
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-[#D5E0E7] dark:bg-[#303237]"
          />
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="relative z-10 inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-[#D5E0E7] bg-white px-3.5 font-sans text-[14px] font-semibold tracking-[-0.02em] text-[#303237] transition-colors hover:border-[#676D7C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] dark:border-[#454852] dark:bg-[#202027] dark:text-white dark:hover:border-[#A3AEB3]"
          >
            <span>
              {expanded
                ? t('alerts.less')
                : t('alerts.moreCount', { count: hiddenCount })}
            </span>
            {expanded ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
          </button>
        </div>
      ) : (
        !isLast && (
          <div
            aria-hidden="true"
            className="mt-1 h-px w-full bg-[#D5E0E7] lg:hidden dark:bg-[#303237]"
          />
        )
      )}
    </section>
  );
}
