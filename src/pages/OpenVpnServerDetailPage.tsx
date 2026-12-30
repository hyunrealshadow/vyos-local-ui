import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useParams, useSearch } from '@tanstack/react-router';
import { ChevronDown, UserPlus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Skeleton } from '@unrealshadow/ui-kit/components/skeleton';
import { AuthExpiredError } from '@/api/errors';
import { openVpnOverviewQueryOptions } from '@/api/modules/openvpn';
import type { OpenVpnConnectedClient } from '@/api/types';
import { OpenVpnStatusBadge } from '@/components/openvpn/OpenVpnStatusBadge';
import {
  AlertBanner,
  EmptyState,
  ResponsiveTable,
  SearchField,
  VyosButton,
  cycleSort,
  type ResponsiveColumn,
  type ResponsiveSortState,
} from '@/components/vyos';
import { useAuth } from '@/context/AuthContext';
import {
  OPENVPN_DETAIL_SORT_FIELDS,
  cleanSearch,
  formatSort,
  parseSort,
  type OpenVpnDetailSearch,
} from '@/lib/urlSearch';

type ClientSortField =
  | 'name'
  | 'remoteHost'
  | 'localHost'
  | 'txBytes'
  | 'rxBytes'
  | 'connectedSince';

function cmpText(a: string, b: string): number {
  return a.localeCompare(b, undefined, { numeric: true });
}

