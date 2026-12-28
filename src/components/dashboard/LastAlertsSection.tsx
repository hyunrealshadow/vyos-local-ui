import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import type { AlertItem } from '@/api/types';
import { AlertBanner } from '@/components/vyos';

interface LastAlertsSectionProps {
  alerts: AlertItem[];
  warnings: AlertItem[];
  onDismiss: (item: AlertItem) => void;
}

export function LastAlertsSection({
  alerts,
  warnings,
  onDismiss,
}: LastAlertsSectionProps) {
  const { t } = useTranslation();
  const items = [...alerts, ...warnings].slice(0, 3);

  if (items.length === 0) return null;

  return (
    <section aria-label={t('dashboard.lastAlerts.title')} className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-heading text-[18px] font-semibold leading-[22px] tracking-[-0.03em] text-[#202027] dark:text-white">
          {t('dashboard.lastAlerts.title')}
        </h2>
        <Link
          to="/alerts"
          className="font-sans text-[14px] font-medium tracking-[-0.03em] text-[#A3AEB3] transition-colors hover:text-[#FF9101] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] dark:text-[#676D7C] dark:hover:text-[#FF9101]"
        >
          {t('dashboard.lastAlerts.showMore')}
        </Link>
      </div>

      <div className="flex flex-col gap-2.5">
        {items.map((item) => {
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

          return (
            <AlertBanner
              key={item.id}
              inline
              variant={item.severity === 'alert' ? 'error' : 'warning'}
              title={title}
              dismissLabel={t('common.close')}
              onDismiss={() => onDismiss(item)}
            >
              {description}
            </AlertBanner>
          );
        })}
      </div>
    </section>
  );
}
