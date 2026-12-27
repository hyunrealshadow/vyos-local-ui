import { useEffect, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@unrealshadow/ui-kit/components/button';
import { Skeleton } from '@unrealshadow/ui-kit/components/skeleton';
import { ActionTooltip } from '@/components/vyos';
import type { RoutingTableInfo } from '@/api/types';

interface ActiveVrfScope {
  name: string;
  tableId: number;
  disabled?: boolean;
}

interface RoutingTableTabsProps {
  tables: RoutingTableInfo[];
  activeTableId: number;
  activeVrf?: ActiveVrfScope;
  loading?: boolean;
  onSelectTable: (tableId: number) => void;
  onOpenAddTable: () => void;
  onOpenAddRoute: () => void;
}

export function RoutingTableTabs({
  tables,
  activeTableId,
  activeVrf,
  loading = false,
  onSelectTable,
  onOpenAddTable,
  onOpenAddRoute,
}: RoutingTableTabsProps) {
  const { t } = useTranslation();
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || activeVrf) {
      setCanScrollLeft(false);
      setCanScrollRight(false);
      return;
    }
    const update = () => {
      setCanScrollLeft(el.scrollLeft > 2);
      setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    el.addEventListener('scroll', update, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener('scroll', update);
    };
  }, [tables.length, activeVrf]);

  const addTableButton = (
    <ActionTooltip content={t('routing.addNewTable')} side="top">
      <button
        type="button"
        onClick={onOpenAddTable}
        aria-label={t('routing.addNewTable')}
        className="flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-[4px] bg-[#FFF5DB] text-[#A3AEB3] transition-colors hover:bg-[#FFE8B3] hover:text-[#FF9101] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] dark:bg-[#362B23] dark:hover:bg-[#4D371F] dark:hover:text-[#FF9101]"
      >
        <Plus className="size-3.5" strokeWidth={2.5} />
      </button>
    </ActionTooltip>
  );

  const addRouteButton = (
    <Button
      type="button"
      onClick={onOpenAddRoute}
      className="hidden h-8 shrink-0 items-center gap-1.5 rounded-[4px] bg-[#FF9101] px-2 font-sans text-[14px] font-semibold leading-[20px] tracking-[-0.02em] text-white hover:bg-[#E68200] lg:inline-flex"
    >
      <Plus className="size-[18px]" strokeWidth={2.5} />
      {t('routing.addNewRoute')}
    </Button>
  );

  if (activeVrf) {
    return (
      <div className="hidden items-center justify-end lg:flex">
        {addRouteButton}
      </div>
    );
  }

  return (
    <div className="flex items-end gap-[30px]">
      <div className="relative flex min-w-0 flex-1 items-center border-b border-[#D5E0E7] dark:border-[#454852]">
        <div
          ref={scrollRef}
          role="tablist"
          className="flex min-w-0 items-center gap-8 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {loading ? (
            <>
              <Skeleton className="my-[10px] h-5 w-16 rounded-[4px]" />
              <Skeleton className="my-[10px] h-5 w-24 rounded-[4px]" />
              <Skeleton className="my-[10px] h-5 w-20 rounded-[4px]" />
            </>
          ) : (
            tables.map((table, idx) => {
            const active = table.id === activeTableId;
            const label = table.isDefault ? t('routing.defaultTable') : table.name;
            const isLast = idx === tables.length - 1;

            const rawBtn = (
              <button
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectTable(table.id)}
                className={`-mb-px inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap border-b-2 py-[10px] font-sans text-[16px] font-medium leading-[20px] tracking-[-0.04em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] focus-visible:rounded-[2px] ${
                  active
                    ? 'border-[#FF9101] text-[#202027] dark:text-white'
                    : 'border-transparent text-[#676D7C] hover:text-[#202027] dark:text-[#A3AEB3] dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            );

            const tabBtn = table.isDefault ? (
              rawBtn
            ) : (
              <ActionTooltip
                side="top"
                content={t('routing.tableTabTooltip', { id: table.id })}
              >
                {rawBtn}
              </ActionTooltip>
            );

            if (isLast && !canScrollRight) {
              return (
                <div key={table.id} className="flex shrink-0 items-center gap-2">
                  {tabBtn}
                  {addTableButton}
                </div>
              );
            }

            return (
              <div key={table.id} className="flex shrink-0 items-center">
                {tabBtn}
              </div>
            );
          })
          )}
        </div>

        {canScrollLeft && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-6 bg-gradient-to-r from-white to-transparent dark:from-[#202027]"
          />
        )}

        {canScrollRight && (
          <div className="absolute inset-y-0 right-0 flex items-center bg-gradient-to-l from-white via-white/90 to-transparent pl-8 dark:from-[#202027] dark:via-[#202027]/90">
            {addTableButton}
          </div>
        )}
      </div>

      {addRouteButton}
    </div>
  );
}
