import { X } from 'lucide-react';
import { toast } from '@unrealshadow/ui-kit/components/sonner';

export function showSuccessToast(title: string, description: string) {
  toast.custom((id) => (
    <div
      role="status"
      className="flex min-h-[90px] w-[calc(100vw-24px)] max-w-[530px] overflow-hidden rounded-[6px] border border-[#47D682] bg-white shadow-[0_4px_16px_rgba(0,0,0,0.08)] sm:w-[530px] dark:bg-[#303237]"
    >
      <div className="flex w-[30px] shrink-0">
        <div className="w-[7px] bg-[#47D682]" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-2 py-[22px]">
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
