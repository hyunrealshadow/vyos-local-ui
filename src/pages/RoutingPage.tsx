import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { AlertCircle, RefreshCw, Search } from 'lucide-react';
import { Button } from '@unrealshadow/ui-kit/components/button';
import { Input } from '@unrealshadow/ui-kit/components/input';
import { Skeleton } from '@unrealshadow/ui-kit/components/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@unrealshadow/ui-kit/components/table';
import { AuthExpiredError, vyosApi } from '@/api/client';
import type { InfoDetailItem, RouteEntry, VrfSummary } from '@/api/types';
import { useAuth } from '@/context/AuthContext';
import { useInfoDrawer } from '@/context/InfoDrawerContext';
import { useTheme } from '@/context/ThemeContext';

export function RoutingPage() {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const { openDrawer } = useInfoDrawer();

  const [family, setFamily] = useState<'inet' | 'inet6'>('inet');
  const [selectedVrf, setSelectedVrf] = useState<string>('default');
  const [vrfs, setVrfs] = useState<VrfSummary[]>([]);
  const [routes, setRoutes] = useState<RouteEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [protocolFilter, setProtocolFilter] = useState<string>('all');

  const loadVrfs = useCallback(async () => {
    try {
      const list = await vyosApi.getVrfs();
      setVrfs(list);
    } catch {
      // VRF list is optional; default table always available
    }
  }, []);

  const loadRoutes = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);
      try {
        const list = await vyosApi.getRoutes(family, selectedVrf);
        setRoutes(list);
      } catch (err) {
        if (err instanceof AuthExpiredError) {
          logout();
          void navigate({ to: '/login', replace: true });
          return;
        }
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [family, selectedVrf, logout, navigate],
  );

  useEffect(() => {
    void loadVrfs();
  }, [loadVrfs]);

  useEffect(() => {
    setProtocolFilter('all');
    void loadRoutes(false);
  }, [loadRoutes]);

  const protocols = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of routes) {
      map.set(r.protocol, (map.get(r.protocol) ?? 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [routes]);

  const filteredRoutes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return routes.filter((r) => {
      if (protocolFilter !== 'all' && r.protocol !== protocolFilter) return false;
      if (!q) return true;
      const nhText = r.nexthops
        .map((n) => `${n.ip ?? ''} ${n.interfaceName ?? ''} ${n.blackhole ? 'blackhole' : ''} ${n.directlyConnected ? 'connected' : ''}`)
        .join(' ')
        .toLowerCase();
      return (
        r.prefix.toLowerCase().includes(q) ||
        r.protocol.toLowerCase().includes(q) ||
        nhText.includes(q)
      );
    });
  }, [routes, protocolFilter, search]);

  const openRouteDrawer = (route: RouteEntry) => {
    const items: InfoDetailItem[] = [
      { label: 'Prefix', labelKey: 'routing.drawerFields.prefix', value: route.prefix },
      { label: 'Protocol', labelKey: 'routing.drawerFields.protocol', value: route.protocol },
      { label: 'VRF', labelKey: 'routing.drawerFields.vrf', value: route.vrf },
      {
        label: 'Distance',
        labelKey: 'routing.drawerFields.distance',
        value: String(route.distance),
      },
      { label: 'Metric', labelKey: 'routing.drawerFields.metric', value: String(route.metric) },
      {
        label: 'Selected',
        labelKey: 'routing.drawerFields.selected',
        value: route.selected ? t('routing.drawerFields.yes') : t('routing.drawerFields.no'),
      },
      {
        label: 'Installed',
        labelKey: 'routing.drawerFields.installed',
        value: route.installed ? t('routing.drawerFields.yes') : t('routing.drawerFields.no'),
      },
      { label: 'Uptime', labelKey: 'routing.drawerFields.uptime', value: route.uptime },
      ...route.nexthops.map((nh, i) => {
        const parts: string[] = [];
        if (nh.blackhole) parts.push(t('routing.blackhole'));
        else if (nh.ip) parts.push(nh.ip);
        else if (nh.directlyConnected) parts.push(t('routing.directlyConnected'));
        if (nh.interfaceName) parts.push(`via ${nh.interfaceName}`);
        return {
          label: t('routing.drawerFields.nexthop', { index: i + 1 }),
          value: parts.join(' ') || '—',
        };
      }),
    ];

    openDrawer({
      title: t('routing.drawerTitle'),
      subtitle: `${route.prefix} (${route.protocol})`,
      items,
    });
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Top tabs + VRF selector + Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D5E0E7] dark:border-[#303237]">
        <div className="flex items-center gap-5" role="tablist" aria-label={t('dashboard.routeIpVersion')}>
          {(
            [
              { key: 'inet', label: 'IPv4' },
              { key: 'inet6', label: 'IPv6' },
            ] as const
          ).map((tab) => {
            const active = family === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFamily(tab.key)}
                className={`-mb-px cursor-pointer border-b-2 py-2.5 font-sans text-[16px] font-medium leading-[20px] tracking-[-0.04em] transition-colors ${
                  active
                    ? 'border-[#FF9101] text-[#202027] dark:text-white'
                    : 'border-transparent text-[#676D7C] hover:text-[#202027] dark:text-[#A3AEB3] dark:hover:text-white'
                }`}
              >
                {tab.label}
                {active && !loading && (
                  <span className="ml-1.5 rounded-full bg-[#F3F5F8] px-2 py-0.5 font-heading text-[12px] font-semibold text-[#676D7C] dark:bg-[#303237] dark:text-[#A3AEB3]">
                    {routes.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2.5 pb-2">
          <label className="flex items-center gap-1.5 font-sans text-[13px] font-medium text-[#676D7C] dark:text-[#A3AEB3]">
            <span>{t('routing.vrfLabel')}</span>
            <select
              value={selectedVrf}
              onChange={(e) => setSelectedVrf(e.target.value)}
              className="h-8 rounded-[4px] border border-[#D5E0E7] bg-white px-2.5 font-sans text-[13px] font-medium text-[#202027] focus:border-[#FF9101] focus:outline-none dark:border-[#454852] dark:bg-[#303237] dark:text-white"
            >
              <option value="default">{t('routing.defaultVrf')}</option>
              {vrfs.map((v) => (
                <option key={v.name} value={v.name}>
                  {v.name}
                  {v.tableId ? ` (table ${v.tableId})` : ''}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={() => void loadRoutes(true)}
            disabled={refreshing}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[4px] border border-[#D5E0E7] bg-white px-2.5 font-sans text-[12px] font-medium text-[#676D7C] transition-colors hover:border-[#A3AEB3] hover:text-[#202027] disabled:opacity-60 dark:border-[#454852] dark:bg-[#202027] dark:text-[#A3AEB3] dark:hover:text-white"
          >
            <RefreshCw className={`size-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            {t('dashboard.refresh')}
          </button>
        </div>
      </div>

      {/* Search + Protocol filter chips */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full max-w-[380px]">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#A3AEB3]" />
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('routing.searchPlaceholder')}
            className="h-9 rounded-[4px] border-[#D5E0E7] bg-white pl-9 font-sans text-[14px] text-[#202027] placeholder:text-[#A3AEB3] focus-visible:border-[#FF9101] focus-visible:ring-[#FF9101]/20 dark:border-[#454852] dark:bg-[#303237] dark:text-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setProtocolFilter('all')}
            className={`cursor-pointer rounded-[4px] px-2.5 py-1 font-sans text-[12px] font-semibold transition-colors ${
              protocolFilter === 'all'
                ? 'bg-[#FF9101] text-white'
                : 'bg-[#F3F5F8] text-[#676D7C] hover:bg-[#E7ECF1] dark:bg-[#303237] dark:text-[#A3AEB3] dark:hover:bg-[#3D414A]'
            }`}
          >
            {t('routing.allProtocols')} ({routes.length})
          </button>
          {protocols.map(([proto, count]) => {
            const active = protocolFilter === proto;
            return (
              <button
                key={proto}
                type="button"
                onClick={() => setProtocolFilter(proto)}
                className={`cursor-pointer rounded-[4px] px-2.5 py-1 font-sans text-[12px] font-semibold transition-colors ${
                  active
                    ? 'bg-[#303237] text-white dark:bg-white dark:text-[#202027]'
                    : 'bg-[#F3F5F8] text-[#676D7C] hover:bg-[#E7ECF1] dark:bg-[#303237] dark:text-[#A3AEB3] dark:hover:bg-[#3D414A]'
                }`}
              >
                {proto} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[6px] border border-[#EB5757]/25 bg-[#EB5757]/10 px-4 py-3"
        >
          <div className="flex items-center gap-2 text-[#EB5757]">
            <AlertCircle className="size-4 shrink-0" />
            <span className="font-sans text-[14px] font-medium">
              {t('routing.errorLoad')} ({error})
            </span>
          </div>
          <Button
            type="button"
            onClick={() => void loadRoutes(true)}
            className="h-8 rounded-[4px] bg-[#FF9101] px-3 text-[13px] text-white hover:bg-[#E68200]"
          >
            {t('dashboard.retry')}
          </Button>
        </div>
      )}

      {/* Table */}
      <div className="overflow-hidden rounded-[6px] border border-[#D5E0E7] bg-white dark:border-[#303237] dark:bg-[#202027]">
        {loading ? (
          <div className="flex flex-col gap-2 p-4">
            <Skeleton className="h-9 w-full rounded-[4px]" />
            <Skeleton className="h-10 w-full rounded-[4px]" />
            <Skeleton className="h-10 w-full rounded-[4px]" />
            <Skeleton className="h-10 w-full rounded-[4px]" />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-b border-[#D5E0E7] bg-[#F6F8FA] hover:bg-[#F6F8FA] dark:border-[#303237] dark:bg-[#303237]/50 dark:hover:bg-[#303237]/50">
                <TableHead className="font-sans text-[12px] font-semibold text-[#676D7C] dark:text-[#A3AEB3]">
                  {t('routing.columns.destination')}
                </TableHead>
                <TableHead className="font-sans text-[12px] font-semibold text-[#676D7C] dark:text-[#A3AEB3]">
                  {t('routing.columns.protocol')}
                </TableHead>
                <TableHead className="font-sans text-[12px] font-semibold text-[#676D7C] dark:text-[#A3AEB3]">
                  {t('routing.columns.nexthop')}
                </TableHead>
                <TableHead className="font-sans text-[12px] font-semibold text-[#676D7C] dark:text-[#A3AEB3]">
                  {t('routing.columns.interface')}
                </TableHead>
                <TableHead className="font-sans text-[12px] font-semibold text-[#676D7C] dark:text-[#A3AEB3]">
                  {t('routing.columns.distanceMetric')}
                </TableHead>
                <TableHead className="font-sans text-[12px] font-semibold text-[#676D7C] dark:text-[#A3AEB3]">
                  {t('routing.columns.status')}
                </TableHead>
                <TableHead className="text-right font-sans text-[12px] font-semibold text-[#676D7C] dark:text-[#A3AEB3]">
                  {t('routing.columns.uptime')}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredRoutes.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="py-10 text-center font-sans text-[14px] text-[#A3AEB3] dark:text-[#676D7C]"
                  >
                    {t('routing.empty')}
                  </TableCell>
                </TableRow>
              ) : (
                filteredRoutes.map((route) => {
                  const primaryNh = route.nexthops[0];
                  const nhLabel = primaryNh?.blackhole
                    ? t('routing.blackhole')
                    : primaryNh?.ip
                      ? primaryNh.ip
                      : primaryNh?.directlyConnected
                        ? t('routing.directlyConnected')
                        : '—';
                  const ifaceLabel = primaryNh?.interfaceName || '—';
                  const statusLabel = route.installed
                    ? t('routing.statusFib')
                    : route.selected
                      ? t('routing.statusSelected')
                      : t('routing.statusRib');
                  const statusClass = route.installed
                    ? 'bg-[#47D682]/18 text-[#1E8A4C] dark:text-[#47D682]'
                    : 'bg-[#F3F5F8] text-[#676D7C] dark:bg-[#303237] dark:text-[#A3AEB3]';

                  return (
                    <TableRow
                      key={route.id}
                      onClick={() => openRouteDrawer(route)}
                      className="cursor-pointer border-b border-[#D5E0E7]/70 transition-colors hover:bg-[#F6F8FA] dark:border-[#303237] dark:hover:bg-[#303237]/40"
                    >
                      <TableCell className="font-mono text-[13px] font-medium text-[#202027] dark:text-white">
                        {route.prefix}
                      </TableCell>
                      <TableCell>
                        <span
                          className="inline-flex items-center gap-1.5 rounded-[4px] px-2 py-0.5 font-sans text-[12px] font-semibold"
                          style={{
                            backgroundColor:
                              theme === 'dark' ? route.barBgDark : route.barBgLight,
                            color: theme === 'dark' ? '#FFFFFF' : '#303237',
                          }}
                        >
                          <span
                            className="size-2 rounded-full"
                            style={{ backgroundColor: route.color }}
                          />
                          {route.protocol}
                        </span>
                      </TableCell>
                      <TableCell
                        className={`font-sans text-[13px] ${
                          primaryNh?.ip ? 'font-mono text-[#202027] dark:text-white' : 'text-[#676D7C] dark:text-[#A3AEB3]'
                        }`}
                      >
                        {nhLabel}
                      </TableCell>
                      <TableCell className="font-mono text-[13px] text-[#303237] dark:text-[#D5E0E7]">
                        {ifaceLabel}
                      </TableCell>
                      <TableCell className="font-mono text-[13px] text-[#676D7C] dark:text-[#A3AEB3]">
                        {route.distance} / {route.metric}
                      </TableCell>
                      <TableCell>
                        <span
                          className={`inline-flex rounded-[4px] px-2 py-0.5 font-heading text-[11px] font-semibold ${statusClass}`}
                        >
                          {statusLabel}
                        </span>
                      </TableCell>
                      <TableCell className="text-right font-mono text-[13px] text-[#676D7C] dark:text-[#A3AEB3]">
                        {route.uptime}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}
