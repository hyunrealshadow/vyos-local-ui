import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { ChevronRight, Filter, FilterX } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@unrealshadow/ui-kit/components/select';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@unrealshadow/ui-kit/components/sheet';
import { AuthExpiredError } from '@/api/errors';
import { openVpnOverviewQueryOptions } from '@/api/modules/openvpn';
import type {
  OpenVpnClientItem,
  OpenVpnServerItem,
  OpenVpnSiteToSiteItem,
  OpenVpnStatus,
} from '@/api/types';
import { OpenVpnStatusBadge } from '@/components/openvpn/OpenVpnStatusBadge';
import {
  AlertBanner,
  CloseCircleButton,
  EmptyState,
  ResponsiveTable,
  SearchField,
  VyosButton,
  cycleSort,
  vyosDropdownContentClass,
  vyosSelectTriggerClass,
  type ResponsiveColumn,
  type ResponsiveSortState,
} from '@/components/vyos';
import { useAuth } from '@/context/AuthContext';
import {
  OPENVPN_CLIENT_SORT_FIELDS,
  OPENVPN_S2S_SORT_FIELDS,
  OPENVPN_SERVER_SORT_FIELDS,
  cleanSearch,
  formatSort,
  parseSort,
  type OpenVpnSearch,
} from '@/lib/urlSearch';

type StatusFilter = 'all' | OpenVpnStatus;
type ServerSortField = 'vtun' | 'users' | 'activeUsers' | 'description' | 'status';
type ClientSortField = 'vtun' | 'server' | 'description' | 'status';
type S2sSortField = 'vtun' | 'remote' | 'description' | 'status';

function cmpText(a: string, b: string): number {
  return a.localeCompare(b, undefined, { numeric: true });
}

function cmpStatus(a: OpenVpnStatus, b: OpenVpnStatus): number {
  if (a === b) return 0;
  return a === 'on' ? -1 : 1;
}

