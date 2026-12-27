import { useRef, useState, type ReactNode } from 'react';
import { Button } from '@unrealshadow/ui-kit/components/button';
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from '@unrealshadow/ui-kit/components/popover';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@unrealshadow/ui-kit/components/sheet';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@unrealshadow/ui-kit/components/tooltip';
import { useIsMobile } from '@/hooks/useMediaQuery';

export interface ConfirmActionProps {
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  confirmTone: 'danger' | 'success' | 'warning';
  ariaLabel: string;
  tooltip?: string;
  disabled?: boolean;
  onConfirm: () => void;
  children: ReactNode;
}

const CONFIRM_BTN_CLASS: Record<ConfirmActionProps['confirmTone'], string> = {
  danger: 'bg-[#F65555] text-white hover:bg-[#E04343] dark:text-[#303237]',
  success: 'bg-[#47D682] text-white hover:bg-[#38C070] dark:text-[#303237]',
  warning: 'bg-[#FF9101] text-white hover:bg-[#E68200] dark:text-[#303237]',
};

const TRIGGER_TONE_CLASS: Record<ConfirmActionProps['confirmTone'], string> = {
  danger:
    'hover:bg-[#F65555]/12 hover:text-[#DC3B3B] focus-visible:text-[#DC3B3B] dark:hover:bg-[#F65555]/20 dark:hover:text-[#FF7070] dark:focus-visible:text-[#FF7070]',
  warning:
    'hover:bg-[#F65555]/12 hover:text-[#DC3B3B] focus-visible:text-[#DC3B3B] dark:hover:bg-[#F65555]/20 dark:hover:text-[#FF7070] dark:focus-visible:text-[#FF7070]',
  success:
    'hover:bg-[#47D682]/15 hover:text-[#1F8A4C] focus-visible:text-[#1F8A4C] dark:hover:bg-[#47D682]/20 dark:hover:text-[#47D682] dark:focus-visible:text-[#47D682]',
};

const TRIGGER_BASE_CLASS =
  'group inline-flex size-6 cursor-pointer items-center justify-center rounded-[4px] text-[#7A8291] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-40 dark:text-[#A3AEB3] dark:focus-visible:ring-offset-[#202027]';

export function ConfirmAction({
  message,
  confirmLabel,
  cancelLabel,
  confirmTone,
  ariaLabel,
  tooltip,
  disabled = false,
  onConfirm,
  children,
}: ConfirmActionProps) {
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(false);
  const [tooltipOpen, setTooltipOpen] = useState(false);
  const cancelBtnRef = useRef<HTMLButtonElement | null>(null);

  const handleConfirm = () => {
    setOpen(false);
    onConfirm();
  };

  const triggerClass = `${TRIGGER_BASE_CLASS} ${TRIGGER_TONE_CLASS[confirmTone]}`;

  if (isMobile) {
    return (
      <>
        <button
          type="button"
          disabled={disabled}
          aria-label={ariaLabel}
          onClick={(e) => {
            e.stopPropagation();
            setOpen(true);
          }}
          className={triggerClass}
        >
          {children}
        </button>

        <Sheet open={open} onOpenChange={setOpen}>
          <SheetContent
            side="bottom"
            showCloseButton={false}
            className="flex flex-col gap-0 rounded-t-[8px] border-t border-[#D5E0E7] bg-white p-0 dark:border-[#676D7C]/30 dark:bg-[#202027]"
          >
            <div className="px-5 pt-5 pb-4">
              <SheetTitle className="sr-only">{ariaLabel}</SheetTitle>
              <SheetDescription className="font-sans text-[15px] font-medium leading-[1.45] tracking-[-0.03em] text-[#303237] dark:text-white">
                {message}
              </SheetDescription>
            </div>
            <div className="grid grid-cols-2 gap-2.5 border-t border-[#D5E0E7] px-5 pt-3.5 pb-5 dark:border-[#303237]">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                className="h-10 rounded-[4px] border-2 border-[#A3AEB3] bg-white font-sans text-[16px] font-semibold tracking-[-0.02em] text-[#303237] shadow-none hover:bg-[#F6F8FA] dark:border-[#676D7C] dark:bg-[#202027] dark:text-white dark:hover:bg-[#303237]"
              >
                {cancelLabel}
              </Button>
              <Button
                type="button"
                onClick={handleConfirm}
                className={`h-10 rounded-[4px] font-sans text-[16px] font-semibold tracking-[-0.02em] ${CONFIRM_BTN_CLASS[confirmTone]}`}
              >
                {confirmLabel}
              </Button>
            </div>
          </SheetContent>
        </Sheet>
      </>
    );
  }

  const tooltipText = tooltip ?? ariaLabel;

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setTooltipOpen(false);
      }}
    >
      <Tooltip open={!open && tooltipOpen} onOpenChange={setTooltipOpen}>
        <TooltipTrigger
          render={
            <PopoverTrigger
              type="button"
              disabled={disabled}
              aria-label={ariaLabel}
              onClick={(e) => {
                e.stopPropagation();
              }}
              className={triggerClass}
            />
          }
        >
          {children}
        </TooltipTrigger>
        <TooltipContent side="top" sideOffset={6}>
          {tooltipText}
        </TooltipContent>
      </Tooltip>

      <PopoverContent
        side="top"
        align="end"
        sideOffset={10}
        role="alertdialog"
        initialFocus={cancelBtnRef}
        onClick={(e) => e.stopPropagation()}
        className="group/popover relative w-[273px] gap-0 overflow-visible rounded-[6px] border border-[#D5E0E7] bg-white p-4 text-left shadow-[0_8px_24px_rgba(0,0,0,0.12)] ring-0 dark:border-[#454852] dark:bg-[#303237] dark:shadow-[0_8px_24px_rgba(0,0,0,0.5)]"
      >
        <PopoverTitle className="sr-only">{ariaLabel}</PopoverTitle>
        <PopoverDescription className="font-sans text-[13px] font-medium leading-[1.45] tracking-[-0.02em] text-[#303237] dark:text-[#F3F5F8]">
          {message}
        </PopoverDescription>
        <div className="mt-4 flex items-center justify-end gap-2.5">
          <Button
            ref={cancelBtnRef}
            type="button"
            variant="outline"
            onClick={() => setOpen(false)}
            className="h-8 rounded-[4px] border-2 border-[#A3AEB3] bg-white px-3 font-sans text-[13px] font-semibold tracking-[-0.02em] text-[#303237] shadow-none hover:bg-[#F6F8FA] dark:border-[#676D7C] dark:bg-transparent dark:text-white dark:hover:bg-[#3C3F47]"
          >
            {cancelLabel}
          </Button>
          <Button
            type="button"
            onClick={handleConfirm}
            className={`h-8 rounded-[4px] px-3 font-sans text-[13px] font-semibold tracking-[-0.02em] ${CONFIRM_BTN_CLASS[confirmTone]}`}
          >
            {confirmLabel}
          </Button>
        </div>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-[7px] size-2.5 rotate-45 border-[#D5E0E7] bg-white dark:border-[#454852] dark:bg-[#303237] group-data-[side=top]/popover:-bottom-[5.5px] group-data-[side=top]/popover:border-r group-data-[side=top]/popover:border-b group-data-[side=bottom]/popover:-top-[5.5px] group-data-[side=bottom]/popover:border-t group-data-[side=bottom]/popover:border-l"
        />
      </PopoverContent>
    </Popover>
  );
}
