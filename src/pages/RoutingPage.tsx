import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import type { FamilyRoute } from '@/graphql/generated/graphql';
import { AuthExpiredError } from '@/api/errors';
import { interfacesListQueryOptions } from '@/api/modules/interfaces';
import {
  routesQueryOptions,
  routingTablesQueryOptions,
} from '@/api/modules/routing';
import type { RouteEntry } from '@/api/types';
import { useAuth } from '@/context/AuthContext';
import { useInfoDrawer } from '@/context/InfoDrawerContext';
import {
  ROUTING_PROTOCOLS,
  ROUTING_SORT_FIELDS,
  cleanSearch,
  formatSort,
  formatStringList,
  parseSort,
  parseStringList,
  type RoutingSearch,
} from '@/lib/urlSearch';
import { RoutingTableTabs } from '@/components/routing/RoutingTableTabs';
import { RoutingToolbar } from '@/components/routing/RoutingToolbar';
import { RoutesList } from '@/components/routing/RoutesList';
import { RoutesPaginator } from '@/components/routing/RoutesPaginator';
import {
  AlertBanner,
  EmptyState,
  FloatingAddButton,
  VyosButton,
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
  const routeId =
    family === 'inet6' ? '/_authenticated/routing/ipv6' : '/_authenticated/routing';
  const routePath = family === 'inet6' ? '/routing/ipv6' : '/routing';
  const navigate = useNavigate({ from: routePath });
  const routeSearch = useSearch({ from: routeId });
  const { openDrawer } = useInfoDrawer();

  const [addRouteOpen, setAddRouteOpen] = useState(false);
  const [addTableOpen, setAddTableOpen] = useState(false);

  const updateSearch = useCallback(
    (patch: Partial<RoutingSearch>) => {
      void navigate({
        search: (prev) => cleanSearch({ ...prev, ...patch }),
        replace: true,
        resetScroll: false,
      });
    },
    [navigate],
  );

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

  const matchedVrfByTable =
    !routeSearch.vrf && routeSearch.table
      ? vrfTables.find((tbl) => tbl.id === routeSearch.table)
      : undefined;
  const selectedVrf = routeSearch.vrf ?? matchedVrfByTable?.vrfName ?? 'default';
  const defaultTableId = selectedVrf === 'default' ? (routeSearch.table ?? 0) : 0;

  const selectedProtocols = useMemo<string[]>(
    () => parseStringList(routeSearch.proto, ROUTING_PROTOCOLS),
    [routeSearch.proto],
  );
  const search = routeSearch.q ?? '';
  const sort = useMemo<SortState | null>(
    () => parseSort(routeSearch.sort, ROUTING_SORT_FIELDS) ?? null,
    [routeSearch.sort],
  );
  const pageSize = routeSearch.pageSize ?? 10;
  const currentPage = routeSearch.page ?? 1;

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
    const next = selectedProtocols.includes(key)
      ? selectedProtocols.filter((k) => k !== key)
      : [...selectedProtocols, key];
    updateSearch({ proto: formatStringList(next), page: undefined });
  };

  const handleSortColumn = (field: SortField) => {
    updateSearch({ sort: formatSort(cycleSort(sort, field)) });
  };

  const handleSortChange = (next: SortState | null) => {
    updateSearch({ sort: formatSort(next) });
  };

  const handleSelectRoute = (route: RouteEntry) => {
    openDrawer({
      title: t('routing.drawerTitle'),
      items: buildRouteDetailItems(route, t),
      cardGroups: buildRouteNexthopCards(route, t),
    });
  };

  const clearFilters = () => {
    updateSearch({ proto: undefined, q: undefined, page: undefined });
  };

  return (
    <div className="flex flex-col gap-6">
      <RoutingToolbar
        selectedProtocols={selectedProtocols}
        onToggleProtocol={handleToggleProtocol}
        onSetProtocols={(next) =>
          updateSearch({ proto: formatStringList(next), page: undefined })
        }
        search={search}
        onSearchChange={(q) => updateSearch({ q: q || undefined, page: undefined })}
        vrfs={vrfOptions}
        selectedVrf={selectedVrf}
        vrfLoading={tablesQuery.isPending}
        loading={routesQuery.isPending}
        onSelectVrf={(nextVrf) => {
          if (nextVrf === 'default') {
            updateSearch({ vrf: undefined, table: undefined, page: undefined });
          } else {
            const matched = vrfTables.find((tbl) => tbl.vrfName === nextVrf);
            updateSearch({
              vrf: nextVrf,
              table: matched?.id && matched.id > 0 ? matched.id : undefined,
              page: undefined,
            });
          }
        }}
      />

      <RoutingTableTabs
        tables={defaultVrfTables}
        activeTableId={defaultTableId}
        activeVrf={activeVrf}
        loading={tablesQuery.isPending}
        addRouteDisabled={routesQuery.isPending}
        onSelectTable={(id) => {
          updateSearch({
            vrf: undefined,
            table: id > 0 ? id : undefined,
            page: undefined,
          });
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
        <AlertBanner
          variant="error"
          action={
            <VyosButton size="sm" onClick={() => void routesQuery.refetch()}>
              {t('dashboard.retry')}
            </VyosButton>
          }
        >
          {t('routing.errorLoad')} ({error})
        </AlertBanner>
      )}

      {routesQuery.isPending ? (
        <RoutesList
          family={family}
          loading
          routes={[]}
          sort={sort}
          onSortColumn={handleSortColumn}
          onSortChange={handleSortChange}
          onSelectRoute={handleSelectRoute}
        />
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
            onSortChange={handleSortChange}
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
            onPageSizeChange={(size) =>
              updateSearch({
                pageSize: size === 10 ? undefined : size,
                page: undefined,
              })
            }
            onPageChange={(page) =>
              updateSearch({ page: page <= 1 ? undefined : page })
            }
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
          updateSearch({
            vrf: undefined,
            table: tableId > 0 ? tableId : undefined,
            page: undefined,
          });
        }}
      />
    </div>
  );
}
