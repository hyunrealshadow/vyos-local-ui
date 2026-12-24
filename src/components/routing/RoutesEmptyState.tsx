import { Plus, Route } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@unrealshadow/ui-kit/components/button';

interface RoutesEmptyStateProps {
  isFiltered: boolean;
  onClearFilters: () => void;
  onOpenAddRoute: () => void;
}

export function RoutesEmptyState({
  isFiltered,
  onClearFilters,
  onOpenAddRoute,
}: RoutesEmptyStateProps) {
  const { t } = useTranslation();

  if (isFiltered) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-[6px] border border-[#D5E0E7] bg-white px-6 py-14 text-center dark:border-[#303237] dark:bg-[#202027]">
        <p className="font-sans text-[14px] font-medium text-[#676D7C] dark:text-[#A3AEB3]">
          {t('routing.empty')}
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={onClearFilters}
          className="h-8 rounded-[4px] border-[#A3AEB3] px-3 font-sans text-[13px] font-semibold text-[#303237] dark:border-[#676D7C] dark:text-white"
        >
          {t('routing.clearFilters')}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center gap-4 px-6 py-16 text-center">
      <div className="flex size-20 items-center justify-center rounded-full bg-[#F3F5F8] text-[#A3AEB3] dark:bg-[#303237] dark:text-[#676D7C]">
        <Route className="size-9" strokeWidth={1.75} />
      </div>
      <div className="max-w-[340px]">
        <h2 className="font-heading text-[20px] font-semibold tracking-[-0.02em] text-[#202027] dark:text-white">
          {t('routing.emptyTableTitle')}
        </h2>
        <p className="mt-1.5 font-sans text-[14px] leading-relaxed text-[#676D7C] dark:text-[#A3AEB3]">
          {t('routing.emptyTableDescription')}
        </p>
      </div>
      <Button
        type="button"
        onClick={onOpenAddRoute}
        className="mt-1 inline-flex h-10 items-center gap-1.5 rounded-[4px] bg-[#FF9101] px-5 font-sans text-[14px] font-semibold text-white hover:bg-[#E68200]"
      >
        <Plus className="size-4" strokeWidth={2.5} />
        {t('routing.addNewRoute')}
      </Button>
    </div>
  );
}