export function OpenVpnPage() {
  const { t } = useTranslation();
  const { logout } = useAuth();
  const navigate = useNavigate({ from: '/vpn/openvpn' });
  const routeSearch = useSearch({ from: '/_authenticated/vpn/openvpn' });

  const updateSearch = useCallback(
    (patch: Partial<OpenVpnSearch>) => {
      void navigate({
        search: (prev) => cleanSearch({ ...prev, ...patch }),
        replace: true,
        resetScroll: false,
      });
    },
    [navigate],
  );

  const search = routeSearch.q ?? '';
  const statusFilter: StatusFilter = routeSearch.status ?? 'all';
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [draftStatusFilter, setDraftStatusFilter] = useState<StatusFilter>('all');

  const serverSort = useMemo<ResponsiveSortState<ServerSortField> | null>(
    () => parseSort(routeSearch.ssort, OPENVPN_SERVER_SORT_FIELDS) ?? null,
    [routeSearch.ssort],
  );
  const clientSort = useMemo<ResponsiveSortState<ClientSortField> | null>(
    () => parseSort(routeSearch.csort, OPENVPN_CLIENT_SORT_FIELDS) ?? null,
    [routeSearch.csort],
  );
  const s2sSort = useMemo<ResponsiveSortState<S2sSortField> | null>(
    () => parseSort(routeSearch.s2ssort, OPENVPN_S2S_SORT_FIELDS) ?? null,
    [routeSearch.s2ssort],
  );

  const setSearch = (next: string) => updateSearch({ q: next || undefined });
  const setStatusFilter = (next: StatusFilter) =>
    updateSearch({ status: next === 'all' ? undefined : next });
  const setServerSort = (next: ResponsiveSortState<ServerSortField> | null) =>
    updateSearch({ ssort: formatSort(next) });
  const setClientSort = (next: ResponsiveSortState<ClientSortField> | null) =>
    updateSearch({ csort: formatSort(next) });
  const setS2sSort = (next: ResponsiveSortState<S2sSortField> | null) =>
    updateSearch({ s2ssort: formatSort(next) });

  const query = useQuery(openVpnOverviewQueryOptions());

  useEffect(() => {
    if (query.error instanceof AuthExpiredError) {
      logout();
      void navigate({ to: '/login', replace: true });
    }
  }, [query.error, logout, navigate]);

  const loadError =
    query.error && !(query.error instanceof AuthExpiredError)
      ? query.error instanceof Error
        ? query.error.message
        : 'Unknown error'
      : null;

  const isLoading = query.isPending && !query.data;
  const normalizedSearch = search.trim().toLowerCase();
  const isFiltered = Boolean(normalizedSearch || statusFilter !== 'all');

  const filteredServers = useMemo(() => {
    const items = query.data?.servers ?? [];
    const list = items.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (!normalizedSearch) return true;
      return (
        item.vtun.toLowerCase().includes(normalizedSearch) ||
        item.description.toLowerCase().includes(normalizedSearch)
      );
    });
    if (!serverSort) return list;
    const dir = serverSort.dir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      switch (serverSort.field) {
        case 'vtun':
          return cmpText(a.vtun, b.vtun) * dir;
        case 'users':
          return (a.users - b.users) * dir;
        case 'activeUsers':
          return (a.activeUsers - b.activeUsers) * dir;
        case 'description':
          return cmpText(a.description, b.description) * dir;
        case 'status':
          return cmpStatus(a.status, b.status) * dir;
      }
    });
  }, [query.data?.servers, normalizedSearch, statusFilter, serverSort]);

  const filteredClients = useMemo(() => {
    const items = query.data?.clients ?? [];
    const list = items.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (!normalizedSearch) return true;
      return (
        item.vtun.toLowerCase().includes(normalizedSearch) ||
        item.server.toLowerCase().includes(normalizedSearch) ||
        item.description.toLowerCase().includes(normalizedSearch)
      );
    });
    if (!clientSort) return list;
    const dir = clientSort.dir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      switch (clientSort.field) {
        case 'vtun':
          return cmpText(a.vtun, b.vtun) * dir;
        case 'server':
          return cmpText(a.server, b.server) * dir;
        case 'description':
          return cmpText(a.description, b.description) * dir;
        case 'status':
          return cmpStatus(a.status, b.status) * dir;
      }
    });
  }, [query.data?.clients, normalizedSearch, statusFilter, clientSort]);

  const filteredS2s = useMemo(() => {
    const items = query.data?.siteToSite ?? [];
    const list = items.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (!normalizedSearch) return true;
      return (
        item.vtun.toLowerCase().includes(normalizedSearch) ||
        item.remote.toLowerCase().includes(normalizedSearch) ||
        item.description.toLowerCase().includes(normalizedSearch)
      );
    });
    if (!s2sSort) return list;
    const dir = s2sSort.dir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      switch (s2sSort.field) {
        case 'vtun':
          return cmpText(a.vtun, b.vtun) * dir;
        case 'remote':
          return cmpText(a.remote, b.remote) * dir;
        case 'description':
          return cmpText(a.description, b.description) * dir;
        case 'status':
          return cmpStatus(a.status, b.status) * dir;
      }
    });
  }, [query.data?.siteToSite, normalizedSearch, statusFilter, s2sSort]);

  const clearFilters = () => {
    updateSearch({ q: undefined, status: undefined });
    setDraftStatusFilter('all');
  };

  const serverColumns = useMemo<
    Array<ResponsiveColumn<OpenVpnServerItem, ServerSortField>>
  >(
    () => [
      {
        id: 'vtun',
        header: t('openvpn.servers.columns.vtun'),
        sortField: 'vtun',
        cell: (row) => (
          <span className="font-sans text-[14px] font-medium tracking-[-0.04em] text-[#303237] dark:text-[#F3F5F8]">
            {row.vtun}
          </span>
        ),
      },
      {
        id: 'users',
        header: t('openvpn.servers.columns.users'),
        sortField: 'users',
        cell: (row) => <span className="tabular-nums">{row.users}</span>,
      },
      {
        id: 'activeUsers',
        header: t('openvpn.servers.columns.activeUsers'),
        sortField: 'activeUsers',
        cell: (row) => <span className="tabular-nums">{row.activeUsers}</span>,
      },
      {
        id: 'description',
        header: t('openvpn.servers.columns.description'),
        sortField: 'description',
        cell: (row) => (
          <span className="text-[#303237] dark:text-[#F3F5F8]">
            {row.description}
          </span>
        ),
      },
      {
        id: 'status',
        header: t('openvpn.servers.columns.status'),
        sortField: 'status',
        cell: (row) => <OpenVpnStatusBadge status={row.status} />,
      },
    ],
    [t],
  );

  const clientColumns = useMemo<
    Array<ResponsiveColumn<OpenVpnClientItem, ClientSortField>>
  >(
    () => [
      {
        id: 'vtun',
        header: t('openvpn.clients.columns.interface'),
        sortField: 'vtun',
        cell: (row) => (
          <span className="font-sans text-[14px] font-medium tracking-[-0.04em] text-[#303237] dark:text-[#F3F5F8]">
            {row.vtun}
          </span>
        ),
      },
      {
        id: 'server',
        header: t('openvpn.clients.columns.server'),
        sortField: 'server',
        cell: (row) => (
          <span className="tabular-nums text-[#303237] dark:text-[#F3F5F8]">
            {row.server}
          </span>
        ),
      },
      {
        id: 'description',
        header: t('openvpn.clients.columns.description'),
        sortField: 'description',
        cell: (row) => (
          <span className="text-[#303237] dark:text-[#F3F5F8]">
            {row.description}
          </span>
        ),
      },
      {
        id: 'status',
        header: t('openvpn.clients.columns.status'),
        sortField: 'status',
        cell: (row) => <OpenVpnStatusBadge status={row.status} />,
      },
    ],
    [t],
  );

  const s2sColumns = useMemo<
    Array<ResponsiveColumn<OpenVpnSiteToSiteItem, S2sSortField>>
  >(
    () => [
      {
        id: 'vtun',
        header: t('openvpn.siteToSite.columns.interface'),
        sortField: 'vtun',
        cell: (row) => (
          <span className="font-sans text-[14px] font-medium tracking-[-0.04em] text-[#303237] dark:text-[#F3F5F8]">
            {row.vtun}
          </span>
        ),
      },
      {
        id: 'remote',
        header: t('openvpn.siteToSite.columns.remote'),
        sortField: 'remote',
        cell: (row) => (
          <span className="tabular-nums text-[#303237] dark:text-[#F3F5F8]">
            {row.remote}
          </span>
        ),
      },
      {
        id: 'description',
        header: t('openvpn.siteToSite.columns.description'),
        sortField: 'description',
        cell: (row) => (
          <span className="text-[#303237] dark:text-[#F3F5F8]">
            {row.description}
          </span>
        ),
      },
      {
        id: 'status',
        header: t('openvpn.siteToSite.columns.status'),
        sortField: 'status',
        cell: (row) => <OpenVpnStatusBadge status={row.status} />,
      },
    ],
    [t],
  );

  const selectedStatusLabel =
    statusFilter === 'all'
      ? t('openvpn.status.all')
      : t(`openvpn.status.${statusFilter}`);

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

  return (
    <div className="flex flex-col gap-7 pb-6">
      {/* Toolbar */}
      <div className="flex items-end gap-3 md:gap-5">
        <SearchField
          id="openvpn-search"
          size="sm"
          label={t('openvpn.searchLabel')}
          clearLabel={t('common.clear')}
          disabled={isLoading}
          value={search}
          onChange={setSearch}
          placeholder={t('openvpn.searchPlaceholder')}
          className="flex-1 md:w-[321px] md:flex-none"
        />

        {/* Desktop / Tablet Status Select */}
        <div className="hidden md:block">
          <Select
            disabled={isLoading}
            value={statusFilter}
            onValueChange={(v) => {
              if (v) setStatusFilter(v as StatusFilter);
            }}
          >
            <SelectTrigger
              aria-label={t('openvpn.statusFilter')}
              className={vyosSelectTriggerClass('w-[160px]', 'sm')}
            >
              <SelectValue>
                <span className="truncate">
                  <span className="text-[#676D7C] dark:text-[#A3AEB3]">
                    {t('openvpn.statusFilter')}{' '}
                  </span>
                  <span className="text-[#202027] dark:text-white">
                    {selectedStatusLabel}
                  </span>
                </span>
              </SelectValue>
            </SelectTrigger>
            <SelectContent className={vyosDropdownContentClass('min-w-[160px]')}>
              <SelectItem value="all">{t('openvpn.status.all')}</SelectItem>
              <SelectItem value="on">
                <OpenVpnStatusBadge status="on" tone="neutral" />
              </SelectItem>
              <SelectItem value="off">
                <OpenVpnStatusBadge status="off" tone="neutral" />
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Mobile Filter Button */}
        <button
          type="button"
          disabled={isLoading}
          aria-label={t('openvpn.filterAria')}
          onClick={() => {
            setDraftStatusFilter(statusFilter);
            setFilterSheetOpen(true);
          }}
          className={`flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-[4px] border bg-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] disabled:cursor-not-allowed disabled:opacity-50 md:hidden dark:bg-[#303237] ${
            statusFilter !== 'all'
              ? 'border-[#FF9101] text-[#FF9101]'
              : 'border-[#D5E0E7] text-[#303237] dark:border-[#676D7C]/50 dark:text-white'
          }`}
        >
          <Filter className="size-4" />
        </button>
      </div>

      {/* Servers */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-sans text-[18px] font-semibold leading-[21px] tracking-[-0.04em] text-[#202027] dark:text-white">
            {t('openvpn.sections.servers')}
          </h2>
        </div>

        {!isLoading && filteredServers.length === 0 ? (
          <EmptyState
            isFiltered={isFiltered}
            filteredMessage={t('openvpn.servers.emptyFiltered')}
            clearLabel={t('openvpn.clearFilters')}
            onClear={clearFilters}
            emptyTitle={t('openvpn.servers.emptyTitle')}
            emptyDescription={t('openvpn.servers.emptyDescription')}
          />
        ) : (
          <ResponsiveTable
            data={filteredServers}
            columns={serverColumns}
            getRowKey={(row) => row.vtun}
            loading={isLoading}
            sort={serverSort}
            onSortColumn={(field) => setServerSort(cycleSort(serverSort, field))}
            onSortChange={setServerSort}
            sortingLabel={t('openvpn.sortLabel')}
            defaultSortLabel={t('common.sortDefault')}
            sortOptions={[
              { field: 'vtun', dir: 'asc', label: t('openvpn.servers.sort.vtunAsc') },
              { field: 'vtun', dir: 'desc', label: t('openvpn.servers.sort.vtunDesc') },
              {
                field: 'activeUsers',
                dir: 'desc',
                label: t('openvpn.servers.sort.activeDesc'),
              },
              { field: 'status', dir: 'asc', label: t('openvpn.servers.sort.status') },
            ]}
            minTableWidthClass="min-w-[640px]"
            onRowClick={(row) =>
              void navigate({ to: '/vpn/openvpn/$vtun', params: { vtun: row.vtun } })
            }
            rowClassName={() =>
              'group hover:ring-1 hover:ring-inset hover:ring-[#FF9101] hover:bg-[#FFFBF2] dark:hover:bg-[#303237]/80'
            }
            actionsColumnClassName="w-[40px]"
            actions={() => (
              <ChevronRight
                aria-hidden="true"
                className="size-4 text-[#A3AEB3] transition-colors group-hover:text-[#FF9101]"
              />
            )}
            renderMobileCard={(row) => (
              <button
                type="button"
                onClick={() =>
                  void navigate({ to: '/vpn/openvpn/$vtun', params: { vtun: row.vtun } })
                }
                aria-label={t('openvpn.servers.openDetails', { vtun: row.vtun })}
                className="flex w-full cursor-pointer items-start justify-between gap-3 rounded-[6px] bg-[#F3F5F8] px-4 py-3.5 text-left transition-colors hover:bg-[#EEF2F6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] dark:bg-[#303237] dark:hover:bg-[#3C3F47]"
              >
                <div className="flex min-w-0 flex-1 flex-col gap-2 font-sans text-[14px]">
                  <div className="grid grid-cols-[78px_1fr] gap-2">
                    <span className="text-[#A3AEB3] dark:text-[#676D7C]">
                      {t('openvpn.servers.columns.vtun')}:
                    </span>
                    <span className="font-semibold text-[#202027] dark:text-white">
                      {row.vtun}
                    </span>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      <span className="text-[#A3AEB3] dark:text-[#676D7C]">
                        {t('openvpn.servers.columns.users')}:
                      </span>
                      <span className="font-medium tabular-nums text-[#202027] dark:text-white">
                        {row.users}
                      </span>
                    </div>
                    <span aria-hidden="true" className="h-3.5 w-px bg-[#D5E0E7] dark:bg-[#454852]" />
                    <div className="flex items-center gap-2">
                      <span className="text-[#A3AEB3] dark:text-[#676D7C]">
                        {t('openvpn.servers.columns.activeUsers')}:
                      </span>
                      <span className="font-medium tabular-nums text-[#202027] dark:text-white">
                        {row.activeUsers}
                      </span>
                    </div>
                  </div>
                  {row.description && (
                    <div className="grid grid-cols-[78px_1fr] gap-2">
                      <span className="text-[#A3AEB3] dark:text-[#676D7C]">
                        {t('openvpn.servers.columns.description')}:
                      </span>
                      <span className="truncate font-medium text-[#202027] dark:text-white">
                        {row.description}
                      </span>
                    </div>
                  )}
                  <div className="grid grid-cols-[78px_1fr] items-center gap-2">
                    <span className="text-[#A3AEB3] dark:text-[#676D7C]">
                      {t('openvpn.servers.columns.status')}:
                    </span>
                    <OpenVpnStatusBadge status={row.status} />
                  </div>
                </div>
                <ChevronRight
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-[#FF9101]"
                />
              </button>
            )}
          />
        )}
      </section>

      {/* Clients */}
      <section className="flex flex-col gap-3">
        <h2 className="font-sans text-[18px] font-semibold leading-[21px] tracking-[-0.04em] text-[#202027] dark:text-white">
          {t('openvpn.sections.clients')}
        </h2>

        {!isLoading && filteredClients.length === 0 ? (
          <EmptyState
            isFiltered={isFiltered}
            filteredMessage={t('openvpn.clients.emptyFiltered')}
            clearLabel={t('openvpn.clearFilters')}
            onClear={clearFilters}
            emptyTitle={t('openvpn.clients.emptyTitle')}
            emptyDescription={t('openvpn.clients.emptyDescription')}
          />
        ) : (
          <ResponsiveTable
            data={filteredClients}
            columns={clientColumns}
            getRowKey={(row) => row.vtun}
            loading={isLoading}
            sort={clientSort}
            onSortColumn={(field) => setClientSort(cycleSort(clientSort, field))}
            onSortChange={setClientSort}
            sortingLabel={t('openvpn.sortLabel')}
            defaultSortLabel={t('common.sortDefault')}
            sortOptions={[
              { field: 'vtun', dir: 'asc', label: t('openvpn.clients.sort.vtunAsc') },
              { field: 'vtun', dir: 'desc', label: t('openvpn.clients.sort.vtunDesc') },
              { field: 'status', dir: 'asc', label: t('openvpn.clients.sort.status') },
            ]}
            minTableWidthClass="min-w-[600px]"
            renderMobileCard={(row) => (
              <div className="flex flex-col gap-2 rounded-[6px] bg-[#F3F5F8] px-4 py-3.5 font-sans text-[14px] dark:bg-[#303237]">
                <div className="grid grid-cols-[78px_1fr] gap-2">
                  <span className="text-[#A3AEB3] dark:text-[#676D7C]">
                    {t('openvpn.clients.columns.interface')}:
                  </span>
                  <span className="font-semibold text-[#202027] dark:text-white">
                    {row.vtun}
                  </span>
                </div>
                <div className="grid grid-cols-[78px_1fr] gap-2">
                  <span className="text-[#A3AEB3] dark:text-[#676D7C]">
                    {t('openvpn.clients.columns.server')}:
                  </span>
                  <span className="font-medium tabular-nums text-[#202027] dark:text-white">
                    {row.server}
                  </span>
                </div>
                {row.description && (
                  <div className="grid grid-cols-[78px_1fr] gap-2">
                    <span className="text-[#A3AEB3] dark:text-[#676D7C]">
                      {t('openvpn.clients.columns.description')}:
                    </span>
                    <span className="truncate font-medium text-[#202027] dark:text-white">
                      {row.description}
                    </span>
                  </div>
                )}
                <div className="grid grid-cols-[78px_1fr] items-center gap-2">
                  <span className="text-[#A3AEB3] dark:text-[#676D7C]">
                    {t('openvpn.clients.columns.status')}:
                  </span>
                  <OpenVpnStatusBadge status={row.status} />
                </div>
              </div>
            )}
          />
        )}
      </section>

      {/* Site-to-Site */}
      <section className="flex flex-col gap-3">
        <h2 className="font-sans text-[18px] font-semibold leading-[21px] tracking-[-0.04em] text-[#202027] dark:text-white">
          {t('openvpn.sections.siteToSite')}
        </h2>

        {!isLoading && filteredS2s.length === 0 ? (
          <EmptyState
            isFiltered={isFiltered}
            filteredMessage={t('openvpn.siteToSite.emptyFiltered')}
            clearLabel={t('openvpn.clearFilters')}
            onClear={clearFilters}
            emptyTitle={t('openvpn.siteToSite.emptyTitle')}
            emptyDescription={t('openvpn.siteToSite.emptyDescription')}
          />
        ) : (
          <ResponsiveTable
            data={filteredS2s}
            columns={s2sColumns}
            getRowKey={(row) => row.vtun}
            loading={isLoading}
            sort={s2sSort}
            onSortColumn={(field) => setS2sSort(cycleSort(s2sSort, field))}
            onSortChange={setS2sSort}
            sortingLabel={t('openvpn.sortLabel')}
            defaultSortLabel={t('common.sortDefault')}
            sortOptions={[
              { field: 'vtun', dir: 'asc', label: t('openvpn.siteToSite.sort.vtunAsc') },
              { field: 'vtun', dir: 'desc', label: t('openvpn.siteToSite.sort.vtunDesc') },
              { field: 'status', dir: 'asc', label: t('openvpn.siteToSite.sort.status') },
            ]}
            minTableWidthClass="min-w-[600px]"
            renderMobileCard={(row) => (
              <div className="flex flex-col gap-2 rounded-[6px] bg-[#F3F5F8] px-4 py-3.5 font-sans text-[14px] dark:bg-[#303237]">
                <div className="grid grid-cols-[78px_1fr] gap-2">
                  <span className="text-[#A3AEB3] dark:text-[#676D7C]">
                    {t('openvpn.siteToSite.columns.interface')}:
                  </span>
                  <span className="font-semibold text-[#202027] dark:text-white">
                    {row.vtun}
                  </span>
                </div>
                <div className="grid grid-cols-[78px_1fr] gap-2">
                  <span className="text-[#A3AEB3] dark:text-[#676D7C]">
                    {t('openvpn.siteToSite.columns.remote')}:
                  </span>
                  <span className="font-medium tabular-nums text-[#202027] dark:text-white">
                    {row.remote}
                  </span>
                </div>
                {row.description && (
                  <div className="grid grid-cols-[78px_1fr] gap-2">
                    <span className="text-[#A3AEB3] dark:text-[#676D7C]">
                      {t('openvpn.siteToSite.columns.description')}:
                    </span>
                    <span className="truncate font-medium text-[#202027] dark:text-white">
                      {row.description}
                    </span>
                  </div>
                )}
                <div className="grid grid-cols-[78px_1fr] items-center gap-2">
                  <span className="text-[#A3AEB3] dark:text-[#676D7C]">
                    {t('openvpn.siteToSite.columns.status')}:
                  </span>
                  <OpenVpnStatusBadge status={row.status} />
                </div>
              </div>
            )}
          />
        )}
      </section>

      {/* Mobile Filters Sheet */}
      <Sheet open={filterSheetOpen} onOpenChange={setFilterSheetOpen}>
        <SheetContent
          side="bottom"
          showCloseButton={false}
          className="gap-0 rounded-t-[12px] border-t border-[#D5E0E7] bg-white p-0 dark:border-[#454852] dark:bg-[#262830]"
        >
          <SheetHeader className="flex-row items-center justify-between border-b border-[#EAEBED] px-5 py-3.5 dark:border-[#454852]">
            <SheetTitle className="flex items-center gap-2 font-heading text-[16px] font-semibold tracking-[-0.03em] text-[#202027] dark:text-white">
              <Filter className="size-4 text-[#A3AEB3]" />
              <span>{t('openvpn.filtersTitle')}</span>
            </SheetTitle>
            <CloseCircleButton
              size="sm"
              onClick={() => setFilterSheetOpen(false)}
              ariaLabel={t('common.close')}
            />
          </SheetHeader>

          <div className="flex flex-col gap-5 px-5 py-4">
            <div className="flex flex-col gap-1.5">
              <span className="font-sans text-[14px] font-medium tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
                {t('openvpn.statusFilterLabel')}
              </span>
              <Select
                value={draftStatusFilter}
                onValueChange={(v) => {
                  if (v) setDraftStatusFilter(v as StatusFilter);
                }}
              >
                <SelectTrigger className={vyosSelectTriggerClass('w-full', 'md')}>
                  <SelectValue>
                    {draftStatusFilter === 'all'
                      ? t('openvpn.status.all')
                      : t(`openvpn.status.${draftStatusFilter}`)}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent className={vyosDropdownContentClass('min-w-(--anchor-width)')}>
                  <SelectItem value="all">{t('openvpn.status.all')}</SelectItem>
                  <SelectItem value="on">
                    <OpenVpnStatusBadge status="on" tone="neutral" />
                  </SelectItem>
                  <SelectItem value="off">
                    <OpenVpnStatusBadge status="off" tone="neutral" />
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <VyosButton
                variant="outline"
                size="md"
                onClick={() => {
                  setDraftStatusFilter('all');
                  updateSearch({ q: undefined, status: undefined });
                  setFilterSheetOpen(false);
                }}
              >
                <FilterX className="size-4" />
                {t('openvpn.clearFilters')}
              </VyosButton>
              <VyosButton
                variant="primary"
                size="md"
                onClick={() => {
                  setStatusFilter(draftStatusFilter);
                  setFilterSheetOpen(false);
                }}
              >
                {t('openvpn.applyFilters')}
              </VyosButton>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
