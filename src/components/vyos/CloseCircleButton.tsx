import { X } from 'lucide-react';

export interface CloseCircleButtonProps {
  onClick: () => void;
  ariaLabel: string;
  size?: 'sm' | 'md';
  className?: string;
}

export function CloseCircleButton({
  onClick,
  ariaLabel,
  size = 'md',
  className,
}: CloseCircleButtonProps) {
  const sizeClass = size === 'sm' ? 'size-6' : 'size-8';
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className={[
        'flex shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#F3F5F8] text-[#676D7C] transition-colors hover:bg-[#E7ECF1] hover:text-[#202027] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] dark:bg-[#303237] dark:text-[#A3AEB3] dark:hover:bg-[#3C3F47] dark:hover:text-white',
        sizeClass,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <X
        className={size === 'sm' ? 'size-3.5' : 'size-4'}
        strokeWidth={size === 'sm' ? 2.5 : 2.25}
      />
    </button>
  );
}
