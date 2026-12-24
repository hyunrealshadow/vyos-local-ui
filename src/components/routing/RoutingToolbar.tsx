import { useState } from 'react';
import { FilterX, SlidersHorizontal, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@unrealshadow/ui-kit/components/button';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@unrealshadow/ui-kit/components/sheet';
import { PROTOCOL_OPTIONS } from './utils';

interface RoutingToolbarProps {
  selectedProtocols: string[];
  onToggleProtocol: (key: string) => void;
  onSetProtocols: (keys: string[]) => void;
  search: string;
  onSearchChange: (val: string) => void;
}

export function RoutingToolbar({
  selectedProtocols,
  onToggleProtocol,
  onSetProtocols,
  search,
  onSearchChange,
}: RoutingToolbarProps) {
  const { t } = useTranslation();
  const [tabletFiltersOpen, setTabletFiltersOpen] = useState(false);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [draftProtocols, setDraftProtocols] = useState<string[]>([]);

  const openMobileFilters = () => {
    setDraftProtocols(selectedProtocols);
    setMobileFilterOpen(true);
  };

  const toggleDraftProtocol = (key: string) => {
    setDraftProtocols((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  };

  const applyDraft = () => {
    onSetProtocols(draftProtocols);
    setMobileFilterOpen(false);
  };

  const clearDraft = () => {
    setDraftProtocols([]);
    onSetProtocols([]);
    setMobileFilterOpen(false);
  };

  const pillClass = (active: boolean) =>
    `inline-flex h-[30px] cursor-pointer items-center rounded-full px-3 font-sans text-[14px] font-medium leading-[16px] tracking-[-0.04em] transition-colors ${
      active
        ? 'border-2 border-[#FF9101] bg-[#FFBF12]/10 text-[#303237] ring-2 ring-[#FF9101]/20 dark:text-white'
        : 'border border-[#D5E0E7] bg-transparent text-[#676D7C] hover:border-[#A3AEB3] hover:text-[#303237] dark:border-[#676D7C] dark:text-[#D5E0E7] dark:hover:border-[#A3AEB3] dark:hover:text-white'
    }`;

  const renderSearchField = (id: string, wrapperClassName: string) => (
    <div className={wrapperClassName}>
      <label
        htmlFor={id}
        className="mb-1 block font-sans text-[14px] font-medium leading-[16px] tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]"
      >
        {t('routing.searchLabel')}
      </label>
      <div className="relative">
        <input
          id={id}
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={t('routing.searchPlaceholder')}
          className="h-8 w-full rounded-[4px] border border-[#D5E0E7] bg-white px-2.5 pr-7 font-sans text-[14px] font-medium tracking-[-0.04em] text-[#303237] placeholder:text-[#A3AEB3] focus:border-2 focus:border-[#FF9101] focus:outline-none focus:ring-[3px] focus:ring-[#FF9101]/20 dark:border-[#676D7C]/50 dark:bg-[#303237] dark:text-[#F3F5F8] dark:placeholder:text-[#A3AEB3]"
        />
        {search && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            aria-label={t('common.close')}
            className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer text-[#A3AEB3] hover:text-[#303237] dark:hover:text-white"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex flex-col">
      {/* Desktop (lg+): Search LEFT + Protocols pills RIGHT */}
      <div className="hidden items-end justify-between gap-6 lg:flex">
        {renderSearchField('routing-search-desktop', 'w-[321px] shrink-0')}

        <div className="flex flex-wrap items-center justify-end gap-4 pb-[1px]">
          <span className="font-sans text-[14px] font-medium leading-[16px] tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
            {t('routing.protocolsLabel')}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {PROTOCOL_OPTIONS.map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => onToggleProtocol(p.key)}
                aria-pressed={selectedProtocols.includes(p.key)}
                className={pillClass(selectedProtocols.includes(p.key))}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Tablet (md to < lg): Search + Filters/Close Filters toggle */}
      <div className="hidden items-end justify-between gap-4 md:flex lg:hidden">
        {renderSearchField('routing-search-tablet', 'w-full max-w-[333px] flex-1')}

        <Button
          type="button"
          variant="outline"
          onClick={() => setTabletFiltersOpen((prev) => !prev)}
          className="h-8 shrink-0 gap-1.5 rounded-[4px] border-2 border-[#A3AEB3] bg-white px-2 font-sans text-[14px] font-semibold tracking-[-0.02em] text-[#303237] shadow-none hover:bg-[#F6F8FA] dark:border-[#676D7C] dark:bg-[#202027] dark:text-white dark:hover:bg-[#303237]"
        >
          {tabletFiltersOpen ? (
            <>
              <FilterX className="size-[18px]" />
              <span>{t('routing.closeFilters')}</span>
            </>
          ) : (
            <>
              <SlidersHorizontal className="size-[18px]" />
              <span>{t('routing.filters')}</span>
              {selectedProtocols.length > 0 && (
                <span className="flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#FF9101] px-1 font-heading text-[11px] font-semibold leading-none text-white">
                  {selectedProtocols.length}
                </span>
              )}
            </>
          )}
        </Button>
      </div>

      {/* Tablet inline collapsible Protocols row */}
      {tabletFiltersOpen && (
        <div className="hidden flex-col gap-2 pt-3 md:flex lg:hidden">
          <span className="font-sans text-[14px] font-medium leading-[16px] tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
            {t('routing.protocolsLabel')}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {PROTOCOL_OPTIONS.map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => onToggleProtocol(p.key)}
                aria-pressed={selectedProtocols.includes(p.key)}
                className={pillClass(selectedProtocols.includes(p.key))}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Mobile (< md): Search + icon-only Filters button */}
      <div className="flex items-end gap-2.5 md:hidden">
        {renderSearchField('routing-search-mobile', 'min-w-0 flex-1')}

        <button
          type="button"
          onClick={openMobileFilters}
          aria-label={t('routing.filters')}
          className="relative flex h-8 w-[34px] shrink-0 cursor-pointer items-center justify-center rounded-[4px] border-2 border-[#A3AEB3] bg-white text-[#303237] transition-colors hover:bg-[#F6F8FA] dark:border-[#676D7C] dark:bg-[#202027] dark:text-white dark:hover:bg-[#303237]"
        >
          <SlidersHorizontal className="size-[18px]" />
          {selectedProtocols.length > 0 && (
            <span className="absolute -top-1.5 -right-1.5 flex h-[16px] min-w-[16px] items-center justify-center rounded-full bg-[#FF9101] px-1 font-heading text-[10px] font-semibold leading-none text-white">
              {selectedProtocols.length}
            </span>
          )}
        </button>
      </div>

      {/* Mobile Filters Bottom Sheet */}
      <Sheet open={mobileFilterOpen} onOpenChange={setMobileFilterOpen}>
        <SheetContent
          side="bottom"
          showCloseButton={false}
          className="flex flex-col gap-0 rounded-t-[8px] border-t border-[#D5E0E7] bg-white p-0 dark:border-[#676D7C]/30 dark:bg-[#202027]"
        >
          <SheetHeader className="flex flex-row items-center justify-between border-b border-[#D5E0E7] px-5 py-3 dark:border-[#676D7C]/30">
            <div className="flex items-center gap-2.5">
              <SlidersHorizontal className="size-5 text-[#A3AEB3]" />
              <SheetTitle className="font-sans text-[18px] font-semibold tracking-[-0.04em] text-[#202027] dark:text-white">
                {t('routing.filters')}
              </SheetTitle>
            </div>
            <button
              type="button"
              onClick={() => setMobileFilterOpen(false)}
              aria-label={t('common.close')}
              className="flex size-6 cursor-pointer items-center justify-center rounded-full bg-[#F3F5F8] text-[#676D7C] dark:bg-[#303237] dark:text-[#A3AEB3]"
            >
              <X className="size-3.5" strokeWidth={2.5} />
            </button>
          </SheetHeader>

          <div className="flex flex-col gap-3 border-b border-[#D5E0E7] px-5 py-4 dark:border-[#676D7C]/30">
            <span className="font-sans text-[14px] font-medium leading-[16px] tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
              {t('routing.protocolsLabel')}
            </span>
            <div className="flex flex-wrap gap-2">
              {PROTOCOL_OPTIONS.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => toggleDraftProtocol(p.key)}
                  aria-pressed={draftProtocols.includes(p.key)}
                  className={pillClass(draftProtocols.includes(p.key))}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 px-5 pt-3 pb-5">
            <Button
              type="button"
              variant="outline"
              onClick={clearDraft}
              className="h-10 gap-1.5 rounded-[4px] border-2 border-[#A3AEB3] bg-white font-sans text-[16px] font-semibold tracking-[-0.02em] text-[#303237] shadow-none hover:bg-[#F6F8FA] dark:border-[#676D7C] dark:bg-[#202027] dark:text-white dark:hover:bg-[#303237]"
            >
              <FilterX className="size-5" />
              {t('routing.clearFilters')}
            </Button>
            <Button
              type="button"
              onClick={applyDraft}
              className="h-10 rounded-[4px] bg-[#FF9101] font-sans text-[16px] font-semibold tracking-[-0.02em] text-white hover:bg-[#E68200]"
            >
              {t('routing.applyFilters')}
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
