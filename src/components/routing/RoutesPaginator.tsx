import { ChevronDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface RoutesPaginatorProps {
  tableId: number;
  totalItems: number;
  pageSize: number;
  currentPage: number;
  onPageSizeChange: (size: number) => void;
  onPageChange: (page: number) => void;
}

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

function buildPageNumbers(current: number, total: number): Array<number | '...'> {
  if (total <= 5) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: Array<number | '...'> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push('...');
  for (let i = start; i <= end; i++) pages.push(i);
  if (end < total - 1) pages.push('...');
  pages.push(total);
  return pages;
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

  if (totalItems === 0) return null;

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const pageNumbers = buildPageNumbers(currentPage, totalPages);

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 pt-6">
      <div className="flex flex-wrap items-center gap-5">
        {/* Page size dropdown (72x32) with orange chevron */}
        <div className="relative inline-flex items-center">
          <select
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            aria-label="Rows per page"
            className="h-8 w-[72px] cursor-pointer appearance-none rounded-[4px] border border-[#D5E0E7] bg-white pr-7 pl-[19px] font-sans text-[14px] font-medium tracking-[-0.04em] text-[#303237] focus:border-[#FF9101] focus:outline-none dark:border-[#676D7C] dark:bg-[#303237] dark:text-[#F3F5F8]"
          >
            {PAGE_SIZE_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-2.5 size-3.5 text-[#FF9101]"
            strokeWidth={2.5}
          />
        </div>

        {/* Page buttons (32x32) */}
        {totalPages > 1 && (
          <nav aria-label="Pagination" className="flex items-center gap-2">
            {pageNumbers.map((item, idx) => {
              if (item === '...') {
                return (
                  <span
                    key={`ellipsis-${idx}`}
                    className="px-0.5 font-sans text-[14px] font-semibold text-[#676D7C]"
                  >
                    ...
                  </span>
                );
              }
              const active = item === currentPage;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => onPageChange(item)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex size-8 cursor-pointer items-center justify-center rounded-[4px] font-sans text-[14px] font-medium tracking-[-0.02em] transition-colors ${
                    active
                      ? 'border border-transparent bg-[#FF9101] text-white'
                      : 'border border-[#D5E0E7] bg-white text-[#303237] hover:border-[#A3AEB3] dark:border-transparent dark:bg-[#303237] dark:text-[#F3F5F8] dark:hover:bg-[#3C3F47]'
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </nav>
        )}
      </div>

      <span className="ml-auto font-heading text-[14px] font-medium tracking-[-0.02em] text-[#676D7C] dark:text-[#A3AEB3]">
        {t('routing.tableNumberLabel')}{' '}
        <span className="font-semibold text-[#202027] dark:text-white">{tableId}</span>
      </span>
    </div>
  );
}
