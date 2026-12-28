import type { ButtonHTMLAttributes, Ref } from 'react';
import { Loader2 } from 'lucide-react';

export type VyosButtonVariant = 'primary' | 'danger' | 'success' | 'neutral' | 'outline';
export type VyosButtonSize = 'md' | 'sm';

const BASE_CLASS =
  'inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-[4px] font-sans font-semibold tracking-[-0.02em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] disabled:cursor-not-allowed';

const SIZE_CLASS: Record<VyosButtonSize, string> = {
  md: 'h-10 px-4 text-[16px] leading-[20px] [&_svg]:size-5',
  sm: 'h-8 px-2.5 text-[14px] leading-[20px] [&_svg]:size-[18px]',
};

const VARIANT_CLASS: Record<VyosButtonVariant, string> = {
  primary:
    'bg-[#FF9101] text-white hover:bg-[#FFBF12] active:bg-[#FFF5DB] active:text-[#FF9101] disabled:opacity-25 dark:text-[#303237] dark:hover:bg-[#FFBF12] dark:active:bg-[#FF9101]/20 dark:active:text-[#FF9101] dark:disabled:opacity-35',
  danger:
    'bg-[#F65555] text-white hover:bg-[#FF8C8C] active:bg-[#FFE5E6] active:text-[#F65555] disabled:opacity-25 dark:text-[#303237] dark:hover:bg-[#FF8C8C] dark:active:bg-[#F65555]/20 dark:active:text-[#F65555] dark:disabled:opacity-35',
  success:
    'bg-[#47D682] text-white hover:bg-[#93EBB8] active:bg-[#D9FCE8] active:text-[#47D682] disabled:opacity-25 dark:text-[#303237] dark:hover:bg-[#93EBB8] dark:active:bg-[#47D682]/20 dark:active:text-[#47D682] dark:disabled:opacity-35',
  neutral:
    'bg-[#202027] text-white hover:bg-[#676D7C] disabled:bg-[#D5E0E7] dark:bg-white dark:text-[#303237] dark:hover:bg-[#D5E0E7] dark:disabled:opacity-35',
  outline:
    'border-2 border-[#A3AEB3] bg-white text-[#303237] hover:border-[#676D7C] active:border-[#D5E0E7] active:text-[#A3AEB3] disabled:opacity-25 dark:border-[#676D7C] dark:bg-[#202027] dark:text-white dark:hover:border-[#A3AEB3] dark:active:text-[#A3AEB3] dark:disabled:opacity-25',
};

export function vyosButtonClass({
  variant = 'primary',
  size = 'md',
  className,
}: {
  variant?: VyosButtonVariant;
  size?: VyosButtonSize;
  className?: string;
} = {}): string {
  return [BASE_CLASS, SIZE_CLASS[size], VARIANT_CLASS[variant], className]
    .filter(Boolean)
    .join(' ');
}

export interface VyosButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: VyosButtonVariant;
  size?: VyosButtonSize;
  loading?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

export function VyosButton({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  type = 'button',
  className,
  children,
  ref,
  ...props
}: VyosButtonProps) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={vyosButtonClass({ variant, size, className })}
      {...props}
    >
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}
