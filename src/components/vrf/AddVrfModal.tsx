import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { ChevronDown, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AuthExpiredError, WriteApiUnavailableError } from '@/api/errors';
import { createVrf } from '@/api/modules/vrf';
import type { CreateVrfInput, RoutingTableInfo, VrfInterfaceSummary } from '@/api/types';
import { InfoIcon } from '@/components/common/InfoIcon';
import { InterfaceTypeIcon } from '@/components/common/InterfaceTypeIcon';
import {
  ActionTooltip,
  AlertBanner,
  FormField,
  ResponsiveModal,
  VyosInput,
  showSuccessToast,
  vyosDropdownContentClass,
  vyosFieldShellClass,
} from '@/components/vyos';
import { useAuth } from '@/context/AuthContext';
import { useIsMobile } from '@/hooks/useMediaQuery';
import {
  VRF_RESERVED_TABLE_IDS,
  validateVrfName,
  validateVrfTableId,
  type VrfNameError,
} from './utils';

interface AddVrfModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  existingVrfNames: string[];
  usedTableIds: number[];
  routingTables: RoutingTableInfo[];
  interfaces: VrfInterfaceSummary[];
}

export function AddVrfModal({
  open,
  onOpenChange,
  existingVrfNames,
  usedTableIds,
  routingTables,
  interfaces,
}: AddVrfModalProps) {
  const { t } = useTranslation();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isMobile = useIsMobile();

  const [name, setName] = useState('');
  const [tableInput, setTableInput] = useState('');
  const [tableDropdownOpen, setTableDropdownOpen] = useState(false);
  const [selectedIfs, setSelectedIfs] = useState<string[]>([]);
  const [ifSearch, setIfSearch] = useState('');
  const [ifDropdownOpen, setIfDropdownOpen] = useState(false);
  const [touched, setTouched] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [cliFallback, setCliFallback] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setName('');
      setTableInput('');
      setTableDropdownOpen(false);
      setSelectedIfs([]);
      setIfSearch('');
      setIfDropdownOpen(false);
      setTouched(false);
      setSubmitError(null);
      setCliFallback(null);
    }
  }, [open]);

  const selectableInterfaces = useMemo(
    () => interfaces.filter((iface) => iface.name !== 'lo' && Boolean(iface.configType)),
    [interfaces],
  );

  const filteredInterfaces = useMemo(() => {
    const q = ifSearch.trim().toLowerCase();
    return selectableInterfaces.filter(
      (iface) =>
        !selectedIfs.includes(iface.name) &&
        (!q || iface.name.toLowerCase().includes(q)),
    );
  }, [selectableInterfaces, selectedIfs, ifSearch]);

  const occupiedTableIds = useMemo(() => {
    const ids = new Set<number>(usedTableIds);
    for (const tbl of routingTables) {
      if (!tbl.isDefault && tbl.id > 0) ids.add(tbl.id);
    }
    return Array.from(ids);
  }, [usedTableIds, routingTables]);

  const vrfTableOptions = useMemo(() => {
    const occupiedSet = new Set<number>(occupiedTableIds);
    const suggested: RoutingTableInfo[] = [];
    for (let candidate = 100; candidate <= 65535 && suggested.length < 4; candidate++) {
      if (!occupiedSet.has(candidate) && !VRF_RESERVED_TABLE_IDS.has(candidate)) {
        suggested.push({ id: candidate, name: t('vrf.defaultTablePrefix') });
      }
    }
    const trimmed = tableInput.trim().toLowerCase();
    const isFormattedExact = /(?:\s|\()\d+\)?\s*$/.test(trimmed);
    if (!trimmed || isFormattedExact) return suggested;
    return suggested.filter(
      (tbl) =>
        tbl.name.toLowerCase().includes(trimmed) ||
        String(tbl.id).includes(trimmed),
    );
  }, [occupiedTableIds, tableInput, t]);

  const parsedTableId = useMemo(() => {
    const trimmed = tableInput.trim();
    if (!trimmed) return NaN;
    if (/^\d+$/.test(trimmed)) return Number(trimmed);
    const parenMatch = trimmed.match(/\((\d+)\)\s*$/);
    if (parenMatch) return Number(parenMatch[1]);
    const trailingMatch = trimmed.match(/\s(\d+)\s*$/);
    return trailingMatch ? Number(trailingMatch[1]) : NaN;
  }, [tableInput]);

  const nameErrorCode = validateVrfName(
    name,
    existingVrfNames,
    interfaces.map((i) => i.name),
  );

  const mapNameError = (code: VrfNameError): string | null => {
    if (!code) return null;
    switch (code) {
      case 'empty':
        return t('vrf.addModal.errors.emptyName');
      case 'spaces':
        return t('vrf.addModal.errors.spacesInName');
      case 'format':
        return t('vrf.addModal.errors.invalidFormat');
      case 'reserved':
        return t('vrf.addModal.errors.reservedName');
      case 'exists':
        return t('vrf.addModal.errors.nameExists');
      case 'interfaceConflict':
        return t('vrf.addModal.errors.interfaceConflict');
    }
  };

  const nameError =
    touched || (name.length > 0 && nameErrorCode !== 'empty')
      ? mapNameError(nameErrorCode)
      : null;

  const tableErrorCode = validateVrfTableId(parsedTableId, occupiedTableIds);
  const tableError =
    touched || tableInput.trim().length > 0
      ? tableErrorCode === 'invalid'
        ? t('vrf.addModal.errors.invalidTable')
        : tableErrorCode === 'reserved'
          ? t('vrf.addModal.errors.tableReserved')
          : tableErrorCode === 'used'
            ? t('vrf.addModal.errors.tableUsed')
            : null
      : null;

  const isFormReady = nameErrorCode === null && tableErrorCode === null;

  const mutation = useMutation({
    mutationFn: (input: CreateVrfInput) => createVrf(input),
    onSuccess: (_data, input) => {
      showSuccessToast(
        t('vrf.addModal.successTitle'),
        t('vrf.addModal.successDesc', { name: input.name, table: input.tableId }),
      );
      void queryClient.invalidateQueries({ queryKey: ['vrfOverview'] });
      void queryClient.invalidateQueries({ queryKey: ['routingTables'] });
      onOpenChange(false);
    },
    onError: (err) => {
      if (err instanceof AuthExpiredError) {
        onOpenChange(false);
        logout();
        void navigate({ to: '/login', replace: true });
        return;
      }
      if (err instanceof WriteApiUnavailableError) {
        setSubmitError(t('routing.writeApiUnavailable'));
        setCliFallback(err.commands.join('\n'));
      } else {
        setSubmitError(err instanceof Error ? err.message : 'Unknown error');
        setCliFallback(null);
      }
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    setSubmitError(null);
    setCliFallback(null);
    if (!isFormReady) return;

    const boundIfs = selectedIfs
      .map((ifName) => {
        const found = interfaces.find((i) => i.name === ifName);
        return found?.configType ? { name: found.name, configType: found.configType } : null;
      })
      .filter((x): x is { name: string; configType: string } => x !== null);

    mutation.mutate({
      name: name.trim(),
      tableId: parsedTableId,
      interfaces: boundIfs,
    });
  };

  const renderHighlighted = (text: string) => {
    const q = ifSearch.trim().toLowerCase();
    if (!q) return <span>{text}</span>;
    const idx = text.toLowerCase().indexOf(q);
    if (idx === -1) return <span>{text}</span>;
    return (
      <span>
        {text.slice(0, idx)}
        <span className="text-[#FF9101]">{text.slice(idx, idx + q.length)}</span>
        {text.slice(idx + q.length)}
      </span>
    );
  };

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      title={t('vrf.addModal.title')}
      submitLabel={t('vrf.addModal.submit')}
      cancelLabel={t('vrf.addModal.cancel')}
      closeLabel={t('common.close')}
      submitDisabled={mutation.isPending || !isFormReady}
      onSubmit={handleSubmit}
    >
      {/* VRF Name with Reserved names tooltip */}
      <FormField
        id="vrf-name"
        label={t('vrf.addModal.nameLabel')}
        error={nameError ?? undefined}
        labelExtra={
          <ActionTooltip
            content={t('vrf.addModal.reservedHint')}
            side={isMobile ? 'top' : 'right'}
            className="max-w-[300px]"
          >
            <button
              type="button"
              aria-label={t('vrf.addModal.reservedHintTitle')}
              className="inline-flex size-4 cursor-help items-center justify-center text-[#A3AEB3] hover:text-[#FF9101]"
            >
              <InfoIcon className="size-3.5" />
            </button>
          </ActionTooltip>
        }
      >
        <VyosInput
          id="vrf-name"
          type="text"
          error={Boolean(nameError)}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t('vrf.addModal.namePlaceholder')}
          className="px-[18px]"
        />
      </FormField>

      {/* Routing Table combobox (existing 100-65535 tables OR custom number) */}
      <FormField
        id="vrf-table"
        label={t('vrf.addModal.tableLabel')}
        error={tableError ?? undefined}
        className="relative"
      >
        <div className="relative">
          <VyosInput
            id="vrf-table"
            type="text"
            error={Boolean(tableError)}
            value={tableInput}
            onFocus={() => setTableDropdownOpen(true)}
            onBlur={() => window.setTimeout(() => setTableDropdownOpen(false), 150)}
            onChange={(e) => {
              setTableInput(e.target.value);
              setTableDropdownOpen(true);
            }}
            placeholder={t('vrf.addModal.tablePlaceholder')}
            className="pr-9 pl-[18px]"
          />
          <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-[#FF9101]" />
        </div>

        {tableDropdownOpen && vrfTableOptions.length > 0 && (
          <div
            className={vyosDropdownContentClass(
              'absolute top-[64px] left-0 z-40 max-h-[192px] w-full overflow-y-auto py-1.5',
            )}
          >
            {vrfTableOptions.map((tbl) => {
              const isUsed = occupiedTableIds.includes(tbl.id);
              const label = `${tbl.name} ${tbl.id}`;
              return (
                <button
                  key={tbl.id}
                  type="button"
                  disabled={isUsed}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setTableInput(label);
                    setTableDropdownOpen(false);
                  }}
                  className="flex h-[34px] w-full cursor-pointer items-center justify-between px-[18px] text-left font-sans text-[14px] font-medium tracking-[-0.04em] text-[#303237] transition-colors hover:bg-[#F3F5F8] disabled:cursor-not-allowed disabled:opacity-45 dark:text-[#D5E0E7] dark:hover:bg-[#F3F5F8]/10"
                >
                  <span className="truncate">{label}</span>
                  {isUsed && (
                    <span className="ml-2 rounded-[2px] bg-[#F3F5F8] px-1.5 py-0.5 text-[11px] font-medium text-[#676D7C] dark:bg-[#202027] dark:text-[#A3AEB3]">
                      {t('vrf.addModal.tableUsedBadge')}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </FormField>

      {/* Network Interfaces multi-select tag input */}
      <FormField
        id="vrf-interfaces"
        label={t('vrf.addModal.interfacesLabel')}
        className="relative"
      >
        <div
          className={vyosFieldShellClass({
            focusWithin: true,
            className: 'flex h-auto min-h-10 flex-wrap items-center gap-1 p-1',
          })}
        >
          {selectedIfs.map((ifName) => (
            <span
              key={ifName}
              className="inline-flex h-8 items-center gap-1.5 rounded-[4px] bg-[#F3F5F8] px-2 font-sans text-[14px] font-medium tracking-[-0.04em] text-[#303237] dark:bg-[#202027] dark:text-white"
            >
              <InterfaceTypeIcon name={ifName} className="size-4 shrink-0" />
              <span>{ifName}</span>
              <button
                type="button"
                aria-label={`Remove ${ifName}`}
                onClick={() => setSelectedIfs((prev) => prev.filter((x) => x !== ifName))}
                className="ml-0.5 cursor-pointer text-[#A3AEB3] hover:text-[#F65555]"
              >
                <X className="size-3.5" />
              </button>
            </span>
          ))}
          <input
            id="vrf-interfaces"
            type="text"
            value={ifSearch}
            onFocus={() => setIfDropdownOpen(true)}
            onBlur={() => window.setTimeout(() => setIfDropdownOpen(false), 150)}
            onChange={(e) => {
              setIfSearch(e.target.value);
              setIfDropdownOpen(true);
            }}
            placeholder={selectedIfs.length === 0 ? t('vrf.addModal.interfacesPlaceholder') : ''}
            className="h-6 min-w-[120px] flex-1 bg-transparent px-1 font-sans text-[14px] font-medium tracking-[-0.04em] text-[#303237] placeholder:text-[#A3AEB3] focus:outline-none dark:text-[#F3F5F8] dark:placeholder:text-[#676D7C]"
          />
        </div>

        {ifDropdownOpen && (
          <div
            className={vyosDropdownContentClass(
              `absolute left-0 z-40 max-h-[192px] w-full overflow-y-auto py-1.5 ${
                isMobile ? 'bottom-full mb-1' : 'top-full mt-1'
              }`,
            )}
          >
            {filteredInterfaces.length === 0 ? (
              <div className="px-[18px] py-2 font-sans text-[13px] text-[#A3AEB3]">
                {t('vrf.addModal.noMatchingInterfaces')}
              </div>
            ) : (
              filteredInterfaces.map((iface) => (
                <button
                  key={iface.name}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setSelectedIfs((prev) => [...prev, iface.name]);
                    setIfSearch('');
                    setIfDropdownOpen(false);
                  }}
                  className="flex h-[34px] w-full cursor-pointer items-center justify-between px-[18px] text-left font-sans text-[14px] font-medium tracking-[-0.04em] text-[#676D7C] transition-colors hover:bg-[#F3F5F8] dark:text-[#D5E0E7] dark:hover:bg-[#F3F5F8]/10"
                >
                  <span className="flex items-center gap-2">
                    <InterfaceTypeIcon
                      name={iface.name}
                      configType={iface.configType}
                      className="size-4 shrink-0"
                    />
                    {renderHighlighted(iface.name)}
                  </span>
                  {iface.vrf && (
                    <span className="rounded-[2px] bg-[#FFF5DB] px-1.5 py-0.5 text-[11px] font-medium text-[#676D7C] dark:bg-[#FFBF12]/20 dark:text-[#FFBF12]">
                      {t('vrf.addModal.interfaceBoundBadge', { vrf: iface.vrf })}
                    </span>
                  )}
                </button>
              ))
            )}
          </div>
        )}
      </FormField>

      {submitError && (
        <AlertBanner variant="error" codeBlock={cliFallback ?? undefined}>
          {submitError}
        </AlertBanner>
      )}
    </ResponsiveModal>
  );
}
