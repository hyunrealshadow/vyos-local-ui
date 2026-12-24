import { useState } from 'react';
import {
  ArrowUpDown,
  ChevronDown,
  List,
  Plus,
  Rows3,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@unrealshadow/ui-kit/components/button';
import { Input } from '@unrealshadow/ui-kit/components/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@unrealshadow/ui-kit/components/dropdown-menu';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@unrealshadow/ui-kit/components/sheet';
import {
  PROTOCOL_OPTIONS,
  SORT_MENU_OPTIONS,
  type SortState,
} from './utils';

interface RoutingToolbarProps {
  selectedProtocols: string[];
  onToggleProtocol: (key: string) => void;
  onSetProtocols: (keys: string[]) => void;
  search: string;
  onSearchChange: (val: string) => void;
  sort: SortState;
  onSortChange: (sort: SortState) => void;
  compactMobile: boolean;
  onToggleCompactMobile: () => void;
  onOpenAddRoute: () => void;
  totalCount: number;
  filteredCount: number;
}

export function RoutingToolbar({
  selectedProtocols,
  onToggleProtocol,
  onSetProtocols,
  search,
  onSearchChange,
  sort,
  onSortChange,
  compactMobile,
  onToggleCompactMobile,
  onOpenAddRoute,
  totalCount,
  filteredCount,
}: RoutingToolbarProps) {
  const { t } = useTranslation();
  const [filterOpen, setFilterOpen] = useState(false);
  const [draftProtocols, setDraftProtocols] = useState<string[]>([]);

  const isFiltered = Boolean(search.trim()) || selectedProtocols.length > 0;
  const sortValue = `${sort.field}:${sort.dir}`;
  const currentSortLabel =
    t(
      SORT_MENU_OPTIONS.find((o) => o.field === sort.field && o.dir === sort.dir)?.labelKey ??
        'routing.sortOptions.prefixAsc',
    );

  const openFilterSheet = () => {
    setDraftProtocols(selectedProtocols);
    setFilterOpen(true);
  };

  const toggleDraftProtocol = (key: string) => {
    setDraftProtocols((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  };

  const applyDraft = () => {
    onSetProtocols(draftProtocols);
    setFilterOpen(false);
  };

  const clearDraft = () => {
    setDraftProtocols([]);
    onSetProtocols([]);
    setFilterOpen(false);
  };

  const chipClass = (active: boolean) =>
    `inline-flex h-[30px] cursor-pointer items-center rounded-[4px] border px-2.5 font-sans text-[13px] font-medium tracking-[-0.02em] transition-colors ${
      active
        ? 'border-[#FF9101] bg-[#FFF5DB] text-[#202027] dark:border-[#FF9101] dark:bg-[#4D371F] dark:text-white'
        : 'border-[#D5E0E7] bg-white text-[#676D7C] hover:border-[#A3AEB3] hover:text-[#202027] dark:border-[#676D7C] dark:bg-transparent dark:text-[#A3AEB3] dark:hover:border-[#A3AEB3] dark:hover:text-white'
    }`;

  return (
    <div className="flex flex-col gap-3">
      {/* Desktop (lg+): inline Protocols chips + Search */}
      <div className="hidden items-center justify-between gap-4 lg:flex">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-sans text-[13px] font-medium tracking-[-0.02em] text-[#676D7C] dark:text-[#A3AEB3]">
            {t('routing.protocolsLabel')}
          </span>
          {PROTOCOL_OPTIONS.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => onToggleProtocol(p.key)}
              aria-pressed={selectedProtocols.includes(p.key)}
              className={chipClass(selectedProtocols.includes(p.key))}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="relative w-[321px] shrink-0">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-[#A3AEB3]" />
          <Input
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t('routing.searchPlaceholder')}
            aria-label={t('routing.searchLabel')}
            className="h-8 rounded-[4px] border-[#D5E0E7] bg-white pr-8 pl-8 font-sans text-[13px] text-[#202027] placeholder:text-[#A3AEB3] focus-visible:border-[#FF9101] focus-visible:ring-[#FF9101]/20 dark:border-[#676D7C]/60 dark:bg-[#303237] dark:text-white"
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label={t('common.close')}
              className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer text-[#A3AEB3] hover:text-[#202027] dark:hover:text-white"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Tablet & Mobile (< lg): Search + Filters button */}
      <div className="flex items-center gap-2.5 lg:hidden">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-[#A3AEB3]" />
          <Input
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t('routing.searchPlaceholder')}
            aria-label={t('routing.searchLabel')}
            className="h-8 rounded-[4px] border-[#D5E0E7] bg-white pr-8 pl-8 font-sans text-[13px] text-[#202027] placeholder:text-[#A3AEB3] focus-visible:border-[#FF9101] focus-visible:ring-[#FF9101]/20 dark:border-[#676D7C]/60 dark:bg-[#303237] dark:text-white"
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label={t('common.close')}
              className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer text-[#A3AEB3] hover:text-[#202027] dark:hover:text-white"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={openFilterSheet}
          className="h-8 shrink-0 gap-1.5 rounded-[4px] border-[#D5E0E7] bg-white px-2.5 font-sans text-[13px] font-medium text-[#303237] shadow-none hover:bg-[#F6F8FA] dark:border-[#676D7C] dark:bg-[#202027] dark:text-white dark:hover:bg-[#303237]"
        >
          <SlidersHorizontal className="size-3.5" />
          <span className="hidden sm:inline">{t('routing.filters')}</span>
          {selectedProtocols.length > 0 && (
            <span className="flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#FF9101] px-1 font-heading text-[11px] font-semibold leading-none text-white">
              {selectedProtocols.length}
            </span>
          )}
        </Button>

        <Button
          type="button"
          onClick={onOpenAddRoute}
          aria-label={t('routing.addNewRoute')}
          className="size-8 shrink-0 rounded-[4px] bg-[#FF9101] p-0 text-white hover:bg-[#E68200] sm:hidden"
        >
          <Plus className="size-4" strokeWidth={2.5} />
        </Button>
      </div>

      {/* Mobile (< md): Sorting dropdown + Compact View toggle */}
      <div className="flex items-center justify-between gap-3 md:hidden">
        <DropdownMenu>
          <DropdownMenuTrigger className="inline-flex cursor-pointer items-center gap-1.5 font-sans text-[13px] outline-none">
            <ArrowUpDown className="size-3.5 text-[#A3AEB3]" />
            <span className="text-[#676D7C] dark:text-[#A3AEB3]">
              {t('routing.sortingLabel')}
            </span>
            <span className="font-semibold text-[#202027] dark:text-white">
              {currentSortLabel}
            </span>
            <ChevronDown className="size-3.5 text-[#A3AEB3]" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="min-w-[180px]">
            <DropdownMenuRadioGroup
              value={sortValue}
              onValueChange={(val) => {
                const [field, dir] = val.split(':') as [SortState['field'], SortState['dir']];
                onSortChange({ field, dir });
              }}
            >
              {SORT_MENU_OPTIONS.map((opt) => (
                <DropdownMenuRadioItem
                  key={`${opt.field}:${opt.dir}`}
                  value={`${opt.field}:${opt.dir}`}
                >
                  {t(opt.labelKey)}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>

        <button
          type="button"
          onClick={onToggleCompactMobile}
          title={t('routing.compactView')}
          aria-label={t('routing.compactView')}
          aria-pressed={compactMobile}
          className={`flex size-8 cursor-pointer items-center justify-center rounded-[4px] border transition-colors ${
            compactMobile
              ? 'border-[#FF9101] bg-[#FFF5DB] text-[#FF9101] dark:bg-[#4D371F]'
              : 'border-[#D5E0E7] bg-white text-[#676D7C] dark:border-[#676D7C] dark:bg-[#202027] dark:text-[#A3AEB3]'
          }`}
        >
          {compactMobile ? <Rows3 className="size-4" /> : <List className="size-4" />}
        </button>
      </div>

      {/* Results counter when filtering/searching */}
      {isFiltered && (
        <p className="font-sans text-[12px] font-medium tracking-[-0.02em] text-[#676D7C] dark:text-[#A3AEB3]">
          {t('routing.resultsCount', { filtered: filteredCount, total: totalCount })}
        </p>
      )}

      {/* Tablet/Mobile Filters Bottom Sheet */}
      <Sheet open={filterOpen} onOpenChange={setFilterOpen}>
        <SheetContent
          side="bottom"
          showCloseButton={false}
          className="flex flex-col gap-0 rounded-t-[8px] border-t border-[#D5E0E7] bg-white p-0 dark:border-[#676D7C]/30 dark:bg-[#202027]"
        >
          <SheetHeader className="flex flex-row items-center justify-between border-b border-[#D5E0E7] px-6 py-4 dark:border-[#454852]">
            <SheetTitle className="font-sans text-[18px] font-semibold tracking-[-0.04em] text-[#202027] dark:text-white">
              {t('routing.filters')}
            </SheetTitle>
            <button
              type="button"
              onClick={() => setFilterOpen(false)}
              aria-label={t('common.close')}
              className="flex size-6 cursor-pointer items-center justify-center rounded-full bg-[#F3F5F8] text-[#676D7C] dark:bg-[#303237] dark:text-[#A3AEB3]"
            >
              <X className="size-3.5" />
            </button>
          </SheetHeader>

          <div className="flex flex-col gap-3 px-6 py-5">
            <span className="font-sans text-[13px] font-medium text-[#676D7C] dark:text-[#A3AEB3]">
              {t('routing.protocolsLabel')}
            </span>
            <div className="flex flex-wrap gap-2">
              {PROTOCOL_OPTIONS.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => toggleDraftProtocol(p.key)}
                  aria-pressed={draftProtocols.includes(p.key)}
                  className={chipClass(draftProtocols.includes(p.key))}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-[#D5E0E7] px-6 py-4 dark:border-[#454852]">
            <Button
              type="button"
              variant="outline"
              onClick={clearDraft}
              className="h-9 rounded-[4px] border-[#A3AEB3] px-4 font-sans text-[14px] font-semibold text-[#303237] dark:border-[#676D7C] dark:bg-[#202027] dark:text-white"
            >
              {t('routing.clearFilters')}
            </Button>
            <Button
              type="button"
              onClick={applyDraft}
              className="h-9 rounded-[4px] bg-[#FF9101] px-5 font-sans text-[14px] font-semibold text-white hover:bg-[#E68200]"
            >
              {t('routing.applyFilters')}
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
