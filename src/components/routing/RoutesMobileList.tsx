import { useTranslation } from 'react-i18next';
import type { RouteEntry } from '@/api/types';
import { InfoIcon } from '@/components/common/InfoIcon';
import { formatNexthopLabel } from './utils';

interface RoutesMobileListProps {
  routes: RouteEntry[];
  compact: boolean;
  onSelectRoute: (route: RouteEntry) => void;
}

export function RoutesMobileList({
  routes,
  compact,
  onSelectRoute,
}: RoutesMobileListProps) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col divide-y divide-[#E5ECF1] overflow-hidden rounded-[6px] border border-[#D5E0E7] md:hidden dark:divide-[#303237] dark:border-[#303237]">
      {routes.map((route, idx) => {
        const isZebra = idx % 2 === 0;
        const bgClass = isZebra
          ? 'bg-[#F6F8FA] dark:bg-[#303237]/50'
          : 'bg-white dark:bg-[#202027]';
        const extraCount = Math.max(0, route.nexthops.length - 1);

        if (compact) {
          return (
            <button
              key={route.id}
              type="button"
              onClick={() => onSelectRoute(route)}
              className={`flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left transition-colors active:bg-[#FFF5DB]/50 dark:active:bg-[#4D371F]/35 ${bgClass}`}
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-baseline gap-2">
                  <span className="shrink-0 font-sans text-[12px] text-[#676D7C] dark:text-[#A3AEB3]">
                    {t('routing.columns.prefix')}:
                  </span>
                  <span className="truncate font-mono text-[13px] font-semibold text-[#202027] dark:text-white">
                    {route.prefix}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="shrink-0 font-sans text-[12px] text-[#676D7C] dark:text-[#A3AEB3]">
                    {t('routing.columns.nexthop')}:
                  </span>
                  <span className="truncate font-mono text-[13px] text-[#303237] dark:text-[#D5E0E7]">
                    {formatNexthopLabel(route.nexthops[0], t)}
                  </span>
                  {extraCount > 0 && (
                    <span className="inline-flex h-[18px] min-w-[18px] shrink-0 items-center justify-center rounded-full bg-[#A3AEB3] px-1.5 font-heading text-[11px] font-semibold leading-none text-white dark:bg-[#454852]">
                      {route.nexthops.length}
                    </span>
                  )}
                </div>
              </div>
              <InfoIcon className="size-4 shrink-0 text-[#A3AEB3]" />
            </button>
          );
        }

        return (
          <button
            key={route.id}
            type="button"
            onClick={() => onSelectRoute(route)}
            className={`flex w-full cursor-pointer flex-col gap-2 px-4 py-3.5 text-left transition-colors active:bg-[#FFF5DB]/50 dark:active:bg-[#4D371F]/35 ${bgClass}`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-baseline gap-2">
                  <span className="w-[62px] shrink-0 font-sans text-[12px] text-[#676D7C] dark:text-[#A3AEB3]">
                    {t('routing.columns.prefix')}:
                  </span>
                  <span className="truncate font-mono text-[13px] font-semibold text-[#202027] dark:text-white">
                    {route.prefix}
                  </span>
                </div>
                {route.nexthops.map((nh, nhIdx) => (
                  <div key={nhIdx} className="flex items-baseline gap-2">
                    <span className="w-[62px] shrink-0 font-sans text-[12px] text-[#676D7C] dark:text-[#A3AEB3]">
                      {nhIdx === 0 ? `${t('routing.columns.nexthop')}:` : ''}
                    </span>
                    <span className="truncate font-mono text-[13px] text-[#303237] dark:text-[#D5E0E7]">
                      {formatNexthopLabel(nh, t)}
                    </span>
                  </div>
                ))}
              </div>
              <InfoIcon className="mt-0.5 size-4 shrink-0 text-[#A3AEB3]" />
            </div>

            <div className="grid grid-cols-3 gap-2 pt-0.5">
              <div>
                <div className="font-sans text-[11px] text-[#676D7C] dark:text-[#A3AEB3]">
                  {t('routing.columns.protocol')}:
                </div>
                <div className="font-sans text-[13px] font-medium text-[#202027] dark:text-white">
                  {route.protocol}
                </div>
              </div>
              <div>
                <div className="font-sans text-[11px] text-[#676D7C] dark:text-[#A3AEB3]">
                  {t('routing.columns.distance')}:
                </div>
                <div className="font-mono text-[13px] text-[#202027] dark:text-white">
                  {route.distance}
                </div>
              </div>
              <div>
                <div className="font-sans text-[11px] text-[#676D7C] dark:text-[#A3AEB3]">
                  {t('routing.columns.uptime')}:
                </div>
                <div className="font-mono text-[13px] text-[#202027] dark:text-white">
                  {route.uptime}
                </div>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
