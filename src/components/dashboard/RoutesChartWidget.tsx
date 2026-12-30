import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { RoutesWidgetData } from '@/api/types';
import { ActionTooltip } from '@/components/vyos';
import { useTheme } from '@/context/ThemeContext';

interface RoutesChartWidgetProps {
  data: RoutesWidgetData;
  family?: 'ipv4' | 'ipv6';
  onFamilyChange?: (next: 'ipv4' | 'ipv6') => void;
}

export function RoutesChartWidget({
  data,
  family: controlledFamily,
  onFamilyChange,
}: RoutesChartWidgetProps) {
  const [localFamily, setLocalFamily] = useState<'ipv4' | 'ipv6'>('ipv4');
  const family = controlledFamily ?? localFamily;
  const setFamily = (next: 'ipv4' | 'ipv6') => {
    if (onFamilyChange) onFamilyChange(next);
    else setLocalFamily(next);
  };
  const [hoveredProtocol, setHoveredProtocol] = useState<string | null>(null);
  const [plotWidth, setPlotWidth] = useState(0);
  const plotRef = useRef<HTMLDivElement | null>(null);
  const { theme } = useTheme();
  const { t } = useTranslation();

  useEffect(() => {
    const el = plotRef.current;
    if (!el) return;
    const update = () => setPlotWidth(el.clientWidth);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const items = family === 'ipv4' ? data.ipv4 : data.ipv6;
  const total = family === 'ipv4' ? data.ipv4Total : data.ipv6Total;

  const maxCount = items.reduce((max, item) => Math.max(max, item.count), 0);
  const intervals = plotWidth >= 420 ? 7 : 4;
  const rawMax = Math.max(intervals, maxCount);
  const step = Math.ceil(rawMax / intervals);
  const maxTick = step * intervals;
  const xTicks = Array.from({ length: intervals + 1 }, (_, i) => i * step);

  const hoveredItem = hoveredProtocol
    ? items.find((item) => item.protocol === hoveredProtocol) ?? null
    : null;
  const hoveredPct =
    hoveredItem && maxTick > 0
      ? Math.max(2, Math.min(100, (hoveredItem.count / maxTick) * 100))
      : null;

  // Adapt row thickness and spacing cleanly based on protocol count
  const density =
    items.length <= 5
      ? { row: 'h-[24px]', bar: 'h-[22px]', list: 'justify-around py-1' }
      : items.length <= 7
        ? { row: 'h-[20px]', bar: 'h-[18px]', list: 'justify-between gap-[2px] py-1' }
        : { row: 'h-[16px]', bar: 'h-[15px]', list: 'justify-between gap-[2px] py-[2px]' };
  const scrollWrapClass =
    items.length > 10 ? 'max-h-[210px] overflow-y-auto pr-1' : 'flex-1';

  return (
    <div className="flex h-full min-h-[244px] flex-col">
      {/* Header tabs + Total */}
      <div className="flex items-center justify-between border-b border-[#D5E0E7] dark:border-[#454852]">
        <div
          className="flex items-center gap-4"
          role="tablist"
          aria-label={t('dashboard.routeIpVersion')}
        >
          {(['ipv4', 'ipv6'] as const).map((tab) => {
            const active = family === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setFamily(tab);
                  setHoveredProtocol(null);
                }}
                className={`-mb-px cursor-pointer rounded-t-[2px] border-b-2 py-[10px] font-sans text-[16px] font-medium leading-[20px] tracking-[-0.04em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] ${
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

      {/* Chart body — stretches to match sibling donut widgets */}
      <div className="mt-4 flex flex-1 flex-col">
        <div
          className={`grid min-h-[164px] grid-cols-[76px_1fr] items-stretch ${scrollWrapClass}`}
        >
          {/* Legend column */}
          <div aria-hidden="true" className={`flex h-full flex-col pr-2 ${density.list}`}>
            {items.map((row) => (
              <span
                key={row.protocol}
                className={`flex ${density.row} items-center overflow-hidden font-sans text-[12px] leading-[14px] tracking-[-0.04em] transition-colors ${
                  hoveredProtocol === row.protocol
                    ? 'font-medium text-[#202027] dark:text-white'
                    : 'text-[#676D7C] dark:text-[#A3AEB3]'
                }`}
              >
                <span className="truncate">{row.protocol}</span>
              </span>
            ))}
          </div>

          {/* Plot area */}
          <div
            ref={plotRef}
            className="relative flex h-full flex-col border-b border-[#D5E0E7] dark:border-[#454852]"
            onMouseLeave={() => setHoveredProtocol(null)}
          >
            {/* Vertical dashed gridlines aligned strictly to xTicks */}
            <div className="pointer-events-none absolute inset-0">
              {xTicks.map((tick) => {
                const pct = maxTick > 0 ? (tick / maxTick) * 100 : 0;
                const isEnd = pct >= 100;
                return (
                  <div
                    key={tick}
                    className={`absolute inset-y-0 border-l border-dashed border-[#D5E0E7]/80 dark:border-[#454852]/70 ${
                      isEnd ? '-translate-x-px' : ''
                    }`}
                    style={{ left: `${pct}%` }}
                  />
                );
              })}

              {/* Full-height vertical guide line on hover */}
              {hoveredItem && hoveredPct !== null && (
                <div
                  className="absolute inset-y-0 z-20 -translate-x-px border-l-2 transition-[left] duration-150"
                  style={{
                    left: `${hoveredPct}%`,
                    borderColor: hoveredItem.color,
                  }}
                />
              )}
            </div>

            {/* Horizontal bars */}
            {items.length === 0 ? (
              <div className="relative z-10 flex flex-1 items-center justify-center font-sans text-[13px] font-medium text-[#A3AEB3] dark:text-[#676D7C]">
                {t('dashboard.noRoutes')}
              </div>
            ) : (
              <div className={`relative z-10 flex h-full flex-col ${density.list}`}>
                {items.map((row) => {
                  const widthPct =
                    maxTick > 0
                      ? Math.max(2, Math.min(100, (row.count / maxTick) * 100))
                      : 0;
                  const isHovered = hoveredProtocol === row.protocol;
                  const insideLabel = widthPct > 84 || (isHovered && widthPct > 28);
                  return (
                    <ActionTooltip
                      key={row.protocol}
                      content={t('dashboard.routeTooltip', {
                        protocol: row.protocol,
                        count: row.count,
                      })}
                      side="top"
                    >
                      <div
                        role="button"
                        tabIndex={0}
                        aria-label={t('dashboard.routeTooltip', {
                          protocol: row.protocol,
                          count: row.count,
                        })}
                        className={`group relative flex ${density.row} cursor-pointer items-center rounded-[2px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101]`}
                        onMouseEnter={() => setHoveredProtocol(row.protocol)}
                        onFocus={() => setHoveredProtocol(row.protocol)}
                        onBlur={() => setHoveredProtocol(null)}
                      >
                        <div
                          className={`relative ${density.bar} rounded-[2px] transition-[width,filter] duration-200 ${
                            hoveredProtocol && !isHovered ? 'opacity-65' : ''
                          }`}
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
                            <span
                              className={`absolute top-1/2 -translate-y-1/2 font-sans text-[12px] leading-[14px] tracking-[-0.04em] transition-colors ${
                                isHovered
                                  ? 'right-[6px] rounded-[3px] px-1.5 py-0.5 font-semibold text-white'
                                  : 'right-[8px] font-medium text-[#454852] dark:text-white'
                              }`}
                              style={isHovered ? { backgroundColor: row.color } : undefined}
                            >
                              {row.count}
                            </span>
                          )}
                        </div>
                        {!insideLabel && (
                          <span
                            className={`ml-1.5 font-sans text-[12px] leading-[14px] tracking-[-0.04em] transition-colors ${
                              isHovered
                                ? 'rounded-[3px] px-1.5 py-0.5 font-semibold text-white'
                                : 'font-medium text-[#454852] dark:text-white'
                            }`}
                            style={isHovered ? { backgroundColor: row.color } : undefined}
                          >
                            {row.count}
                          </span>
                        )}
                      </div>
                    </ActionTooltip>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* X-axis ticks aligned strictly to gridlines */}
        <div className="mt-1.5 grid grid-cols-[76px_1fr]">
          <div />
          <div className="relative h-[14px] font-sans text-[12px] font-medium leading-[14px] tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
            {xTicks.map((tick) => {
              const pct = maxTick > 0 ? (tick / maxTick) * 100 : 0;
              const alignClass =
                pct <= 0
                  ? 'translate-x-0'
                  : pct >= 100
                    ? '-translate-x-full'
                    : '-translate-x-1/2';
              return (
                <span
                  key={tick}
                  className={`absolute top-0 ${alignClass}`}
                  style={{ left: `${pct}%` }}
                >
                  {tick}
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
