import { useTranslation } from 'react-i18next';
import type { CpuStats, RamStats, StorageStats } from '@/api/types';
import { InfoIcon } from '@/components/common/InfoIcon';
import { ActionTooltip } from '@/components/vyos';
import { useInfoDrawer } from '@/context/InfoDrawerContext';

interface SystemStatsRowProps {
  cpu: CpuStats;
  ram: RamStats;
  storage: StorageStats;
}

function StatProgressBar({ percent }: { percent: number }) {
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <div className="mt-3 h-[5px] w-full overflow-hidden rounded-[1px] bg-[#F3F5F8] dark:bg-[#303237]">
      <div
        className="h-full rounded-[1px] bg-[#FF9101] transition-[width] duration-300"
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

export function SystemStatsRow({ cpu, ram, storage }: SystemStatsRowProps) {
  const { openDrawer } = useInfoDrawer();
  const { t } = useTranslation();

  return (
    <section
      aria-label={t('dashboard.systemResources')}
      className="grid grid-cols-1 gap-y-5 md:grid-cols-[minmax(0,2.1fr)_1px_minmax(0,1fr)_1px_minmax(0,1fr)] md:gap-x-6 md:gap-y-0 lg:gap-x-8"
    >
      {/* CPU */}
      <div className="flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-1.5">
            <h2 className="font-sans text-[16px] font-semibold leading-[20px] tracking-[-0.04em] text-[#202027] dark:text-white">
              {t('dashboard.cpu')}
            </h2>
            <ActionTooltip content={t('dashboard.showCpuInfo')} side="top">
              <button
                type="button"
                onClick={() =>
                  openDrawer({
                    title: t('dashboard.cpuInfoTitle'),
                    subtitle: cpu.model,
                    items: cpu.details,
                  })
                }
                aria-label={t('dashboard.showCpuInfo')}
                className="inline-flex size-4 cursor-pointer items-center justify-center rounded-[4px] text-[#A3AEB3] transition-colors hover:text-[#FF9101] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101]"
              >
                <InfoIcon className="size-3.5" />
              </button>
            </ActionTooltip>
          </div>
          <p className="mt-0.5 font-sans text-[14px] font-medium tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
            {cpu.model}
          </p>
        </div>

        <div className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-2 sm:gap-x-6 lg:gap-x-7">
          <div className="flex items-baseline gap-1">
            <span className="font-heading text-[22px] font-extrabold leading-none tracking-[-0.02em] text-[#202027] lg:text-[32px] dark:text-white">
              {cpu.loadPercent}
              <span className="text-[14px] lg:text-[20px]">%</span>
            </span>
            <span className="font-sans text-[12px] leading-none tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
              {t('dashboard.load')}
            </span>
          </div>

          {[
            { value: cpu.load1m, count: 1 },
            { value: cpu.load5m, count: 5 },
            { value: cpu.load15m, count: 15 },
          ].map((metric) => (
            <div key={metric.count} className="flex items-baseline gap-0.5">
              <span className="font-heading text-[18px] font-extrabold leading-none tracking-[-0.02em] text-[#202027] lg:text-[22px] dark:text-white">
                {metric.value}
                <span className="text-[14px] lg:text-[18px]">%</span>
              </span>
              <span className="font-sans text-[12px] leading-none tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
                {t('dashboard.minutes', { count: metric.count })}
              </span>
            </div>
          ))}
        </div>

        <StatProgressBar percent={cpu.progressPercent} />
      </div>

      {/* Dividers */}
      <div className="h-px w-full bg-[#EAEBED] md:hidden dark:bg-[#303237]" />
      <div className="hidden h-full w-px bg-[#EAEBED] md:block dark:bg-[#303237]" />

      {/* RAM & Storage — side-by-side on mobile, direct grid items on md+ */}
      <div className="grid grid-cols-[minmax(0,1fr)_1px_minmax(0,1fr)] gap-x-5 md:contents">
        {/* RAM */}
        <div className="flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-1.5">
              <h2 className="font-sans text-[16px] font-semibold leading-[20px] tracking-[-0.04em] text-[#202027] dark:text-white">
                {t('dashboard.ram')}
              </h2>
              <ActionTooltip content={t('dashboard.showRamInfo')} side="top">
                <button
                  type="button"
                  onClick={() =>
                    openDrawer({
                      title: t('dashboard.ramInfoTitle'),
                      subtitle: ram.totalLabel,
                      items: ram.details,
                    })
                  }
                  aria-label={t('dashboard.showRamInfo')}
                  className="inline-flex size-4 cursor-pointer items-center justify-center rounded-[4px] text-[#A3AEB3] transition-colors hover:text-[#FF9101] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101]"
                >
                  <InfoIcon className="size-3.5" />
                </button>
              </ActionTooltip>
            </div>
            <p className="mt-0.5 font-sans text-[14px] font-medium tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
              {ram.totalLabel}
            </p>
          </div>

          <div className="mt-3 flex items-baseline gap-1">
            <span className="font-heading text-[22px] font-extrabold leading-none tracking-[-0.02em] text-[#202027] lg:text-[32px] dark:text-white">
              {ram.freeValue}
              <span className="text-[14px] lg:text-[20px]">{ram.freeUnit}</span>
            </span>
            <span className="font-sans text-[12px] leading-none tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
              {t('dashboard.free')}
            </span>
          </div>

          <StatProgressBar percent={ram.usedPercent} />
        </div>

        {/* Vertical divider */}
        <div className="h-full w-px bg-[#EAEBED] dark:bg-[#303237]" />

        {/* Storage */}
        <div className="flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-1.5">
              <h2 className="font-sans text-[16px] font-semibold leading-[20px] tracking-[-0.04em] text-[#202027] dark:text-white">
                {t('dashboard.storage')}
              </h2>
              <ActionTooltip content={t('dashboard.showStorageInfo')} side="top">
                <button
                  type="button"
                  onClick={() =>
                    openDrawer({
                      title: t('dashboard.storageInfoTitle'),
                      subtitle: storage.totalLabel,
                      items: storage.details,
                    })
                  }
                  aria-label={t('dashboard.showStorageInfo')}
                  className="inline-flex size-4 cursor-pointer items-center justify-center rounded-[4px] text-[#A3AEB3] transition-colors hover:text-[#FF9101] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101]"
                >
                  <InfoIcon className="size-3.5" />
                </button>
              </ActionTooltip>
            </div>
            <p className="mt-0.5 font-sans text-[14px] font-medium tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
              {storage.totalLabel}
            </p>
          </div>

          <div className="mt-3 flex items-baseline gap-1">
            <span className="font-heading text-[22px] font-extrabold leading-none tracking-[-0.02em] text-[#202027] lg:text-[32px] dark:text-white">
              {storage.freeValue}
              <span className="text-[14px] lg:text-[20px]">{storage.freeUnit}</span>
            </span>
            {storage.freeValue !== 'N/A' && (
              <span className="font-sans text-[12px] leading-none tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
                {t('dashboard.free')}
              </span>
            )}
          </div>

          <StatProgressBar percent={storage.usedPercent} />
        </div>
      </div>
    </section>
  );
}
