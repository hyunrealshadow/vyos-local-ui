import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { ChevronDown, Settings, SlidersHorizontal } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Skeleton } from '@unrealshadow/ui-kit/components/skeleton';
import { AuthExpiredError } from '@/api/errors';
import { ipsecOverviewQueryOptions } from '@/api/modules/ipsec';
import type { IpsecTunnelItem } from '@/api/types';
import { IpsecStatusBadge } from '@/components/ipsec/IpsecStatusBadge';
import {
  ActionTooltip,
  AlertBanner,
  EmptyState,
  ResponsiveDrawer,
  ResponsiveTable,
  VyosButton,
  VyosCheckbox,
  cycleSort,
  type ResponsiveColumn,
  type ResponsiveSortState,
} from '@/components/vyos';
import { useAuth } from '@/context/AuthContext';
import {
  IPSEC_COLUMNS,
  IPSEC_SORT_FIELDS,
  cleanSearch,
  formatSort,
  formatStringList,
  parseSort,
  parseStringList,
  type IpsecSearch,
} from '@/lib/urlSearch';

type IpsecColumnId = (typeof IPSEC_COLUMNS)[number];

function cmpText(a: string, b: string): number {
  return a.localeCompare(b, undefined, { numeric: true });
}

function cmpNullableNum(a: number | null, b: number | null, dir: 1 | -1): number {
  if (a === null && b === null) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return (a - b) * dir;
}

function cmpTextNaLast(a: string, b: string, dir: 1 | -1): number {
  const aNa = !a || a === 'N/A';
  const bNa = !b || b === 'N/A';
  if (aNa && bNa) return 0;
  if (aNa) return 1;
  if (bNa) return -1;
  return cmpText(a, b) * dir;
}

function MutedOrValue({ value, className = '' }: { value: string; className?: string }) {
  const isNa = value === 'N/A' || value === '';
  return (
    <span
      className={`font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em] ${
        isNa
          ? 'text-[#A3AEB3] dark:text-[#676D7C]'
          : 'text-[#303237] dark:text-[#F3F5F8]'
      } ${className}`}
    >
      {value || 'N/A'}
    </span>
  );
}

