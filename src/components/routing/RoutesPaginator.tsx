import { useTranslation } from 'react-i18next';
import { VyosPaginator } from '@/components/vyos';

interface RoutesPaginatorProps {
  tableId: number;
  totalItems: number;
  pageSize: number;
  currentPage: number;
  onPageSizeChange: (size: number) => void;
  onPageChange: (page: number) => void;
}

export function RoutesPaginator({
  tableId,
  totalItems,
  pageSize,
  currentPage,
  onPageSizeChange,
  onPageChange,
}: RoutesPaginatorProps) {
  const { t } = useTranslation();

  return (
    <VyosPaginator
      totalItems={totalItems}
      pageSize={pageSize}
      currentPage={currentPage}
      onPageSizeChange={onPageSizeChange}
      onPageChange={onPageChange}
      rightSlot={
        <span className="ml-auto hidden font-heading text-[14px] font-medium tracking-[-0.02em] text-[#676D7C] lg:inline dark:text-[#A3AEB3]">
          {t('routing.tableNumberLabel')}{' '}
          <span className="font-semibold text-[#202027] dark:text-white">{tableId}</span>
        </span>
      }
    />
  );
}
