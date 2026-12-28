import { useState } from 'react';
import { Filter, FilterX, List, Network } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@unrealshadow/ui-kit/components/select';
import {
  SearchField,
  VyosButton,
  vyosDropdownContentClass,
  vyosSelectTriggerClass,
} from '@/components/vyos';
import type { InterfaceStatusFilter, InterfaceViewMode } from './utils';

interface InterfacesToolbarProps {
  search: string;
  onSearchChange: (val: string) => void;
  statusFilter: InterfaceStatusFilter;
  onStatusFilterChange: (val: InterfaceStatusFilter) => void;
  viewMode: InterfaceViewMode;
  onViewModeChange: (val: InterfaceViewMode) => void;
  loading?: boolean;
}

export function InterfacesToolbar({
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  viewMode,
  onViewModeChange,
  loading = false,
}: InterfacesToolbarProps) {
  const { t } = useTranslation();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const statusLabelMap: Record<InterfaceStatusFilter, string> = {
    all: t('interfaces.status.all'),
    active: t('interfaces.status.active'),
    inactive: t('interfaces.status.inactive'),
  };

  const viewLabelMap: Record<InterfaceViewMode, string> = {
    simple: t('interfaces.view.simple'),
    detailed: t('interfaces.view.detailed'),
    table: t('interfaces.view.table'),
  };

  const baseTriggerClass = vyosSelectTriggerClass('relative w-full focus-visible:z-10');

  const contentClass = vyosDropdownContentClass('min-w-(--anchor-width)');

  const itemClass =
    'font-sans text-[14px] font-medium tracking-[-0.04em] text-[#303237] dark:text-[#F3F5F8]';

  const renderStatusSelect = (id: string, className: string, triggerShapeClass: string) => (
    <div className={className}>
      <Select
        disabled={loading}
        value={statusFilter}
        onValueChange={(next) => {
          if (next === 'all' || next === 'active' || next === 'inactive') {
            onStatusFilterChange(next);
          }
        }}
      >
        <SelectTrigger
          id={id}
          size="sm"
          aria-label={`${t('interfaces.filters.statusLabel')} ${statusLabelMap[statusFilter]}`}
          className={`${baseTriggerClass} ${triggerShapeClass}`}
        >
          <SelectValue>
            <span className="flex min-w-0 items-center gap-1 truncate">
              <span className="shrink-0 font-normal text-[#676D7C] dark:text-[#A3AEB3]">
                {t('interfaces.filters.statusLabel')}
              </span>
              <span className="truncate font-medium text-[#303237] dark:text-white">
                {statusLabelMap[statusFilter]}
              </span>
            </span>
          </SelectValue>
        </SelectTrigger>
        <SelectContent side="bottom" align="start" className={contentClass}>
          <SelectItem value="all" className={itemClass}>
            {statusLabelMap.all}
          </SelectItem>
          <SelectItem value="active" className={itemClass}>
            {statusLabelMap.active}
          </SelectItem>
          <SelectItem value="inactive" className={itemClass}>
            {statusLabelMap.inactive}
          </SelectItem>
        </SelectContent>
      </Select>
    </div>
  );

  const renderViewSelect = (id: string, className: string, triggerShapeClass: string) => (
    <div className={className}>
      <Select
        value={viewMode}
        onValueChange={(next) => {
          if (next === 'simple' || next === 'detailed' || next === 'table') {
            onViewModeChange(next);
          }
        }}
      >
        <SelectTrigger
          id={id}
          size="sm"
          aria-label={`${t('interfaces.filters.viewLabel')} ${viewLabelMap[viewMode]}`}
          className={`${baseTriggerClass} ${triggerShapeClass}`}
        >
          <SelectValue>
            <span className="flex min-w-0 items-center gap-1 truncate">
              <span className="shrink-0 font-normal text-[#676D7C] dark:text-[#A3AEB3]">
                {t('interfaces.filters.viewLabel')}
              </span>
              <span className="truncate font-medium text-[#303237] dark:text-white">
                {viewLabelMap[viewMode]}
              </span>
            </span>
          </SelectValue>
        </SelectTrigger>
        <SelectContent side="bottom" align="end" className={contentClass}>
          <SelectItem value="simple" className={itemClass}>
            {viewLabelMap.simple}
          </SelectItem>
          <SelectItem value="detailed" className={itemClass}>
            {viewLabelMap.detailed}
          </SelectItem>
          <SelectItem value="table" className={itemClass}>
            {viewLabelMap.table}
          </SelectItem>
        </SelectContent>
      </Select>
    </div>
  );

  return (
    <div className="flex flex-col">
      {/* Desktop (lg+) & Tablet (md+) */}
      <div className="hidden items-end justify-between gap-4 md:flex">
        <SearchField
          id="interfaces-search-desktop"
          label={t('interfaces.searchLabel')}
          value={search}
          onChange={onSearchChange}
          placeholder={t('interfaces.searchPlaceholder')}
          clearLabel={t('common.close')}
          disabled={loading}
          className="w-full max-w-[333px] flex-1 lg:w-[321px] lg:flex-none"
        />

        <div className="flex shrink-0 items-center">
          {renderStatusSelect(
            'interfaces-status-desktop',
            'w-[160px] shrink-0',
            'rounded-l-[4px] rounded-r-none',
          )}
          {renderViewSelect(
            'interfaces-view-desktop',
            '-ml-px w-[160px] shrink-0',
            'rounded-l-none rounded-r-[4px]',
          )}
        </div>
      </div>

      {/* Mobile (< md) */}
      <div className="flex flex-col gap-3 md:hidden">
        <div className="flex items-end gap-2.5">
          <SearchField
            id="interfaces-search-mobile"
            label={t('interfaces.searchLabel')}
            value={search}
            onChange={onSearchChange}
            placeholder={t('interfaces.searchPlaceholder')}
            clearLabel={t('common.close')}
            disabled={loading}
            className="min-w-0 flex-1"
          />

          <VyosButton
            variant="outline"
            size="sm"
            disabled={loading}
            onClick={() => setMobileFiltersOpen((prev) => !prev)}
            aria-label={t('routing.filters')}
            aria-expanded={mobileFiltersOpen}
            className="relative w-[34px] px-0"
          >
            {mobileFiltersOpen ? <FilterX /> : <Filter />}
            {statusFilter !== 'all' && !mobileFiltersOpen && (
              <span
                aria-hidden="true"
                className="absolute -top-1 -right-1 size-2.5 rounded-full bg-[#FF9101]"
              />
            )}
          </VyosButton>

          <VyosButton
            variant="outline"
            size="sm"
            onClick={() =>
              onViewModeChange(viewMode === 'table' ? 'simple' : 'table')
            }
            aria-label={
              viewMode === 'table'
                ? t('interfaces.view.simple')
                : t('interfaces.view.table')
            }
            className="w-[34px] px-0"
          >
            {viewMode === 'table' ? <Network /> : <List />}
          </VyosButton>
        </div>

        {mobileFiltersOpen && (
          <div className="flex items-center">
            {renderStatusSelect(
              'interfaces-status-mobile',
              'w-[160px]',
              'rounded-[4px]',
            )}
          </div>
        )}
      </div>
    </div>
  );
}
