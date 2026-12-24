import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import type { FamilyRoute } from '@/graphql/generated/graphql';
import type { RouteEntry } from '@/api/types';
import { InfoIcon } from '@/components/common/InfoIcon';
import { RouteIcon } from '@/components/common/RouteIcon';
import { formatNexthopLabel, type SortField, type SortState } from './utils';

interface RoutesDesktopTableProps {
  family: FamilyRoute;
  routes: RouteEntry[];
  sort: SortState;
  onSortColumn: (field: SortField) => void;
  onSelectRoute: (route: RouteEntry) => void;
}

const IPV4_COLUMNS: Array<{ field: SortField; labelKey: string; widthClass: string }> = [
  { field: 'prefix', labelKey: 'routing.columns.prefix', widthClass: 'w-[28%]' },
  { field: 'nexthop', labelKey: 'routing.columns.nexthop', widthClass: 'w-[20%]' },
  { field: 'protocol', labelKey: 'routing.columns.protocol', widthClass: 'w-[19%]' },
  { field: 'distance', labelKey: 'routing.columns.distance', widthClass: 'w-[19%]' },
  { field: 'uptime', labelKey: 'routing.columns.uptime', widthClass: 'w-[10%]' },
];

const IPV6_COLUMNS: Array<{ field: SortField; labelKey: string; widthClass: string }> = [
  { field: 'prefix', labelKey: 'routing.columns.prefix', widthClass: 'w-[35%]' },
  { field: 'nexthop', labelKey: 'routing.columns.nexthop', widthClass: 'w-[33%]' },
  { field: 'protocol', labelKey: 'routing.columns.protocol', widthClass: 'w-[9.5%]' },
  { field: 'distance', labelKey: 'routing.columns.distance', widthClass: 'w-[9.5%]' },
  { field: 'uptime', labelKey: 'routing.columns.uptime', widthClass: 'w-[9%]' },
];

function SortTriangles({
  active,
  dir,
}: {
  active: boolean;
  dir: SortState['dir'];
}) {
  const upFill = active && dir === 'asc' ? '#FF9101' : '#A3AEB3';
  const downFill = active && dir === 'desc' ? '#FF9101' : '#A3AEB3';

  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 12 12"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d="M6 2L9 5H3L6 2Z" fill={upFill} />
      <path d="M6 10L9 7H3L6 10Z" fill={downFill} />
    </svg>
  );
}

export function RoutesDesktopTable({
  family,
  routes,
  sort,
  onSortColumn,
  onSelectRoute,
}: RoutesDesktopTableProps) {
  const { t } = useTranslation();
  const columns = family === 'inet6' ? IPV6_COLUMNS : IPV4_COLUMNS;

  return (
    <div className="hidden overflow-x-auto md:block">
      <table className="w-full min-w-[680px] border-collapse text-left">
        <thead>
          <tr className="h-[40px]">
            {columns.map((col, idx) => {
              const isActive = sort.field === col.field;
              const isFirst = idx === 0;
              return (
                <th
                  key={col.field}
                  colSpan={isFirst ? 2 : undefined}
                  className={`${col.widthClass} font-normal ${isFirst ? 'pl-4 pr-2 lg:pl-6' : 'px-2'}`}
                >
                  <button
                    type="button"
                    onClick={() => onSortColumn(col.field)}
                    className="inline-flex cursor-pointer items-center gap-0.5 font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em] text-[#676D7C] transition-colors hover:text-[#303237] dark:text-[#A3AEB3] dark:hover:text-white"
                  >
                    <span>{t(col.labelKey)}</span>
                    <SortTriangles active={isActive} dir={sort.dir} />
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
              : 'bg-white dark:bg-transparent';
            const subDivider = isZebra
              ? 'border-[#D5E0E7] dark:border-[#303237]'
              : 'border-[#F3F5F8] dark:border-[#303237]';
            const primaryNh = route.nexthops[0];
            const extraNhs = route.nexthops.slice(1);

            return (
              <Fragment key={route.id}>
                <tr
                  onClick={() => onSelectRoute(route)}
                  className={`h-[40px] cursor-pointer transition-colors hover:bg-[#FFF5DB]/45 dark:hover:bg-[#4D371F]/30 ${rowBg}`}
                >
                  <td
                    className={`w-[32px] pl-4 pr-1 lg:pl-6 ${
                      extraNhs.length === 0 ? 'rounded-l-[4px]' : 'rounded-tl-[4px]'
                    }`}
                  >
                    <RouteIcon className="size-5 text-[#676D7C] dark:text-[#A3AEB3]" />
                  </td>
                  <td className="max-w-[300px] truncate px-2 font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em] text-[#303237] dark:text-[#F3F5F8]">
                    {route.prefix}
                  </td>
                  <td className="max-w-[280px] truncate px-2 font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em] text-[#303237] dark:text-[#F3F5F8]">
                    {formatNexthopLabel(primaryNh, t)}
                  </td>
                  <td className="px-2 font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em] text-[#303237] dark:text-[#F3F5F8]">
                    {route.protocol}
                  </td>
                  <td className="px-2 font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em] text-[#303237] dark:text-[#F3F5F8]">
                    {route.distance}
                  </td>
                  <td className="px-2 font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em] text-[#303237] dark:text-[#F3F5F8]">
                    {route.uptime}
                  </td>
                  <td
                    className={`w-[40px] pr-2 text-right ${
                      extraNhs.length === 0 ? 'rounded-r-[4px]' : 'rounded-tr-[4px]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectRoute(route);
                      }}
                      aria-label={t('routing.showDetails')}
                      className="inline-flex size-6 cursor-pointer items-center justify-center rounded-[4px] text-[#A3AEB3] transition-colors hover:text-[#FF9101]"
                    >
                      <InfoIcon className="size-[18px]" />
                    </button>
                  </td>
                </tr>

                {extraNhs.map((nh, subIdx) => {
                  const isLastSub = subIdx === extraNhs.length - 1;
                  return (
                    <tr
                      key={`${route.id}-nh-${subIdx}`}
                      onClick={() => onSelectRoute(route)}
                      className={`h-[40px] cursor-pointer transition-colors hover:bg-[#FFF5DB]/45 dark:hover:bg-[#4D371F]/30 ${rowBg}`}
                    >
                      <td
                        className={`border-t ${subDivider} ${
                          isLastSub ? 'rounded-bl-[4px]' : ''
                        }`}
                      />
                      <td className={`border-t ${subDivider}`} />
                      <td
                        className={`max-w-[280px] truncate border-t px-2 font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em] text-[#303237] dark:text-[#F3F5F8] ${subDivider}`}
                      >
                        {formatNexthopLabel(nh, t)}
                      </td>
                      <td
                        colSpan={4}
                        className={`border-t ${subDivider} ${
                          isLastSub ? 'rounded-br-[4px]' : ''
                        }`}
                      />
                    </tr>
                  );
                })}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
