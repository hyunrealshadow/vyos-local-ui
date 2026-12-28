import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  alertsOverviewQueryOptions,
  clearAlertsCategory,
  filterVisibleAlerts,
  getClearedAlertsSnapshot,
  subscribeClearedAlerts,
} from '@/api/modules/alerts';
import type { AlertSeverity } from '@/api/types';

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

  return {
    alerts: visible.alerts,
    warnings: visible.warnings,
    info: visible.info,
    activeAlertsCount: visible.alerts.length,
    loading: query.isPending,
    error: query.error,
    refetch: query.refetch,
    clearCategory,
  };
}
