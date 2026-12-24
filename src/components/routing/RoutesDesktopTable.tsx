import { Fragment } from 'react';
import { ChevronDown, ChevronUp, Route as RouteIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { RouteEntry } from '@/api/types';
import { InfoIcon } from '@/components/common/InfoIcon';
import { formatNexthopLabel, type SortField, type SortState } from './utils';

interface RoutesDesktopTableProps {
  routes: RouteEntry[];
  sort: SortState;
  onSortColumn: (field: SortField) => void;
  onSelectRoute: (route: RouteEntry) => void;
}

const COLUMNS: Array<{ field: SortField; labelKey: string; widthClass: string }> = [
  { field: 'prefix', labelKey: 'routing.columns.prefix', widthClass: 'w-[28%]' },
  { field: 'nexthop', labelKey: 'routing.columns.nexthop', widthClass: 'w-[22%]' },
  { field: 'protocol', labelKey: 'routing.columns.protocol', widthClass: 'w-[18%]' },
  { field: 'distance', labelKey: 'routing.columns.distance', widthClass: 'w-[14%]' },
  { field: 'uptime', labelKey: 'routing.columns.uptime', widthClass: 'w-[12%]' },
];

export function RoutesDesktopTable({
  routes,
  sort,
  onSortColumn,
  onSelectRoute,
}: RoutesDesktopTableProps) {
  const { t } = useTranslation();

  return (
    <div className="hidden overflow-x-auto md:block">
      <table className="w-full min-w-[680px] border-collapse text-left">
        <thead>
          <tr className="h-[40px] border-b border-[#D5E0E7] dark:border-[#303237]">
            <th className="w-[32px] pr-2" aria-label="Icon" />
            {COLUMNS.map((col) => {
              const isActive = sort.field === col.field;
              return (
                <th key={col.field} className={`${col.widthClass} px-2 font-normal`}>
                  <button
                    type="button"
                    onClick={() => onSortColumn(col.field)}
                    className="inline-flex cursor-pointer items-center gap-1 font-sans text-[13px] font-medium tracking-[-0.02em] text-[#676D7C] transition-colors hover:text-[#202027] dark:text-[#A3AEB3] dark:hover:text-white"
                  >
                    <span>{t(col.labelKey)}</span>
                    <span className="inline-flex flex-col leading-none">
                      <ChevronUp
                        className={`-mb-1 size-3 ${
                          isActive && sort.dir === 'asc'
                            ? 'text-[#FF9101]'
                            : 'text-[#A3AEB3]/70'
                        }`}
                      />
                      <ChevronDown
                        className={`size-3 ${
                          isActive && sort.dir === 'desc'
                            ? 'text-[#FF9101]'
                            : 'text-[#A3AEB3]/70'
                        }`}
                      />
                    </span>
                  </button>
                </th>
              );
            })}
            <th className="w-[40px]" aria-label="Actions" />
          </tr>
        </thead>
        <tbody>
          {routes.map((route, groupIdx) => {
            const isZebra = groupIdx % 2 === 0;
            const rowBg = isZebra
              ? 'bg-[#F6F8FA] dark:bg-[#303237]/50'
              : 'bg-white dark:bg-[#202027]';
            const primaryNh = route.nexthops[0];
            const extraNhs = route.nexthops.slice(1);

            return (
              <Fragment key={route.id}>
                <tr
                  onClick={() => onSelectRoute(route)}
                  className={`h-[40px] cursor-pointer transition-colors hover:bg-[#FFF5DB]/50 dark:hover:bg-[#4D371F]/35 ${rowBg}`}
                >
                  <td className="w-[32px] pl-2 pr-1">
                    <RouteIcon className="size-4 text-[#676D7C] dark:text-[#A3AEB3]" />
                  </td>
                  <td className="max-w-[260px] truncate px-2 font-mono text-[13px] font-medium text-[#202027] dark:text-white">
                    {route.prefix}
                  </td>
                  <td className="max-w-[210px] truncate px-2 font-mono text-[13px] text-[#303237] dark:text-[#D5E0E7]">
                    {formatNexthopLabel(primaryNh, t)}
                  </td>
                  <td className="px-2 font-sans text-[13px] font-medium text-[#303237] dark:text-[#D5E0E7]">
                    {route.protocol}
                  </td>
                  <td className="px-2 font-mono text-[13px] text-[#303237] dark:text-[#D5E0E7]">
                    {route.distance}
                  </td>
                  <td className="px-2 font-mono text-[13px] text-[#676D7C] dark:text-[#A3AEB3]">
                    {route.uptime}
                  </td>
                  <td className="w-[40px] pr-2 text-right">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectRoute(route);
                      }}
                      aria-label={t('routing.showDetails')}
                      className="inline-flex size-6 cursor-pointer items-center justify-center rounded-full text-[#A3AEB3] transition-colors hover:text-[#FF9101]"
                    >
                      <InfoIcon className="size-4" />
                    </button>
                  </td>
                </tr>

                {extraNhs.map((nh, subIdx) => (
                  <tr
                    key={`${route.id}-nh-${subIdx}`}
                    onClick={() => onSelectRoute(route)}
                    className={`h-[36px] cursor-pointer transition-colors hover:bg-[#FFF5DB]/50 dark:hover:bg-[#4D371F]/35 ${rowBg}`}
                  >
                    <td />
                    <td />
                    <td className="max-w-[210px] truncate border-t border-[#E5ECF1] px-2 font-mono text-[13px] text-[#303237] dark:border-[#3A3D45] dark:text-[#D5E0E7]">
                      {formatNexthopLabel(nh, t)}
                    </td>
                    <td colSpan={4} className="border-t border-[#E5ECF1] dark:border-[#3A3D45]" />
                  </tr>
                ))}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
