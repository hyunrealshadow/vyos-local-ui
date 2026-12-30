import { useCallback, useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { AuthExpiredError, WriteApiUnavailableError } from '@/api/errors';
import {
  interfacesOverviewQueryOptions,
  setInterfaceDisabled,
} from '@/api/modules/interfaces';
import type { NetworkInterfaceCategory, NetworkInterfaceItem } from '@/api/types';
import { InterfacesGraph } from '@/components/interfaces/InterfacesGraph';
import { InterfacesTableView } from '@/components/interfaces/InterfacesTableView';
import { InterfacesToolbar } from '@/components/interfaces/InterfacesToolbar';
import {
  filterInterfacesByStatus,
  matchesInterfaceSearch,
  type InterfaceSortState,
  type InterfaceStatusFilter,
  type InterfaceViewMode,
} from '@/components/interfaces/utils';
import { VrfInterfaceDrawer } from '@/components/vrf/VrfInterfaceDrawer';
import {
  AlertBanner,
  EmptyState,
  VyosButton,
  VyosLoader,
  showSuccessToast,
} from '@/components/vyos';
import { useAuth } from '@/context/AuthContext';
import {
  INTERFACE_SORT_FIELDS,
  cleanSearch,
  formatSort,
  parseSort,
  type InterfacesSearch,
} from '@/lib/urlSearch';

const VIEW_STORAGE_KEY = 'vyos-ui-interfaces-view';

function readStoredViewMode(): InterfaceViewMode {
  try {
    const val = window.localStorage.getItem(VIEW_STORAGE_KEY);
    if (val === 'simple' || val === 'detailed' || val === 'table') return val;
  } catch {
    // ignore storage errors
  }
  return 'simple';
}

export function InterfacesPage() {
  const { t } = useTranslation();
  const { logout } = useAuth();
  const navigate = useNavigate({ from: '/interfaces' });
  const routeSearch = useSearch({ from: '/_authenticated/interfaces' });
  const queryClient = useQueryClient();

  const updateSearch = useCallback(
    (patch: Partial<InterfacesSearch>) => {
      void navigate({
        search: (prev) => cleanSearch({ ...prev, ...patch }),
        replace: true,
        resetScroll: false,
      });
    },
    [navigate],
  );

  const search = routeSearch.q ?? '';
  const statusFilter: InterfaceStatusFilter = routeSearch.status ?? 'all';
  const viewMode: InterfaceViewMode = routeSearch.view ?? readStoredViewMode();
  const sortBySection = useMemo<
    Partial<Record<NetworkInterfaceCategory, InterfaceSortState | null>>
  >(
    () => ({
      interface: parseSort(routeSearch.isort, INTERFACE_SORT_FIELDS) ?? null,
      bond: parseSort(routeSearch.bsort, INTERFACE_SORT_FIELDS) ?? null,
      bridge: parseSort(routeSearch.brsort, INTERFACE_SORT_FIELDS) ?? null,
    }),
    [routeSearch.isort, routeSearch.bsort, routeSearch.brsort],
  );
  const [selectedDrawerName, setSelectedDrawerName] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [cliFallback, setCliFallback] = useState<string | null>(null);

  const overviewQuery = useQuery(interfacesOverviewQueryOptions());

  const handleViewModeChange = (next: InterfaceViewMode) => {
    try {
      window.localStorage.setItem(VIEW_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
    updateSearch({ view: next === 'simple' ? undefined : next });
  };

  const handleSortSectionChange = (
    category: NetworkInterfaceCategory,
    next: InterfaceSortState | null,
  ) => {
    const formatted = formatSort(next);
    if (category === 'interface') updateSearch({ isort: formatted });
    else if (category === 'bond') updateSearch({ bsort: formatted });
    else if (category === 'bridge') updateSearch({ brsort: formatted });
  };

  useEffect(() => {
    if (overviewQuery.error instanceof AuthExpiredError) {
      logout();
      void navigate({ to: '/login', replace: true });
    }
  }, [overviewQuery.error, logout, navigate]);

  const allInterfaces = overviewQuery.data?.interfaces ?? [];
  const allEdges = overviewQuery.data?.edges ?? [];

  const statusFiltered = useMemo(
    () => filterInterfacesByStatus(allInterfaces, statusFilter),
    [allInterfaces, statusFilter],
  );

  const tableFiltered = useMemo(
    () => statusFiltered.filter((item) => matchesInterfaceSearch(item, search)),
    [statusFiltered, search],
  );

  const selectedDrawerItem = useMemo(
    () =>
      selectedDrawerName
        ? allInterfaces.find((item) => item.name === selectedDrawerName) ?? null
        : null,
    [allInterfaces, selectedDrawerName],
  );

  const toggleMutation = useMutation({
    mutationFn: async (item: NetworkInterfaceItem) => {
      if (!item.configType) return;
      await setInterfaceDisabled(item.name, item.configType, !item.adminDisabled);
    },
    onSuccess: (_data, item) => {
      const nextDisabled = !item.adminDisabled;
      setActionError(null);
      setCliFallback(null);
      showSuccessToast(
        t(nextDisabled ? 'vrf.toasts.ifDeactivatedTitle' : 'vrf.toasts.ifActivatedTitle'),
        t(nextDisabled ? 'vrf.toasts.ifDeactivatedDesc' : 'vrf.toasts.ifActivatedDesc', {
          name: item.name,
        }),
      );
      void queryClient.invalidateQueries({ queryKey: ['interfacesOverview'] });
      void queryClient.invalidateQueries({ queryKey: ['interfaceDetail', item.name] });
      void queryClient.invalidateQueries({ queryKey: ['vrfOverview'] });
    },
    onError: (err) => {
      if (err instanceof AuthExpiredError) {
        logout();
        void navigate({ to: '/login', replace: true });
        return;
      }
      if (err instanceof WriteApiUnavailableError) {
        setActionError(t('routing.writeApiUnavailable'));
        setCliFallback(err.commands.join('\n'));
      } else {
        setActionError(err instanceof Error ? err.message : 'Failed to update interface');
        setCliFallback(null);
      }
    },
  });

  const mutatingName = toggleMutation.isPending
    ? toggleMutation.variables?.name ?? null
    : null;

  const isFiltered = statusFilter !== 'all' || Boolean(search.trim());
  const loadError =
    overviewQuery.error && !(overviewQuery.error instanceof AuthExpiredError)
      ? overviewQuery.error instanceof Error
        ? overviewQuery.error.message
        : 'Unknown error'
      : null;

  const clearFilters = () => {
    updateSearch({ q: undefined, status: undefined });
  };

  return (
    <div className="flex flex-col gap-6">
      <InterfacesToolbar
        search={search}
        onSearchChange={(q) => updateSearch({ q: q || undefined })}
        statusFilter={statusFilter}
        onStatusFilterChange={(next) =>
          updateSearch({ status: next === 'all' ? undefined : next })
        }
        viewMode={viewMode}
        onViewModeChange={handleViewModeChange}
        loading={overviewQuery.isPending}
      />

      {actionError && (
        <AlertBanner
          variant="error"
          codeBlock={cliFallback ?? undefined}
          onDismiss={() => {
            setActionError(null);
            setCliFallback(null);
          }}
          dismissLabel={t('common.close')}
        >
          {actionError}
        </AlertBanner>
      )}

      {loadError && (
        <AlertBanner
          variant="error"
          action={
            <VyosButton size="sm" onClick={() => void overviewQuery.refetch()}>
              {t('dashboard.retry')}
            </VyosButton>
          }
        >
          {t('interfaces.errorLoad')} ({loadError})
        </AlertBanner>
      )}

      {overviewQuery.isPending ? (
        viewMode === 'table' ? (
          <InterfacesTableView
            loading
            items={[]}
            selectedName={null}
            mutatingName={null}
            onMoreInfo={() => {}}
            onToggleInterface={() => {}}
          />
        ) : (
          <div className="vyos-dot-grid flex h-[560px] w-full items-center justify-center rounded-[4px] border border-[#D5E0E7] bg-[#F3F5F8]/50 bg-[length:17px_17px] lg:h-[600px] dark:border-[#676D7C]/50 dark:bg-[#303237]">
            <VyosLoader label={t('common.loading')} />
          </div>
        )
      ) : allInterfaces.length === 0 ? (
        <EmptyState
          isFiltered={false}
          filteredMessage={t('interfaces.emptyFiltered')}
          clearLabel={t('routing.clearFilters')}
          onClear={clearFilters}
          emptyTitle={t('interfaces.emptyTitle')}
          emptyDescription={t('interfaces.emptyDescription')}
        />
      ) : viewMode === 'table' ? (
        tableFiltered.length === 0 ? (
          <EmptyState
            isFiltered={isFiltered}
            filteredMessage={t('interfaces.emptyFiltered')}
            clearLabel={t('routing.clearFilters')}
            onClear={clearFilters}
            emptyTitle={t('interfaces.emptyTitle')}
            emptyDescription={t('interfaces.emptyDescription')}
          />
        ) : (
          <InterfacesTableView
            items={tableFiltered}
            selectedName={selectedDrawerName}
            mutatingName={mutatingName}
            sortBySection={sortBySection}
            onSortSectionChange={handleSortSectionChange}
            onMoreInfo={(item) => setSelectedDrawerName(item.name)}
            onToggleInterface={(item) => toggleMutation.mutate(item)}
          />
        )
      ) : statusFiltered.length === 0 ? (
        <EmptyState
          isFiltered={true}
          filteredMessage={t('interfaces.emptyFiltered')}
          clearLabel={t('routing.clearFilters')}
          onClear={clearFilters}
          emptyTitle={t('interfaces.emptyTitle')}
          emptyDescription={t('interfaces.emptyDescription')}
        />
      ) : (
        <InterfacesGraph
          items={statusFiltered}
          edges={allEdges}
          mode={viewMode}
          search={search}
          mutatingName={mutatingName}
          onMoreInfo={(item) => setSelectedDrawerName(item.name)}
          onToggleInterface={(item) => toggleMutation.mutate(item)}
        />
      )}

      <VrfInterfaceDrawer
        interfaceName={selectedDrawerName}
        configType={selectedDrawerItem?.configType}
        vrfName={selectedDrawerItem?.vrf ?? null}
        initialData={selectedDrawerItem}
        onSelectConnection={(nextName) => setSelectedDrawerName(nextName)}
        onClose={() => setSelectedDrawerName(null)}
      />
    </div>
  );
}
