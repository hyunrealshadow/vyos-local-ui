import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { AlertCircle } from 'lucide-react';
import { Button } from '@unrealshadow/ui-kit/components/button';
import { Skeleton } from '@unrealshadow/ui-kit/components/skeleton';
import type { FamilyRoute } from '@/graphql/generated/graphql';
import { AuthExpiredError } from '@/api/client';
import {
  interfacesListQueryOptions,
  routesQueryOptions,
  routingTablesQueryOptions,
} from '@/api/queries';
import type { RouteEntry } from '@/api/types';
import { useAuth } from '@/context/AuthContext';
import { useInfoDrawer } from '@/context/InfoDrawerContext';
import { RoutingTableTabs } from '@/components/routing/RoutingTableTabs';
import { RoutingToolbar } from '@/components/routing/RoutingToolbar';
import { RoutesList } from '@/components/routing/RoutesList';
import { RoutesPaginator } from '@/components/routing/RoutesPaginator';
import {
  EmptyState,
  FloatingAddButton,
  cycleSort,
  type VrfSelectOption,
} from '@/components/vyos';
import { AddRouteModal } from '@/components/routing/AddRouteModal';
import { AddTableModal } from '@/components/routing/AddTableModal';
import {
  buildRouteDetailItems,
  buildRouteNexthopCards,
  filterRoutes,
  sortRoutes,
  type SortField,
  type SortState,
} from '@/components/routing/utils';

interface RoutingPageProps {
  family?: FamilyRoute;
}

