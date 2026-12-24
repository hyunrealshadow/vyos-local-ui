import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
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
import { RoutesDesktopTable } from '@/components/routing/RoutesDesktopTable';
import { RoutesMobileList } from '@/components/routing/RoutesMobileList';
import { RoutesPaginator } from '@/components/routing/RoutesPaginator';
import { RoutesEmptyState } from '@/components/routing/RoutesEmptyState';
import { AddRouteModal } from '@/components/routing/AddRouteModal';
import { AddTableModal } from '@/components/routing/AddTableModal';
import {
  buildRouteDetailItems,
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
  const [compactMobile, setCompactMobile] = useState(false);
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
      subtitle: `${route.prefix} (${route.protocol})`,
      items: buildRouteDetailItems(route, t),
    });
  };

  const clearFilters = () => {
    setSelectedProtocols([]);
    setSearch('');
  };

  return (
    <div className="flex flex-col gap-5">
      <RoutingTableTabs
        tables={tables}
        activeTableId={activeTableId}
        onSelectTable={setActiveTableId}
        onOpenAddTable={() => setAddTableOpen(true)}
        onOpenAddRoute={() => setAddRouteOpen(true)}
      />

      <RoutingToolbar
        selectedProtocols={selectedProtocols}
        onToggleProtocol={handleToggleProtocol}
        onSetProtocols={setSelectedProtocols}
        search={search}
        onSearchChange={setSearch}
        sort={sort}
        onSortChange={setSort}
        compactMobile={compactMobile}
        onToggleCompactMobile={() => setCompactMobile((prev) => !prev)}
        onOpenAddRoute={() => setAddRouteOpen(true)}
        totalCount={rawRoutes.length}
        filteredCount={sortedRoutes.length}
      />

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
        <>
          <RoutesDesktopTable
            routes={pagedRoutes}
            sort={sort}
            onSortColumn={handleSortColumn}
            onSelectRoute={handleSelectRoute}
          />
          <RoutesMobileList
            routes={pagedRoutes}
            compact={compactMobile}
            onSelectRoute={handleSelectRoute}
          />
          <RoutesPaginator
            totalItems={sortedRoutes.length}
            pageSize={pageSize}
            currentPage={safePage}
            onPageSizeChange={setPageSize}
            onPageChange={setCurrentPage}
          />
        </>
      )}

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
      />
    </div>
  );
}
