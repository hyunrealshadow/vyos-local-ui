import { X } from 'lucide-react';
import { toast } from '@unrealshadow/ui-kit/components/sonner';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

const VARIANT_BORDER: Record<ToastVariant, string> = {
  success: 'border-[#47D682]',
  error: 'border-[#F65555]',
  warning: 'border-[#FFBF12]',
  info: 'border-[#A3AEB3]',
};

const VARIANT_STRIPE: Record<ToastVariant, string> = {
  success: 'bg-[#47D682]/30',
  error: 'bg-[#F65555]/30',
  warning: 'bg-[#FFBF12]/30',
  info: 'bg-[#A3AEB3]/30',
};

const VARIANT_EDGE: Record<ToastVariant, string> = {
  success: 'bg-[#47D682]',
  error: 'bg-[#F65555]',
  warning: 'bg-[#FFBF12]',
  info: 'bg-[#A3AEB3]',
};

export function showToast(variant: ToastVariant, title: string, description: string) {
  toast.custom((id) => (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`flex min-h-[90px] w-[calc(100vw-24px)] max-w-[530px] overflow-hidden rounded-[6px] border bg-white shadow-[var(--vyos-shadow-notification)] sm:w-[530px] dark:bg-[#303237] ${VARIANT_BORDER[variant]}`}
    >
      <div className={`flex w-[30px] shrink-0 ${VARIANT_STRIPE[variant]}`}>
        <div className={`w-[7px] ${VARIANT_EDGE[variant]}`} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-2 py-[22px] pl-4">
        <p className="font-heading text-[16px] font-semibold leading-[1.125] tracking-[-0.5px] text-[#303237] dark:text-white">
          {title}
        </p>
        <p className="font-sans text-[14px] font-normal leading-[1.43] tracking-[-0.04em] text-[#676D7C] dark:text-[#D5E0E7]">
          {description}
        </p>
      </div>
      <div className="flex w-[40px] shrink-0 items-start justify-center pt-2.5">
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
