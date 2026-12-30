import { useCallback, useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { AuthExpiredError } from '@/api/errors';
import { deleteVrf, setVrfDisabled, vrfOverviewQueryOptions } from '@/api/modules/vrf';
import type { VrfItem } from '@/api/types';
import {
  AlertBanner,
  EmptyState,
  FloatingAddButton,
  VyosButton,
  cycleSort,
  showSuccessToast,
} from '@/components/vyos';
import { AddVrfModal } from '@/components/vrf/AddVrfModal';
import { VrfInterfaceDrawer } from '@/components/vrf/VrfInterfaceDrawer';
import { VrfList } from '@/components/vrf/VrfList';
import { VrfToolbar } from '@/components/vrf/VrfToolbar';
import {
  filterVrfs,
  sortVrfs,
  type VrfSortField,
  type VrfSortState,
} from '@/components/vrf/utils';
import { useAuth } from '@/context/AuthContext';
import {
  VRF_SORT_FIELDS,
  cleanSearch,
  formatSort,
  parseSort,
  type VrfSearch,
} from '@/lib/urlSearch';

export function VrfPage() {
  const { t } = useTranslation();
  const { logout } = useAuth();
  const navigate = useNavigate({ from: '/routing/vrf' });
  const routeSearch = useSearch({ from: '/_authenticated/routing/vrf' });
  const queryClient = useQueryClient();

  const search = routeSearch.q ?? '';
  const sort = useMemo<VrfSortState | null>(
    () => parseSort(routeSearch.sort, VRF_SORT_FIELDS) ?? null,
    [routeSearch.sort],
  );
  const updateSearch = useCallback(
    (patch: Partial<VrfSearch>) => {
      void navigate({
        search: (prev) => cleanSearch({ ...prev, ...patch }),
        replace: true,
        resetScroll: false,
      });
    },
    [navigate],
  );
  const setSearch = (next: string) => updateSearch({ q: next || undefined });
  const setSort = (next: VrfSortState | null) =>
    updateSearch({ sort: formatSort(next) });
  const [addVrfOpen, setAddVrfOpen] = useState(false);
  const [selectedIf, setSelectedIf] = useState<{
    name: string;
    configType?: string;
    vrfName: string | null;
  } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const overviewQuery = useQuery(vrfOverviewQueryOptions());

  useEffect(() => {
    if (overviewQuery.error instanceof AuthExpiredError) {
      logout();
      void navigate({ to: '/login', replace: true });
    }
  }, [overviewQuery.error, logout, navigate]);

  const vrfs = overviewQuery.data?.vrfs ?? [];
  const interfaces = overviewQuery.data?.interfaces ?? [];
  const routingTables = overviewQuery.data?.routingTables ?? [];

  const filteredVrfs = useMemo(() => filterVrfs(vrfs, search), [vrfs, search]);
  const sortedVrfs = useMemo(() => sortVrfs(filteredVrfs, sort), [filteredVrfs, sort]);
  const isFiltered = Boolean(search.trim());

  const toggleMutation = useMutation({
    mutationFn: (vrf: VrfItem) => setVrfDisabled(vrf.name, !vrf.disabled),
    onSuccess: (_data, vrf) => {
      const nextDisabled = !vrf.disabled;
      setActionError(null);
      showSuccessToast(
        t(nextDisabled ? 'vrf.toasts.turnedOffTitle' : 'vrf.toasts.turnedOnTitle'),
        t(nextDisabled ? 'vrf.toasts.turnedOffDesc' : 'vrf.toasts.turnedOnDesc', {
          name: vrf.name,
        }),
      );
      void queryClient.invalidateQueries({ queryKey: ['vrfOverview'] });
      void queryClient.invalidateQueries({ queryKey: ['routingTables'] });
    },
    onError: (err) => {
      if (err instanceof AuthExpiredError) {
        logout();
        void navigate({ to: '/login', replace: true });
        return;
      }
      setActionError(err instanceof Error ? err.message : 'Failed to update VRF');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (vrf: VrfItem) => {
      const boundIfs = vrf.interfaces.map((name) => ({
        name,
        configType: interfaces.find((i) => i.name === name)?.configType,
      }));
      return deleteVrf(vrf.name, boundIfs);
    },
    onSuccess: (_data, vrf) => {
      setActionError(null);
      showSuccessToast(
        t('vrf.toasts.deletedTitle'),
        t('vrf.toasts.deletedDesc', { name: vrf.name }),
      );
      void queryClient.invalidateQueries({ queryKey: ['vrfOverview'] });
      void queryClient.invalidateQueries({ queryKey: ['routingTables'] });
    },
    onError: (err) => {
      if (err instanceof AuthExpiredError) {
        logout();
        void navigate({ to: '/login', replace: true });
        return;
      }
      setActionError(err instanceof Error ? err.message : 'Failed to delete VRF');
    },
  });

  const mutatingName = toggleMutation.isPending
    ? toggleMutation.variables?.name ?? null
    : deleteMutation.isPending
      ? deleteMutation.variables?.name ?? null
      : null;

  const handleSortColumn = (field: VrfSortField) => {
    setSort(cycleSort(sort, field));
  };

  const handleOpenRoutingTable = (vrf: VrfItem) => {
    void navigate({
      to: '/routing',
      search: { table: vrf.tableId, vrf: vrf.name },
    });
  };

  const handleSelectInterface = (ifName: string, vrfName: string) => {
    const info = interfaces.find((i) => i.name === ifName);
    setSelectedIf({ name: ifName, configType: info?.configType, vrfName });
  };

  const loadError =
    overviewQuery.error && !(overviewQuery.error instanceof AuthExpiredError)
      ? overviewQuery.error instanceof Error
        ? overviewQuery.error.message
        : 'Unknown error'
      : null;

  return (
    <div className="flex flex-col gap-6">
      <VrfToolbar
        search={search}
        onSearchChange={setSearch}
        onOpenAddVrf={() => setAddVrfOpen(true)}
        showAddButton={overviewQuery.isPending || vrfs.length > 0}
        loading={overviewQuery.isPending}
      />

      {isFiltered && !overviewQuery.isPending && (
        <p className="-mb-3 hidden font-sans text-[14px] font-medium leading-[16px] tracking-[-0.04em] text-[#676D7C] md:block dark:text-[#A3AEB3]">
          {t('vrf.resultsPrefix')}{' '}
          <span className="font-semibold text-[#202027] dark:text-white">
            {sortedVrfs.length}
          </span>{' '}
          {t('vrf.resultsOf')}{' '}
          <span className="font-semibold text-[#202027] dark:text-white">{vrfs.length}</span>{' '}
          {t('vrf.resultsSuffix')}
        </p>
      )}

      {(loadError || actionError) && (
        <AlertBanner
          variant="error"
          onDismiss={loadError ? undefined : () => setActionError(null)}
          dismissLabel={t('common.close')}
          action={
            loadError ? (
              <VyosButton size="sm" onClick={() => void overviewQuery.refetch()}>
                {t('dashboard.retry')}
              </VyosButton>
            ) : undefined
          }
        >
          {loadError ? `${t('vrf.errorLoad')} (${loadError})` : actionError}
        </AlertBanner>
      )}

      {overviewQuery.isPending ? (
        <VrfList
          loading
          vrfs={[]}
          sort={sort}
          mutatingName={null}
          isFiltered={false}
          filteredCount={0}
          totalCount={0}
          onSortColumn={handleSortColumn}
          onSortChange={setSort}
          onOpenRoutingTable={handleOpenRoutingTable}
          onSelectInterface={handleSelectInterface}
          onToggleVrf={() => {}}
          onDeleteVrf={() => {}}
        />
      ) : sortedVrfs.length === 0 ? (
        <EmptyState
          isFiltered={isFiltered}
          filteredMessage={t('vrf.emptyFiltered')}
          clearLabel={t('vrf.clearSearch')}
          onClear={() => setSearch('')}
          emptyTitle={t('vrf.emptyTitle')}
          emptyDescription={t('vrf.emptyDescription')}
          actionLabel={t('vrf.addVrf')}
          onAction={() => setAddVrfOpen(true)}
        />
      ) : (
        <VrfList
          vrfs={sortedVrfs}
          sort={sort}
          mutatingName={mutatingName}
          isFiltered={isFiltered}
          filteredCount={sortedVrfs.length}
          totalCount={vrfs.length}
          onSortColumn={handleSortColumn}
          onSortChange={setSort}
          onOpenRoutingTable={handleOpenRoutingTable}
          onSelectInterface={handleSelectInterface}
          onToggleVrf={(vrf) => toggleMutation.mutate(vrf)}
          onDeleteVrf={(vrf) => deleteMutation.mutate(vrf)}
        />
      )}

      <FloatingAddButton
        label={t('vrf.addVrf')}
        onClick={() => setAddVrfOpen(true)}
      />

      <AddVrfModal
        open={addVrfOpen}
        onOpenChange={setAddVrfOpen}
        existingVrfNames={vrfs.map((v) => v.name)}
        usedTableIds={vrfs.map((v) => v.tableId).filter((id) => id > 0)}
        routingTables={routingTables}
        interfaces={interfaces}
      />

      <VrfInterfaceDrawer
        interfaceName={selectedIf?.name ?? null}
        configType={selectedIf?.configType}
        vrfName={selectedIf?.vrfName}
        onClose={() => setSelectedIf(null)}
      />
    </div>
  );
}
