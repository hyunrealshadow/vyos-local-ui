import { useTranslation } from 'react-i18next';
import { Skeleton } from '@unrealshadow/ui-kit/components/skeleton';
import { formatBgpMemory } from '@/api/mappers/bgp';
import type { BgpOverviewData } from '@/api/types';

interface BgpSummaryBarProps {
  data: BgpOverviewData | undefined;
  loading: boolean;
}

export function BgpSummaryBar({ data, loading }: BgpSummaryBarProps) {
  const { t } = useTranslation();

  return (
    <section
      aria-label={t('bgp.summaryAria')}
      className="flex flex-col gap-5 md:flex-row md:items-start md:gap-8 lg:gap-12"
    >
      {/* BGP Router Identifier */}
      <div className="flex flex-col gap-1.5">
        <span className="font-sans text-[14px] font-medium leading-[16px] tracking-[-0.04em] text-[#A3AEB3] dark:text-[#676D7C]">
          {t('bgp.summary.routerIdentifier')}
        </span>
        {loading || !data ? (
          <Skeleton className="h-5 w-[260px] rounded-[4px]" />
        ) : (
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 font-sans text-[15px] leading-[20px] tracking-[-0.03em]">
            <span className="font-semibold text-[#202027] dark:text-white">
              {data.routerId}
            </span>
            <span className="text-[13px] font-medium text-[#A3AEB3] dark:text-[#676D7C]">
              {t('bgp.summary.localAs')}{' '}
              <span className="font-semibold text-[#202027] dark:text-white">
                {data.localAs || '—'}
              </span>
            </span>
            <span className="text-[13px] font-medium text-[#A3AEB3] dark:text-[#676D7C]">
              {t('bgp.summary.vrfId')}{' '}
              <span className="font-semibold text-[#202027] dark:text-white">
                {data.vrfId}
              </span>
            </span>
          </div>
        )}
      </div>

      {/* RIB Entries + Peers */}
      <div className="grid grid-cols-[minmax(0,1fr)_1px_minmax(0,1fr)] items-start gap-5 md:contents">
        <div className="flex flex-col gap-1.5">
          <span className="font-sans text-[14px] font-medium leading-[16px] tracking-[-0.04em] text-[#A3AEB3] dark:text-[#676D7C]">
            {t('bgp.summary.ribEntries')}
          </span>
          {loading || !data ? (
            <Skeleton className="h-5 w-[160px] rounded-[4px]" />
          ) : (
            <p className="font-sans text-[15px] leading-[20px] tracking-[-0.03em] text-[#A3AEB3] dark:text-[#676D7C]">
              <span className="font-semibold text-[#202027] dark:text-white">
                {data.ribCount}
              </span>{' '}
              <span className="text-[13px] font-medium">
                {t('bgp.summary.usingMemory', {
                  memory: formatBgpMemory(data.ribMemoryBytes),
                })}
              </span>
            </p>
          )}
        </div>

        <div
          aria-hidden="true"
          className="h-10 w-px bg-[#EAEBED] md:hidden dark:bg-[#303237]"
        />

        <div className="flex flex-col gap-1.5">
          <span className="font-sans text-[14px] font-medium leading-[16px] tracking-[-0.04em] text-[#A3AEB3] dark:text-[#676D7C]">
            {t('bgp.summary.peers')}
          </span>
          {loading || !data ? (
            <Skeleton className="h-5 w-[160px] rounded-[4px]" />
          ) : (
            <p className="font-sans text-[15px] leading-[20px] tracking-[-0.03em] text-[#A3AEB3] dark:text-[#676D7C]">
              <span className="font-semibold text-[#202027] dark:text-white">
                {data.peerCount}
              </span>{' '}
              <span className="text-[13px] font-medium">
                {t('bgp.summary.usingMemory', {
                  memory: formatBgpMemory(data.peerMemoryBytes),
                })}
              </span>
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
