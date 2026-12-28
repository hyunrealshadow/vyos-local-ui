import { useTranslation } from 'react-i18next';
import type { AlertItem, AlertSeverity } from '@/api/types';

interface AlertCardProps {
  item: AlertItem;
}

const SEVERITY_CARD_CLASS: Record<AlertSeverity, string> = {
  alert: 'border-[#EB5757]/20 bg-[#EB5757]/[0.16] dark:border-[#EB5757]/40',
  warning: 'border-[#FFCA28]/30 bg-[#FFCA28]/[0.16]',
  info: 'border-[#47D682]/30 bg-[#47D682]/[0.16]',
};

function formatTimestamp(ms: number, locale: string): string {
  try {
    return new Intl.DateTimeFormat(locale, {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(new Date(ms));
  } catch {
    return new Date(ms).toLocaleString();
  }
}

export function AlertCard({ item }: AlertCardProps) {
  const { t, i18n } = useTranslation();
  const title = item.titleKey
    ? item.titleParams
      ? t(item.titleKey, item.titleParams)
      : t(item.titleKey)
    : item.title;
  const description = item.descriptionKey
    ? item.descriptionParams
      ? t(item.descriptionKey, item.descriptionParams)
      : t(item.descriptionKey)
    : item.description;
  const hasMeta = Boolean(item.timestampMs || (item.occurrences && item.occurrences > 1));

  return (
    <article
      className={`flex min-h-[74px] flex-col gap-1.5 rounded-[4px] border p-4 lg:min-h-[98px] lg:px-6 lg:py-[18px] ${SEVERITY_CARD_CLASS[item.severity]}`}
    >
      <h3 className="break-words font-sans text-[14px] font-semibold leading-[18px] tracking-[-0.04em] text-[#303237] dark:text-white">
        {title}
      </h3>
      <p className="break-words font-sans text-[14px] font-normal leading-[20px] tracking-[-0.04em] text-[#676D7C] dark:text-[#D5E0E7]">
        {description}
      </p>
      {hasMeta && (
        <div className="mt-0.5 flex items-center justify-between gap-2 font-sans text-[12px] leading-[14px] tracking-[-0.02em] text-[#676D7C]/80 dark:text-[#A3AEB3]">
          <span>{item.timestampMs ? formatTimestamp(item.timestampMs, i18n.language) : ''}</span>
          {item.occurrences && item.occurrences > 1 && (
            <span className="rounded-[3px] bg-white/60 px-1.5 py-0.5 font-medium text-[#454852] dark:bg-[#202027]/60 dark:text-[#D5E0E7]">
              ×{item.occurrences}
            </span>
          )}
        </div>
      )}
    </article>
  );
}
