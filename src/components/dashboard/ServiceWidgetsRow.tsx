import { useTranslation } from 'react-i18next';
import type { DashboardData, DhcpServerItem } from '@/api/types';
import { InfoIcon } from '@/components/common/InfoIcon';
import { ActionTooltip } from '@/components/vyos';

interface ServiceWidgetsRowProps {
  dhcp: DashboardData['dhcp'];
  l2tp: DashboardData['l2tp'];
  openvpn: DashboardData['openvpn'];
}

function CardProgressBar({ percent }: { percent: number }) {
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <div className="mt-2 h-[5px] w-full overflow-hidden rounded-[1px] bg-white dark:bg-[#303237]">
      <div
        className="h-full rounded-[1px] bg-[#FF9101] transition-[width] duration-300"
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

const cardClassName =
  'rounded-[6px] bg-[#F3F5F8] p-4 dark:border dark:border-[#303237] dark:bg-[#303237]/30';

export function ServiceWidgetsRow({ dhcp, l2tp, openvpn }: ServiceWidgetsRowProps) {
  const { t } = useTranslation();

  const hasDhcp = dhcp.items.length > 0;
  const hasL2tp = l2tp.items.length > 0;
  const hasOpenvpn = openvpn.items.length > 0;

  if (!hasDhcp && !hasL2tp && !hasOpenvpn) {
    return null;
  }

  const activeCount = Number(hasDhcp) + Number(hasL2tp) + Number(hasOpenvpn);
  const sectionGridClass =
    activeCount === 1
      ? 'grid grid-cols-1 gap-7'
      : activeCount === 2
        ? 'grid grid-cols-1 gap-7 xl:grid-cols-2 xl:gap-6'
        : 'grid grid-cols-1 gap-7 xl:grid-cols-3 xl:gap-6';
  const getItemsGridClass = (itemCount: number) =>
    activeCount === 1
      ? itemCount >= 3
        ? 'mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3'
        : 'mt-4 grid grid-cols-1 gap-3 md:grid-cols-2'
      : 'mt-4 grid grid-cols-1 gap-2.5 md:grid-cols-2 xl:grid-cols-1';

  const formatPoolHint = (item: DhcpServerItem) => {
    if (!item.poolHintType || !item.poolHintValue) return '';
    return item.poolHintType === 'additional'
      ? t('dashboard.dhcp.additionalPools', { pools: item.poolHintValue })
      : t('dashboard.dhcp.poolRange', { range: item.poolHintValue });
  };

  return (
    <section
      aria-label={t('dashboard.networkServices')}
      className={sectionGridClass}
    >
      {/* DHCP */}
      {hasDhcp && (
        <div className="flex flex-col">
          <h3 className="font-sans text-[16px] font-semibold leading-normal tracking-[-0.04em] text-[#202027] dark:text-white">
            {t('dashboard.dhcp.title')}
          </h3>
          <p className="mt-0.5 font-sans text-[14px] font-medium tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
            {t('dashboard.dhcp.servers', { count: dhcp.serversCount })}
          </p>

          <div className={getItemsGridClass(dhcp.items.length)}>
            {dhcp.items.map((item) => {
              const hint = formatPoolHint(item);
              const poolCount = item.poolCount ?? 1;
              return (
                <div key={item.id} className={cardClassName}>
                  {item.extraPoolsCount ? (
                    <>
                      <div className="font-sans text-[14px] font-medium tracking-[-0.04em] text-[#303237] dark:text-white">
                        {item.name}
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span className="font-sans text-[14px] font-semibold tracking-[-0.04em] text-[#202027] dark:text-white">
                            {item.subnet}
                          </span>
                          <ActionTooltip content={hint} side="top">
                            <button
                              type="button"
                              aria-label={hint}
                              className="inline-flex cursor-help items-center rounded-full bg-[#A3AEB3] px-1.5 py-0.5 font-heading text-[11px] font-semibold leading-none text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] dark:bg-[#454852]"
                            >
                              +{item.extraPoolsCount}
                            </button>
                          </ActionTooltip>
                        </div>
                        <span className="font-sans text-[16px] font-semibold tracking-[-0.04em] text-[#202027] dark:text-white">
                          {item.usagePercent}%
                        </span>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-sans text-[14px] font-medium tracking-[-0.04em] text-[#303237] dark:text-white">
                          {item.name}
                        </span>
                        <span className="font-sans text-[14px] font-semibold tracking-[-0.04em] text-[#202027] dark:text-white">
                          {item.subnet}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1">
                          <span className="font-sans text-[16px] font-semibold tracking-[-0.04em] text-[#202027] dark:text-white">
                            {poolCount}
                          </span>
                          <span className="font-sans text-[14px] font-medium tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
                            {poolCount === 1
                              ? t('dashboard.dhcp.pool')
                              : t('dashboard.dhcp.pools')}
                          </span>
                          {hint && (
                            <ActionTooltip content={hint} side="top">
                              <button
                                type="button"
                                aria-label={hint}
                                className="ml-0.5 inline-flex size-4 cursor-help items-center justify-center rounded-[4px] text-[#A3AEB3] transition-colors hover:text-[#FF9101] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101]"
                              >
                                <InfoIcon className="size-3.5" />
                              </button>
                            </ActionTooltip>
                          )}
                        </div>
                        <span className="font-sans text-[16px] font-semibold tracking-[-0.04em] text-[#202027] dark:text-white">
                          {item.usagePercent}%
                        </span>
                      </div>
                    </>
                  )}
                  <CardProgressBar percent={item.usagePercent} />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* L2TP/PPTP */}
      {hasL2tp && (
        <div className="flex flex-col">
          <h3 className="font-sans text-[16px] font-semibold leading-normal tracking-[-0.04em] text-[#202027] dark:text-white">
            {t('dashboard.l2tp.title')}
          </h3>
          <p className="mt-0.5 font-sans text-[14px] font-medium tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
            {t('dashboard.l2tp.servers', { count: l2tp.serversCount })}
          </p>

          <div className={getItemsGridClass(l2tp.items.length)}>
            {l2tp.items.map((item) => (
              <div key={item.id} className={cardClassName}>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-sans text-[14px] font-semibold tracking-[-0.04em] text-[#202027] dark:text-white">
                    {item.poolRange}
                  </span>
                  <span className="font-sans text-[14px] font-medium tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
                    {t('dashboard.l2tp.pool')}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <div className="flex items-baseline gap-1 tracking-[-0.04em]">
                    <span className="font-sans text-[16px] font-semibold text-[#202027] dark:text-white">
                      {item.activeUsers}
                    </span>
                    <span className="font-sans text-[14px] font-medium text-[#676D7C] dark:text-[#A3AEB3]">
                      {t('dashboard.l2tp.activeUsers')}
                    </span>
                  </div>
                  <span className="font-sans text-[16px] font-semibold tracking-[-0.04em] text-[#202027] dark:text-white">
                    {item.usagePercent}%
                  </span>
                </div>
                <CardProgressBar percent={item.usagePercent} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* OpenVPN */}
      {hasOpenvpn && (
        <div className="flex flex-col">
          <h3 className="font-sans text-[16px] font-semibold leading-normal tracking-[-0.04em] text-[#202027] dark:text-white">
            {t('dashboard.openvpn.title')}
          </h3>
          <p className="mt-0.5 font-sans text-[14px] font-medium tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
            {t('dashboard.openvpn.vpns', { count: openvpn.vpnsCount })}
          </p>

          <div className={getItemsGridClass(openvpn.items.length)}>
            {openvpn.items.map((item) => (
              <div key={item.id} className={cardClassName}>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-sans text-[14px] font-medium tracking-[-0.04em] text-[#303237] dark:text-[#F3F5F8]">
                    {item.interfaceName}
                  </span>
                  <span className="font-sans text-[14px] font-semibold tracking-[-0.04em] text-[#202027] dark:text-white">
                    {item.description}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <div className="flex items-baseline gap-1 tracking-[-0.04em]">
                    <span className="font-sans text-[16px] font-semibold text-[#202027] dark:text-white">
                      {item.activeUsers}
                    </span>
                    <span className="font-sans text-[14px] font-medium text-[#676D7C] dark:text-[#A3AEB3]">
                      {t('dashboard.openvpn.activeUsers')}
                    </span>
                  </div>
                  <span className="font-sans text-[16px] font-semibold tracking-[-0.04em] text-[#202027] dark:text-white">
                    {item.usagePercent}%
                  </span>
                </div>
                <CardProgressBar percent={item.usagePercent} />
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
