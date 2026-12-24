import { AlertCircle, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@unrealshadow/ui-kit/components/button';
import { Skeleton } from '@unrealshadow/ui-kit/components/skeleton';
import { useRouterData } from '@/context/RouterDataContext';
import { SystemStatsRow } from '@/components/dashboard/SystemStatsRow';
import { RoutesChartWidget } from '@/components/dashboard/RoutesChartWidget';
import { DonutWidget } from '@/components/dashboard/DonutWidget';
import { ServiceWidgetsRow } from '@/components/dashboard/ServiceWidgetsRow';

export function DashboardPage() {
  const { data, loading, refreshing, error, refresh } = useRouterData();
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

  const bgpSubtitle =
    data.bgp.asn > 0
      ? `${data.bgp.routerId ? `${data.bgp.routerId}, ` : ''}AS ${data.bgp.asn}`
      : '';

  return (
    <div className="flex flex-col">
      {/* Compact live refresh bar */}
      <div className="mb-4 flex items-center justify-end gap-3">
        {error && (
          <span className="font-sans text-[13px] font-medium text-[#EB5757]">
            {t('dashboard.loadingError')}
          </span>
        )}
        <button
          type="button"
          onClick={() => void refresh()}
          disabled={refreshing}
          className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[4px] border border-[#D5E0E7] bg-white px-2.5 font-sans text-[12px] font-medium text-[#676D7C] transition-colors hover:border-[#A3AEB3] hover:text-[#202027] disabled:opacity-60 dark:border-[#454852] dark:bg-[#202027] dark:text-[#A3AEB3] dark:hover:text-white"
        >
          <RefreshCw className={`size-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          {t('dashboard.refresh')}
        </button>
      </div>

      {/* Row 1: CPU / RAM / Storage */}
      <SystemStatsRow cpu={data.cpu} ram={data.ram} storage={data.storage} />

      <div className="my-7 h-px w-full bg-[#D5E0E7] dark:bg-[#303237]" />

      {/* Row 2: Routes bar chart / BGP donut / IPsec donut */}
      <section
        aria-label={t('dashboard.routingAndVpn')}
        className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_1px_minmax(0,1fr)_1px_minmax(0,1fr)] xl:gap-x-7"
      >
        <RoutesChartWidget data={data.routes} />

        <div className="hidden h-full w-px bg-[#D5E0E7] xl:block dark:bg-[#303237]" />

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

        <div className="hidden h-full w-px bg-[#D5E0E7] xl:block dark:bg-[#303237]" />

        <DonutWidget
          title={t('dashboard.ipsec.title')}
          subtitle={data.ipsec.total > 0 ? t('dashboard.ipsec.subtitle') : ''}
          total={data.ipsec.total}
          segments={data.ipsec.segments}
          actions={[{ label: t('dashboard.ipsec.listAction'), to: '/vpn/ipsec' }]}
        />
      </section>

      <div className="my-7 h-px w-full bg-[#D5E0E7] dark:bg-[#303237]" />

      {/* Row 3: DHCP / L2TP/PPTP / OpenVPN */}
      <ServiceWidgetsRow dhcp={data.dhcp} l2tp={data.l2tp} openvpn={data.openvpn} />
    </div>
  );
}
