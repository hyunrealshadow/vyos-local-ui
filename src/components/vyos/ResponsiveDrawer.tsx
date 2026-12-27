import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { ScrollArea } from '@unrealshadow/ui-kit/components/scroll-area';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@unrealshadow/ui-kit/components/sheet';
import { useIsMobile } from '@/hooks/useMediaQuery';

export interface ResponsiveDrawerProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  subtitle?: ReactNode;
  titleIcon?: ReactNode;
  closePanelLabel: string;
  closeLabel: string;
  footer?: ReactNode;
  children: ReactNode;
}

export function ResponsiveDrawer({
  open,
  onClose,
  title,
  subtitle,
  titleIcon,
  closePanelLabel,
  closeLabel,
  footer,
  children,
}: ResponsiveDrawerProps) {
  const isMobile = useIsMobile();

  return (
    <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
      <SheetContent
        side={isMobile ? 'bottom' : 'right'}
        showCloseButton={false}
        className={
          isMobile
            ? 'flex max-h-[calc(100vh-68px)] w-full max-w-none flex-col gap-0 rounded-t-[8px] border-t border-[#D5E0E7] bg-white p-0 shadow-[0_-4px_24px_rgba(0,0,0,0.12)] dark:border-[#676D7C]/30 dark:bg-[#202027]'
            : 'flex w-full max-w-[375px] flex-col gap-0 border-l border-[#F1F2F3] bg-white p-0 shadow-[0_4px_16px_rgba(0,0,0,0.08)] dark:border-[#303237] dark:bg-[#202027]'
        }
      >
        <SheetHeader
          className={
            isMobile
              ? 'flex shrink-0 flex-row items-center justify-between border-b border-[#D5E0E7] px-6 py-3.5 dark:border-[#454852]'
              : 'flex h-[90px] shrink-0 flex-row items-center justify-between border-b border-[#D5E0E7] px-8 py-0 dark:border-[#454852]'
          }
        >
          <div className="min-w-0 pr-3">
            <div className="flex items-center gap-2">
              {titleIcon}
              <SheetTitle className="truncate font-sans text-[18px] font-semibold tracking-[-0.04em] text-[#202027] dark:text-white">
                {title}
              </SheetTitle>
            </div>
            {subtitle && (
              <SheetDescription className="mt-1 truncate font-heading text-[14px] font-normal text-[#676D7C] dark:text-[#A3AEB3]">
                {subtitle}
              </SheetDescription>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={closePanelLabel}
            className={
              isMobile
                ? 'flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#F3F5F8] text-[#676D7C] transition-colors hover:bg-[#E7ECF1] hover:text-[#202027] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] dark:bg-[#303237] dark:text-[#A3AEB3] dark:hover:bg-[#3B3F47] dark:hover:text-white'
                : 'flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#F3F5F8] text-[#676D7C] transition-colors hover:bg-[#E7ECF1] hover:text-[#202027] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] dark:bg-[#303237] dark:text-[#A3AEB3] dark:hover:bg-[#3B3F47] dark:hover:text-white'
            }
          >
            <X className={isMobile ? 'size-3.5' : 'size-4'} />
          </button>
        </SheetHeader>

        <ScrollArea className="min-h-0 flex-1">
          <div
            className={
              isMobile ? 'flex flex-col gap-5 px-6 py-5' : 'flex flex-col gap-6 px-8 py-6'
            }
          >
            {children}
          </div>
        </ScrollArea>

        {footer}

        {isMobile && (
          <div className="shrink-0 border-t border-[#D5E0E7] dark:border-[#454852]">
            <button
              type="button"
              onClick={onClose}
              className="flex h-[44px] w-full cursor-pointer items-center gap-2 px-6 font-sans text-[14px] font-medium tracking-[-0.04em] text-[#676D7C] transition-colors hover:bg-[#F6F8FA] hover:text-[#202027] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#FF9101] dark:text-[#D5E0E7] dark:hover:bg-[#303237] dark:hover:text-white"
            >
              <X className="size-4 shrink-0 text-[#676D7C] dark:text-[#A3AEB3]" />
              {closeLabel}
            </button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
