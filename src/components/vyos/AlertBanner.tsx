import type { ReactNode } from 'react';
import { Info, X } from 'lucide-react';

export type AlertBannerVariant = 'error' | 'warning' | 'success' | 'info';

export interface AlertBannerProps {
  variant?: AlertBannerVariant;
  inline?: boolean;
  title?: ReactNode;
  children?: ReactNode;
  codeBlock?: string;
  action?: ReactNode;
  onDismiss?: () => void;
  dismissLabel?: string;
  className?: string;
}

const CONTAINER_CLASS: Record<AlertBannerVariant, string> = {
  error: 'border-[#EB5757]/20 bg-[#EB5757]/[0.16]',
  warning: 'border-[#FFCA28]/30 bg-[#FFCA28]/[0.16]',
  success: 'border-[#47D682]/30 bg-[#47D682]/[0.16]',
  info: 'border-[#D5E0E7] bg-[#FAFBFB] dark:border-[#676D7C] dark:bg-[#303237]',
};

const ICON_CLASS: Record<AlertBannerVariant, string> = {
  error: 'text-[#F65555]',
  warning: 'text-[#FFBF12]',
  success: 'text-[#47D682]',
  info: 'text-[#A3AEB3]',
};

export function AlertBanner({
  variant = 'info',
  inline = false,
  title,
  children,
  codeBlock,
  action,
  onDismiss,
  dismissLabel = 'Dismiss',
  className,
}: AlertBannerProps) {
  return (
    <div
      role={variant === 'error' || variant === 'warning' ? 'alert' : 'status'}
      className={[
        'flex justify-between gap-3 rounded-[4px] border',
        inline
          ? 'min-h-[52px] items-center px-5 py-3'
          : 'flex-wrap items-start px-4 py-3',
        CONTAINER_CLASS[variant],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div
        className={[
          'flex min-w-0 flex-1 gap-2.5',
          inline ? 'items-center' : 'items-start',
        ].join(' ')}
      >
        <Info
          className={[
            'size-4 shrink-0',
            inline ? '' : 'mt-0.5',
            ICON_CLASS[variant],
          ]
            .filter(Boolean)
            .join(' ')}
        />
        <div
          className={
            inline
              ? 'flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-2'
              : 'flex min-w-0 flex-1 flex-col gap-1'
          }
        >
          {title && (
            <p
              className={[
                'font-sans text-[14px] font-semibold leading-[20px] tracking-[-0.02em] text-[#303237] dark:text-white',
                inline ? 'shrink-0' : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              {title}
            </p>
          )}
          {children && (
            <div
              className={
                inline
                  ? 'min-w-0 truncate font-sans text-[14px] font-normal leading-[20px] tracking-[-0.02em] text-[#676D7C] dark:text-[#D5E0E7]'
                  : 'font-sans text-[14px] font-medium leading-[20px] tracking-[-0.02em] text-[#303237] dark:text-[#F3F5F8]'
              }
            >
              {children}
            </div>
          )}
          {codeBlock && (
            <pre className="mt-2 overflow-x-auto rounded-[4px] bg-[#202027] p-2.5 font-mono text-[12px] text-[#FFBF12]">
              {codeBlock}
            </pre>
          )}
        </div>
      </div>

      {(action || onDismiss) && (
        <div className="flex shrink-0 items-center gap-2">
          {action}
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label={dismissLabel}
              className="flex size-5 cursor-pointer items-center justify-center rounded-[2px] text-[#A3AEB3] transition-colors hover:text-[#303237] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] dark:hover:text-white"
            >
              <X className="size-4" strokeWidth={2.25} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
