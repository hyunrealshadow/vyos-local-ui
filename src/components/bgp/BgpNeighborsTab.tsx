import { useMemo, useState } from 'react';
import {
  ChevronDown,
  Filter,
  Pencil,
  Plus,
  Power,
  PowerOff,
  RotateCw,
  Trash2,
} from 'lucide-react';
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
import { Skeleton } from '@unrealshadow/ui-kit/components/skeleton';
import type { BgpNeighborItem, BgpPeerState } from '@/api/types';
import {
  ActionTooltip,
  CloseCircleButton,
  ConfirmAction,
  EmptyState,
  ResponsiveTable,
  VyosButton,
  cycleSort,
  vyosDropdownContentClass,
  vyosSelectTriggerClass,
  type ResponsiveColumn,
  type ResponsiveSortState,
} from '@/components/vyos';
import { BGP_PEER_STATES, BgpStateBadge } from './BgpStateBadge';

interface BgpNeighborsTabProps {
  neighbors: BgpNeighborItem[];
  loading: boolean;
  stateFilter: StateFilter;
  onStateFilterChange: (next: StateFilter) => void;
  sort: ResponsiveSortState<NeighborSortField> | null;
  onSortChange: (next: ResponsiveSortState<NeighborSortField> | null) => void;
  mutatingAddress?: string | null;
  onAddNeighbor?: () => void;
  onEditNeighbor?: (neighbor: BgpNeighborItem) => void;
  onToggleNeighbor?: (neighbor: BgpNeighborItem) => void;
  onResetNeighbor?: (neighbor: BgpNeighborItem) => void;
  onDeleteNeighbor?: (neighbor: BgpNeighborItem) => void;
}

export type NeighborSortField =
  | 'address'
  | 'remoteAs'
  | 'msgRcvd'
  | 'msgSent'
  | 'inQ'
  | 'outQ'
  | 'uptime'
  | 'state';

type StateFilter = 'all' | BgpPeerState;

function sortNeighbors(
  items: BgpNeighborItem[],
  sort: ResponsiveSortState<NeighborSortField> | null,
): BgpNeighborItem[] {
  if (!sort) return items;
  const dir = sort.dir === 'asc' ? 1 : -1;
  return [...items].sort((a, b) => {
    switch (sort.field) {
      case 'address':
        return a.address.localeCompare(b.address, undefined, { numeric: true }) * dir;
      case 'remoteAs':
        return (a.remoteAs - b.remoteAs) * dir;
      case 'msgRcvd':
        return (a.msgRcvd - b.msgRcvd) * dir;
      case 'msgSent':
        return (a.msgSent - b.msgSent) * dir;
      case 'inQ':
        return (a.inQ - b.inQ) * dir;
      case 'outQ':
        return (a.outQ - b.outQ) * dir;
      case 'uptime':
        return (a.uptimeMsec - b.uptimeMsec) * dir;
      case 'state':
        return a.state.localeCompare(b.state) * dir;
    }
  });
}

