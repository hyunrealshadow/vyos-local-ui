import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { AlertCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@unrealshadow/ui-kit/components/button';
import { Skeleton } from '@unrealshadow/ui-kit/components/skeleton';
import { AuthExpiredError, vyosApi } from '@/api/client';
import { vrfOverviewQueryOptions } from '@/api/queries';
import type { VrfItem } from '@/api/types';
import {
  EmptyState,
  FloatingAddButton,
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

export function VrfPage() {
  const { t } = useTranslation();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<VrfSortState | null>(null);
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
    mutationFn: (vrf: VrfItem) => vyosApi.setVrfDisabled(vrf.name, !vrf.disabled),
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
      return vyosApi.deleteVrf(vrf.name, boundIfs);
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
    setSort((prev) => cycleSort(prev, field));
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
        showAddButton={vrfs.length > 0}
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
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[6px] border border-[#EB5757]/25 bg-[#EB5757]/10 px-4 py-3"
        >
          <div className="flex items-center gap-2 text-[#EB5757]">
            <AlertCircle className="size-4 shrink-0" />
            <span className="font-sans text-[14px] font-medium">
              {loadError ? `${t('vrf.errorLoad')} (${loadError})` : actionError}
            </span>
          </div>
          {loadError && (
            <Button
              type="button"
              onClick={() => void overviewQuery.refetch()}
              className="h-8 rounded-[4px] bg-[#FF9101] px-3 text-[13px] text-white hover:bg-[#E68200]"
            >
              {t('dashboard.retry')}
            </Button>
          )}
        </div>
      )}

      {overviewQuery.isPending ? (
        <div className="flex flex-col gap-2">
          <Skeleton className="h-10 w-full rounded-[4px]" />
          <Skeleton className="h-10 w-full rounded-[4px]" />
          <Skeleton className="h-10 w-full rounded-[4px]" />
        </div>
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