export function IpsecPage() {
  const { t } = useTranslation();
  const { logout } = useAuth();
  const navigate = useNavigate({ from: '/vpn/ipsec' });
  const routeSearch = useSearch({ from: '/_authenticated/vpn/ipsec' });

  const [manageOpen, setManageOpen] = useState(false);
  const [expandedSet, setExpandedSet] = useState<Set<string>>(() => new Set());

  const updateSearch = useCallback(
    (patch: Partial<IpsecSearch>) => {
      void navigate({
        search: (prev) => cleanSearch({ ...prev, ...patch }),
        replace: true,
        resetScroll: false,
      });
    },
    [navigate],
  );

  const sort = useMemo<ResponsiveSortState<IpsecColumnId> | null>(
    () => parseSort(routeSearch.sort, IPSEC_SORT_FIELDS) ?? null,
    [routeSearch.sort],
  );
  const setSort = (next: ResponsiveSortState<IpsecColumnId> | null) =>
    updateSearch({ sort: formatSort(next) });

  const visibleColumns = useMemo<IpsecColumnId[]>(() => {
    const parsed = parseStringList(routeSearch.cols, IPSEC_COLUMNS);
    return parsed.length > 0 ? parsed : [...IPSEC_COLUMNS];
  }, [routeSearch.cols]);

  const query = useQuery(ipsecOverviewQueryOptions());

  useEffect(() => {
    if (query.error instanceof AuthExpiredError) {
      logout();
      void navigate({ to: '/login', replace: true });
    }
  }, [query.error, logout, navigate]);

  const isLoading = query.isPending && !query.data;
  const loadError =
    query.error && !(query.error instanceof AuthExpiredError)
      ? query.error instanceof Error
        ? query.error.message
        : 'Unknown error'
      : null;

  const data = query.data;

  const sortedTunnels = useMemo(() => {
    const items = data?.tunnels ?? [];
    if (!sort) return items;
    const dir = sort.dir === 'asc' ? 1 : -1;
    return [...items].sort((a, b) => {
      switch (sort.field) {
        case 'connection':
          return cmpText(a.connection, b.connection) * dir;
        case 'state':
          if (a.state === b.state) return cmpText(a.connection, b.connection);
          return (a.state === 'up' ? -1 : 1) * dir;
        case 'uptime':
          return cmpNullableNum(a.uptimeSeconds, b.uptimeSeconds, dir);
        case 'bytes': {
          const totalA = a.bytesIn !== null && a.bytesOut !== null ? a.bytesIn + a.bytesOut : null;
          const totalB = b.bytesIn !== null && b.bytesOut !== null ? b.bytesIn + b.bytesOut : null;
          return cmpNullableNum(totalA, totalB, dir);
        }
        case 'packets': {
          const totalA =
            a.packetsIn !== null && a.packetsOut !== null ? a.packetsIn + a.packetsOut : null;
          const totalB =
            b.packetsIn !== null && b.packetsOut !== null ? b.packetsIn + b.packetsOut : null;
          return cmpNullableNum(totalA, totalB, dir);
        }
        case 'remoteAddress':
          return cmpTextNaLast(a.remoteAddress, b.remoteAddress, dir);
        case 'remoteId':
          return cmpTextNaLast(a.remoteId, b.remoteId, dir);
        case 'proposal':
          return cmpTextNaLast(a.proposal, b.proposal, dir);
      }
    });
  }, [data?.tunnels, sort]);

  const toggleExpand = (id: string) => {
    setExpandedSet((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleColumn = (id: IpsecColumnId, checked: boolean) => {
    let next: IpsecColumnId[];
    if (checked) {
      if (visibleColumns.includes(id)) return;
      next = IPSEC_COLUMNS.filter((c) => c === id || visibleColumns.includes(c));
    } else {
      if (visibleColumns.length <= 1) return;
      next = visibleColumns.filter((c) => c !== id);
    }
    updateSearch({
      cols:
        next.length === 0 || next.length === IPSEC_COLUMNS.length
          ? undefined
          : formatStringList(next),
    });
  };

  const allColumns = useMemo<
    Array<ResponsiveColumn<IpsecTunnelItem, IpsecColumnId>>
  >(
    () => [
      {
        id: 'connection',
        header: t('ipsec.columns.connection'),
        sortField: 'connection',
        headerClassName: 'w-[220px] min-w-[180px]',
        cellClassName: 'w-[220px] min-w-[180px]',
        cell: (row) => (
          <span className="block truncate font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em] text-[#303237] dark:text-[#F3F5F8]">
            {row.connection}
          </span>
        ),
      },
      {
        id: 'state',
        header: t('ipsec.columns.state'),
        sortField: 'state',
        headerClassName: 'w-[86px]',
        cellClassName: 'w-[86px]',
        cell: (row) => <IpsecStatusBadge state={row.state} />,
      },
      {
        id: 'uptime',
        header: t('ipsec.columns.uptime'),
        sortField: 'uptime',
        headerClassName: 'w-[96px]',
        cellClassName: 'w-[96px]',
        cell: (row) => <MutedOrValue value={row.uptimeLabel} className="tabular-nums" />,
      },
      {
        id: 'bytes',
        header: t('ipsec.columns.bytes'),
        sortField: 'bytes',
        headerClassName: 'w-[120px]',
        cellClassName: 'w-[120px]',
        cell: (row) => <MutedOrValue value={row.bytesLabel} className="tabular-nums" />,
      },
      {
        id: 'packets',
        header: t('ipsec.columns.packets'),
        sortField: 'packets',
        headerClassName: 'w-[120px]',
        cellClassName: 'w-[120px]',
        cell: (row) => <MutedOrValue value={row.packetsLabel} className="tabular-nums" />,
      },
      {
        id: 'remoteAddress',
        header: t('ipsec.columns.remoteAddress'),
        sortField: 'remoteAddress',
        headerClassName: 'w-[140px]',
        cellClassName: 'w-[140px]',
        cell: (row) => (
          <MutedOrValue value={row.remoteAddress} className="block truncate tabular-nums" />
        ),
      },
      {
        id: 'remoteId',
        header: t('ipsec.columns.remoteId'),
        sortField: 'remoteId',
        headerClassName: 'w-[130px]',
        cellClassName: 'w-[130px]',
        cell: (row) => <MutedOrValue value={row.remoteId} className="block truncate" />,
      },
      {
        id: 'proposal',
        header: t('ipsec.columns.proposal'),
        sortField: 'proposal',
        headerClassName: 'min-w-[180px]',
        cellClassName: 'max-w-[240px]',
        cell: (row) => {
          if (row.proposal === 'N/A') {
            return <MutedOrValue value="N/A" />;
          }
          return (
            <ActionTooltip side="top" content={row.proposal}>
              <span className="block truncate font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em] text-[#303237] dark:text-[#F3F5F8]">
                {row.proposal}
              </span>
            </ActionTooltip>
          );
        },
      },
    ],
    [t],
  );

  const columns = useMemo(
    () =>
      allColumns.filter((col) => visibleColumns.includes(col.id as IpsecColumnId)),
    [allColumns, visibleColumns],
  );

  if (loadError && !data) {
    return (
      <AlertBanner
        variant="error"
        action={
          <VyosButton size="sm" onClick={() => void query.refetch()}>
            {t('dashboard.retry')}
          </VyosButton>
        }
      >
        {t('ipsec.errorLoad')} ({loadError})
      </AlertBanner>
    );
  }

  if (!isLoading && data && !data.configured) {
    return (
      <EmptyState
        isFiltered={false}
        filteredMessage=""
        clearLabel=""
        onClear={() => {}}
        emptyTitle={t('ipsec.emptyTitle')}
        emptyDescription={t('ipsec.emptyDescription')}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6 pb-6">
      {/* Summary bar */}
      <section
        aria-label={t('ipsec.summaryAria')}
        className="grid grid-cols-[minmax(0,1fr)_1px_minmax(0,1fr)_1px_minmax(0,1fr)] items-start gap-4 border-b border-[#D5E0E7] pb-5 md:gap-8 dark:border-[#303237]"
      >
        <div className="flex flex-col gap-1.5">
          <span className="font-sans text-[14px] font-medium leading-[16px] tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
            {t('ipsec.up')}
          </span>
          {isLoading ? (
            <Skeleton className="h-[22px] w-[48px] rounded-[4px]" />
          ) : (
            <span className="inline-flex items-center gap-2 font-sans text-[18px] font-medium leading-[22px] tracking-[-0.03em] tabular-nums text-[#202027] dark:text-white">
              <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-[#47D682]" />
              {data?.upCount ?? 0}
            </span>
          )}
        </div>

        <div aria-hidden="true" className="h-10 w-px bg-[#EAEBED] dark:bg-[#303237]" />

        <div className="flex flex-col gap-1.5">
          <span className="font-sans text-[14px] font-medium leading-[16px] tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
            {t('ipsec.down')}
          </span>
          {isLoading ? (
            <Skeleton className="h-[22px] w-[48px] rounded-[4px]" />
          ) : (
            <span className="inline-flex items-center gap-2 font-sans text-[18px] font-medium leading-[22px] tracking-[-0.03em] tabular-nums text-[#202027] dark:text-white">
              <span
                aria-hidden="true"
                className="size-2 shrink-0 rounded-full bg-[#D5E0E7] dark:bg-[#676D7C]"
              />
              {data?.downCount ?? 0}
            </span>
          )}
        </div>

        <div aria-hidden="true" className="h-10 w-px bg-[#EAEBED] dark:bg-[#303237]" />

        <div className="flex flex-col gap-1.5">
          <span className="font-sans text-[14px] font-medium leading-[16px] tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
            {t('ipsec.total')}
          </span>
          {isLoading ? (
            <Skeleton className="h-[22px] w-[48px] rounded-[4px]" />
          ) : (
            <span className="font-sans text-[18px] font-medium leading-[22px] tracking-[-0.03em] tabular-nums text-[#202027] dark:text-white">
              {data?.totalCount ?? 0}
            </span>
          )}
        </div>
      </section>

      {/* Section header (Desktop / Tablet) */}
      <div className="hidden items-center justify-between gap-3 md:flex">
        <h2 className="font-sans text-[18px] font-semibold leading-[21px] tracking-[-0.04em] text-[#202027] dark:text-white">
          {t('ipsec.siteToSite')}
        </h2>

        <VyosButton
          variant="outline"
          size="sm"
          disabled={isLoading}
          onClick={() => setManageOpen(true)}
        >
          <SlidersHorizontal className="size-4" />
          {t('ipsec.manageTable')}
        </VyosButton>
      </div>

      {/* Table / Mobile Accordion Cards */}
      <div className="overflow-x-auto [scrollbar-width:thin]">
        <ResponsiveTable
          data={sortedTunnels}
          columns={columns}
          getRowKey={(row) => row.id}
          loading={isLoading}
          loadingRows={5}
          sort={sort}
          onSortColumn={(field) => setSort(cycleSort(sort, field))}
          onSortChange={setSort}
          sortingLabel={t('ipsec.sortLabel')}
          defaultSortLabel={t('common.sortDefault')}
          mobileResults={
            <h2 className="font-sans text-[18px] font-semibold leading-[21px] tracking-[-0.04em] text-[#202027] dark:text-white">
              {t('ipsec.siteToSite')}
            </h2>
          }
          sortOptions={[
            {
              field: 'connection',
              dir: 'asc',
              label: t('ipsec.sort.connectionAsc'),
            },
            {
              field: 'connection',
              dir: 'desc',
              label: t('ipsec.sort.connectionDesc'),
            },
            {
              field: 'state',
              dir: 'asc',
              label: t('ipsec.sort.stateUp'),
            },
            {
              field: 'uptime',
              dir: 'desc',
              label: t('ipsec.sort.uptimeDesc'),
            },
            {
              field: 'bytes',
              dir: 'desc',
              label: t('ipsec.sort.bytesDesc'),
            },
          ]}
          minTableWidthClass="min-w-[840px]"
          renderMobileCard={(row) => {
            const expanded = expandedSet.has(row.id);
            return (
              <div className="rounded-[6px] bg-[#F3F5F8] px-4 py-3.5 dark:bg-[#303237]">
                <button
                  type="button"
                  onClick={() => toggleExpand(row.id)}
                  aria-expanded={expanded}
                  className="flex w-full cursor-pointer items-start justify-between gap-3 text-left"
                >
                  <div className="flex min-w-0 flex-1 flex-col gap-2 font-sans text-[14px]">
                    <div className="grid grid-cols-[78px_1fr] gap-2">
                      <span className="truncate text-[#A3AEB3] dark:text-[#676D7C]">
                        {t('ipsec.mobileLabels.connection')}:
                      </span>
                      <span className="truncate font-semibold text-[#202027] dark:text-white">
                        {row.connection}
                      </span>
                    </div>
                    <div className="grid grid-cols-[78px_1fr] items-center gap-2">
                      <span className="truncate text-[#A3AEB3] dark:text-[#676D7C]">
                        {t('ipsec.columns.state')}:
                      </span>
                      <IpsecStatusBadge state={row.state} />
                    </div>
                    <div className="grid grid-cols-[78px_1fr] gap-2">
                      <span className="truncate text-[#A3AEB3] dark:text-[#676D7C]">
                        {t('ipsec.columns.uptime')}:
                      </span>
                      <MutedOrValue value={row.uptimeLabel} className="tabular-nums" />
                    </div>
                    {expanded && (
                      <>
                        <div className="grid grid-cols-[78px_1fr] gap-2">
                          <span className="truncate text-[#A3AEB3] dark:text-[#676D7C]">
                            {t('ipsec.mobileLabels.bytes')}:
                          </span>
                          <MutedOrValue value={row.bytesLabel} className="tabular-nums" />
                        </div>
                        <div className="grid grid-cols-[78px_1fr] gap-2">
                          <span className="truncate text-[#A3AEB3] dark:text-[#676D7C]">
                            {t('ipsec.mobileLabels.packets')}:
                          </span>
                          <MutedOrValue value={row.packetsLabel} className="tabular-nums" />
                        </div>
                        <div className="grid grid-cols-[78px_1fr] gap-2">
                          <span className="truncate text-[#A3AEB3] dark:text-[#676D7C]">
                            {t('ipsec.mobileLabels.remoteAddress')}:
                          </span>
                          <MutedOrValue
                            value={row.remoteAddress}
                            className="truncate tabular-nums"
                          />
                        </div>
                        <div className="grid grid-cols-[78px_1fr] gap-2">
                          <span className="truncate text-[#A3AEB3] dark:text-[#676D7C]">
                            {t('ipsec.mobileLabels.remoteId')}:
                          </span>
                          <MutedOrValue value={row.remoteId} className="truncate" />
                        </div>
                        <div className="grid grid-cols-[78px_1fr] gap-2">
                          <span className="truncate text-[#A3AEB3] dark:text-[#676D7C]">
                            {t('ipsec.columns.proposal')}:
                          </span>
                          <MutedOrValue value={row.proposal} className="break-all" />
                        </div>
                      </>
                    )}
                  </div>

                  <ChevronDown
                    aria-hidden="true"
                    className={`mt-0.5 size-4 shrink-0 text-[#FF9101] transition-transform ${
                      expanded ? 'rotate-180' : ''
                    }`}
                  />
                </button>
              </div>
            );
          }}
        />
      </div>

      {/* Manage Table Drawer */}
      <ResponsiveDrawer
        open={manageOpen}
        onClose={() => setManageOpen(false)}
        title={t('ipsec.tableManage')}
        titleIcon={
          <Settings className="size-5 text-[#676D7C] dark:text-[#A3AEB3]" />
        }
        closePanelLabel={t('common.closePanel')}
        closeLabel={t('common.close')}
      >
        <div className="flex flex-col gap-2 px-6 py-5">
          {IPSEC_COLUMNS.map((id) => {
            const checked = visibleColumns.includes(id);
            const isOnlyVisible = checked && visibleColumns.length === 1;
            return (
              <label
                key={id}
                className={`flex items-center gap-3 rounded-[4px] bg-[#F6F8FA] px-3.5 py-2.5 font-sans text-[14px] font-medium tracking-[-0.03em] text-[#303237] dark:bg-[#303237] dark:text-white ${
                  isOnlyVisible ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'
                }`}
              >
                <VyosCheckbox
                  checked={checked}
                  disabled={isOnlyVisible}
                  onChange={(next) => toggleColumn(id, next)}
                  ariaLabel={t(`ipsec.columns.${id}`)}
                />
                <span>{t(`ipsec.columns.${id}`)}</span>
              </label>
            );
          })}
        </div>
      </ResponsiveDrawer>
    </div>
  );
}
