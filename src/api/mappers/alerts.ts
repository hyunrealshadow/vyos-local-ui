import type { AlertItem, AlertSeverity, AlertsOverviewData } from '../types';
import type { VyosGraphqlEnvelope } from './shared';

interface RawInterfaceStats {
  rx_errors?: number | string;
  tx_errors?: number | string;
}

interface RawInterfaceEntry {
  ifname?: string;
  operstate?: string;
  oper_state?: string;
  state?: string;
  stats?: RawInterfaceStats;
  stats64?: RawInterfaceStats;
  link_info?: {
    info_kind?: string;
  };
}

interface RawJournalEntry {
  priority?: string | number;
  message?: string;
  syslog_identifier?: string;
  comm?: string;
  systemd_unit?: string;
  realtime_timestamp?: string | number;
  source_realtime_timestamp?: string | number;
  cursor?: string;
}

export interface AlertsOverviewGraphqlPayload {
  ShowLog?: VyosGraphqlEnvelope<RawJournalEntry[]>;
  ShowInterfaces?: VyosGraphqlEnvelope<RawInterfaceEntry[]>;
  ifCfg?: VyosGraphqlEnvelope<string>;
  ShowSummaryBgp?: VyosGraphqlEnvelope<Record<string, unknown>>;
  ShowConnectionsSummaryIpsec?: VyosGraphqlEnvelope<{
    up?: number;
    down?: number;
    total?: number;
  }>;
}

const MAX_JOURNAL_ITEMS_PER_SEVERITY = 12;

const DISABLED_IF_PATTERN =
  /^\s*set\s+interfaces\s+([a-z0-9-]+)\s+([^\s'"]+)\s+disable\b/gm;

function parseDisabledInterfaces(rawConfig?: string): Set<string> {
  const disabled = new Set<string>();
  if (!rawConfig) return disabled;
  DISABLED_IF_PATTERN.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = DISABLED_IF_PATTERN.exec(rawConfig)) !== null) {
    const name = match[2];
    if (name) disabled.add(name);
  }
  return disabled;
}

function toNumber(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return 0;
}

function parseTimestampMs(entry: RawJournalEntry): number | undefined {
  const raw = entry.realtime_timestamp ?? entry.source_realtime_timestamp;
  if (raw === undefined || raw === null) return undefined;
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0) return undefined;
  // journald timestamps are microseconds since epoch
  return Math.floor(num / 1000);
}

function isApiAccessNoise(source: string, message: string): boolean {
  const lowerSrc = source.toLowerCase();
  if (!lowerSrc.includes('vyos-http-api')) return false;
  return (
    (message.includes('POST /graphql') || message.includes('GET /info')) &&
    message.includes('200 OK')
  );
}

function mapJournalPriority(priority: unknown): AlertSeverity | null {
  if (priority === undefined || priority === null || priority === '') return null;
  const p = Number(priority);
  if (!Number.isFinite(p)) return null;
  if (p >= 0 && p <= 3) return 'alert';
  if (p === 4) return 'warning';
  if (p === 5 || p === 6) return 'info';
  return null;
}

function formatJournalTitle(source: string, message: string): string {
  const cleanedSource = source.replace(/\.service$/i, '').trim();
  if (cleanedSource) return cleanedSource;
  const firstLine = message.split('\n')[0]?.trim() ?? '';
  return firstLine.length > 64 ? `${firstLine.slice(0, 61)}...` : firstLine || 'system';
}

function extractBgpPeers(raw?: Record<string, unknown>): Array<{ peer: string; state: string }> {
  if (!raw || typeof raw !== 'object') return [];
  const results: Array<{ peer: string; state: string }> = [];
  for (const afKey of ['ipv4_unicast', 'ipv4Unicast', 'ipv6_unicast', 'ipv6Unicast']) {
    const af = raw[afKey] as { peers?: Record<string, Record<string, unknown>> } | undefined;
    const peers = af?.peers;
    if (!peers || typeof peers !== 'object') continue;
    for (const [peerAddr, info] of Object.entries(peers)) {
      if (!info || typeof info !== 'object') continue;
      const state = String(
        info.state ?? info.state_pfx_rcd ?? info.statePfxRcd ?? '',
      ).trim();
      if (!state) continue;
      // Numeric statePfxRcd means Established with N received prefixes
      const isEstablished =
        state.toLowerCase() === 'established' || /^\d+$/.test(state);
      if (!isEstablished) {
        results.push({ peer: peerAddr, state });
      }
    }
  }
  return results;
}

