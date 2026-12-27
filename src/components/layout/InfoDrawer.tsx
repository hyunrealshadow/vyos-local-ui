import { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ResponsiveDrawer } from '@/components/vyos';
import { useInfoDrawer } from '@/context/InfoDrawerContext';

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
          className="inline-flex cursor-pointer items-center gap-1 rounded-[2px] font-sans text-[12px] font-semibold tracking-[-0.02em] text-[#FF9101] transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101]"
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

  return (
    <ResponsiveDrawer
      open={open}
      onClose={closeDrawer}
      title={payload?.title ?? t('common.details')}
      subtitle={payload?.subtitle}
      closePanelLabel={t('common.closePanel')}
      closeLabel={t('common.close')}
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
    </ResponsiveDrawer>
  );
}
