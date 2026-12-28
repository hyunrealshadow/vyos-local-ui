import type { FormEvent, ReactNode } from 'react';
import { Dialog, DialogContent, DialogTitle } from '@unrealshadow/ui-kit/components/dialog';
import { Sheet, SheetContent, SheetTitle } from '@unrealshadow/ui-kit/components/sheet';
import { useIsMobile } from '@/hooks/useMediaQuery';
import { CloseCircleButton } from './CloseCircleButton';
import { VyosButton } from './VyosButton';

export interface ResponsiveModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  submitLabel: string;
  cancelLabel: string;
  closeLabel: string;
  submitDisabled?: boolean;
  onSubmit: (e: FormEvent) => void;
  footerExtra?: ReactNode;
  children: ReactNode;
}

export function ResponsiveModal({
  open,
  onOpenChange,
  title,
  submitLabel,
  cancelLabel,
  closeLabel,
  submitDisabled = false,
  onSubmit,
  footerExtra,
  children,
}: ResponsiveModalProps) {
  const isMobile = useIsMobile();

  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="bottom"
          showCloseButton={false}
          className="flex max-h-[90vh] flex-col gap-0 overflow-visible rounded-t-[8px] border-t border-[#D5E0E7] bg-white p-0 dark:border-[#676D7C]/30 dark:bg-[#202027]"
        >
          <form onSubmit={onSubmit} className="flex flex-col">
            <div className="flex items-center justify-between border-b border-[#D5E0E7] px-5 py-3.5 dark:border-[#676D7C]/30">
              <SheetTitle className="font-heading text-[18px] font-semibold tracking-[-0.04em] text-[#303237] dark:text-white">
                {title}
              </SheetTitle>
              <CloseCircleButton
                size="sm"
                onClick={() => onOpenChange(false)}
                ariaLabel={closeLabel}
              />
            </div>

            <div className="px-5 py-4">
              <div className="flex flex-col gap-4">{children}</div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 border-t border-[#D5E0E7] px-5 pt-3.5 pb-5 dark:border-[#303237]">
              <VyosButton type="submit" disabled={submitDisabled}>
                {submitLabel}
              </VyosButton>
              <VyosButton variant="outline" onClick={() => onOpenChange(false)}>
                {cancelLabel}
              </VyosButton>
            </div>
          </form>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="overflow-visible rounded-[4px] border-0 bg-white p-0 shadow-[0_8px_32px_rgba(0,0,0,0.16)] ring-0 sm:max-w-[584px] dark:bg-[#202027] [&>div]:gap-0 [&>div]:p-0"
      >
        <form onSubmit={onSubmit} className="relative flex flex-col">
          <CloseCircleButton
            size="md"
            onClick={() => onOpenChange(false)}
            ariaLabel={closeLabel}
            className="absolute top-7 right-6 sm:top-8 sm:right-10"
          />

          <div className="px-6 pt-8 pb-8 sm:px-16 sm:pt-10 sm:pb-10">
            <DialogTitle className="font-heading text-[28px] font-semibold leading-[1.2] tracking-[-0.5px] text-[#303237] dark:text-white">
              {title}
            </DialogTitle>

            <div className="mt-7 flex flex-col gap-5">{children}</div>
          </div>

          <div className="flex h-[96px] items-center justify-between border-t border-[#D5E0E7] px-6 sm:px-16 dark:border-[#303237]">
            <div className="flex items-center gap-5">
              <VyosButton type="submit" disabled={submitDisabled}>
                {submitLabel}
              </VyosButton>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="cursor-pointer rounded-[4px] bg-transparent p-0 font-sans text-[14px] font-semibold tracking-[-0.04em] text-[#303237] transition-colors hover:text-[#FF9101] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] dark:text-[#D5E0E7] dark:hover:text-white"
              >
                {cancelLabel}
              </button>
            </div>

            {footerExtra}
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
