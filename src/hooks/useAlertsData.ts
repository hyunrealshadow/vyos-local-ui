import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  alertsOverviewQueryOptions,
  clearAlertsCategory,
  dismissAlertItem,
  filterVisibleAlerts,
  getClearedAlertsSnapshot,
  subscribeClearedAlerts,
} from '@/api/modules/alerts';
import type { AlertItem, AlertSeverity } from '@/api/types';

export function useAlertsData() {
  const query = useQuery(alertsOverviewQueryOptions());
  const cleared = useSyncExternalStore(
    subscribeClearedAlerts,
    getClearedAlertsSnapshot,
    getClearedAlertsSnapshot,
  );

  const visible = useMemo(() => {
    if (!query.data) {
      return { alerts: [], warnings: [], info: [] };
    }
    return filterVisibleAlerts(query.data, cleared);
  }, [query.data, cleared]);

  const clearCategory = useCallback(
    (severity: AlertSeverity) => {
      const list =
        severity === 'alert'
          ? visible.alerts
          : severity === 'warning'
            ? visible.warnings
            : visible.info;
      clearAlertsCategory(
        severity,
        list.map((item) => item.id),
      );
    },
    [visible],
  );

  const dismissItem = useCallback((item: AlertItem) => {
    dismissAlertItem(item.severity, item.id);
  }, []);

  const badgeCount =
    visible.alerts.length > 0 ? visible.alerts.length : visible.warnings.length;
  const badgeTone: 'danger' | 'warning' =
    visible.alerts.length > 0 ? 'danger' : 'warning';

  return {
    alerts: visible.alerts,
    warnings: visible.warnings,
    info: visible.info,
    activeAlertsCount: visible.alerts.length,
    activeWarningsCount: visible.warnings.length,
    badgeCount,
    badgeTone,
    loading: query.isPending,
    error: query.error,
    refetch: query.refetch,
    clearCategory,
    dismissItem,
  };
}