export function OpenVpnServerDetailPage() {
  const { t } = useTranslation();
  const { logout } = useAuth();
  const navigate = useNavigate({ from: '/vpn/openvpn/$vtun' });
  const { vtun } = useParams({ from: '/_authenticated/vpn/openvpn/$vtun' });
  const routeSearch = useSearch({ from: '/_authenticated/vpn/openvpn/$vtun' });

  const updateSearch = useCallback(
    (patch: Partial<OpenVpnDetailSearch>) => {
      void navigate({
        search: (prev) => cleanSearch({ ...prev, ...patch }),
        replace: true,
        resetScroll: false,
      });
    },
    [navigate],
  );

  const search = routeSearch.q ?? '';
  const sort = useMemo<ResponsiveSortState<ClientSortField> | null>(
    () => parseSort(routeSearch.sort, OPENVPN_DETAIL_SORT_FIELDS) ?? null,
    [routeSearch.sort],
  );
  const setSearch = (next: string) => updateSearch({ q: next || undefined });
  const setSort = (next: ResponsiveSortState<ClientSortField> | null) =>
    updateSearch({ sort: formatSort(next) });
  const [expandedSet, setExpandedSet] = useState<Set<string>>(() => new Set());

  const query = useQuery(openVpnOverviewQueryOptions());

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

  const server = useMemo(
    () => (query.data?.servers ?? []).find((s) => s.vtun === vtun),
    [query.data?.servers, vtun],
  );

  const normalizedSearch = search.trim().toLowerCase();

  const filteredClients = useMemo(() => {
    const items = server?.clients ?? [];
    const list = items.filter((c) => {
      if (!normalizedSearch) return true;
      return (
        c.name.toLowerCase().includes(normalizedSearch) ||
        c.remoteHost.toLowerCase().includes(normalizedSearch) ||
        c.localHost.toLowerCase().includes(normalizedSearch)
      );
    });
    if (!sort) return list;
    const dir = sort.dir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      switch (sort.field) {
        case 'name':
          return cmpText(a.name, b.name) * dir;
        case 'remoteHost':
          return cmpText(a.remoteHost, b.remoteHost) * dir;
        case 'localHost':
          return cmpText(a.localHost, b.localHost) * dir;
        case 'txBytes':
          return (a.txBytes - b.txBytes) * dir;
        case 'rxBytes':
          return (a.rxBytes - b.rxBytes) * dir;
        case 'connectedSince':
          return cmpText(a.connectedSince, b.connectedSince) * dir;
      }
    });
  }, [server?.clients, normalizedSearch, sort]);

  const toggleExpand = (id: string) => {
    setExpandedSet((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const columns = useMemo<
    Array<ResponsiveColumn<OpenVpnConnectedClient, ClientSortField>>
  >(
    () => [
      {
        id: 'name',
        header: t('openvpn.detail.columns.client'),
        sortField: 'name',
        cell: (c) => (
          <span className="inline-flex items-center gap-2 font-sans text-[14px] font-medium tracking-[-0.04em] text-[#303237] dark:text-[#F3F5F8]">
            <UserPlus
              aria-hidden="true"
              className="size-4 shrink-0 text-[#A3AEB3] dark:text-[#676D7C]"
              strokeWidth={1.75}
            />
            <span>{c.name}</span>
          </span>
        ),
      },
      {
        id: 'remoteHost',
        header: t('openvpn.detail.columns.remoteHost'),
        sortField: 'remoteHost',
        cell: (c) => (
          <span className="tabular-nums text-[#303237] dark:text-[#F3F5F8]">
            {c.remoteHost}
          </span>
        ),
      },
      {
        id: 'localHost',
        header: t('openvpn.detail.columns.localHost'),
        sortField: 'localHost',
        cell: (c) => (
          <span
            className={`tabular-nums ${
              c.localHost === 'N/A'
                ? 'text-[#A3AEB3] dark:text-[#676D7C]'
                : 'text-[#303237] dark:text-[#F3F5F8]'
            }`}
          >
            {c.localHost}
          </span>
        ),
      },
      {
        id: 'txBytes',
        header: t('openvpn.detail.columns.txBytes'),
        sortField: 'txBytes',
        cell: (c) => (
          <span className="tabular-nums text-[#303237] dark:text-[#F3F5F8]">
            {c.txBytesLabel}
          </span>
        ),
      },
      {
        id: 'rxBytes',
        header: t('openvpn.detail.columns.rxBytes'),
        sortField: 'rxBytes',
        cell: (c) => (
          <span className="tabular-nums text-[#303237] dark:text-[#F3F5F8]">
            {c.rxBytesLabel}
          </span>
        ),
      },
      {
        id: 'connectedSince',
        header: t('openvpn.detail.columns.connectedSince'),
        sortField: 'connectedSince',
        cell: (c) => (
          <span className="tabular-nums text-[#303237] dark:text-[#F3F5F8]">
            {c.connectedSince}
          </span>
        ),
      },
    ],
    [t],
  );

  if (loadError && !query.data) {
    return (
      <AlertBanner
        variant="error"
        action={
          <VyosButton size="sm" onClick={() => void query.refetch()}>
            {t('dashboard.retry')}
          </VyosButton>
        }
      >
        {t('openvpn.errorLoad')} ({loadError})
      </AlertBanner>
    );
  }

  if (!isLoading && !server) {
    return (
      <EmptyState
        isFiltered={false}
        filteredMessage=""
        clearLabel=""
        onClear={() => {}}
        emptyTitle={t('openvpn.detail.notFoundTitle')}
        emptyDescription={t('openvpn.detail.notFoundDescription', { vtun })}
        actionLabel={t('openvpn.detail.backToList')}
        onAction={() => void navigate({ to: '/vpn/openvpn' })}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6 pb-6">
      {/* Summary bar */}
      <section
        aria-label={t('openvpn.detail.summaryAria')}
        className="flex flex-col gap-4 border-b border-[#D5E0E7] pb-5 md:flex-row md:items-start md:gap-0 dark:border-[#303237]"
      >
        <div className="flex flex-col gap-1.5 md:min-w-[260px] md:pr-8">
          <span className="font-sans text-[14px] font-medium leading-[16px] tracking-[-0.04em] text-[#A3AEB3] dark:text-[#676D7C]">
            {t('openvpn.detail.description')}
          </span>
          {isLoading || !server ? (
            <Skeleton className="h-5 w-[160px] rounded-[4px]" />
          ) : (
            <span className="font-sans text-[15px] font-semibold leading-[20px] tracking-[-0.03em] text-[#202027] dark:text-white">
              {server.description || '—'}
            </span>
          )}
        </div>

        <div
          aria-hidden="true"
          className="hidden h-10 w-px bg-[#EAEBED] md:block dark:bg-[#303237]"
        />

        <div className="grid grid-cols-[minmax(0,1fr)_1px_minmax(0,1fr)] items-start gap-5 border-t border-[#EAEBED] pt-4 md:contents md:border-t-0 md:pt-0 dark:border-[#303237]">
          <div className="flex flex-col gap-1.5 md:min-w-[220px] md:px-8">
            <span className="font-sans text-[14px] font-medium leading-[16px] tracking-[-0.04em] text-[#A3AEB3] dark:text-[#676D7C]">
              {t('openvpn.detail.activeUsers')}
            </span>
            {isLoading || !server ? (
              <Skeleton className="h-5 w-[72px] rounded-[4px]" />
            ) : (
              <span className="font-sans text-[15px] font-semibold leading-[20px] tracking-[-0.03em] tabular-nums text-[#202027] dark:text-white">
                {server.activeUsers}
              </span>
            )}
          </div>

          <div
            aria-hidden="true"
            className="h-10 w-px bg-[#EAEBED] dark:bg-[#303237]"
          />

          <div className="flex flex-col gap-1.5 md:pl-8">
            <span className="font-sans text-[14px] font-medium leading-[16px] tracking-[-0.04em] text-[#A3AEB3] dark:text-[#676D7C]">
              {t('openvpn.detail.status')}
            </span>
            {isLoading || !server ? (
              <Skeleton className="h-5 w-[72px] rounded-[4px]" />
            ) : (
              <OpenVpnStatusBadge status={server.status} />
            )}
          </div>
        </div>
      </section>

      {/* Search toolbar */}
      <SearchField
        id="openvpn-client-search"
        size="sm"
        label={t('openvpn.searchLabel')}
        clearLabel={t('common.clear')}
        disabled={isLoading}
        value={search}
        onChange={setSearch}
        placeholder={t('openvpn.searchPlaceholder')}
        className="w-full md:w-[321px]"
      />

      {/* Connected Clients */}
      {!isLoading && filteredClients.length === 0 ? (
        <EmptyState
          isFiltered={Boolean(normalizedSearch)}
          filteredMessage={t('openvpn.detail.emptyClientsFiltered')}
          clearLabel={t('openvpn.clearFilters')}
          onClear={() => setSearch('')}
          emptyTitle={t('openvpn.detail.emptyClientsTitle')}
          emptyDescription={t('openvpn.detail.emptyClientsDescription')}
        />
      ) : (
        <ResponsiveTable
          data={filteredClients}
          columns={columns}
          getRowKey={(c) => c.id}
          loading={isLoading}
          sort={sort}
          onSortColumn={(field) => setSort(cycleSort(sort, field))}
          onSortChange={setSort}
          sortingLabel={t('openvpn.sortLabel')}
          defaultSortLabel={t('common.sortDefault')}
          sortOptions={[
            {
              field: 'remoteHost',
              dir: 'asc',
              label: t('openvpn.detail.sort.remoteAsc'),
            },
            { field: 'name', dir: 'asc', label: t('openvpn.detail.sort.clientAsc') },
            { field: 'name', dir: 'desc', label: t('openvpn.detail.sort.clientDesc') },
            { field: 'txBytes', dir: 'desc', label: t('openvpn.detail.sort.txDesc') },
            { field: 'rxBytes', dir: 'desc', label: t('openvpn.detail.sort.rxDesc') },
            {
              field: 'connectedSince',
              dir: 'desc',
              label: t('openvpn.detail.sort.sinceDesc'),
            },
          ]}
          minTableWidthClass="min-w-[680px]"
          renderMobileCard={(c) => {
            const expanded = expandedSet.has(c.id);
            return (
              <div className="rounded-[6px] bg-[#F3F5F8] px-4 py-3.5 dark:bg-[#303237]">
                <button
                  type="button"
                  onClick={() => toggleExpand(c.id)}
                  aria-expanded={expanded}
                  className="flex w-full cursor-pointer items-start justify-between gap-3 text-left"
                >
                  <div className="flex min-w-0 flex-1 flex-col gap-2 font-sans text-[14px]">
                    <div className="grid grid-cols-[96px_1fr] gap-2">
                      <span className="truncate text-[#A3AEB3] dark:text-[#676D7C]">
                        {t('openvpn.detail.columns.client')}:
                      </span>
                      <span className="truncate font-semibold text-[#202027] dark:text-white">
                        {c.name}
                      </span>
                    </div>
                    <div className="grid grid-cols-[96px_1fr] gap-2">
                      <span className="truncate text-[#A3AEB3] dark:text-[#676D7C]">
                        {t('openvpn.detail.columns.remoteHost')}:
                      </span>
                      <span className="truncate font-medium tabular-nums text-[#202027] dark:text-white">
                        {c.remoteHost}
                      </span>
                    </div>
                    {expanded && (
                      <>
                        <div className="grid grid-cols-[96px_1fr] gap-2">
                          <span className="truncate text-[#A3AEB3] dark:text-[#676D7C]">
                            {t('openvpn.detail.columns.localHost')}:
                          </span>
                          <span
                            className={`truncate font-medium tabular-nums ${
                              c.localHost === 'N/A'
                                ? 'text-[#A3AEB3] dark:text-[#676D7C]'
                                : 'text-[#202027] dark:text-white'
                            }`}
                          >
                            {c.localHost}
                          </span>
                        </div>
                        <div className="grid grid-cols-[96px_1fr] gap-2">
                          <span className="truncate text-[#A3AEB3] dark:text-[#676D7C]">
                            {t('openvpn.detail.columns.txBytes')}:
                          </span>
                          <span className="font-medium tabular-nums text-[#202027] dark:text-white">
                            {c.txBytesLabel}
                          </span>
                        </div>
                        <div className="grid grid-cols-[96px_1fr] gap-2">
                          <span className="truncate text-[#A3AEB3] dark:text-[#676D7C]">
                            {t('openvpn.detail.columns.rxBytes')}:
                          </span>
                          <span className="font-medium tabular-nums text-[#202027] dark:text-white">
                            {c.rxBytesLabel}
                          </span>
                        </div>
                      </>
                    )}
                    <div className="grid grid-cols-[96px_1fr] gap-2">
                      <span className="truncate text-[#A3AEB3] dark:text-[#676D7C]">
                        {t('openvpn.detail.columns.connectedSince')}:
                      </span>
                      <span className="truncate font-medium tabular-nums text-[#202027] dark:text-white">
                        {c.connectedSince}
                      </span>
                    </div>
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
      )}
    </div>
  );
}
