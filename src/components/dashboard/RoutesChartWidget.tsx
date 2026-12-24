import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { RoutesWidgetData } from '@/api/types';
import { useTheme } from '@/context/ThemeContext';

interface RoutesChartWidgetProps {
  data: RoutesWidgetData;
}

export function RoutesChartWidget({ data }: RoutesChartWidgetProps) {
  const [family, setFamily] = useState<'ipv4' | 'ipv6'>('ipv4');
  const { theme } = useTheme();
  const { t } = useTranslation();

  const items = family === 'ipv4' ? data.ipv4 : data.ipv6;
  const total = family === 'ipv4' ? data.ipv4Total : data.ipv6Total;

  return (
    <div className="flex h-full min-h-[244px] flex-col">
      {/* Header tabs + Total */}
      <div className="flex items-center justify-between border-b border-[#D5E0E7] dark:border-[#303237]">
        <div className="flex items-center gap-4" role="tablist" aria-label={t('dashboard.routeIpVersion')}>
          {(['ipv4', 'ipv6'] as const).map((tab) => {
            const active = family === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFamily(tab)}
                className={`-mb-px cursor-pointer border-b-2 py-[10px] font-sans text-[16px] font-medium leading-[20px] tracking-[-0.04em] transition-colors ${
                  active
                    ? 'border-[#FF9101] text-[#202027] dark:text-white'
                    : 'border-transparent text-[#676D7C] hover:text-[#202027] dark:text-[#A3AEB3] dark:hover:text-white'
                }`}
              >
                {tab === 'ipv4' ? 'IPv4' : 'IPv6'}
              </button>
            );
          })}
        </div>

        <p className="font-sans text-[14px] font-medium tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
          {t('dashboard.totalWithCount')}{' '}
          <span className="font-semibold text-[#202027] dark:text-white">{total}</span>
        </p>
      </div>

      {/* Chart body */}
      <div className="mt-4 flex flex-1 flex-col">
        <div className="grid grid-cols-[64px_1fr] items-stretch">
          {/* Legend column */}
          <div className="flex flex-col justify-between gap-[2px] py-[2px] pr-2">
            {items.map((row) => (
              <span
                key={row.protocol}
                className="flex h-[16px] items-center font-sans text-[12px] leading-[14px] tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]"
              >
                {row.protocol}
              </span>
            ))}
          </div>

          {/* Plot area */}
          <div className="relative border-b border-[#D5E0E7] py-[2px] dark:border-[#303237]">
            {/* Vertical dashed gridlines */}
            <div className="pointer-events-none absolute inset-0 flex justify-between px-1">
              {data.xTicks.map((tick) => (
                <div
                  key={tick}
                  className="h-full w-px border-l border-dashed border-[#D5E0E7]/80 dark:border-[#454852]/70"
                />
              ))}
            </div>

            {/* Horizontal bars */}
            <div className="relative z-10 flex flex-col justify-between gap-[2px]">
              {items.map((row) => {
                const widthPct = Math.max(2, Math.min(100, (row.count / data.maxTick) * 100));
                const insideLabel = widthPct > 84;
                return (
                  <div
                    key={row.protocol}
                    className="group relative flex h-[16px] items-center"
                    title={t('dashboard.routeTooltip', {
                      protocol: row.protocol,
                      count: row.count,
                    })}
                  >
                    <div
                      className="relative h-[15px] rounded-[2px] transition-[width,filter] duration-200 group-hover:brightness-95 dark:group-hover:brightness-110"
                      style={{
                        width: `${widthPct}%`,
                        backgroundColor:
                          theme === 'dark' ? row.barBgDark : row.barBgLight,
                      }}
                    >
                      <span
                        className="absolute inset-y-0 right-0 w-[4px] rounded-[2px]"
                        style={{ backgroundColor: row.color }}
                      />
                      {insideLabel && (
                        <span className="absolute top-1/2 right-[8px] -translate-y-1/2 font-sans text-[12px] font-medium leading-[14px] tracking-[-0.04em] text-[#454852] dark:text-white">
                          {row.count}
                        </span>
                      )}
                    </div>
                    {!insideLabel && (
                      <span className="ml-1 font-sans text-[12px] font-medium leading-[14px] tracking-[-0.04em] text-[#454852] dark:text-white">
                        {row.count}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* X-axis ticks */}
        <div className="mt-1.5 grid grid-cols-[64px_1fr]">
          <div />
          <div className="flex justify-between px-0.5 font-sans text-[12px] font-medium leading-[14px] tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
            {data.xTicks.map((tick) => (
              <span key={tick} className="min-w-[15px] text-center">
                {tick}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