function extractJournalItems(entries: RawJournalEntry[]): {
  alerts: AlertItem[];
  warnings: AlertItem[];
  info: AlertItem[];
} {
  const deduped = new Map<string, AlertItem>();

  for (const entry of entries) {
    if (!entry || typeof entry !== 'object') continue;
    const severity = mapJournalPriority(entry.priority);
    if (!severity) continue;

    const rawMsg = typeof entry.message === 'string' ? entry.message.trim() : '';
    if (!rawMsg) continue;

    const source = String(
      entry.syslog_identifier ?? entry.comm ?? entry.systemd_unit ?? 'system',
    ).trim();

    if (isApiAccessNoise(source, rawMsg)) continue;

    const timestampMs = parseTimestampMs(entry);
    const key = `${severity}|${source}|${rawMsg}`;
    const existing = deduped.get(key);
    if (existing) {
      existing.occurrences = (existing.occurrences ?? 1) + 1;
      if (timestampMs && (!existing.timestampMs || timestampMs > existing.timestampMs)) {
        existing.timestampMs = timestampMs;
      }
      continue;
    }

    const id = `log:${severity}:${source}:${rawMsg.slice(0, 120)}`;
    deduped.set(key, {
      id,
      severity,
      title: formatJournalTitle(source, rawMsg),
      description: rawMsg,
      source: source || undefined,
      timestampMs,
      occurrences: 1,
    });
  }

  const buckets: { alerts: AlertItem[]; warnings: AlertItem[]; info: AlertItem[] } = {
    alerts: [],
    warnings: [],
    info: [],
  };

  const sorted = Array.from(deduped.values()).sort(
    (a, b) => (b.timestampMs ?? 0) - (a.timestampMs ?? 0),
  );

  for (const item of sorted) {
    if (item.severity === 'alert' && buckets.alerts.length < MAX_JOURNAL_ITEMS_PER_SEVERITY) {
      buckets.alerts.push(item);
    } else if (
      item.severity === 'warning' &&
      buckets.warnings.length < MAX_JOURNAL_ITEMS_PER_SEVERITY
    ) {
      buckets.warnings.push(item);
    } else if (item.severity === 'info' && buckets.info.length < MAX_JOURNAL_ITEMS_PER_SEVERITY) {
      buckets.info.push(item);
    }
  }

  return buckets;
}

export function mapAlertsOverview(payload: AlertsOverviewGraphqlPayload): AlertsOverviewData {
  const stateAlerts: AlertItem[] = [];
  const stateWarnings: AlertItem[] = [];

  // 1. Interfaces
  const disabledIfs = parseDisabledInterfaces(
    payload.ifCfg?.success ? payload.ifCfg.data?.result ?? undefined : undefined,
  );
  const rawIfs = payload.ShowInterfaces?.success
    ? payload.ShowInterfaces.data?.result
    : undefined;

  if (Array.isArray(rawIfs)) {
    for (const iface of rawIfs) {
      const name = String(iface.ifname ?? '').trim();
      if (!name || name === 'lo') continue;

      const isAdminDisabled = disabledIfs.has(name);
      const operState = String(
        iface.operstate ?? iface.oper_state ?? iface.state ?? '',
      )
        .trim()
        .toLowerCase();

      if (isAdminDisabled) {
        stateWarnings.push({
          id: `if-disabled:${name}`,
          severity: 'warning',
          title: `Interface ${name} is disabled`,
          titleKey: 'alerts.generated.ifDisabledTitle',
          titleParams: { name },
          description: `Interface ${name} is administratively disabled in configuration.`,
          descriptionKey: 'alerts.generated.ifDisabledDesc',
          descriptionParams: { name },
          source: name,
        });
      } else if (operState === 'down') {
        stateAlerts.push({
          id: `if-down:${name}`,
          severity: 'alert',
          title: `Interface ${name} is down`,
          titleKey: 'alerts.generated.ifDownTitle',
          titleParams: { name },
          description: `Interface ${name} is enabled but its link state is down.`,
          descriptionKey: 'alerts.generated.ifDownDesc',
          descriptionParams: { name },
          source: name,
        });
      }

      const stats = iface.stats64 ?? iface.stats;
      const rxErrors = toNumber(stats?.rx_errors);
      const txErrors = toNumber(stats?.tx_errors);
      const totalErrors = rxErrors + txErrors;
      if (totalErrors > 0) {
        stateWarnings.push({
          id: `if-errors:${name}`,
          severity: 'warning',
          title: `Interface ${name} has packet errors`,
          titleKey: 'alerts.generated.ifErrorsTitle',
          titleParams: { name },
          description: `Detected ${totalErrors} error(s) (RX: ${rxErrors}, TX: ${txErrors}).`,
          descriptionKey: 'alerts.generated.ifErrorsDesc',
          descriptionParams: { name, total: totalErrors, rx: rxErrors, tx: txErrors },
          source: name,
        });
      }
    }
  }

  // 2. IPsec tunnels down
  const ipsec = payload.ShowConnectionsSummaryIpsec?.success
    ? payload.ShowConnectionsSummaryIpsec.data?.result
    : undefined;
  const ipsecDown = toNumber(ipsec?.down);
  if (ipsecDown > 0) {
    stateAlerts.push({
      id: 'ipsec-down',
      severity: 'alert',
      title: 'IPsec tunnels down',
      titleKey: 'alerts.generated.ipsecDownTitle',
      description: `${ipsecDown} IPsec site-to-site tunnel(s) are currently down.`,
      descriptionKey: 'alerts.generated.ipsecDownDesc',
      descriptionParams: { count: ipsecDown },
      source: 'ipsec',
    });
  }

  // 3. BGP peers not established
  const bgpRaw = payload.ShowSummaryBgp?.success
    ? payload.ShowSummaryBgp.data?.result
    : undefined;
  for (const { peer, state } of extractBgpPeers(bgpRaw ?? undefined)) {
    stateWarnings.push({
      id: `bgp-peer:${peer}`,
      severity: 'warning',
      title: `BGP peer ${peer} is not established`,
      titleKey: 'alerts.generated.bgpPeerTitle',
      titleParams: { peer },
      description: `Current peer state: ${state}.`,
      descriptionKey: 'alerts.generated.bgpPeerDesc',
      descriptionParams: { peer, state },
      source: 'bgp',
    });
  }

  // 4. Journal logs
  const rawLogs = payload.ShowLog?.success ? payload.ShowLog.data?.result : undefined;
  const journal = Array.isArray(rawLogs)
    ? extractJournalItems(rawLogs)
    : { alerts: [], warnings: [], info: [] };

  return {
    alerts: [...stateAlerts, ...journal.alerts],
    warnings: [...stateWarnings, ...journal.warnings],
    info: journal.info,
  };
}