export function BgpNeighborsTab({
  neighbors,
  loading,
  stateFilter,
  onStateFilterChange: setStateFilter,
  sort,
  onSortChange: setSort,
  mutatingAddress = null,
  onAddNeighbor,
  onEditNeighbor,
  onToggleNeighbor,
  onResetNeighbor,
  onDeleteNeighbor,
}: BgpNeighborsTabProps) {
  const { t } = useTranslation();
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [expandedSet, setExpandedSet] = useState<Set<string>>(() => new Set());

  const mobileSort: 'addressAsc' | 'addressDesc' | 'state' =
    sort?.field === 'address' && sort.dir === 'desc'
      ? 'addressDesc'
      : sort?.field === 'state' && sort.dir === 'asc'
        ? 'state'
        : 'addressAsc';

  const setMobileSort = (next: 'addressAsc' | 'addressDesc' | 'state') => {
    if (next === 'addressDesc') setSort({ field: 'address', dir: 'desc' });
    else if (next === 'state') setSort({ field: 'state', dir: 'asc' });
    else setSort({ field: 'address', dir: 'asc' });
  };

  const filtered = useMemo(() => {
    if (stateFilter === 'all') return neighbors;
    return neighbors.filter((n) => n.state === stateFilter);
  }, [neighbors, stateFilter]);

  const sortedDesktop = useMemo(() => sortNeighbors(filtered, sort), [filtered, sort]);

  const sortedMobile = useMemo(() => {
    if (mobileSort === 'addressDesc') {
      return sortNeighbors(filtered, { field: 'address', dir: 'desc' });
    }
    if (mobileSort === 'state') {
      return sortNeighbors(filtered, { field: 'state', dir: 'asc' });
    }
    return sortNeighbors(filtered, { field: 'address', dir: 'asc' });
  }, [filtered, mobileSort]);

  const toggleExpand = (addr: string) => {
    setExpandedSet((prev) => {
      const next = new Set(prev);
      if (next.has(addr)) next.delete(addr);
      else next.add(addr);
      return next;
    });
  };

  const columns = useMemo<Array<ResponsiveColumn<BgpNeighborItem, NeighborSortField>>>(
    () => [
      {
        id: 'address',
        header: t('bgp.neighbors.columns.address'),
        sortField: 'address',
        cell: (n) => (
          <span className="font-sans text-[14px] font-medium tracking-[-0.04em] text-[#303237] tabular-nums dark:text-[#F3F5F8]">
            {n.address}
          </span>
        ),
      },
      {
        id: 'as',
        header: t('bgp.neighbors.columns.as'),
        sortField: 'remoteAs',
        cell: (n) => (
          <span className="font-sans text-[14px] font-medium tracking-[-0.04em] text-[#303237] tabular-nums dark:text-[#F3F5F8]">
            {n.remoteAs}
          </span>
        ),
      },
      {
        id: 'received',
        header: t('bgp.neighbors.columns.received'),
        sortField: 'msgRcvd',
        cell: (n) => <span className="tabular-nums">{n.msgRcvd}</span>,
      },
      {
        id: 'sent',
        header: t('bgp.neighbors.columns.sent'),
        sortField: 'msgSent',
        cell: (n) => <span className="tabular-nums">{n.msgSent}</span>,
      },
      {
        id: 'in',
        header: t('bgp.neighbors.columns.in'),
        sortField: 'inQ',
        cell: (n) => <span className="tabular-nums">{n.inQ}</span>,
      },
      {
        id: 'out',
        header: t('bgp.neighbors.columns.out'),
        sortField: 'outQ',
        cell: (n) => <span className="tabular-nums">{n.outQ}</span>,
      },
      {
        id: 'uptime',
        header: t('bgp.neighbors.columns.uptime'),
        sortField: 'uptime',
        cell: (n) => <span className="tabular-nums">{n.uptime}</span>,
      },
      {
        id: 'state',
        header: t('bgp.neighbors.columns.state'),
        sortField: 'state',
        cell: (n) => <BgpStateBadge state={n.state} />,
      },
    ],
    [t],
  );

  const selectedStateLabel =
    stateFilter === 'all' ? t('bgp.states.all') : t(`bgp.states.${stateFilter}`);

  return (
    <div className="flex flex-col gap-5">
      {/* Desktop / Tablet filter + Add Neighbor */}
      <div className="hidden md:flex md:items-center md:justify-between md:gap-3">
        <Select
          disabled={loading}
          value={stateFilter}
          onValueChange={(v) => {
            if (v) setStateFilter(v as StateFilter);
          }}
        >
          <SelectTrigger
            aria-label={t('bgp.neighbors.stateFilter')}
            className={vyosSelectTriggerClass('w-[196px]', 'md')}
          >
            <SelectValue>
              <span className="truncate">
                <span className="text-[#676D7C] dark:text-[#A3AEB3]">
                  {t('bgp.neighbors.stateFilter')}{' '}
                </span>
                <span className="text-[#202027] dark:text-white">{selectedStateLabel}</span>
              </span>
            </SelectValue>
          </SelectTrigger>
          <SelectContent className={vyosDropdownContentClass('min-w-[196px]')}>
            <SelectItem value="all">{t('bgp.states.all')}</SelectItem>
            {BGP_PEER_STATES.map((st) => (
              <SelectItem key={st} value={st}>
                <BgpStateBadge state={st} tone="neutral" />
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {onAddNeighbor && (
          <VyosButton
            variant="primary"
            size="sm"
            disabled={loading}
            onClick={onAddNeighbor}
          >
            <Plus className="size-4" />
            {t('bgp.actions.addNeighbor')}
          </VyosButton>
        )}
      </div>

      {/* Mobile toolbar */}
      <div className="flex items-center justify-between gap-3 md:hidden">
        <Select
          disabled={loading}
          value={mobileSort}
          onValueChange={(v) => {
            if (v) setMobileSort(v as typeof mobileSort);
          }}
        >
          <SelectTrigger
            aria-label={t('bgp.sortLabel')}
            className={vyosSelectTriggerClass('flex-1', 'sm')}
          >
            <SelectValue>
              <span className="truncate">
                <span className="text-[#A3AEB3]">{t('bgp.sortLabel')} </span>
                <span className="text-[#202027] dark:text-white">
                  {t(`bgp.neighbors.sort.${mobileSort}`)}
                </span>
              </span>
            </SelectValue>
          </SelectTrigger>
          <SelectContent className={vyosDropdownContentClass('min-w-(--anchor-width)')}>
            <SelectItem value="addressAsc">{t('bgp.neighbors.sort.addressAsc')}</SelectItem>
            <SelectItem value="addressDesc">{t('bgp.neighbors.sort.addressDesc')}</SelectItem>
            <SelectItem value="state">{t('bgp.neighbors.sort.state')}</SelectItem>
          </SelectContent>
        </Select>

        <button
          type="button"
          disabled={loading}
          aria-label={t('bgp.neighbors.filterAria')}
          onClick={() => setFilterSheetOpen(true)}
          className={`flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-[4px] border bg-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#303237] ${
            stateFilter !== 'all'
              ? 'border-[#FF9101] text-[#FF9101]'
              : 'border-[#D5E0E7] text-[#303237] dark:border-[#676D7C]/50 dark:text-white'
          }`}
        >
          <Filter className="size-4" />
        </button>
      </div>

      {/* Empty state */}
      {!loading && filtered.length === 0 ? (
        <EmptyState
          isFiltered={stateFilter !== 'all'}
          filteredMessage={t('bgp.neighbors.emptyFiltered')}
          clearLabel={t('logs.clearFilters')}
          onClear={() => setStateFilter('all')}
          emptyTitle={t('bgp.neighbors.emptyTitle')}
          emptyDescription={t('bgp.neighbors.emptyDescription')}
          actionLabel={onAddNeighbor ? t('bgp.actions.addNeighbor') : undefined}
          onAction={onAddNeighbor}
        />
      ) : (
        <>
          {/* Desktop / Tablet table */}
          <div className="hidden md:block">
            <ResponsiveTable
              data={sortedDesktop}
              columns={columns}
              getRowKey={(n) => n.address}
              loading={loading}
              sort={sort}
              onSortColumn={(field) => setSort(cycleSort(sort, field))}
              minTableWidthClass="min-w-[760px]"
              actionsColumnClassName="w-[128px]"
              actions={
                onEditNeighbor || onResetNeighbor || onToggleNeighbor || onDeleteNeighbor
                  ? (n) => {
                      const busy = mutatingAddress === n.address;
                      return (
                        <>
                          {onEditNeighbor && (
                            <ActionTooltip content={t('bgp.actions.edit')} side="top">
                              <button
                                type="button"
                                disabled={busy}
                                aria-label={t('bgp.actions.edit')}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onEditNeighbor(n);
                                }}
                                className="flex size-6 cursor-pointer items-center justify-center rounded-[4px] text-[#A3AEB3] transition-colors hover:bg-[#F3F5F8] hover:text-[#FF9101] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] disabled:cursor-not-allowed disabled:opacity-50 dark:text-[#676D7C] dark:hover:bg-[#303237] dark:hover:text-[#FF9101]"
                              >
                                <Pencil className="size-3.5" />
                              </button>
                            </ActionTooltip>
                          )}

                          {onResetNeighbor && !n.adminDisabled && (
                            <ConfirmAction
                              message={t('bgp.actions.resetConfirm', {
                                address: n.address,
                              })}
                              confirmLabel={t('bgp.actions.reset')}
                              cancelLabel={t('bgp.config.cancel')}
                              confirmTone="primary"
                              ariaLabel={t('bgp.actions.reset')}
                              tooltip={t('bgp.actions.reset')}
                              disabled={busy}
                              onConfirm={() => onResetNeighbor(n)}
                            >
                              <RotateCw className="size-3.5" />
                            </ConfirmAction>
                          )}

                          {onToggleNeighbor && (
                            <ConfirmAction
                              message={t(
                                n.adminDisabled
                                  ? 'bgp.actions.enableConfirm'
                                  : 'bgp.actions.disableConfirm',
                                { address: n.address },
                              )}
                              confirmLabel={t(
                                n.adminDisabled
                                  ? 'bgp.actions.enable'
                                  : 'bgp.actions.disable',
                              )}
                              cancelLabel={t('bgp.config.cancel')}
                              confirmTone={n.adminDisabled ? 'success' : 'danger'}
                              ariaLabel={t(
                                n.adminDisabled
                                  ? 'bgp.actions.enable'
                                  : 'bgp.actions.disable',
                              )}
                              tooltip={t(
                                n.adminDisabled
                                  ? 'bgp.actions.enable'
                                  : 'bgp.actions.disable',
                              )}
                              disabled={busy}
                              onConfirm={() => onToggleNeighbor(n)}
                            >
                              {n.adminDisabled ? (
                                <Power className="size-3.5" />
                              ) : (
                                <PowerOff className="size-3.5" />
                              )}
                            </ConfirmAction>
                          )}

                          {onDeleteNeighbor && (
                            <ConfirmAction
                              message={t('bgp.actions.deleteConfirm', {
                                address: n.address,
                              })}
                              confirmLabel={t('bgp.actions.delete')}
                              cancelLabel={t('bgp.config.cancel')}
                              confirmTone="danger"
                              ariaLabel={t('bgp.actions.delete')}
                              tooltip={t('bgp.actions.delete')}
                              disabled={busy}
                              onConfirm={() => onDeleteNeighbor(n)}
                            >
                              <Trash2 className="size-3.5" />
                            </ConfirmAction>
                          )}
                        </>
                      );
                    }
                  : undefined
              }
            />
          </div>

          {/* Mobile accordion cards */}
          <div className="flex flex-col gap-3 md:hidden">
            {loading
              ? [0, 1, 2].map((idx) => (
                  <div
                    key={idx}
                    className="flex flex-col gap-2 rounded-[6px] bg-[#F3F5F8] p-4 dark:bg-[#303237]"
                  >
                    <Skeleton className="h-4 w-[140px] rounded-[3px]" />
                    <Skeleton className="h-4 w-[90px] rounded-[3px]" />
                    <Skeleton className="h-4 w-[110px] rounded-[3px]" />
                  </div>
                ))
              : sortedMobile.map((n) => {
                  const expanded = expandedSet.has(n.address);
                  return (
                    <div
                      key={n.address}
                      className="rounded-[6px] bg-[#F3F5F8] px-4 py-3.5 dark:bg-[#303237]"
                    >
                      <button
                        type="button"
                        onClick={() => toggleExpand(n.address)}
                        aria-expanded={expanded}
                        className="flex w-full cursor-pointer items-start justify-between gap-3 text-left"
                      >
                        <div className="flex min-w-0 flex-1 flex-col gap-2 font-sans text-[14px]">
                          <div className="grid grid-cols-[72px_1fr] gap-2">
                            <span className="text-[#A3AEB3] dark:text-[#676D7C]">
                              {t('bgp.neighbors.columns.address')}
                            </span>
                            <span className="font-semibold text-[#202027] tabular-nums dark:text-white">
                              {n.address}
                            </span>
                          </div>
                          <div className="grid grid-cols-[72px_1fr] gap-2">
                            <span className="text-[#A3AEB3] dark:text-[#676D7C]">
                              {t('bgp.neighbors.columns.as')}:
                            </span>
                            <span className="font-semibold text-[#202027] tabular-nums dark:text-white">
                              {n.remoteAs}
                            </span>
                          </div>
                          {expanded && (
                            <>
                              <div className="grid grid-cols-2 gap-3">
                                <div className="flex items-center gap-2">
                                  <span className="text-[#A3AEB3] dark:text-[#676D7C]">
                                    {t('bgp.neighbors.columns.received')}:
                                  </span>
                                  <span className="font-medium text-[#202027] tabular-nums dark:text-white">
                                    {n.msgRcvd}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className="text-[#A3AEB3] dark:text-[#676D7C]">
                                    {t('bgp.neighbors.columns.sent')}:
                                  </span>
                                  <span className="font-medium text-[#202027] tabular-nums dark:text-white">
                                    {n.msgSent}
                                  </span>
                                </div>
                              </div>
                              <div className="grid grid-cols-2 gap-3">
                                <div className="flex items-center gap-2">
                                  <span className="text-[#A3AEB3] dark:text-[#676D7C]">
                                    {t('bgp.neighbors.columns.in')}:
                                  </span>
                                  <span className="font-medium text-[#202027] tabular-nums dark:text-white">
                                    {n.inQ}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className="text-[#A3AEB3] dark:text-[#676D7C]">
                                    {t('bgp.neighbors.columns.out')}:
                                  </span>
                                  <span className="font-medium text-[#202027] tabular-nums dark:text-white">
                                    {n.outQ}
                                  </span>
                                </div>
                              </div>
                              <div className="grid grid-cols-[72px_1fr] gap-2">
                                <span className="text-[#A3AEB3] dark:text-[#676D7C]">
                                  {t('bgp.neighbors.columns.uptime')}:
                                </span>
                                <span className="font-medium text-[#202027] tabular-nums dark:text-white">
                                  {n.uptime}
                                </span>
                              </div>
                            </>
                          )}
                          <div className="grid grid-cols-[72px_1fr] items-center gap-2">
                            <span className="text-[#A3AEB3] dark:text-[#676D7C]">
                              {t('bgp.neighbors.columns.state')}:
                            </span>
                            <BgpStateBadge state={n.state} />
                          </div>
                        </div>

                        <ChevronDown
                          aria-hidden="true"
                          className={`mt-0.5 size-4 shrink-0 text-[#FF9101] transition-transform ${
                            expanded ? 'rotate-180' : ''
                          }`}
                        />
                      </button>

                      {expanded &&
                        (onEditNeighbor ||
                          onResetNeighbor ||
                          onToggleNeighbor ||
                          onDeleteNeighbor) && (
                          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#D5E0E7] pt-3 dark:border-[#454852]">
                            {onEditNeighbor && (
                              <VyosButton
                                variant="outline"
                                size="sm"
                                disabled={mutatingAddress === n.address}
                                onClick={() => onEditNeighbor(n)}
                              >
                                <Pencil className="size-3.5" />
                                {t('bgp.actions.edit')}
                              </VyosButton>
                            )}
                            {onResetNeighbor && !n.adminDisabled && (
                              <ConfirmAction
                                message={t('bgp.actions.resetConfirm', {
                                  address: n.address,
                                })}
                                confirmLabel={t('bgp.actions.reset')}
                                cancelLabel={t('bgp.config.cancel')}
                                confirmTone="primary"
                                ariaLabel={t('bgp.actions.reset')}
                                hideTooltip
                                disabled={mutatingAddress === n.address}
                                onConfirm={() => onResetNeighbor(n)}
                                triggerClassName="inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-[4px] px-2.5 font-sans text-[14px] font-medium leading-[20px] tracking-[-0.02em] text-[#676D7C] transition-colors hover:bg-[#E7ECF1] hover:text-[#202027] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] disabled:cursor-not-allowed disabled:opacity-40 dark:text-[#A3AEB3] dark:hover:bg-[#3C3F47] dark:hover:text-white"
                              >
                                <RotateCw className="size-3.5" />
                                {t('bgp.actions.reset')}
                              </ConfirmAction>
                            )}
                            {onToggleNeighbor && (
                              <ConfirmAction
                                message={t(
                                  n.adminDisabled
                                    ? 'bgp.actions.enableConfirm'
                                    : 'bgp.actions.disableConfirm',
                                  { address: n.address },
                                )}
                                confirmLabel={t(
                                  n.adminDisabled
                                    ? 'bgp.actions.enable'
                                    : 'bgp.actions.disable',
                                )}
                                cancelLabel={t('bgp.config.cancel')}
                                confirmTone={n.adminDisabled ? 'success' : 'danger'}
                                ariaLabel={t(
                                  n.adminDisabled
                                    ? 'bgp.actions.enable'
                                    : 'bgp.actions.disable',
                                )}
                                hideTooltip
                                disabled={mutatingAddress === n.address}
                                onConfirm={() => onToggleNeighbor(n)}
                                triggerClassName={
                                  n.adminDisabled
                                    ? 'inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-[4px] px-2.5 font-sans text-[14px] font-medium leading-[20px] tracking-[-0.02em] text-[#676D7C] transition-colors hover:bg-[#47D682]/15 hover:text-[#1F8A4C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] disabled:cursor-not-allowed disabled:opacity-40 dark:text-[#A3AEB3] dark:hover:bg-[#47D682]/20 dark:hover:text-[#47D682]'
                                    : 'inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-[4px] px-2.5 font-sans text-[14px] font-medium leading-[20px] tracking-[-0.02em] text-[#676D7C] transition-colors hover:bg-[#F65555]/10 hover:text-[#F65555] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] disabled:cursor-not-allowed disabled:opacity-40 dark:text-[#A3AEB3] dark:hover:bg-[#F65555]/15 dark:hover:text-[#FF7070]'
                                }
                              >
                                {n.adminDisabled ? (
                                  <Power className="size-3.5" />
                                ) : (
                                  <PowerOff className="size-3.5" />
                                )}
                                {t(
                                  n.adminDisabled
                                    ? 'bgp.actions.enable'
                                    : 'bgp.actions.disable',
                                )}
                              </ConfirmAction>
                            )}
                            {onDeleteNeighbor && (
                              <ConfirmAction
                                message={t('bgp.actions.deleteConfirm', {
                                  address: n.address,
                                })}
                                confirmLabel={t('bgp.actions.delete')}
                                cancelLabel={t('bgp.config.cancel')}
                                confirmTone="danger"
                                ariaLabel={t('bgp.actions.delete')}
                                hideTooltip
                                disabled={mutatingAddress === n.address}
                                onConfirm={() => onDeleteNeighbor(n)}
                                triggerClassName="inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-[4px] px-2.5 font-sans text-[14px] font-medium leading-[20px] tracking-[-0.02em] text-[#676D7C] transition-colors hover:bg-[#F65555]/10 hover:text-[#F65555] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] disabled:cursor-not-allowed disabled:opacity-40 dark:text-[#A3AEB3] dark:hover:bg-[#F65555]/15 dark:hover:text-[#FF7070]"
                              >
                                <Trash2 className="size-3.5" />
                                {t('bgp.actions.delete')}
                              </ConfirmAction>
                            )}
                          </div>
                        )}
                    </div>
                  );
                })}
          </div>
        </>
      )}

      {/* Mobile State Filter Sheet */}
      <Sheet open={filterSheetOpen} onOpenChange={setFilterSheetOpen}>
        <SheetContent
          side="bottom"
          showCloseButton={false}
          className="gap-0 rounded-t-[12px] border-t border-[#D5E0E7] bg-white p-0 dark:border-[#454852] dark:bg-[#262830]"
        >
          <SheetHeader className="flex-row items-center justify-between border-b border-[#EAEBED] px-5 py-3.5 dark:border-[#454852]">
            <SheetTitle className="font-heading text-[16px] font-semibold tracking-[-0.03em] text-[#202027] dark:text-white">
              {t('bgp.neighbors.stateFilter')}
            </SheetTitle>
            <CloseCircleButton
              size="sm"
              onClick={() => setFilterSheetOpen(false)}
              ariaLabel={t('common.close')}
            />
          </SheetHeader>
          <div className="flex flex-col gap-1 p-3">
            <button
              type="button"
              onClick={() => {
                setStateFilter('all');
                setFilterSheetOpen(false);
              }}
              className={`flex cursor-pointer items-center rounded-[4px] px-3 py-2.5 text-left font-sans text-[14px] font-medium transition-colors ${
                stateFilter === 'all'
                  ? 'bg-[#F3F5F8] font-semibold text-[#202027] dark:bg-[#F3F5F8]/10 dark:text-white'
                  : 'text-[#303237] hover:bg-[#F3F5F8] dark:text-white dark:hover:bg-[#F3F5F8]/10'
              }`}
            >
              {t('bgp.states.all')}
            </button>
            {BGP_PEER_STATES.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setStateFilter(st);
                  setFilterSheetOpen(false);
                }}
                className={`flex cursor-pointer items-center rounded-[4px] px-3 py-2.5 text-left transition-colors ${
                  stateFilter === st
                    ? 'bg-[#F3F5F8] font-semibold text-[#202027] dark:bg-[#F3F5F8]/10 dark:text-white'
                    : 'hover:bg-[#F3F5F8] dark:hover:bg-[#F3F5F8]/10'
                }`}
              >
                <BgpStateBadge state={st} tone="neutral" />
              </button>
            ))}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
