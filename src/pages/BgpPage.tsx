import { useCallback, useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { AuthExpiredError } from '@/api/errors';
import { bgpOverviewQueryOptions } from '@/api/modules/bgp';
import type { BgpPeerState, BgpRouteFamily, BgpRouteFilterMode } from '@/api/types';
import { BgpNeighborsTab, type NeighborSortField } from '@/components/bgp/BgpNeighborsTab';
import { BgpRoutesTab, type BgpRouteColumnId } from '@/components/bgp/BgpRoutesTab';
import { BgpSummaryBar } from '@/components/bgp/BgpSummaryBar';
import { AlertBanner, EmptyState, VyosButton, type ResponsiveSortState } from '@/components/vyos';
import { useAuth } from '@/context/AuthContext';
import {
  BGP_NEIGHBOR_SORT_FIELDS,
  BGP_ROUTE_COLUMNS,
  BGP_ROUTE_SORT_FIELDS,
  cleanSearch,
  formatSort,
  formatStringList,
  parseSort,
  parseStringList,
  type BgpSearch,
} from '@/lib/urlSearch';

type BgpTab = 'neighbors' | 'routes';

export function BgpPage() {
  const { t } = useTranslation();
  const { logout } = useAuth();
  const navigate = useNavigate({ from: '/routing/bgp' });
  const routeSearch = useSearch({ from: '/_authenticated/routing/bgp' });

  const updateSearch = useCallback(
    (patch: Partial<BgpSearch>) => {
      void navigate({
        search: (prev) => cleanSearch({ ...prev, ...patch }),
        replace: true,
        resetScroll: false,
      });
    },
    [navigate],
  );

  const activeTab: BgpTab = routeSearch.tab ?? 'neighbors';
  const neighborStateFilter: 'all' | BgpPeerState = routeSearch.state ?? 'all';
  const neighborSort = useMemo<ResponsiveSortState<NeighborSortField> | null>(
    () => parseSort(routeSearch.nsort, BGP_NEIGHBOR_SORT_FIELDS) ?? null,
    [routeSearch.nsort],
  );
  const routeFamilyParam: BgpRouteFamily | undefined = routeSearch.family;
  const routeFilterMode: BgpRouteFilterMode = routeSearch.fmode ?? 'prefix';
  const routeFilterQuery: string | undefined = routeSearch.fq;
  const routeSort = useMemo<ResponsiveSortState<BgpRouteColumnId> | null>(
    () => parseSort(routeSearch.rsort, BGP_ROUTE_SORT_FIELDS) ?? null,
    [routeSearch.rsort],
  );
  const visibleColumns = useMemo<BgpRouteColumnId[]>(() => {
    const parsed = parseStringList(routeSearch.cols, BGP_ROUTE_COLUMNS);
    return parsed.length > 0 ? parsed : [...BGP_ROUTE_COLUMNS];
  }, [routeSearch.cols]);

  const bgpQuery = useQuery(bgpOverviewQueryOptions());

  useEffect(() => {
    if (bgpQuery.error instanceof AuthExpiredError) {
      logout();
      void navigate({ to: '/login', replace: true });
    }
  }, [bgpQuery.error, logout, navigate]);

  const loadError =
    bgpQuery.error && !(bgpQuery.error instanceof AuthExpiredError)
      ? bgpQuery.error instanceof Error
        ? bgpQuery.error.message
        : 'Unknown error'
      : null;

  if (loadError && !bgpQuery.data) {
    return (
      <AlertBanner
        variant="error"
        action={
          <VyosButton size="sm" onClick={() => void bgpQuery.refetch()}>
            {t('dashboard.retry')}
          </VyosButton>
        }
      >
        {t('bgp.errorLoad')} ({loadError})
      </AlertBanner>
    );
  }

  const isLoading = bgpQuery.isPending && !bgpQuery.data;
  const data = bgpQuery.data;

  if (!isLoading && data && !data.configured) {
    return (
      <EmptyState
        isFiltered={false}
        filteredMessage=""
        clearLabel=""
        onClear={() => {}}
        emptyTitle={t('bgp.emptyTitle')}
        emptyDescription={t('bgp.emptyDescription')}
      />
    );
  }

  return (
    <div
      className={`flex flex-col gap-5 ${
        activeTab === 'routes' ? 'md:h-full md:min-h-0 md:flex-1' : ''
      }`}
    >
      <div className="shrink-0">
        <BgpSummaryBar data={data} loading={isLoading} />
      </div>

      {/* Underline tabs */}
      <div
        role="tablist"
        aria-label={t('bgp.tabsAria')}
        className="flex shrink-0 items-center gap-6 border-b border-[#D5E0E7] dark:border-[#303237]"
      >
        {(['neighbors', 'routes'] as const).map((tab) => {
          const active = activeTab === tab;
          return (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() =>
                updateSearch({ tab: tab === 'neighbors' ? undefined : tab })
              }
              className={`-mb-px cursor-pointer border-b-2 pb-2.5 font-sans text-[15px] font-medium leading-[20px] tracking-[-0.03em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] ${
                active
                  ? 'border-[#FF9101] font-semibold text-[#202027] dark:text-white'
                  : 'border-transparent text-[#676D7C] hover:text-[#202027] dark:text-[#A3AEB3] dark:hover:text-white'
              }`}
            >
              {t(`bgp.tabs.${tab}`)}
            </button>
          );
        })}
      </div>

      {activeTab === 'neighbors' ? (
        <BgpNeighborsTab
          neighbors={data?.neighbors ?? []}
          loading={isLoading}
          stateFilter={neighborStateFilter}
          onStateFilterChange={(next) =>
            updateSearch({ state: next === 'all' ? undefined : next })
          }
          sort={neighborSort}
          onSortChange={(next) => updateSearch({ nsort: formatSort(next) })}
        />
      ) : (
        <BgpRoutesTab
          ipv4RibCount={data?.ipv4RibCount ?? 0}
          ipv6RibCount={data?.ipv6RibCount ?? 0}
          summaryLoading={isLoading}
          familyParam={routeFamilyParam}
          onFamilyChange={(next) => updateSearch({ family: next })}
          filterMode={routeFilterMode}
          onFilterModeChange={(next) =>
            updateSearch({ fmode: next === 'prefix' ? undefined : next })
          }
          appliedFilterValue={routeFilterQuery}
          onApplyFilter={(mode, value) =>
            updateSearch({
              fmode: mode === 'prefix' ? undefined : mode,
              fq: value || undefined,
            })
          }
          sort={routeSort}
          onSortChange={(next) => updateSearch({ rsort: formatSort(next) })}
          visibleColumns={visibleColumns}
          onVisibleColumnsChange={(next) =>
            updateSearch({
              cols:
                next.length === 0 || next.length === BGP_ROUTE_COLUMNS.length
                  ? undefined
                  : formatStringList(next),
            })
          }
          onAuthExpired={() => {
            logout();
            void navigate({ to: '/login', replace: true });
          }}
        />
      )}
    </div>
  );
}
