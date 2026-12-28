import { queryOptions } from '@tanstack/react-query';
import { AlertsOverviewDocument } from '@/graphql/generated/graphql';
import { assertNotAuthExpired } from '@/api/errors';
import { vyosHttp } from '@/api/http';
import {
  mapAlertsOverview,
  type AlertsOverviewGraphqlPayload,
} from '@/api/mappers/alerts';
import type { AlertItem, AlertSeverity, AlertsOverviewData } from '@/api/types';

export interface ClearedAlertsState {
  clearedIds: Record<AlertSeverity, string[]>;
  clearedAt: Partial<Record<AlertSeverity, number>>;
}

const STORAGE_KEY = 'vyos-ui-alerts-cleared-v1';

const EMPTY_CLEARED_STATE: ClearedAlertsState = {
  clearedIds: { alert: [], warning: [], info: [] },
  clearedAt: {},
};

const listeners = new Set<() => void>();
let cachedSnapshot: ClearedAlertsState | null = null;
let storageBound = false;

function readClearedStateFromStorage(): ClearedAlertsState {
  if (typeof window === 'undefined') return EMPTY_CLEARED_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_CLEARED_STATE;
    const parsed = JSON.parse(raw) as Partial<ClearedAlertsState>;
    return {
      clearedIds: {
        alert: Array.isArray(parsed.clearedIds?.alert) ? parsed.clearedIds.alert : [],
        warning: Array.isArray(parsed.clearedIds?.warning) ? parsed.clearedIds.warning : [],
        info: Array.isArray(parsed.clearedIds?.info) ? parsed.clearedIds.info : [],
      },
      clearedAt: {
        ...(typeof parsed.clearedAt?.alert === 'number'
          ? { alert: parsed.clearedAt.alert }
          : {}),
        ...(typeof parsed.clearedAt?.warning === 'number'
          ? { warning: parsed.clearedAt.warning }
          : {}),
        ...(typeof parsed.clearedAt?.info === 'number'
          ? { info: parsed.clearedAt.info }
          : {}),
      },
    };
  } catch {
    return EMPTY_CLEARED_STATE;
  }
}

function notifyListeners(): void {
  for (const listener of listeners) {
    listener();
  }
}

export function subscribeClearedAlerts(listener: () => void): () => void {
  listeners.add(listener);
  if (typeof window !== 'undefined' && !storageBound) {
    storageBound = true;
    window.addEventListener('storage', (e) => {
      if (e.key === STORAGE_KEY) {
        cachedSnapshot = readClearedStateFromStorage();
        notifyListeners();
      }
    });
  }
  return () => {
    listeners.delete(listener);
  };
}

export function getClearedAlertsSnapshot(): ClearedAlertsState {
  if (!cachedSnapshot) {
    cachedSnapshot = readClearedStateFromStorage();
  }
  return cachedSnapshot;
}

export function dismissAlertItem(severity: AlertSeverity, id: string): void {
  const prev = getClearedAlertsSnapshot();
  if (prev.clearedIds[severity].includes(id)) return;
  const mergedIds = [...prev.clearedIds[severity], id].slice(-200);
  const next: ClearedAlertsState = {
    clearedIds: {
      ...prev.clearedIds,
      [severity]: mergedIds,
    },
    clearedAt: prev.clearedAt,
  };
  cachedSnapshot = next;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  }
  notifyListeners();
}

export function clearAlertsCategory(severity: AlertSeverity, itemIds: string[]): void {
  const prev = getClearedAlertsSnapshot();
  const mergedIds = Array.from(new Set([...prev.clearedIds[severity], ...itemIds])).slice(-200);
  const next: ClearedAlertsState = {
    clearedIds: {
      ...prev.clearedIds,
      [severity]: mergedIds,
    },
    clearedAt: {
      ...prev.clearedAt,
      [severity]: Date.now(),
    },
  };
  cachedSnapshot = next;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  }
  notifyListeners();
}

function filterList(
  items: AlertItem[],
  clearedIds: string[],
  clearedAt?: number,
): AlertItem[] {
  const idSet = new Set(clearedIds);
  return items.filter((item) => {
    if (item.timestampMs && clearedAt && item.timestampMs <= clearedAt) {
      return false;
    }
    return !idSet.has(item.id);
  });
}

export function filterVisibleAlerts(
  data: AlertsOverviewData,
  cleared: ClearedAlertsState,
): AlertsOverviewData {
  return {
    alerts: filterList(data.alerts, cleared.clearedIds.alert, cleared.clearedAt.alert),
    warnings: filterList(data.warnings, cleared.clearedIds.warning, cleared.clearedAt.warning),
    info: filterList(data.info, cleared.clearedIds.info, cleared.clearedAt.info),
  };
}

const MOCK_ALERTS_DATA: AlertsOverviewData = {
  alerts: [
    {
      id: 'mock-alert-1',
      severity: 'alert',
      title: 'Interface eth1 is down',
      titleKey: 'alerts.generated.ifDownTitle',
      titleParams: { name: 'eth1' },
      description: 'Interface eth1 is enabled but its link state is down.',
      descriptionKey: 'alerts.generated.ifDownDesc',
      descriptionParams: { name: 'eth1' },
      source: 'eth1',
    },
    {
      id: 'mock-alert-2',
      severity: 'alert',
      title: 'IPsec tunnels down',
      titleKey: 'alerts.generated.ipsecDownTitle',
      description: '2 IPsec site-to-site tunnel(s) are currently down.',
      descriptionKey: 'alerts.generated.ipsecDownDesc',
      descriptionParams: { count: 2 },
      source: 'ipsec',
    },
  ],
  warnings: [
    {
      id: 'mock-warning-1',
      severity: 'warning',
      title: 'Interface eth2 has packet errors',
      titleKey: 'alerts.generated.ifErrorsTitle',
      titleParams: { name: 'eth2' },
      description: 'Detected 14 error(s) (RX: 9, TX: 5).',
      descriptionKey: 'alerts.generated.ifErrorsDesc',
      descriptionParams: { name: 'eth2', total: 14, rx: 9, tx: 5 },
      source: 'eth2',
    },
  ],
  info: Array.from({ length: 5 }, (_, idx) => ({
    id: `mock-info-${idx + 1}`,
    severity: 'info' as const,
    title: idx % 2 === 0 ? 'kea-dhcp4' : 'systemd',
    description: `Router service event #${idx + 1} completed normally.`,
    source: idx % 2 === 0 ? 'kea-dhcp4' : 'systemd',
    timestampMs: Date.now() - idx * 120_000,
    occurrences: idx === 1 ? 3 : 1,
  })),
};

export async function getAlertsOverview(logCount = 150): Promise<AlertsOverviewData> {
  if (vyosHttp.isMock) {
    return MOCK_ALERTS_DATA;
  }

  const payload = await vyosHttp.execute(AlertsOverviewDocument, { logCount });
  assertNotAuthExpired(
    payload.ShowLog?.errors,
    payload.ShowInterfaces?.errors,
    payload.ifCfg?.errors,
    payload.ShowSummaryBgp?.errors,
    payload.ShowConnectionsSummaryIpsec?.errors,
  );
  return mapAlertsOverview(payload as unknown as AlertsOverviewGraphqlPayload);
}

export const alertsOverviewQueryOptions = (logCount = 150) =>
  queryOptions({
    queryKey: ['alertsOverview', logCount] as const,
    queryFn: () => getAlertsOverview(logCount),
    refetchInterval: 15_000,
    refetchIntervalInBackground: false,
  });
