import { Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@unrealshadow/ui-kit/components/button';
import { EmptyRoutesIllustration } from './EmptyRoutesIllustration';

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
      <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
        <EmptyRoutesIllustration className="size-[140px]" />
        <p className="mt-4 font-sans text-[15px] font-medium tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
          {t('routing.empty')}
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={onClearFilters}
          className="mt-5 h-9 rounded-[4px] border-2 border-[#A3AEB3] bg-white px-4 font-sans text-[14px] font-semibold tracking-[-0.02em] text-[#303237] shadow-none hover:bg-[#F6F8FA] dark:border-[#676D7C] dark:bg-[#202027] dark:text-white dark:hover:bg-[#303237]"
        >
          {t('routing.clearFilters')}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <EmptyRoutesIllustration className="size-[192px]" />
      <h2 className="mt-4 font-heading text-[28px] font-semibold leading-[1.2] tracking-[-0.5px] text-[#303237] dark:text-white">
        {t('routing.emptyTableTitle')}
      </h2>
      <p className="mt-4 max-w-[404px] font-sans text-[16px] font-medium leading-[1.5] tracking-[-0.04em] text-[#A3AEB3]">
        {t('routing.emptyTableDescription')}
      </p>
      <Button
        type="button"
        onClick={onOpenAddRoute}
        className="mt-8 inline-flex h-10 items-center gap-1.5 rounded-[4px] bg-[#FF9101] px-4 font-sans text-[16px] font-semibold leading-[20px] tracking-[-0.02em] text-white hover:bg-[#E68200]"
      >
        <Plus className="size-5" strokeWidth={2.5} />
        {t('routing.addNewRoute')}
      </Button>
    </div>
  );
}
