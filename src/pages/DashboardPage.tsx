import { useNavigate, useSearch } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { AlertBanner, VyosButton } from '@/components/vyos';
import { useRouterData } from '@/context/RouterDataContext';
import { useAlertsData } from '@/hooks/useAlertsData';
import { cleanSearch } from '@/lib/urlSearch';
import { DashboardSkeleton } from '@/components/dashboard/DashboardSkeleton';
import { LastAlertsSection } from '@/components/dashboard/LastAlertsSection';
import { SystemStatsRow } from '@/components/dashboard/SystemStatsRow';
import { RoutesChartWidget } from '@/components/dashboard/RoutesChartWidget';
import { DonutWidget } from '@/components/dashboard/DonutWidget';
import { ServiceWidgetsRow } from '@/components/dashboard/ServiceWidgetsRow';

export function DashboardPage() {
  const { data, loading, error, refresh } = useRouterData();
  const { alerts, warnings, dismissItem } = useAlertsData();
  const { t } = useTranslation();
  const routeSearch = useSearch({ from: '/_authenticated/' });
  const navigate = useNavigate({ from: '/' });
  const routesFamily = routeSearch.routes ?? 'ipv4';
  const handleRoutesFamilyChange = (next: 'ipv4' | 'ipv6') => {
    void navigate({
      search: (prev) =>
        cleanSearch({ ...prev, routes: next === 'ipv4' ? undefined : next }),
      replace: true,
      resetScroll: false,
    });
  };

  if (loading && !data) {
    return <DashboardSkeleton />;
  }

  if (error && !data) {
    return (
      <AlertBanner
        variant="error"
        title={t('dashboard.loadingError')}
        action={
          <VyosButton size="sm" onClick={() => void refresh()}>
            {t('dashboard.retry')}
          </VyosButton>
        }
      >
        <p className="font-mono text-[12px] text-[#676D7C] dark:text-[#A3AEB3]">{error}</p>
      </AlertBanner>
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

  return (
    <div className="flex flex-col">
      {/* Row 1: CPU / RAM / Storage */}
      <SystemStatsRow cpu={data.cpu} ram={data.ram} storage={data.storage} />

      <div className="my-7 h-px w-full bg-[#EAEBED] dark:bg-[#303237]" />

      {/* Row 2: Routes bar chart / optional BGP donut / optional IPsec donut */}
      {hasBgp && hasIpsec ? (
        <section
          aria-label={t('dashboard.routingAndVpn')}
          className="grid grid-cols-1 gap-y-7 xl:grid-cols-[minmax(0,1fr)_1px_minmax(0,1fr)_1px_minmax(0,1fr)] xl:gap-x-7 xl:gap-y-0"
        >
          <RoutesChartWidget
            data={data.routes}
            family={routesFamily}
            onFamilyChange={handleRoutesFamilyChange}
          />
          <div className="h-px w-full bg-[#EAEBED] xl:hidden dark:bg-[#303237]" />
          <div className="hidden h-full w-px bg-[#EAEBED] xl:block dark:bg-[#303237]" />
          <div className="grid grid-cols-[minmax(0,1fr)_1px_minmax(0,1fr)] gap-x-4 md:gap-x-7 xl:contents">
            <DonutWidget
              compactMobile
              title={t('dashboard.bgp.title')}
              subtitle={bgpSubtitle}
              total={data.bgp.total}
              segments={data.bgp.segments}
              actions={[
                { label: t('dashboard.bgp.neighbors'), to: '/routing/bgp' },
                { label: t('dashboard.bgp.routes'), to: '/routing' },
              ]}
            />
            <div className="h-full w-px bg-[#EAEBED] dark:bg-[#303237]" />
            <DonutWidget
              compactMobile
              title={t('dashboard.ipsec.title')}
              subtitle={t('dashboard.ipsec.subtitle')}
              total={data.ipsec.total}
              segments={data.ipsec.segments}
              actions={[{ label: t('dashboard.ipsec.listAction'), to: '/vpn/ipsec' }]}
            />
          </div>
        </section>
      ) : hasBgp || hasIpsec ? (
        <section
          aria-label={t('dashboard.routingAndVpn')}
          className="grid grid-cols-1 gap-y-7 md:grid-cols-[minmax(0,1fr)_1px_minmax(0,1fr)] md:gap-x-7 md:gap-y-0 lg:grid-cols-[minmax(0,2fr)_1px_minmax(0,1fr)]"
        >
          <RoutesChartWidget
            data={data.routes}
            family={routesFamily}
            onFamilyChange={handleRoutesFamilyChange}
          />
          <div className="h-px w-full bg-[#EAEBED] md:hidden dark:bg-[#303237]" />
          <div className="hidden h-full w-px bg-[#EAEBED] md:block dark:bg-[#303237]" />
          {hasBgp ? (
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
          ) : (
            <DonutWidget
              title={t('dashboard.ipsec.title')}
              subtitle={t('dashboard.ipsec.subtitle')}
              total={data.ipsec.total}
              segments={data.ipsec.segments}
              actions={[{ label: t('dashboard.ipsec.listAction'), to: '/vpn/ipsec' }]}
            />
          )}
        </section>
      ) : (
        <section aria-label={t('dashboard.routingAndVpn')} className="grid grid-cols-1">
          <RoutesChartWidget
            data={data.routes}
            family={routesFamily}
            onFamilyChange={handleRoutesFamilyChange}
          />
        </section>
      )}

      {hasAnyService && (
        <>
          <div className="my-7 h-px w-full bg-[#EAEBED] dark:bg-[#303237]" />
          {/* Row 3: Configured network service widgets only */}
          <ServiceWidgetsRow dhcp={data.dhcp} l2tp={data.l2tp} openvpn={data.openvpn} />
        </>
      )}

      {(alerts.length > 0 || warnings.length > 0) && (
        <>
          <div className="my-7 h-px w-full bg-[#EAEBED] dark:bg-[#303237]" />
          <LastAlertsSection
            alerts={alerts}
            warnings={warnings}
            onDismiss={dismissItem}
          />
        </>
      )}
    </div>
  );
}
