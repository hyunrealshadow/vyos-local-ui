import { useTranslation } from 'react-i18next';
import { Skeleton } from '@unrealshadow/ui-kit/components/skeleton';
import { InfoIcon } from '@/components/common/InfoIcon';

const ROUTE_BAR_WIDTHS = ['38%', '74%', '42%', '58%'];

export function DashboardSkeleton() {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col" aria-busy="true">
      {/* Row 1: CPU / RAM / Storage */}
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
              <InfoIcon className="size-3.5 text-[#A3AEB3]" />
            </div>
            <Skeleton className="mt-1 h-4 w-[148px] rounded-[4px]" />
          </div>

          <div className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-2 sm:gap-x-6 lg:gap-x-7">
            <div className="flex items-baseline gap-1">
              <Skeleton className="h-[26px] w-[58px] rounded-[4px]" />
              <span className="font-sans text-[12px] leading-none tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
                {t('dashboard.load')}
              </span>
            </div>

            {[1, 5, 15].map((count) => (
              <div key={count} className="flex items-baseline gap-1">
                <Skeleton className="h-[18px] w-[43px] rounded-[4px]" />
                <span className="font-sans text-[12px] leading-none tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
                  {t('dashboard.minutes', { count })}
                </span>
              </div>
            ))}
          </div>

          <Skeleton className="mt-3 h-[5px] w-full rounded-[4px]" />
        </div>

        {/* Dividers */}
        <div className="h-px w-full bg-[#EAEBED] md:hidden dark:bg-[#303237]" />
        <div className="hidden h-full w-px bg-[#EAEBED] md:block dark:bg-[#303237]" />

        {/* RAM & Storage */}
        <div className="grid grid-cols-[minmax(0,1fr)_1px_minmax(0,1fr)] gap-x-5 md:contents">
          <div className="flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="font-sans text-[16px] font-semibold leading-[20px] tracking-[-0.04em] text-[#202027] dark:text-white">
                  {t('dashboard.ram')}
                </h2>
                <InfoIcon className="size-3.5 text-[#A3AEB3]" />
              </div>
              <Skeleton className="mt-1 h-4 w-[64px] rounded-[4px]" />
            </div>

            <div className="mt-3 flex items-baseline gap-1">
              <Skeleton className="h-[26px] w-[90px] rounded-[4px]" />
              <span className="font-sans text-[12px] leading-none tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
                {t('dashboard.free')}
              </span>
            </div>

            <Skeleton className="mt-3 h-[5px] w-full rounded-[4px]" />
          </div>

          <div className="h-full w-px bg-[#EAEBED] dark:bg-[#303237]" />

          <div className="flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="font-sans text-[16px] font-semibold leading-[20px] tracking-[-0.04em] text-[#202027] dark:text-white">
                  {t('dashboard.storage')}
                </h2>
                <InfoIcon className="size-3.5 text-[#A3AEB3]" />
              </div>
              <Skeleton className="mt-1 h-4 w-[64px] rounded-[4px]" />
            </div>

            <div className="mt-3 flex items-baseline gap-1">
              <Skeleton className="h-[26px] w-[90px] rounded-[4px]" />
              <span className="font-sans text-[12px] leading-none tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
                {t('dashboard.free')}
              </span>
            </div>

            <Skeleton className="mt-3 h-[5px] w-full rounded-[4px]" />
          </div>
        </div>
      </section>

      <div className="my-7 h-px w-full bg-[#EAEBED] dark:bg-[#303237]" />

      {/* Row 2: Routes / BGP / IPsec */}
      <section
        aria-label={t('dashboard.routingAndVpn')}
        className="grid grid-cols-1 gap-y-7 xl:grid-cols-[minmax(0,1fr)_1px_minmax(0,1fr)_1px_minmax(0,1fr)] xl:gap-x-7 xl:gap-y-0"
      >
        {/* Routes */}
        <div className="flex h-full min-h-[244px] flex-col">
          <div className="flex items-center justify-between border-b border-[#D5E0E7] dark:border-[#454852]">
            <div className="flex items-center gap-4">
              <span className="-mb-px border-b-2 border-[#FF9101] py-[10px] font-sans text-[16px] font-medium leading-[20px] tracking-[-0.04em] text-[#202027] dark:text-white">
                IPv4
              </span>
              <span className="-mb-px border-b-2 border-transparent py-[10px] font-sans text-[16px] font-medium leading-[20px] tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
                IPv6
              </span>
            </div>
            <Skeleton className="h-4 w-[60px] rounded-[4px]" />
          </div>

          <div className="mt-4 grid min-h-[164px] flex-1 grid-cols-[64px_1fr] items-stretch">
            <div className="flex flex-col justify-around py-1 pr-2">
              {ROUTE_BAR_WIDTHS.map((_, idx) => (
                <Skeleton key={idx} className="h-4 w-12 rounded-[4px]" />
              ))}
            </div>

            <div className="relative flex flex-col justify-around border-b border-[#D5E0E7] py-1 dark:border-[#454852]">
              <div className="pointer-events-none absolute inset-0">
                {[0, 25, 50, 75, 100].map((pct) => (
                  <div
                    key={pct}
                    className={`absolute inset-y-0 border-l border-dashed border-[#D5E0E7]/80 dark:border-[#454852]/70 ${
                      pct === 100 ? '-translate-x-px' : ''
                    }`}
                    style={{ left: `${pct}%` }}
                  />
                ))}
              </div>
              {ROUTE_BAR_WIDTHS.map((width, idx) => (
                <Skeleton
                  key={idx}
                  className="relative z-10 h-[18px] rounded-[4px]"
                  style={{ width }}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="h-px w-full bg-[#EAEBED] xl:hidden dark:bg-[#303237]" />
        <div className="hidden h-full w-px bg-[#EAEBED] xl:block dark:bg-[#303237]" />

        {/* BGP & IPsec */}
        <div className="grid grid-cols-[minmax(0,1fr)_1px_minmax(0,1fr)] gap-x-4 md:gap-x-7 xl:contents">
          {/* BGP */}
          <div className="flex h-full min-h-[244px] flex-col justify-between">
            <div>
              <h3 className="font-sans text-[16px] font-semibold leading-normal tracking-[-0.04em] text-[#202027] dark:text-white">
                {t('dashboard.bgp.title')}
              </h3>
              <Skeleton className="mt-1 h-4 w-[122px] rounded-[4px]" />

              <div className="mt-4 flex flex-col-reverse items-start gap-4 md:flex-row md:items-center md:justify-between">
                <div className="flex flex-col gap-3">
                  <Skeleton className="h-4 w-[122px] rounded-[4px]" />
                  <Skeleton className="h-4 w-[122px] rounded-[4px]" />
                  <Skeleton className="h-4 w-[122px] rounded-[4px]" />
                </div>

                <div className="relative size-[120px] shrink-0 self-center md:size-[142px] md:self-auto">
                  <Skeleton className="size-full rounded-full" />
                  <div className="absolute inset-[14px] rounded-full bg-white dark:bg-[#202027]" />
                </div>
              </div>
            </div>

            <Skeleton className="mt-4 h-8 w-[122px] rounded-[4px]" />
          </div>

          <div className="h-full w-px bg-[#EAEBED] dark:bg-[#303237]" />

          {/* IPsec */}
          <div className="flex h-full min-h-[244px] flex-col justify-between">
            <div>
              <h3 className="font-sans text-[16px] font-semibold leading-normal tracking-[-0.04em] text-[#202027] dark:text-white">
                {t('dashboard.ipsec.title')}
              </h3>
              <Skeleton className="mt-1 h-4 w-[122px] rounded-[4px]" />

              <div className="mt-4 flex flex-col-reverse items-start gap-4 md:flex-row md:items-center md:justify-between">
                <div className="flex flex-col gap-3">
                  <Skeleton className="h-4 w-[122px] rounded-[4px]" />
                  <Skeleton className="h-4 w-[87px] rounded-[4px]" />
                </div>

                <div className="relative size-[120px] shrink-0 self-center md:size-[142px] md:self-auto">
                  <Skeleton className="size-full rounded-full" />
                  <div className="absolute inset-[14px] rounded-full bg-white dark:bg-[#202027]" />
                </div>
              </div>
            </div>

            <Skeleton className="mt-4 h-8 w-[122px] rounded-[4px]" />
          </div>
        </div>
      </section>

      <div className="my-7 h-px w-full bg-[#EAEBED] dark:bg-[#303237]" />

      {/* Row 3: Services */}
      <section
        aria-label={t('dashboard.networkServices')}
        className="grid grid-cols-1 gap-7 xl:grid-cols-3 xl:gap-6"
      >
        {[
          t('dashboard.dhcp.title'),
          t('dashboard.l2tp.title'),
          t('dashboard.openvpn.title'),
        ].map((title) => (
          <div key={title} className="flex flex-col">
            <h3 className="font-sans text-[16px] font-semibold leading-normal tracking-[-0.04em] text-[#202027] dark:text-white">
              {title}
            </h3>
            <Skeleton className="mt-1 h-4 w-[74px] rounded-[4px]" />
            <Skeleton className="mt-4 h-[88px] w-full rounded-[4px]" />
          </div>
        ))}
      </section>
    </div>
  );
}
