import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { toast } from '@unrealshadow/ui-kit/components/sonner';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

const VARIANT_BORDER: Record<ToastVariant, string> = {
  success: 'border-[#47D682]',
  error: 'border-[#F65555]',
  warning: 'border-[#FFBF12]',
  info: 'border-[#A3AEB3] dark:border-[#676D7C]',
};

const VARIANT_EDGE: Record<ToastVariant, string> = {
  success: 'bg-[#47D682]',
  error: 'bg-[#F65555]',
  warning: 'bg-[#FFBF12]',
  info: 'bg-[#A3AEB3]',
};

const VARIANT_ICON_COLOR: Record<ToastVariant, string> = {
  success: 'text-[#47D682]',
  error: 'text-[#F65555]',
  warning: 'text-[#FFBF12]',
  info: 'text-[#A3AEB3]',
};

const VARIANT_ICON = {
  success: CheckCircle2,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
} as const;

export function showToast(variant: ToastVariant, title: string, description: string) {
  const Icon = VARIANT_ICON[variant];
  toast.custom((id) => (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`flex w-[calc(100vw-24px)] max-w-[351px] overflow-hidden rounded-[6px] border bg-white shadow-[var(--vyos-shadow-notification)] lg:min-h-[48px] lg:w-full lg:max-w-none lg:rounded-[4px] dark:bg-[#303237] ${VARIANT_BORDER[variant]}`}
    >
      <div className={`w-[6px] shrink-0 self-stretch ${VARIANT_EDGE[variant]}`} />
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-1 py-3 pl-4 pr-2 lg:flex-row lg:items-center lg:justify-start lg:gap-2 lg:py-2.5 lg:pl-[18px] lg:pr-2">
        <Icon
          aria-hidden="true"
          className={`hidden size-4 shrink-0 lg:block ${VARIANT_ICON_COLOR[variant]}`}
        />
        <p className="font-heading text-[15px] font-semibold leading-[20px] tracking-[-0.02em] text-[#303237] lg:shrink-0 lg:whitespace-nowrap lg:font-sans lg:text-[14px] dark:text-white">
          {title}
        </p>
        <p className="font-sans text-[13px] font-normal leading-[18px] tracking-[-0.02em] text-[#676D7C] lg:text-[14px] lg:leading-[20px] dark:text-[#D5E0E7]">
          {description}
        </p>
      </div>
      <div className="flex shrink-0 items-start pt-2.5 pr-2.5 lg:items-center lg:py-0 lg:pl-2 lg:pr-4">
        <button
          type="button"
          onClick={() => toast.dismiss(id)}
          aria-label="Close notification"
          className="flex size-5 cursor-pointer items-center justify-center rounded-[2px] text-[#A3AEB3] transition-colors hover:text-[#303237] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] dark:text-[#676D7C] dark:hover:text-white"
        >
          <X className="size-4" strokeWidth={2.25} />
        </button>
      </div>
    </div>
  ));
}

export function showSuccessToast(title: string, description: string) {
  showToast('success', title, description);
}

export function showErrorToast(title: string, description: string) {
  showToast('error', title, description);
}

export function showWarningToast(title: string, description: string) {
  showToast('warning', title, description);
}

export function showInfoToast(title: string, description: string) {
  showToast('info', title, description);
}
