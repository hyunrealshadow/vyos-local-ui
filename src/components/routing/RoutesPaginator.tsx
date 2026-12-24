import { ChevronDown } from 'lucide-react';

interface RoutesPaginatorProps {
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
  totalItems,
  pageSize,
  currentPage,
  onPageSizeChange,
  onPageChange,
}: RoutesPaginatorProps) {
  if (totalItems === 0) return null;

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const pageNumbers = buildPageNumbers(currentPage, totalPages);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
      {/* Page size dropdown (72x32) */}
      <div className="relative inline-flex items-center">
        <select
          value={pageSize}
          onChange={(e) => onPageSizeChange(Number(e.target.value))}
          aria-label="Rows per page"
          className="h-8 w-[72px] cursor-pointer appearance-none rounded-[4px] border border-[#D5E0E7] bg-white pr-7 pl-2.5 font-sans text-[13px] font-medium text-[#202027] focus:border-[#FF9101] focus:outline-none dark:border-[#676D7C]/60 dark:bg-[#303237] dark:text-white"
        >
          {PAGE_SIZE_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-2 size-3.5 text-[#A3AEB3]" />
      </div>

      {/* Page buttons (32x32) */}
      {totalPages > 1 && (
        <nav aria-label="Pagination" className="flex items-center gap-1.5">
          {pageNumbers.map((item, idx) => {
            if (item === '...') {
              return (
                <span
                  key={`ellipsis-${idx}`}
                  className="px-1 font-sans text-[13px] font-medium text-[#676D7C] dark:text-[#A3AEB3]"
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
                className={`flex size-8 cursor-pointer items-center justify-center rounded-[4px] border font-sans text-[13px] font-semibold transition-colors ${
                  active
                    ? 'border-[#FF9101] bg-[#FFF5DB] text-[#FF9101] dark:border-[#FF9101] dark:bg-[#4D371F] dark:text-[#FFBF12]'
                    : 'border-[#D5E0E7] bg-white text-[#676D7C] hover:border-[#A3AEB3] hover:text-[#202027] dark:border-[#454852] dark:bg-[#202027] dark:text-[#A3AEB3] dark:hover:text-white'
                }`}
              >
                {item}
              </button>
            );
          })}
        </nav>
      )}
    </div>
  );
}
