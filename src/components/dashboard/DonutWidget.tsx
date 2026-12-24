import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import type { DonutSegment } from '@/api/types';
import { useTheme } from '@/context/ThemeContext';

interface DonutAction {
  label: string;
  to: '/routing/bgp' | '/routing' | '/vpn/ipsec';
}

interface DonutWidgetProps {
  title: string;
  subtitle: string;
  total: number;
  segments: DonutSegment[];
  actions: DonutAction[];
  compactMobile?: boolean;
}

export function DonutWidget({
  title,
  subtitle,
  total,
  segments,
  actions,
  compactMobile = false,
}: DonutWidgetProps) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const size = 142;
  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const gap = segments.length > 1 ? 2 : 0;

  let cumulative = 0;
  const sum = segments.reduce((acc, s) => acc + s.count, 0);
  const emptyRingColor = theme === 'dark' ? '#303237' : '#F3F5F8';

  const resolveRingColor = (hex: string) => {
    if (theme === 'dark' && hex.toUpperCase() === '#B4EED0') return 'rgba(71, 214, 130, 0.4)';
    if (theme === 'dark' && hex.toUpperCase() === '#FFD294') return 'rgba(255, 145, 1, 0.4)';
    if (theme === 'dark' && hex.toUpperCase() === '#D5E0E7') return 'rgba(103, 109, 124, 0.5)';
    return hex;
  };

  const resolveDotColor = (hex: string) => {
    if (theme === 'dark' && hex.toUpperCase() === '#B4EED0') return 'rgba(71, 214, 130, 0.4)';
    if (theme === 'dark' && hex.toUpperCase() === '#FFD294') return 'rgba(255, 145, 1, 0.4)';
    if (theme === 'dark' && hex.toUpperCase() === '#D5E0E7') return '#676D7C';
    return hex;
  };

  return (
    <div className="flex h-full min-h-[244px] flex-col justify-between">
      <div>
        <h3 className="font-sans text-[16px] font-semibold leading-normal tracking-[-0.04em] text-[#202027] dark:text-white">
          {title}
        </h3>
        <p className="mt-0.5 font-sans text-[14px] font-medium tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
          {subtitle || t('dashboard.notConfigured')}
        </p>

        <div
          className={
            compactMobile
              ? 'mt-4 flex flex-col-reverse items-start gap-4 md:flex-row md:items-center md:justify-between'
              : 'mt-4 flex items-center justify-between gap-4'
          }
        >
          {/* Legend */}
          {segments.length > 0 ? (
            <ul className="flex flex-col gap-2">
              {segments.map((seg) => (
                <li key={seg.label} className="flex items-center gap-2">
                  <span
                    className="size-2 shrink-0 rounded-full"
                    style={{ backgroundColor: resolveDotColor(seg.color) }}
                  />
                  <span className="flex items-baseline gap-1 tracking-[-0.04em]">
                    <span className="font-sans text-[16px] font-semibold leading-none text-[#202027] dark:text-white">
                      {seg.count}
                    </span>
                    <span className="font-sans text-[14px] font-medium leading-none text-[#676D7C] dark:text-[#A3AEB3]">
                      {seg.labelKey ? t(seg.labelKey) : seg.label}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="font-sans text-[14px] font-medium tracking-[-0.04em] text-[#A3AEB3] dark:text-[#676D7C]">
              {t('dashboard.notConfigured')}
            </p>
          )}

          {/* Donut chart */}
          <div
            className={
              compactMobile
                ? 'relative size-[120px] shrink-0 self-center md:size-[142px] md:self-auto'
                : 'relative size-[142px] shrink-0'
            }
          >
            <svg
              viewBox={`0 0 ${size} ${size}`}
              className="size-full -rotate-90"
              aria-hidden="true"
            >
              {sum === 0 ? (
                <circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke={emptyRingColor}
                  strokeWidth={strokeWidth}
                />
              ) : (
                segments.map((seg) => {
                  const rawLen = (seg.count / sum) * circumference;
                  const dashLen = Math.max(0, rawLen - gap);
                  const offset = -cumulative;
                  cumulative += rawLen;
                  return (
                    <circle
                      key={seg.label}
                      cx={size / 2}
                      cy={size / 2}
                      r={radius}
                      fill="none"
                      stroke={resolveRingColor(seg.color)}
                      strokeWidth={strokeWidth}
                      strokeDasharray={`${dashLen} ${circumference}`}
                      strokeDashoffset={offset}
                    />
                  );
                })
              )}
            </svg>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-sans text-[14px] font-medium leading-none tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
                {t('common.total')}
              </span>
              <span
                className={`mt-1 font-sans font-semibold leading-none tracking-[-0.04em] text-[#202027] dark:text-white ${
                  compactMobile ? 'text-[24px] md:text-[28px]' : 'text-[28px]'
                }`}
              >
                {total}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom outline action buttons */}
      <div
        className={
          compactMobile
            ? 'mt-4 flex flex-col gap-2 md:flex-row md:flex-wrap md:items-center'
            : 'mt-4 flex flex-wrap items-center gap-2'
        }
      >
        {actions.map((action) => (
          <Link
            key={action.to}
            to={action.to}
            className={`inline-flex items-center justify-center rounded-[4px] border-2 border-[#A3AEB3] bg-white px-2 py-[6px] font-sans text-[14px] font-semibold leading-[20px] tracking-[-0.02em] text-[#303237] transition-colors hover:border-[#676D7C] hover:bg-[#F6F8FA] dark:border-[#676D7C] dark:bg-[#202027] dark:text-white dark:hover:border-[#A3AEB3] dark:hover:bg-[#303237] ${
              compactMobile ? 'w-full md:w-auto' : ''
            }`}
          >
            {action.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
