import { useMemo } from 'react';
import { Power, PowerOff, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { VrfItem } from '@/api/types';
import { InterfaceIcon } from '@/components/common/InterfaceIcon';
import { VrfIcon } from '@/components/common/VrfIcon';
import {
  ConfirmAction,
  ResponsiveTable,
  type ResponsiveColumn,
} from '@/components/vyos';
import {
  VRF_SORT_OPTIONS,
  formatVrfTableLabel,
  type VrfSortField,
  type VrfSortState,
} from './utils';

interface VrfListProps {
  vrfs: VrfItem[];
  sort: VrfSortState | null;
  mutatingName: string | null;
  isFiltered: boolean;
  filteredCount: number;
  totalCount: number;
  onSortColumn: (field: VrfSortField) => void;
  onSortChange: (sort: VrfSortState | null) => void;
  onOpenRoutingTable: (vrf: VrfItem) => void;
  onSelectInterface: (ifName: string, vrfName: string) => void;
  onToggleVrf: (vrf: VrfItem) => void;
  onDeleteVrf: (vrf: VrfItem) => void;
}

export function VrfList({
  vrfs,
  sort,
  mutatingName,
  isFiltered,
  filteredCount,
  totalCount,
  onSortColumn,
  onSortChange,
  onOpenRoutingTable,
  onSelectInterface,
  onToggleVrf,
  onDeleteVrf,
}: VrfListProps) {
  const { t } = useTranslation();

  const sortOptions = useMemo(
    () =>
      VRF_SORT_OPTIONS.map((opt) => ({
        field: opt.field,
        dir: opt.dir,
        label: t(opt.labelKey),
      })),
    [t],
  );

  const columns = useMemo<Array<ResponsiveColumn<VrfItem, VrfSortField>>>(
    () => [
      {
        id: 'name',
        header: t('vrf.columns.name'),
        sortField: 'name',
        headerClassName: 'w-[28%]',
        cellClassName: 'w-[28%]',
        cell: (vrf) => {
          const isActive = !vrf.disabled && vrf.operState !== 'down';
          return (
            <div className="flex items-center gap-3">
              <VrfIcon className="size-5 shrink-0 text-[#676D7C] dark:text-[#A3AEB3]" />
              <div className="flex min-w-0 items-center gap-2">
                <span
                  aria-hidden="true"
                  className={`size-2 shrink-0 rounded-full ${
                    isActive ? 'bg-[#47D682]' : 'bg-[#A3AEB3] dark:bg-[#676D7C]'
                  }`}
                />
                <span className="sr-only">
                  {isActive ? t('vrf.status.active') : t('vrf.status.disabled')}
                </span>
                <span className="truncate font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em] text-[#303237] dark:text-[#F3F5F8]">
                  {vrf.name}
                </span>
              </div>
            </div>
          );
        },
        mobileCell: (vrf) => (
          <span className="truncate font-sans text-[14px] font-medium tracking-[-0.04em] text-[#303237] dark:text-white">
            {vrf.name}
          </span>
        ),
      },
      {
        id: 'table',
        header: t('vrf.columns.table'),
        sortField: 'table',
        headerClassName: 'w-[24%]',
        cellClassName: 'w-[24%]',
        cell: (vrf) => (
          <button
            type="button"
            onClick={() => onOpenRoutingTable(vrf)}
            className="cursor-pointer truncate rounded-[2px] font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em] text-[#FD5523] transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] dark:text-[#FF9101]"
          >
            {formatVrfTableLabel(vrf, t('vrf.defaultTablePrefix'))}
          </button>
        ),
      },
      {
        id: 'interfaces',
        header: t('vrf.columns.interfaces'),
        sortField: 'interfaces',
        headerClassName: 'w-[40%]',
        cellClassName: 'w-[40%]',
        mobileAlign: 'start',
        cell: (vrf) =>
          vrf.interfaces.length === 0 ? (
            <span className="font-sans text-[14px] font-medium text-[#A3AEB3] dark:text-[#676D7C]">
              —
            </span>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5">
              {vrf.interfaces.map((ifName) => (
                <button
                  key={ifName}
                  type="button"
                  onClick={() => onSelectInterface(ifName, vrf.name)}
                  className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-[4px] border border-[#D5E0E7] bg-white px-2 font-sans text-[12px] font-medium leading-none tracking-[-0.02em] text-[#303237] transition-colors hover:border-[#FF9101] hover:text-[#FF9101] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] dark:border-[#454852] dark:bg-[#202027] dark:text-white dark:hover:border-[#FF9101] dark:hover:text-[#FF9101]"
                >
                  <InterfaceIcon className="size-4 shrink-0 text-[#2F80ED]" />
                  <span>{ifName}</span>
                </button>
              ))}
            </div>
          ),
        mobileCell: (vrf) =>
          vrf.interfaces.length === 0 ? (
            <span className="font-sans text-[14px] font-medium leading-6 text-[#A3AEB3]">
              —
            </span>
          ) : (
            <div className="flex flex-wrap justify-end gap-1.5">
              {vrf.interfaces.map((ifName) => (
                <button
                  key={ifName}
                  type="button"
                  onClick={() => onSelectInterface(ifName, vrf.name)}
                  className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-[4px] border border-[#D5E0E7] bg-white px-2 font-sans text-[12px] font-medium leading-none tracking-[-0.02em] text-[#303237] hover:border-[#FF9101] hover:text-[#FF9101] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] dark:border-[#454852] dark:bg-[#202027] dark:text-white dark:hover:border-[#FF9101]"
                >
                  <InterfaceIcon className="size-4 shrink-0 text-[#2F80ED]" />
                  <span>{ifName}</span>
                </button>
              ))}
            </div>
          ),
      },
    ],
    [t, onOpenRoutingTable, onSelectInterface],
  );

  const mobileResults = isFiltered ? (
    <p className="min-w-0 truncate font-sans text-[14px] font-medium leading-[16px] tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
      {t('vrf.resultsPrefix')}{' '}
      <span className="font-semibold text-[#202027] dark:text-white">{filteredCount}</span>{' '}
      {t('vrf.resultsOf')}{' '}
      <span className="font-semibold text-[#202027] dark:text-white">{totalCount}</span>{' '}
      {t('vrf.resultsSuffix')}
    </p>
  ) : undefined;

  return (
    <ResponsiveTable
      data={vrfs}
      columns={columns}
      getRowKey={(vrf) => vrf.name}
      sort={sort}
      onSortColumn={onSortColumn}
      sortOptions={sortOptions}
      onSortChange={onSortChange}
      sortingLabel={t('vrf.sortingLabel')}
      defaultSortLabel={t('common.sortDefault')}
      mobileResults={mobileResults}
      actionsColumnClassName="w-[76px]"
      mobileCardHeader={(vrf) => {
        const isActive = !vrf.disabled && vrf.operState !== 'down';
        return (
          <>
            <VrfIcon className="size-5 text-[#676D7C] dark:text-[#A3AEB3]" />
            <span
              aria-hidden="true"
              className={`size-2 rounded-full ${
                isActive ? 'bg-[#47D682]' : 'bg-[#A3AEB3] dark:bg-[#676D7C]'
              }`}
            />
            <span className="sr-only">
              {isActive ? t('vrf.status.active') : t('vrf.status.disabled')}
            </span>
          </>
        );
      }}
      actions={(vrf) => {
        const busy = mutatingName === vrf.name;
        const toggleLabel = t(vrf.disabled ? 'vrf.actions.turnOn' : 'vrf.actions.turnOff');
        const toggleAriaLabel = t(
          vrf.disabled ? 'vrf.actions.turnOnNamed' : 'vrf.actions.turnOffNamed',
          { name: vrf.name },
        );
        return (
          <>
            <ConfirmAction
              message={t(
                vrf.disabled ? 'vrf.confirm.turnOnMessage' : 'vrf.confirm.turnOffMessage',
                { name: vrf.name },
              )}
              confirmLabel={toggleLabel}
              cancelLabel={t('vrf.actions.cancel')}
              confirmTone={vrf.disabled ? 'success' : 'danger'}
              ariaLabel={toggleAriaLabel}
              tooltip={toggleLabel}
              disabled={busy}
              onConfirm={() => onToggleVrf(vrf)}
            >
              {vrf.disabled ? (
                <Power className="size-4" />
              ) : (
                <PowerOff className="size-4" />
              )}
            </ConfirmAction>

            <ConfirmAction
              message={t('vrf.confirm.deleteMessage', { name: vrf.name })}
              confirmLabel={t('vrf.actions.delete')}
              cancelLabel={t('vrf.actions.cancel')}
              confirmTone="danger"
              ariaLabel={t('vrf.actions.deleteNamed', { name: vrf.name })}
              tooltip={t('vrf.actions.delete')}
              disabled={busy}
              onConfirm={() => onDeleteVrf(vrf)}
            >
              <Trash2 className="size-4" />
            </ConfirmAction>
          </>
        );
      }}
    />
  );
}
