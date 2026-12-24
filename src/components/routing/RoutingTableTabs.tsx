import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@unrealshadow/ui-kit/components/button';
import type { RoutingTableInfo } from '@/api/types';

interface RoutingTableTabsProps {
  tables: RoutingTableInfo[];
  activeTableId: number;
  onSelectTable: (tableId: number) => void;
  onOpenAddTable: () => void;
  onOpenAddRoute: () => void;
}

export function RoutingTableTabs({
  tables,
  activeTableId,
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
    if (!el) return;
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
  }, [tables.length]);

  const scrollBy = (delta: number) => {
    scrollRef.current?.scrollBy({ left: delta, behavior: 'smooth' });
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-4 border-b border-[#D5E0E7] dark:border-[#454852]">
        <div className="relative flex min-w-0 flex-1 items-center">
          {canScrollLeft && (
            <button
              type="button"
              onClick={() => scrollBy(-160)}
              aria-label="Scroll tabs left"
              className="mr-1 flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-[4px] bg-[#F3F5F8] text-[#676D7C] hover:text-[#202027] dark:bg-[#303237] dark:text-[#A3AEB3] dark:hover:text-white"
            >
              <ChevronLeft className="size-4" />
            </button>
          )}

          <div
            ref={scrollRef}
            role="tablist"
            className="flex min-w-0 items-center gap-5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {tables.map((table) => {
              const active = table.id === activeTableId;
              const label = table.isDefault ? t('routing.defaultTable') : table.name;
              return (
                <button
                  key={table.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onSelectTable(table.id)}
                  className={`-mb-px shrink-0 cursor-pointer whitespace-nowrap border-b-2 py-2.5 font-sans text-[16px] font-medium leading-[20px] tracking-[-0.04em] transition-colors ${
                    active
                      ? 'border-[#FF9101] text-[#202027] dark:text-white'
                      : 'border-transparent text-[#676D7C] hover:text-[#202027] dark:text-[#A3AEB3] dark:hover:text-white'
                  }`}
                >
                  {label}
                </button>
              );
            })}

            <button
              type="button"
              onClick={onOpenAddTable}
              title={t('routing.addNewTable')}
              aria-label={t('routing.addNewTable')}
              className="flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-[4px] bg-[#FFF5DB] text-[#FF9101] transition-colors hover:bg-[#FFE8B3] dark:bg-[#4D371F] dark:hover:bg-[#624627]"
            >
              <Plus className="size-3.5" strokeWidth={2.5} />
            </button>
          </div>

          {canScrollRight && (
            <button
              type="button"
              onClick={() => scrollBy(160)}
              aria-label="Scroll tabs right"
              className="ml-1 flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-[4px] bg-[#F3F5F8] text-[#676D7C] hover:text-[#202027] dark:bg-[#303237] dark:text-[#A3AEB3] dark:hover:text-white"
            >
              <ChevronRight className="size-4" />
            </button>
          )}
        </div>

        <Button
          type="button"
          onClick={onOpenAddRoute}
          className="hidden h-8 shrink-0 items-center gap-1.5 rounded-[4px] bg-[#FF9101] px-3 font-sans text-[14px] font-semibold tracking-[-0.02em] text-white hover:bg-[#E68200] sm:inline-flex"
        >
          <Plus className="size-4" strokeWidth={2.5} />
          {t('routing.addNewRoute')}
        </Button>
      </div>

      <p className="font-sans text-[12px] font-medium tracking-[-0.02em] text-[#676D7C] dark:text-[#A3AEB3]">
        {t('routing.tableNumber', { number: activeTableId })}
      </p>
    </div>
  );
}
