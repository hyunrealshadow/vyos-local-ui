import { Plus } from 'lucide-react';
import { Button } from '@unrealshadow/ui-kit/components/button';

export function EmptyIllustration({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 192 192"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        className="fill-[#F3F5F8] dark:fill-[#303237]"
        d="M41.53 66.16 C54.59 64.92 66.96 56.54 75.52 46.46 C109.42 6.59 160.18 28.43 174.41 46.11 C187.29 58.93 198.42 93.52 171.29 128.54 C136.35 173.63 82.86 165.61 67.10 162.17 C37.82 155.80 4.41 137.50 4.01 109.77 C3.60 82.05 25.21 67.70 41.53 66.16 Z"
      />
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        className="fill-[#D5E0E7] dark:fill-[#202027]"
        d="M136.70 126.36 C128.16 133.62 117.09 138.00 105.00 138.00 C77.94 138.00 56.00 116.06 56.00 89.00 C56.00 61.94 77.94 40.00 105.00 40.00 C132.06 40.00 154.00 61.94 154.00 89.00 C154.00 101.09 149.62 112.16 142.36 120.70 L156.83 135.17 C158.39 136.73 158.39 139.27 156.83 140.83 C155.27 142.39 152.73 142.39 151.17 140.83 L136.70 126.36 Z M146.00 89.00 C146.00 111.64 127.64 130.00 105.00 130.00 C82.36 130.00 64.00 111.64 64.00 89.00 C64.00 66.36 82.36 48.00 105.00 48.00 C127.64 48.00 146.00 66.36 146.00 89.00 Z"
      />
      <circle cx="91" cy="87" r="39" className="fill-white dark:fill-[#202027]" />
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        className="fill-[#676D7C] dark:fill-[#A3AEB3]"
        d="M117.70 118.36 C109.16 125.62 98.09 130.00 86.00 130.00 C58.94 130.00 37.00 108.06 37.00 81.00 C37.00 53.94 58.94 32.00 86.00 32.00 C113.06 32.00 135.00 53.94 135.00 81.00 C135.00 93.09 130.62 104.16 123.36 112.70 L137.83 127.17 C139.39 128.73 139.39 131.27 137.83 132.83 C136.27 134.39 133.73 134.39 132.17 132.83 L117.70 118.36 Z M127.00 81.00 C127.00 103.64 108.64 122.00 86.00 122.00 C63.36 122.00 45.00 103.64 45.00 81.00 C45.00 58.36 63.36 40.00 86.00 40.00 C108.64 40.00 127.00 58.36 127.00 81.00 Z"
      />
      <circle cx="101" cy="100" r="10" className="fill-[#FFBF12]/10" />
      <circle cx="70.5" cy="64.5" r="3.5" className="fill-[#FFBF12]" />
    </svg>
  );
}

export interface EmptyStateProps {
  isFiltered: boolean;
  filteredMessage: string;
  clearLabel: string;
  onClear: () => void;
  emptyTitle: string;
  emptyDescription: string;
  actionLabel: string;
  onAction: () => void;
}

export function EmptyState({
  isFiltered,
  filteredMessage,
  clearLabel,
  onClear,
  emptyTitle,
  emptyDescription,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  if (isFiltered) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
        <EmptyIllustration className="size-[140px]" />
        <p className="mt-4 font-sans text-[15px] font-medium tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
          {filteredMessage}
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={onClear}
          className="mt-5 h-9 rounded-[4px] border-2 border-[#A3AEB3] bg-white px-4 font-sans text-[14px] font-semibold tracking-[-0.02em] text-[#303237] shadow-none hover:bg-[#F6F8FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] dark:border-[#676D7C] dark:bg-[#202027] dark:text-white dark:hover:bg-[#303237]"
        >
          {clearLabel}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      <EmptyIllustration className="size-[192px]" />
      <h2 className="mt-4 font-heading text-[28px] font-semibold leading-[1.2] tracking-[-0.5px] text-[#303237] dark:text-white">
        {emptyTitle}
      </h2>
      <p className="mt-3 max-w-[404px] font-sans text-[16px] font-medium leading-[1.5] tracking-[-0.04em] text-[#A3AEB3]">
        {emptyDescription}
      </p>
      <Button
        type="button"
        onClick={onAction}
        className="mt-8 inline-flex h-10 items-center gap-1.5 rounded-[4px] bg-[#FF9101] px-4 font-sans text-[16px] font-semibold leading-[20px] tracking-[-0.02em] text-white hover:bg-[#E68200] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#202027]"
      >
        <Plus className="size-5" strokeWidth={2.5} />
        {actionLabel}
      </Button>
    </div>
  );
}