export function RoutingPage({ family = 'inet' }: RoutingPageProps) {
  const { t } = useTranslation();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const routeSearch = useSearch({ strict: false }) as { table?: number; vrf?: string };
  const { openDrawer } = useInfoDrawer();

  const [selectedVrf, setSelectedVrf] = useState<string>(
    () => routeSearch.vrf || 'default',
  );
  const [defaultTableId, setDefaultTableId] = useState<number>(
    () => (!routeSearch.vrf && routeSearch.table && routeSearch.table > 0 ? routeSearch.table : 0),
  );
  const [selectedProtocols, setSelectedProtocols] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<SortState | null>(null);
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [addRouteOpen, setAddRouteOpen] = useState(false);
  const [addTableOpen, setAddTableOpen] = useState(false);

  const tablesQuery = useQuery(routingTablesQueryOptions());
  const interfacesQuery = useQuery(interfacesListQueryOptions());

  const allTables = useMemo(
    () => tablesQuery.data ?? [{ id: 0, name: 'Default', isDefault: true }],
    [tablesQuery.data],
  );
  const defaultVrfTables = useMemo(
    () => allTables.filter((tbl) => !tbl.vrfName),
    [allTables],
  );
  const vrfTables = useMemo(
    () => allTables.filter((tbl) => Boolean(tbl.vrfName)),
    [allTables],
  );
  const vrfOptions = useMemo<VrfSelectOption[]>(
    () =>
      vrfTables.map((tbl) => ({
        name: tbl.vrfName!,
        tableId: tbl.id,
        disabled: tbl.vrfDisabled,
      })),
    [vrfTables],
  );

  useEffect(() => {
    if (routeSearch.vrf) {
      setSelectedVrf(routeSearch.vrf);
    } else if (routeSearch.table && routeSearch.table > 0) {
      const matchedVrf = vrfTables.find((tbl) => tbl.id === routeSearch.table);
      if (matchedVrf?.vrfName) {
        setSelectedVrf(matchedVrf.vrfName);
      } else {
        setSelectedVrf('default');
        setDefaultTableId(routeSearch.table);
      }
    }
  }, [routeSearch.vrf, routeSearch.table, vrfTables]);

  const activeVrfTable =
    selectedVrf !== 'default'
      ? vrfTables.find((tbl) => tbl.vrfName === selectedVrf)
      : undefined;
  const activeVrf =
    selectedVrf !== 'default'
      ? {
          name: selectedVrf,
          tableId: activeVrfTable?.id ?? routeSearch.table ?? 0,
          disabled: activeVrfTable?.vrfDisabled,
        }
      : undefined;
  const effectiveTableId = activeVrf ? activeVrf.tableId : defaultTableId;
  const effectiveVrfName = activeVrf ? activeVrf.name : undefined;

  const routesQuery = useQuery(routesQueryOptions(family, effectiveTableId));

  useEffect(() => {
    setCurrentPage(1);
  }, [family, effectiveTableId, search, selectedProtocols, pageSize]);

  useEffect(() => {
    if (routesQuery.error instanceof AuthExpiredError) {
      logout();
      void navigate({ to: '/login', replace: true });
    }
  }, [routesQuery.error, logout, navigate]);

  const rawRoutes = routesQuery.data ?? [];
  const interfaces = interfacesQuery.data ?? [];

  const filteredRoutes = useMemo(
    () => filterRoutes(rawRoutes, selectedProtocols, search),
    [rawRoutes, selectedProtocols, search],
  );

  const sortedRoutes = useMemo(
    () => sortRoutes(filteredRoutes, sort),
    [filteredRoutes, sort],
  );

  const totalPages = Math.max(1, Math.ceil(sortedRoutes.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const pagedRoutes = useMemo(
    () => sortedRoutes.slice((safePage - 1) * pageSize, safePage * pageSize),
    [sortedRoutes, safePage, pageSize],
  );

  const isFiltered = Boolean(search.trim()) || selectedProtocols.length > 0;
  const error =
    routesQuery.error && !(routesQuery.error instanceof AuthExpiredError)
      ? routesQuery.error instanceof Error
        ? routesQuery.error.message
        : 'Unknown error'
      : null;

  const handleToggleProtocol = (key: string) => {
    setSelectedProtocols((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  };

  const handleSortColumn = (field: SortField) => {
    setSort((prev) => cycleSort(prev, field));
  };

  const handleSelectRoute = (route: RouteEntry) => {
    openDrawer({
      title: t('routing.drawerTitle'),
      items: buildRouteDetailItems(route, t),
      cardGroups: buildRouteNexthopCards(route, t),
    });
  };

  const clearFilters = () => {
    setSelectedProtocols([]);
    setSearch('');
  };

  return (
    <div className="flex flex-col gap-6">
      <RoutingToolbar
        selectedProtocols={selectedProtocols}
        onToggleProtocol={handleToggleProtocol}
        onSetProtocols={setSelectedProtocols}
        search={search}
        onSearchChange={setSearch}
        vrfs={vrfOptions}
        selectedVrf={selectedVrf}
        vrfLoading={tablesQuery.isPending}
        onSelectVrf={(nextVrf) => {
          setSelectedVrf(nextVrf);
          if (routeSearch.table || routeSearch.vrf) {
            void navigate({ search: {} as never, replace: true });
          }
        }}
      />

      <RoutingTableTabs
        tables={defaultVrfTables}
        activeTableId={defaultTableId}
        activeVrf={activeVrf}
        loading={tablesQuery.isPending}
        onSelectTable={(id) => {
          setDefaultTableId(id);
          if (routeSearch.table || routeSearch.vrf) {
            void navigate({ search: {} as never, replace: true });
          }
        }}
        onOpenAddTable={() => setAddTableOpen(true)}
        onOpenAddRoute={() => setAddRouteOpen(true)}
      />

      {isFiltered && !routesQuery.isPending && (
        <p className="-mb-3 hidden font-sans text-[14px] font-medium leading-[16px] tracking-[-0.04em] text-[#676D7C] md:block dark:text-[#A3AEB3]">
          {t('routing.resultsPrefix')}{' '}
          <span className="font-semibold text-[#202027] dark:text-white">
            {sortedRoutes.length}
          </span>{' '}
          {t('routing.resultsOf')}{' '}
          <span className="font-semibold text-[#202027] dark:text-white">
            {rawRoutes.length}
          </span>{' '}
          {t('routing.resultsSuffix')}
        </p>
      )}

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[6px] border border-[#EB5757]/25 bg-[#EB5757]/10 px-4 py-3"
        >
          <div className="flex items-center gap-2 text-[#EB5757]">
            <AlertCircle className="size-4 shrink-0" />
            <span className="font-sans text-[14px] font-medium">
              {t('routing.errorLoad')} ({error})
            </span>
          </div>
          <Button
            type="button"
            onClick={() => void routesQuery.refetch()}
            className="h-8 rounded-[4px] bg-[#FF9101] px-3 text-[13px] text-white hover:bg-[#E68200]"
          >
            {t('dashboard.retry')}
          </Button>
        </div>
      )}

      {routesQuery.isPending ? (
        <div className="flex flex-col gap-2">
          <Skeleton className="h-10 w-full rounded-[4px]" />
          <Skeleton className="h-10 w-full rounded-[4px]" />
          <Skeleton className="h-10 w-full rounded-[4px]" />
          <Skeleton className="h-10 w-full rounded-[4px]" />
        </div>
      ) : pagedRoutes.length === 0 ? (
        <EmptyState
          isFiltered={isFiltered}
          filteredMessage={t('routing.empty')}
          clearLabel={t('routing.clearFilters')}
          onClear={clearFilters}
          emptyTitle={t('routing.emptyTableTitle')}
          emptyDescription={t('routing.emptyTableDescription')}
          actionLabel={t('routing.addNewRoute')}
          onAction={() => setAddRouteOpen(true)}
        />
      ) : (
        <div className="flex flex-col">
          <RoutesList
            family={family}
            routes={pagedRoutes}
            sort={sort}
            onSortColumn={handleSortColumn}
            onSortChange={setSort}
            onSelectRoute={handleSelectRoute}
            isFiltered={isFiltered}
            filteredCount={sortedRoutes.length}
            totalCount={rawRoutes.length}
          />
          <RoutesPaginator
            tableId={effectiveTableId}
            totalItems={sortedRoutes.length}
            pageSize={pageSize}
            currentPage={safePage}
            onPageSizeChange={setPageSize}
            onPageChange={setCurrentPage}
          />
        </div>
      )}

      <FloatingAddButton
        label={t('routing.addNewRoute')}
        onClick={() => setAddRouteOpen(true)}
      />

      <AddRouteModal
        open={addRouteOpen}
        onOpenChange={setAddRouteOpen}
        tableId={effectiveTableId}
        vrfName={effectiveVrfName}
        interfaces={interfaces}
      />

      <AddTableModal
        open={addTableOpen}
        onOpenChange={setAddTableOpen}
        existingTableIds={allTables.map((tbl) => tbl.id)}
        onCreated={(tableId) => {
          setSelectedVrf('default');
          setDefaultTableId(tableId);
        }}
      />
    </div>
  );
}
