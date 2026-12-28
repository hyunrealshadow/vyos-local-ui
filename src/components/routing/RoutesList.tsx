import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, ChevronsDownUp, ChevronsUpDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { TableCell, TableRow } from '@unrealshadow/ui-kit/components/table';
import type { FamilyRoute } from '@/graphql/generated/graphql';
import type { RouteEntry } from '@/api/types';
import { InfoIcon } from '@/components/common/InfoIcon';
import { RouteIcon } from '@/components/common/RouteIcon';
import {
  ActionTooltip,
  ResponsiveTable,
  type ResponsiveColumn,
} from '@/components/vyos';
import {
  SORT_MENU_OPTIONS,
  formatNexthopLabel,
  type SortField,
  type SortState,
} from './utils';

interface RoutesListProps {
  family: FamilyRoute;
  routes: RouteEntry[];
  sort: SortState | null;
  onSortColumn: (field: SortField) => void;
  onSortChange: (sort: SortState | null) => void;
  onSelectRoute: (route: RouteEntry) => void;
  isFiltered?: boolean;
  filteredCount?: number;
  totalCount?: number;
  loading?: boolean;
}

export function RoutesList({
  family,
  routes,
  sort,
  onSortColumn,
  onSortChange,
  onSelectRoute,
  isFiltered = false,
  filteredCount = routes.length,
  totalCount = routes.length,
  loading = false,
}: RoutesListProps) {
  const { t } = useTranslation();
  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});

  const allCollapsed =
    routes.length > 0 && routes.every((r) => Boolean(collapsedIds[r.id]));

  const toggleAllCollapse = () => {
    if (allCollapsed) {
      setCollapsedIds({});
      return;
    }
    const next: Record<string, boolean> = {};
    for (const r of routes) next[r.id] = true;
    setCollapsedIds(next);
  };

  const toggleCollapse = (id: string) => {
    setCollapsedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const sortOptions = useMemo(
    () =>
      SORT_MENU_OPTIONS.map((opt) => ({
        field: opt.field,
        dir: opt.dir,
        label: t(opt.labelKey),
      })),
    [t],
  );

  const columns = useMemo<Array<ResponsiveColumn<RouteEntry, SortField>>>(() => {
    const widths =
      family === 'inet6'
        ? {
            prefix: 'w-[35%]',
            nexthop: 'w-[33%]',
            protocol: 'w-[9.5%]',
            distance: 'w-[9.5%]',
            uptime: 'w-[9%]',
          }
        : {
            prefix: 'w-[28%]',
            nexthop: 'w-[20%]',
            protocol: 'w-[19%]',
            distance: 'w-[19%]',
            uptime: 'w-[10%]',
          };

    return [
      {
        id: 'prefix',
        header: t('routing.columns.prefix'),
        sortField: 'prefix',
        headerClassName: widths.prefix,
        cellClassName: `${widths.prefix} max-w-[320px]`,
        cell: (route) => (
          <div className="flex min-w-0 items-center gap-3">
            <RouteIcon className="size-5 shrink-0 text-[#676D7C] dark:text-[#A3AEB3]" />
            <span className="truncate font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em] text-[#303237] dark:text-[#F3F5F8]">
              {route.prefix}
            </span>
          </div>
        ),
      },
      {
        id: 'nexthop',
        header: t('routing.columns.nexthop'),
        sortField: 'nexthop',
        headerClassName: widths.nexthop,
        cellClassName: `${widths.nexthop} max-w-[280px]`,
        cell: (route) => (
          <span className="block truncate font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em] text-[#303237] dark:text-[#F3F5F8]">
            {formatNexthopLabel(route.nexthops[0], t)}
          </span>
        ),
      },
      {
        id: 'protocol',
        header: t('routing.columns.protocol'),
        sortField: 'protocol',
        headerClassName: widths.protocol,
        cellClassName: widths.protocol,
        cell: (route) => (
          <span className="font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em] text-[#303237] dark:text-[#F3F5F8]">
            {route.protocol}
          </span>
        ),
      },
      {
        id: 'distance',
        header: t('routing.columns.distance'),
        sortField: 'distance',
        headerClassName: widths.distance,
        cellClassName: widths.distance,
        cell: (route) => (
          <span className="font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em] text-[#303237] dark:text-[#F3F5F8]">
            {route.distance}
          </span>
        ),
      },
      {
        id: 'uptime',
        header: t('routing.columns.uptime'),
        sortField: 'uptime',
        headerClassName: widths.uptime,
        cellClassName: widths.uptime,
        cell: (route) => (
          <span className="font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em] text-[#303237] dark:text-[#F3F5F8]">
            {route.uptime}
          </span>
        ),
      },
    ];
  }, [family, t]);

  const mobileResults = isFiltered ? (
    <p className="min-w-0 truncate font-sans text-[14px] font-medium leading-[16px] tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
      {t('routing.resultsPrefix')}{' '}
      <span className="font-semibold text-[#202027] dark:text-white">{filteredCount}</span>{' '}
      {t('routing.resultsOf')}{' '}
      <span className="font-semibold text-[#202027] dark:text-white">{totalCount}</span>{' '}
      {t('routing.resultsSuffix')}
    </p>
  ) : undefined;

  const compactViewToggle = (
    <ActionTooltip content={t('routing.compactView')} side="top">
      <button
        type="button"
        onClick={toggleAllCollapse}
        aria-label={t('routing.compactView')}
        aria-pressed={allCollapsed}
        className={`flex size-6 cursor-pointer items-center justify-center rounded-[4px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] ${
          allCollapsed
            ? 'bg-[#FFF5DB] text-[#FF9101] dark:bg-[#4D371F]/60 dark:text-[#FF9101]'
            : 'text-[#676D7C] hover:text-[#FF9101] dark:text-[#A3AEB3] dark:hover:text-[#FF9101]'
        }`}
      >
        {allCollapsed ? (
          <ChevronsUpDown className="size-4" />
        ) : (
          <ChevronsDownUp className="size-4" />
        )}
      </button>
    </ActionTooltip>
  );

  return (
    <ResponsiveTable
      loading={loading}
      data={routes}
      columns={columns}
      getRowKey={(route) => route.id}
      sort={sort}
      onSortColumn={onSortColumn}
      sortOptions={sortOptions}
      onSortChange={onSortChange}
      sortingLabel={t('routing.sortingLabel')}
      defaultSortLabel={t('common.sortDefault')}
      mobileResults={mobileResults}
      mobileToolbarExtra={compactViewToggle}
      onRowClick={onSelectRoute}
      actionsColumnClassName="w-[40px]"
      hasSubRows={(route) => route.nexthops.length > 1}
      renderSubRows={(route, { isZebra, rowBg }) => {
        const extraNhs = route.nexthops.slice(1);
        if (extraNhs.length === 0) return null;
        const subDivider = isZebra
          ? 'border-[#D5E0E7] dark:border-[#303237]'
          : 'border-[#F3F5F8] dark:border-[#303237]';

        return extraNhs.map((nh, subIdx) => {
          const isLastSub = subIdx === extraNhs.length - 1;
          return (
            <TableRow
              key={`${route.id}-nh-${subIdx}`}
              tabIndex={0}
              onClick={() => onSelectRoute(route)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectRoute(route);
                }
              }}
              className={`h-[40px] cursor-pointer border-0 transition-colors hover:bg-[#FFF5DB]/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#FF9101] dark:hover:bg-[#4D371F]/30 ${rowBg}`}
            >
              <TableCell
                className={`border-t py-2 pl-4 pr-2 lg:pl-6 ${subDivider} ${
                  isLastSub ? 'rounded-bl-[4px]' : ''
                }`}
              />
              <TableCell
                className={`max-w-[280px] truncate border-t px-2 py-2 font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em] text-[#303237] dark:text-[#F3F5F8] ${subDivider}`}
              >
                {formatNexthopLabel(nh, t)}
              </TableCell>
              <TableCell
                colSpan={4}
                className={`border-t py-2 ${subDivider} ${
                  isLastSub ? 'rounded-br-[4px]' : ''
                }`}
              />
            </TableRow>
          );
        });
      }}
      actions={(route) => (
        <ActionTooltip content={t('routing.showDetails')} side="top">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelectRoute(route);
            }}
            aria-label={t('routing.showRouteDetails', { prefix: route.prefix })}
            className="inline-flex size-6 cursor-pointer items-center justify-center rounded-[4px] text-[#7A8291] transition-colors hover:text-[#FF9101] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] dark:text-[#A3AEB3]"
          >
            <InfoIcon className="size-[18px]" />
          </button>
        </ActionTooltip>
      )}
      renderMobileCard={(route) => {
        const isCollapsed = Boolean(collapsedIds[route.id]);
        const hasExtraNexthops = route.nexthops.length > 1;

        return (
          <div className="rounded-[6px] bg-[#F6F8FA] p-4 dark:bg-[#303237]/50">
            <div className="flex min-h-[28px] items-center">
              <span className="w-[76px] shrink-0 font-sans text-[14px] font-normal leading-[20px] tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
                {t('routing.columns.prefix')}:
              </span>
              <span className="min-w-0 flex-1 truncate font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em] text-[#303237] dark:text-white">
                {route.prefix}
              </span>
              <div className="ml-2 flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => onSelectRoute(route)}
                  aria-label={t('routing.showRouteDetails', { prefix: route.prefix })}
                  className="flex size-6 cursor-pointer items-center justify-center rounded-[4px] text-[#7A8291] transition-colors hover:text-[#FF9101] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] dark:text-[#A3AEB3]"
                >
                  <InfoIcon className="size-[18px]" />
                </button>
                <button
                  type="button"
                  onClick={() => toggleCollapse(route.id)}
                  aria-label={t(isCollapsed ? 'routing.expandRoute' : 'routing.collapseRoute')}
                  aria-expanded={!isCollapsed}
                  className="flex size-5 cursor-pointer items-center justify-center rounded-[4px] text-[#FF9101] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101]"
                >
                  {isCollapsed ? (
                    <ChevronDown className="size-4" />
                  ) : (
                    <ChevronUp className="size-4" />
                  )}
                </button>
              </div>
            </div>

            {isCollapsed ? (
              <div className="flex min-h-[28px] items-center">
                <span className="w-[76px] shrink-0 font-sans text-[14px] font-normal leading-[20px] tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
                  {t('routing.columns.nexthop')}:
                </span>
                <div className="flex min-w-0 flex-1 items-center">
                  <span className="truncate font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em] text-[#303237] dark:text-white">
                    {formatNexthopLabel(route.nexthops[0], t)}
                  </span>
                  {hasExtraNexthops && (
                    <span className="ml-1.5 inline-flex h-[14px] min-w-[19px] shrink-0 items-center justify-center rounded-full bg-[#A3AEB3] px-1.5 font-heading text-[10px] font-semibold leading-none text-white dark:bg-[#676D7C]">
                      {route.nexthops.length}
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <>
                {route.nexthops.map((nh, nhIdx) => (
                  <div key={nhIdx} className="flex min-h-[28px] items-center">
                    <span className="w-[76px] shrink-0 font-sans text-[14px] font-normal leading-[20px] tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
                      {nhIdx === 0 ? `${t('routing.columns.nexthop')}:` : ''}
                    </span>
                    <span className="min-w-0 flex-1 truncate font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em] text-[#303237] dark:text-white">
                      {formatNexthopLabel(nh, t)}
                    </span>
                  </div>
                ))}
                {route.nexthops.length === 0 && (
                  <div className="flex min-h-[28px] items-center">
                    <span className="w-[76px] shrink-0 font-sans text-[14px] font-normal leading-[20px] tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
                      {t('routing.columns.nexthop')}:
                    </span>
                    <span className="font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em] text-[#303237] dark:text-white">
                      —
                    </span>
                  </div>
                )}

                <div className="flex min-h-[28px] items-center">
                  <span className="w-[76px] shrink-0 font-sans text-[14px] font-normal leading-[20px] tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
                    {t('routing.columns.protocol')}:
                  </span>
                  <span className="min-w-0 flex-1 truncate font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em] text-[#303237] dark:text-white">
                    {route.protocol}
                  </span>
                </div>

                <div className="flex min-h-[28px] items-center">
                  <span className="w-[76px] shrink-0 font-sans text-[14px] font-normal leading-[20px] tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
                    {t('routing.columns.distance')}:
                  </span>
                  <span className="min-w-0 flex-1 truncate font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em] text-[#303237] dark:text-white">
                    {route.distance}
                  </span>
                </div>

                <div className="flex min-h-[28px] items-center">
                  <span className="w-[76px] shrink-0 font-sans text-[14px] font-normal leading-[20px] tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
                    {t('routing.columns.uptime')}:
                  </span>
                  <span className="min-w-0 flex-1 truncate font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em] text-[#303237] dark:text-white">
                    {route.uptime}
                  </span>
                </div>
              </>
            )}
          </div>
        );
      }}
    />
  );
}
