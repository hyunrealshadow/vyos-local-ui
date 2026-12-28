import type { Ref } from 'react';
import {
  Button,
  buttonVariants,
  type ButtonProps,
} from '@unrealshadow/ui-kit/components/button';

export type VyosButtonVariant = 'primary' | 'danger' | 'success' | 'neutral' | 'outline';
export type VyosButtonSize = 'md' | 'sm';

const UI_KIT_VARIANT: Record<VyosButtonVariant, NonNullable<ButtonProps['variant']>> = {
  primary: 'default',
  danger: 'default',
  success: 'default',
  neutral: 'default',
  outline: 'outline',
};

const UI_KIT_SIZE: Record<VyosButtonSize, NonNullable<ButtonProps['size']>> = {
  md: 'lg',
  sm: 'sm',
};

const VYOS_BASE_CLASS =
  'cursor-pointer rounded-[4px] font-sans font-semibold tracking-[-0.02em] shadow-none focus-visible:ring-2 focus-visible:ring-[#FF9101]';

const VYOS_SIZE_CLASS: Record<VyosButtonSize, string> = {
  md: 'h-10 gap-1.5 px-4 text-[16px] leading-[20px] [&_svg:not([class*="size-"])]:size-5',
  sm: 'h-8 gap-1.5 px-2.5 text-[14px] leading-[20px] [&_svg:not([class*="size-"])]:size-[18px]',
};

const VYOS_VARIANT_CLASS: Record<VyosButtonVariant, string> = {
  primary:
    'border-transparent bg-[#FF9101] text-white not-disabled:not-data-disabled:not-aria-disabled:hover:bg-[#FFBF12] not-disabled:not-data-disabled:not-aria-disabled:active:bg-[#FFF5DB] not-disabled:not-data-disabled:not-aria-disabled:active:text-[#FF9101] disabled:opacity-25 data-disabled:opacity-25 aria-disabled:opacity-25 dark:text-white dark:not-disabled:not-data-disabled:not-aria-disabled:hover:bg-[#FFBF12] dark:not-disabled:not-data-disabled:not-aria-disabled:active:bg-[#FF9101]/20 dark:not-disabled:not-data-disabled:not-aria-disabled:active:text-[#FF9101] dark:disabled:opacity-35 dark:data-disabled:opacity-35 dark:aria-disabled:opacity-35',
  danger:
    'border-transparent bg-[#F65555] text-white not-disabled:not-data-disabled:not-aria-disabled:hover:bg-[#FF8C8C] not-disabled:not-data-disabled:not-aria-disabled:active:bg-[#FFE5E6] not-disabled:not-data-disabled:not-aria-disabled:active:text-[#F65555] disabled:opacity-25 data-disabled:opacity-25 aria-disabled:opacity-25 dark:text-[#303237] dark:not-disabled:not-data-disabled:not-aria-disabled:hover:bg-[#FF8C8C] dark:not-disabled:not-data-disabled:not-aria-disabled:active:bg-[#F65555]/20 dark:not-disabled:not-data-disabled:not-aria-disabled:active:text-[#F65555] dark:disabled:opacity-35 dark:data-disabled:opacity-35 dark:aria-disabled:opacity-35',
  success:
    'border-transparent bg-[#47D682] text-white not-disabled:not-data-disabled:not-aria-disabled:hover:bg-[#93EBB8] not-disabled:not-data-disabled:not-aria-disabled:active:bg-[#D9FCE8] not-disabled:not-data-disabled:not-aria-disabled:active:text-[#47D682] disabled:opacity-25 data-disabled:opacity-25 aria-disabled:opacity-25 dark:text-[#303237] dark:not-disabled:not-data-disabled:not-aria-disabled:hover:bg-[#93EBB8] dark:not-disabled:not-data-disabled:not-aria-disabled:active:bg-[#47D682]/20 dark:not-disabled:not-data-disabled:not-aria-disabled:active:text-[#47D682] dark:disabled:opacity-35 dark:data-disabled:opacity-35 dark:aria-disabled:opacity-35',
  neutral:
    'border-transparent bg-[#202027] text-white not-disabled:not-data-disabled:not-aria-disabled:hover:bg-[#676D7C] not-disabled:not-data-disabled:not-aria-disabled:active:bg-[#454852] disabled:bg-[#D5E0E7] disabled:opacity-100 data-disabled:bg-[#D5E0E7] data-disabled:opacity-100 dark:bg-white dark:text-[#303237] dark:not-disabled:not-data-disabled:not-aria-disabled:hover:bg-[#D5E0E7] dark:not-disabled:not-data-disabled:not-aria-disabled:active:bg-[#A3AEB3] dark:disabled:opacity-35 dark:data-disabled:opacity-35',
  outline:
    'border-2 border-[#A3AEB3] bg-white text-[#303237] not-disabled:not-data-disabled:not-aria-disabled:hover:border-[#676D7C] not-disabled:not-data-disabled:not-aria-disabled:hover:bg-white not-disabled:not-data-disabled:not-aria-disabled:active:border-[#D5E0E7] not-disabled:not-data-disabled:not-aria-disabled:active:bg-white not-disabled:not-data-disabled:not-aria-disabled:active:text-[#A3AEB3] disabled:opacity-25 data-disabled:opacity-25 aria-disabled:opacity-25 dark:border-[#676D7C] dark:bg-[#202027] dark:text-white dark:not-disabled:not-data-disabled:not-aria-disabled:hover:border-[#A3AEB3] dark:not-disabled:not-data-disabled:not-aria-disabled:hover:bg-[#202027] dark:not-disabled:not-data-disabled:not-aria-disabled:active:bg-[#202027] dark:not-disabled:not-data-disabled:not-aria-disabled:active:text-[#A3AEB3] dark:disabled:opacity-25 dark:data-disabled:opacity-25 dark:aria-disabled:opacity-25',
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
  return buttonVariants({
    variant: UI_KIT_VARIANT[variant],
    size: UI_KIT_SIZE[size],
    className: [
      VYOS_BASE_CLASS,
      VYOS_SIZE_CLASS[size],
      VYOS_VARIANT_CLASS[variant],
      className,
    ]
      .filter(Boolean)
      .join(' '),
  });
}

export interface VyosButtonProps extends Omit<ButtonProps, 'variant' | 'size'> {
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
    <Button
      ref={ref}
      type={type}
      variant={UI_KIT_VARIANT[variant]}
      size={UI_KIT_SIZE[size]}
      loading={loading}
      disabled={disabled}
      className={[
        VYOS_BASE_CLASS,
        VYOS_SIZE_CLASS[size],
        VYOS_VARIANT_CLASS[variant],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {children}
    </Button>
  );
}
