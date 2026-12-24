import { AlertCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@unrealshadow/ui-kit/components/button';
import { Skeleton } from '@unrealshadow/ui-kit/components/skeleton';
import { useRouterData } from '@/context/RouterDataContext';
import { SystemStatsRow } from '@/components/dashboard/SystemStatsRow';
import { RoutesChartWidget } from '@/components/dashboard/RoutesChartWidget';
import { DonutWidget } from '@/components/dashboard/DonutWidget';
import { ServiceWidgetsRow } from '@/components/dashboard/ServiceWidgetsRow';

export function DashboardPage() {
  const { data, loading, error, refresh } = useRouterData();
  const { t } = useTranslation();

  if (loading && !data) {
    return (
      <div className="flex flex-col gap-7">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <Skeleton className="h-[103px] w-full rounded-[6px]" />
          <Skeleton className="h-[103px] w-full rounded-[6px]" />
          <Skeleton className="h-[103px] w-full rounded-[6px]" />
        </div>
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <Skeleton className="h-[244px] w-full rounded-[6px]" />
          <Skeleton className="h-[244px] w-full rounded-[6px]" />
          <Skeleton className="h-[244px] w-full rounded-[6px]" />
        </div>
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <Skeleton className="h-[120px] w-full rounded-[6px]" />
          <Skeleton className="h-[120px] w-full rounded-[6px]" />
          <Skeleton className="h-[120px] w-full rounded-[6px]" />
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div
        role="alert"
        className="flex flex-col items-start gap-4 rounded-[6px] border border-[#EB5757]/25 bg-[#EB5757]/10 p-6"
      >
        <div className="flex items-center gap-2 text-[#EB5757]">
          <AlertCircle className="size-5 shrink-0" />
          <span className="font-sans text-[15px] font-semibold">
            {t('dashboard.loadingError')}
          </span>
        </div>
        <p className="font-mono text-[12px] text-[#676D7C] dark:text-[#A3AEB3]">{error}</p>
        <Button
          type="button"
          onClick={() => void refresh()}
          className="h-[36px] rounded-[4px] bg-[#FF9101] px-4 text-white hover:bg-[#E68200]"
        >
          {t('dashboard.retry')}
        </Button>
      </div>
    );
  }

  if (!data) return null;

  const hasBgp = data.bgp.asn > 0 || data.bgp.total > 0;
  const hasIpsec = data.ipsec.total > 0;
  const hasAnyService =
    data.dhcp.items.length > 0 ||
    data.l2tp.items.length > 0 ||
    data.openvpn.items.length > 0;

  const bgpSubtitle =
    data.bgp.asn > 0
      ? `${data.bgp.routerId ? `${data.bgp.routerId}, ` : ''}AS ${data.bgp.asn}`
      : '';

  const row2GridClass =
    hasBgp && hasIpsec
      ? 'grid grid-cols-1 gap-8 md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_1px_minmax(0,1fr)_1px_minmax(0,1fr)] xl:gap-x-7'
      : hasBgp || hasIpsec
        ? 'grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,2fr)_1px_minmax(0,1fr)] lg:gap-x-7'
        : 'grid grid-cols-1';

  return (
    <div className="flex flex-col">
      {/* Row 1: CPU / RAM / Storage */}
      <SystemStatsRow cpu={data.cpu} ram={data.ram} storage={data.storage} />

      <div className="my-7 h-px w-full bg-[#D5E0E7] dark:bg-[#303237]" />

      {/* Row 2: Routes bar chart / optional BGP donut / optional IPsec donut */}
      <section aria-label={t('dashboard.routingAndVpn')} className={row2GridClass}>
        <div className={hasBgp && hasIpsec ? 'md:col-span-2 xl:col-span-1' : ''}>
          <RoutesChartWidget data={data.routes} />
        </div>

        {hasBgp && (
          <>
            <div
              className={`hidden h-full w-px bg-[#D5E0E7] dark:bg-[#303237] ${
                hasIpsec ? 'xl:block' : 'lg:block'
              }`}
            />
            <DonutWidget
              title={t('dashboard.bgp.title')}
              subtitle={bgpSubtitle}
              total={data.bgp.total}
              segments={data.bgp.segments}
              actions={[
                { label: t('dashboard.bgp.neighbors'), to: '/routing/bgp' },
                { label: t('dashboard.bgp.routes'), to: '/routing' },
              ]}
            />
          </>
        )}

        {hasIpsec && (
          <>
            <div
              className={`hidden h-full w-px bg-[#D5E0E7] dark:bg-[#303237] ${
                hasBgp ? 'xl:block' : 'lg:block'
              }`}
            />
            <DonutWidget
              title={t('dashboard.ipsec.title')}
              subtitle={t('dashboard.ipsec.subtitle')}
              total={data.ipsec.total}
              segments={data.ipsec.segments}
              actions={[{ label: t('dashboard.ipsec.listAction'), to: '/vpn/ipsec' }]}
            />
          </>
        )}
      </section>

      {hasAnyService && (
        <>
          <div className="my-7 h-px w-full bg-[#D5E0E7] dark:bg-[#303237]" />
          {/* Row 3: Configured network service widgets only */}
          <ServiceWidgetsRow dhcp={data.dhcp} l2tp={data.l2tp} openvpn={data.openvpn} />
        </>
      )}
    </div>
  );
}
