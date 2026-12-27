import { useState } from 'react';
import { ChevronDown, ChevronUp, ChevronsDownUp, ChevronsUpDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@unrealshadow/ui-kit/components/dropdown-menu';
import type { RouteEntry } from '@/api/types';
import { InfoIcon } from '@/components/common/InfoIcon';
import {
  SORT_MENU_OPTIONS,
  formatNexthopLabel,
  type SortState,
} from './utils';

interface RoutesMobileListProps {
  routes: RouteEntry[];
  sort: SortState;
  onSortChange: (sort: SortState) => void;
  onSelectRoute: (route: RouteEntry) => void;
  isFiltered?: boolean;
  filteredCount?: number;
  totalCount?: number;
}

export function RoutesMobileList({
  routes,
  sort,
  onSortChange,
  onSelectRoute,
  isFiltered = false,
  filteredCount = routes.length,
  totalCount = routes.length,
}: RoutesMobileListProps) {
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

  const sortValue = `${sort.field}:${sort.dir}`;
  const currentSortLabel = t(
    SORT_MENU_OPTIONS.find((o) => o.field === sort.field && o.dir === sort.dir)?.labelKey ??
      'routing.sortOptions.prefixAsc',
  );

  const toggleCollapse = (id: string) => {
    setCollapsedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="flex flex-col md:hidden">
      {/* Mobile Results + Compact View toggle + Sorting bar */}
      <div className="flex items-center justify-between gap-2 pb-4">
        {isFiltered && (
          <p className="min-w-0 truncate font-sans text-[14px] font-medium leading-[16px] tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
            {t('routing.resultsPrefix')}{' '}
            <span className="font-semibold text-[#202027] dark:text-white">
              {filteredCount}
            </span>{' '}
            {t('routing.resultsOf')}{' '}
            <span className="font-semibold text-[#202027] dark:text-white">
              {totalCount}
            </span>{' '}
            {t('routing.resultsSuffix')}
          </p>
        )}

        <div className="ml-auto flex shrink-0 items-center gap-3">
          <button
            type="button"
            onClick={toggleAllCollapse}
            aria-label={t('routing.compactView')}
            aria-pressed={allCollapsed}
            title={t('routing.compactView')}
            className={`flex size-6 cursor-pointer items-center justify-center rounded-[4px] transition-colors ${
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

          <DropdownMenu>
          <DropdownMenuTrigger className="inline-flex cursor-pointer items-center gap-2 font-sans text-[14px] font-medium leading-[16px] tracking-[-0.04em] outline-none">
            <span className="text-[#A3AEB3] dark:text-[#676D7C]">
              {t('routing.sortingLabel')}
            </span>
            <span className="text-[#676D7C] dark:text-[#D5E0E7]">
              {currentSortLabel}
            </span>
            <svg
              width="8"
              height="4"
              viewBox="0 0 8 4"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <path d="M4 4L8 0H0L4 4Z" fill="#676D7C" />
            </svg>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            sideOffset={6}
            className="w-[160px] rounded-[4px] border border-[#D5E0E7] bg-white px-0 py-2 shadow-[0_4px_16px_rgba(0,0,0,0.08)] ring-0 dark:border-[#454852] dark:bg-[#303237]"
          >
            <DropdownMenuRadioGroup
              value={sortValue}
              onValueChange={(val) => {
                const [field, dir] = val.split(':') as [
                  SortState['field'],
                  SortState['dir'],
                ];
                onSortChange({ field, dir });
              }}
            >
              {SORT_MENU_OPTIONS.map((opt) => {
                const val = `${opt.field}:${opt.dir}`;
                const active = val === sortValue;
                return (
                  <DropdownMenuRadioItem
                    key={val}
                    value={val}
                    className={`h-[34px] cursor-pointer rounded-none px-[18px] font-sans text-[14px] font-medium tracking-[-0.04em] text-[#676D7C] focus:bg-[#F3F5F8] dark:text-[#D5E0E7] dark:focus:bg-[#202027]/60 [&>span]:hidden ${
                      active ? 'bg-[#F3F5F8] dark:bg-[#202027]/60' : ''
                    }`}
                  >
                    {t(opt.labelKey)}
                  </DropdownMenuRadioItem>
                );
              })}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
        </div>
      </div>

      {/* Individual rounded collapsible cards */}
      <div className="flex flex-col gap-[10px]">
        {routes.map((route) => {
          const isCollapsed = Boolean(collapsedIds[route.id]);
          const hasExtraNexthops = route.nexthops.length > 1;

          return (
            <div
              key={route.id}
              className="rounded-[6px] bg-[#F6F8FA] p-4 dark:bg-[#303237]/50"
            >
              {/* Prefix row with (i) and chevron */}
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
                    aria-label={t('routing.showDetails')}
                    className="flex size-6 cursor-pointer items-center justify-center rounded-[4px] text-[#A3AEB3] transition-colors hover:text-[#FF9101]"
                  >
                    <InfoIcon className="size-[18px]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleCollapse(route.id)}
                    aria-label={isCollapsed ? 'Expand route' : 'Collapse route'}
                    aria-expanded={!isCollapsed}
                    className="flex size-5 cursor-pointer items-center justify-center text-[#FF9101]"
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
        })}
      </div>
    </div>
  );
}
