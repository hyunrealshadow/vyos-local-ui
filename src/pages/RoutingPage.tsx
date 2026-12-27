import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { AlertCircle, Plus } from 'lucide-react';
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
import { RoutesDesktopTable } from '@/components/routing/RoutesDesktopTable';
import { RoutesMobileList } from '@/components/routing/RoutesMobileList';
import { RoutesPaginator } from '@/components/routing/RoutesPaginator';
import { RoutesEmptyState } from '@/components/routing/RoutesEmptyState';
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
  const { openDrawer } = useInfoDrawer();

  const [activeTableId, setActiveTableId] = useState(0);
  const [selectedProtocols, setSelectedProtocols] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<SortState>({ field: 'prefix', dir: 'asc' });
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [addRouteOpen, setAddRouteOpen] = useState(false);
  const [addTableOpen, setAddTableOpen] = useState(false);

  const tablesQuery = useQuery(routingTablesQueryOptions());
  const routesQuery = useQuery(routesQueryOptions(family, activeTableId));
  const interfacesQuery = useQuery(interfacesListQueryOptions());

  useEffect(() => {
    setCurrentPage(1);
  }, [family, activeTableId, search, selectedProtocols, pageSize]);

  useEffect(() => {
    if (routesQuery.error instanceof AuthExpiredError) {
      logout();
      void navigate({ to: '/login', replace: true });
    }
  }, [routesQuery.error, logout, navigate]);

  const tables = tablesQuery.data ?? [{ id: 0, name: 'Default', isDefault: true }];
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
    setSort((prev) =>
      prev.field === field
        ? { field, dir: prev.dir === 'asc' ? 'desc' : 'asc' }
        : { field, dir: 'asc' },
    );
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
      />

      <RoutingTableTabs
        tables={tables}
        activeTableId={activeTableId}
        onSelectTable={setActiveTableId}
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
        <RoutesEmptyState
          isFiltered={isFiltered}
          onClearFilters={clearFilters}
          onOpenAddRoute={() => setAddRouteOpen(true)}
        />
      ) : (
        <div className="flex flex-col">
          <RoutesDesktopTable
            family={family}
            routes={pagedRoutes}
            sort={sort}
            onSortColumn={handleSortColumn}
            onSelectRoute={handleSelectRoute}
          />
          <RoutesMobileList
            routes={pagedRoutes}
            sort={sort}
            onSortChange={setSort}
            onSelectRoute={handleSelectRoute}
            isFiltered={isFiltered}
            filteredCount={sortedRoutes.length}
            totalCount={rawRoutes.length}
          />
          <RoutesPaginator
            tableId={activeTableId}
            totalItems={sortedRoutes.length}
            pageSize={pageSize}
            currentPage={safePage}
            onPageSizeChange={setPageSize}
            onPageChange={setCurrentPage}
          />
        </div>
      )}

      {/* Tablet & Mobile Floating Action Button (48x48) */}
      <button
        type="button"
        onClick={() => setAddRouteOpen(true)}
        aria-label={t('routing.addNewRoute')}
        className="fixed right-5 bottom-6 z-30 flex size-12 cursor-pointer items-center justify-center rounded-full bg-[#FF9101] text-white shadow-[0_4px_12px_rgba(0,0,0,0.18)] ring-1 ring-black/10 transition-transform hover:bg-[#E68200] active:scale-95 lg:hidden"
      >
        <Plus className="size-6" strokeWidth={2.5} />
      </button>

      <AddRouteModal
        open={addRouteOpen}
        onOpenChange={setAddRouteOpen}
        tableId={activeTableId}
        interfaces={interfaces}
      />

      <AddTableModal
        open={addTableOpen}
        onOpenChange={setAddTableOpen}
        existingTableIds={tables.map((tbl) => tbl.id)}
        onCreated={(tableId) => setActiveTableId(tableId)}
      />
    </div>
  );
}
