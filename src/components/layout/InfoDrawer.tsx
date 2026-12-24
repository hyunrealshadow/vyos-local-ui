import { useEffect, useState } from 'react';
import { ChevronDown, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@unrealshadow/ui-kit/components/sheet';
import { ScrollArea } from '@unrealshadow/ui-kit/components/scroll-area';
import { useInfoDrawer } from '@/context/InfoDrawerContext';

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 639px)').matches : false,
  );

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const onChange = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    setIsMobile(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return isMobile;
}

function CollapsibleDetailValue({ value, resetKey }: { value: string; resetKey: string }) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    setExpanded(false);
  }, [resetKey]);

  const isLong = value.length > 100;

  return (
    <div className="flex flex-col items-start gap-1">
      <span
        className={`break-words font-sans font-medium tracking-[-0.04em] text-[#202027] dark:text-white ${
          isLong && !expanded ? 'line-clamp-3' : ''
        }`}
      >
        {value}
      </span>
      {isLong && (
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="inline-flex cursor-pointer items-center gap-1 font-sans text-[12px] font-semibold tracking-[-0.02em] text-[#FF9101] transition-opacity hover:opacity-80"
        >
          <span>{expanded ? t('common.showLess') : t('common.showAll')}</span>
          <ChevronDown
            className={`size-3.5 transition-transform duration-150 ${expanded ? 'rotate-180' : ''}`}
          />
        </button>
      )}
    </div>
  );
}

export function InfoDrawer() {
  const { open, payload, closeDrawer } = useInfoDrawer();
  const { t } = useTranslation();
  const isMobile = useIsMobile();

  return (
    <Sheet open={open} onOpenChange={(next) => !next && closeDrawer()}>
      <SheetContent
        side={isMobile ? 'bottom' : 'right'}
        showCloseButton={false}
        className={
          isMobile
            ? 'flex max-h-[calc(100vh-68px)] w-full max-w-none flex-col gap-0 rounded-t-[8px] border-t border-[#D5E0E7] bg-white p-0 shadow-[0_-4px_24px_rgba(0,0,0,0.12)] dark:border-[#676D7C]/30 dark:bg-[#202027]'
            : 'w-full max-w-[375px] gap-0 border-l border-[#D5E0E7] bg-white p-0 shadow-[0_4px_16px_rgba(0,0,0,0.08)] dark:border-[#303237] dark:bg-[#202027]'
        }
      >
        <SheetHeader
          className={
            isMobile
              ? 'flex shrink-0 flex-row items-center justify-between border-b border-[#D5E0E7] px-6 py-3.5 dark:border-[#454852]'
              : 'flex h-[90px] flex-row items-center justify-between border-b border-[#D5E0E7] px-8 py-0 dark:border-[#454852]'
          }
        >
          <div className="min-w-0 pr-3">
            <SheetTitle className="truncate font-sans text-[18px] font-semibold tracking-[-0.04em] text-[#202027] dark:text-white">
              {payload?.title ?? t('common.details')}
            </SheetTitle>
            {payload?.subtitle && (
              <SheetDescription className="mt-1 truncate font-heading text-[14px] font-normal text-[#676D7C] dark:text-[#A3AEB3]">
                {payload.subtitle}
              </SheetDescription>
            )}
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label={t('common.closePanel')}
            className={
              isMobile
                ? 'flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#F3F5F8] text-[#676D7C] transition-colors hover:bg-[#E7ECF1] hover:text-[#202027] dark:bg-[#303237] dark:text-[#A3AEB3] dark:hover:bg-[#3B3F47] dark:hover:text-white'
                : 'flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#F3F5F8] text-[#676D7C] transition-colors hover:bg-[#E7ECF1] hover:text-[#202027] dark:bg-[#303237] dark:text-[#A3AEB3] dark:hover:bg-[#3B3F47] dark:hover:text-white'
            }
          >
            <X className={isMobile ? 'size-3.5' : 'size-4'} />
          </button>
        </SheetHeader>

        <ScrollArea className={isMobile ? 'min-h-0 flex-1' : 'h-[calc(100vh-90px)]'}>
          <div
            className={
              isMobile
                ? 'flex flex-col gap-5 px-6 py-5'
                : 'flex flex-col gap-6 px-8 py-6'
            }
          >
            {payload?.items.map((item) => (
              <div key={item.label} className="flex flex-col gap-1 text-[14px] leading-normal">
                <span className="font-heading font-normal tracking-[-0.02em] text-[#676D7C] dark:text-[#A3AEB3]">
                  {item.labelKey ? t(item.labelKey) : item.label}
                </span>
                {item.collapsible ? (
                  <CollapsibleDetailValue
                    value={item.value}
                    resetKey={`${payload.title}:${item.label}`}
                  />
                ) : (
                  <span className="break-all font-sans font-medium tracking-[-0.04em] text-[#202027] dark:text-white">
                    {item.value}
                  </span>
                )}
              </div>
            ))}

            {payload?.cardGroups?.map((group) => (
              <div key={group.heading} className="flex flex-col gap-4">
                <span className="font-heading text-[14px] font-normal tracking-[-0.02em] text-[#676D7C] dark:text-[#A3AEB3]">
                  {group.headingKey ? t(group.headingKey) : group.heading}
                </span>
                <div className="flex flex-col gap-4">
                  {group.cards.map((card, cardIdx) => (
                    <div
                      key={`${group.heading}-${cardIdx}`}
                      className="flex flex-col gap-6 rounded-[8px] border border-[#F3F5F8] bg-[#F6F8FA] p-4 dark:border-transparent dark:bg-[#303237]"
                    >
                      {card.map((item) => (
                        <div
                          key={item.label}
                          className="flex flex-col gap-1 text-[14px] leading-normal"
                        >
                          <span className="font-heading font-normal tracking-[-0.02em] text-[#676D7C] dark:text-[#A3AEB3]">
                            {item.labelKey ? t(item.labelKey) : item.label}
                          </span>
                          <span className="break-all font-sans font-medium tracking-[-0.04em] text-[#202027] dark:text-white">
                            {item.value}
                          </span>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>

        {isMobile && (
          <div className="shrink-0 border-t border-[#D5E0E7] dark:border-[#454852]">
            <button
              type="button"
              onClick={closeDrawer}
              className="flex h-[44px] w-full cursor-pointer items-center px-6 font-sans text-[14px] font-medium tracking-[-0.04em] text-[#676D7C] transition-colors hover:bg-[#F6F8FA] hover:text-[#202027] dark:text-[#D5E0E7] dark:hover:bg-[#303237] dark:hover:text-white"
            >
              {t('common.close')}
            </button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
