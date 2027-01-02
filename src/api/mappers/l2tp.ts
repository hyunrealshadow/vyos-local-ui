import type {
  L2tpIpPoolItem,
  L2tpLocalUserItem,
  L2tpOverviewData,
  L2tpProtocol,
  L2tpServerConfig,
  L2tpSessionItem,
  L2tpSessionState,
} from '../types';
import type { VyosGraphqlEnvelope } from './shared';

type RawRecord = Record<string, unknown>;

interface VyosAccelStats {
  uptime?: string;
  cpu_load_percentage?: number | string;
  sessions?: {
    starting?: string | number;
    active?: string | number;
    finishing?: string | number;
  };
  config_option?: RawRecord;
}

export interface VyosL2tpGraphqlPayload {
  l2tpStats?: VyosGraphqlEnvelope<VyosAccelStats>;
  l2tpSessions?: VyosGraphqlEnvelope<RawRecord[]>;
  pptpStats?: VyosGraphqlEnvelope<VyosAccelStats>;
  pptpSessions?: VyosGraphqlEnvelope<RawRecord[]>;
  l2tpCfg?: VyosGraphqlEnvelope<string>;
  pptpCfg?: VyosGraphqlEnvelope<string>;
}

function unquote(val: string): string {
  const t = val.trim();
  if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
    return t.slice(1, -1);
  }
  return t;
}

function toNum(val: unknown, fallback = 0): number {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string' && val.trim() !== '') {
    const n = Number(val);
    if (Number.isFinite(n)) return n;
  }
  return fallback;
}

function toStr(val: unknown, fallback = ''): string {
  if (typeof val === 'string') return val.trim();
  if (typeof val === 'number' || typeof val === 'boolean') return String(val);
  return fallback;
}

function getField(rec: RawRecord, snake: string, kebab: string): unknown {
  if (snake in rec && rec[snake] !== undefined) return rec[snake];
  if (kebab in rec && rec[kebab] !== undefined) return rec[kebab];
  return undefined;
}

function ipv4ToUint32(ip: string): number | null {
  const parts = ip.trim().split('.');
  if (parts.length !== 4) return null;
  let num = 0;
  for (const part of parts) {
    if (!/^\d+$/.test(part)) return null;
    const n = Number(part);
    if (!Number.isInteger(n) || n < 0 || n > 255) return null;
    num = ((num << 8) | n) >>> 0;
  }
  return num;
}

export function estimatePoolRangeCapacity(spec: string): number {
  const trimmed = spec.trim();
  if (!trimmed) return 0;

  if (trimmed.includes('/')) {
    const [ipPart, prefixStr] = trimmed.split('/');
    if (ipv4ToUint32(ipPart) === null) return 0;
    if (!/^\d+$/.test(prefixStr)) return 0;
    const prefix = Number(prefixStr);
    if (!Number.isInteger(prefix) || prefix < 0 || prefix > 32) return 0;
    if (prefix >= 31) return 1 << (32 - prefix);
    return Math.max(1, 2 ** (32 - prefix) - 2);
  }

  if (trimmed.includes('-')) {
    const [startRaw, stopRaw] = trimmed.split('-').map((s) => s.trim());
    const start = ipv4ToUint32(startRaw);
    if (start === null) return 0;
    if (/^\d+$/.test(stopRaw)) {
      const stopOctet = Number(stopRaw);
      const startLastOctet = start & 0xff;
      if (stopOctet >= 0 && stopOctet <= 255 && stopOctet >= startLastOctet) {
        return stopOctet - startLastOctet + 1;
      }
      return 0;
    }
    const stop = ipv4ToUint32(stopRaw);
    if (stop === null || stop < start) return 0;
    return stop - start + 1;
  }

  return ipv4ToUint32(trimmed) !== null ? 1 : 0;
}

export function formatL2tpBytes(bytes: number): string {
  const safe = Number.isFinite(bytes) && bytes > 0 ? bytes : 0;
  if (safe < 1024) return `${Math.round(safe)} B`;
  const kib = safe / 1024;
  if (kib < 1024) return `${kib.toFixed(1)} KiB`;
  const mib = kib / 1024;
  if (mib < 1024) return `${mib.toFixed(1)} MiB`;
  return `${(mib / 1024).toFixed(2)} GiB`;
}

export function formatL2tpUptime(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const hms = [hours, mins, secs].map((n) => String(n).padStart(2, '0')).join(':');
  return days > 0 ? `${days}d ${hms}` : hms;
}

function normalizeState(raw: string): L2tpSessionState {
  const lower = raw.toLowerCase();
  if (lower.startsWith('start')) return 'starting';
  if (lower.startsWith('finish')) return 'finishing';
  return 'active';
}

function isUnconfiguredErrors(errors?: ReadonlyArray<string | null> | null): boolean {
  if (!errors || errors.length === 0) return false;
  const msg = errors.filter(Boolean).join(' ').toLowerCase();
  return (
    msg.includes('not configured') ||
    msg.includes('unconfigured') ||
    msg.includes('does not exist')
  );
}

interface ParsedRemoteAccessConfig {
  config: L2tpServerConfig;
  pools: L2tpIpPoolItem[];
  localUsers: L2tpLocalUserItem[];
  hasConfig: boolean;
}

function createEmptyServerConfig(): L2tpServerConfig {
  return {
    configured: false,
    outsideAddress: '',
    gatewayAddress: '',
    defaultPool: '',
    nameServers: [],
    authMode: 'local',
    hasIpsecPsk: false,
  };
}

function parseRemoteAccessConfig(
  raw: string | undefined,
  protocol: L2tpProtocol,
): ParsedRemoteAccessConfig {
  const config = createEmptyServerConfig();
  const usersMap = new Map<string, L2tpLocalUserItem>();
  const poolsMap = new Map<string, { ranges: string[]; nextPool: string }>();

  if (
    !raw ||
    typeof raw !== 'string' ||
    /configuration under specified path is empty/i.test(raw)
  ) {
    return { config, pools: [], localUsers: [], hasConfig: false };
  }

  const stack: string[] = [];
  let currentPoolName = '';
  let currentUser: L2tpLocalUserItem | null = null;
  let hasConfig = false;

  for (const rawLine of raw.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    hasConfig = true;

    if (line === '}') {
      const closed = stack.pop();
      if (closed?.startsWith('pool:')) currentPoolName = '';
      if (closed?.startsWith('user:') && currentUser) {
        usersMap.set(currentUser.username, currentUser);
        currentUser = null;
      }
      continue;
    }

    if (line.endsWith('{')) {
      const header = line.slice(0, -1).trim();
      const parts = header.split(/\s+/);

      if (parts[0] === 'client-ip-pool' && parts[1]) {
        currentPoolName = unquote(parts[1]);
        if (!poolsMap.has(currentPoolName)) {
          poolsMap.set(currentPoolName, { ranges: [], nextPool: '' });
        }
        stack.push(`pool:${currentPoolName}`);
        continue;
      }

      if (
        parts[0] === 'username' &&
        parts[1] &&
        stack.includes('local-users')
      ) {
        const username = unquote(parts[1]);
        currentUser = {
          protocol,
          username,
          staticIp: '',
          disabled: false,
        };
        stack.push(`user:${username}`);
        continue;
      }

      stack.push(parts[0] || header);
      continue;
    }

    const tokens = line.split(/\s+/);
    const key = tokens[0];
    const rest = unquote(line.slice(key.length).trim());

    if (currentUser) {
      if (stack[stack.length - 1] === 'rate-limit') {
        const n = toNum(rest, 0);
        if (key === 'download' && n > 0) currentUser.rateLimitDownload = n;
        if (key === 'upload' && n > 0) currentUser.rateLimitUpload = n;
      } else {
        if (key === 'static-ip') currentUser.staticIp = rest;
        if (key === 'disable') currentUser.disabled = true;
      }
      continue;
    }

    if (currentPoolName) {
      const poolEntry = poolsMap.get(currentPoolName);
      if (poolEntry) {
        if (key === 'range' && rest) {
          if (!poolEntry.ranges.includes(rest)) {
            poolEntry.ranges.push(rest);
          }
        } else if (key === 'next-pool' && rest) {
          poolEntry.nextPool = rest;
        }
      }
      continue;
    }

    if (
      protocol === 'l2tp' &&
      stack.includes('ipsec-settings') &&
      key === 'pre-shared-secret'
    ) {
      config.hasIpsecPsk = true;
      continue;
    }

    if (stack.includes('authentication') && !stack.includes('local-users') && key === 'mode') {
      config.authMode = rest;
      continue;
    }

    if (stack.length === 0 || (stack.length === 1 && stack[0] === 'remote-access')) {
      if (key === 'outside-address') config.outsideAddress = rest;
      else if (key === 'gateway-address') config.gatewayAddress = rest;
      else if (key === 'default-pool') config.defaultPool = rest;
      else if (key === 'name-server' && rest) {
        if (!config.nameServers.includes(rest)) config.nameServers.push(rest);
      } else if (key === 'mtu') {
        const n = toNum(rest, 0);
        if (n > 0) config.mtu = n;
      } else if (key === 'max-concurrent-sessions') {
        const n = toNum(rest, 0);
        if (n > 0) config.maxSessions = n;
      }
    }
  }

  const pools: L2tpIpPoolItem[] = Array.from(poolsMap.entries())
    .map(([name, entry]) => ({
      protocol,
      name,
      ranges: entry.ranges,
      nextPool: entry.nextPool,
      isDefault: Boolean(config.defaultPool && name === config.defaultPool),
      capacity: entry.ranges.reduce(
        (acc, r) => acc + estimatePoolRangeCapacity(r),
        0,
      ),
    }))
    .sort((a, b) => {
      if (a.isDefault !== b.isDefault) return a.isDefault ? -1 : 1;
      return a.name.localeCompare(b.name, undefined, { numeric: true });
    });

  const localUsers = Array.from(usersMap.values()).sort((a, b) =>
    a.username.localeCompare(b.username, undefined, { numeric: true }),
  );

  return { config, pools, localUsers, hasConfig };
}

function mapSessions(
  rawList: unknown,
  fallbackType: L2tpProtocol,
): L2tpSessionItem[] {
  if (!Array.isArray(rawList)) return [];
  const items: L2tpSessionItem[] = [];

  for (let i = 0; i < rawList.length; i += 1) {
    const entry = rawList[i];
    if (!entry || typeof entry !== 'object') continue;
    const rec = entry as RawRecord;

    const ifname = toStr(getField(rec, 'ifname', 'ifname')) || '—';
    const username = toStr(getField(rec, 'username', 'username')) || '—';
    const ip = toStr(getField(rec, 'ip', 'ip')) || '—';
    const ip6 = toStr(getField(rec, 'ip6', 'ip6'));
    const rateLimit = toStr(getField(rec, 'rate_limit', 'rate-limit')) || '—';
    const rawType = toStr(getField(rec, 'type', 'type')).toLowerCase();
    const type: L2tpProtocol = rawType === 'pptp' ? 'pptp' : fallbackType;
    const comp = toStr(getField(rec, 'comp', 'comp')) || '—';
    const state = normalizeState(toStr(getField(rec, 'state', 'state')));

    const rxBytes = toNum(getField(rec, 'rx_bytes_raw', 'rx-bytes-raw'), 0);
    const txBytes = toNum(getField(rec, 'tx_bytes_raw', 'tx-bytes-raw'), 0);
    const uptimeSeconds = toNum(getField(rec, 'uptime_raw', 'uptime-raw'), 0);
    const callingSid = toStr(getField(rec, 'calling_sid', 'calling-sid'));
    const calledSid = toStr(getField(rec, 'called_sid', 'called-sid'));
    const sid = toStr(getField(rec, 'sid', 'sid'));

    items.push({
      id: `${type}:${ifname}:${sid || i}`,
      ifname,
      username,
      ip,
      ip6,
      rateLimit,
      type,
      comp,
      state,
      rxBytes,
      rxBytesLabel: formatL2tpBytes(rxBytes),
      txBytes,
      txBytesLabel: formatL2tpBytes(txBytes),
      uptimeSeconds,
      uptimeLabel: formatL2tpUptime(uptimeSeconds),
      callingSid,
      calledSid,
      sid,
    });
  }

  return items;
}

export function mapL2tpOverview(payload: VyosL2tpGraphqlPayload): L2tpOverviewData {
  const l2tpCfgRaw = payload.l2tpCfg?.success ? payload.l2tpCfg.data?.result : undefined;
  const pptpCfgRaw = payload.pptpCfg?.success ? payload.pptpCfg.data?.result : undefined;
  const parsedL2tp = parseRemoteAccessConfig(
    typeof l2tpCfgRaw === 'string' ? l2tpCfgRaw : undefined,
    'l2tp',
  );
  const parsedPptp = parseRemoteAccessConfig(
    typeof pptpCfgRaw === 'string' ? pptpCfgRaw : undefined,
    'pptp',
  );

  const l2tpStatsOk = Boolean(payload.l2tpStats?.success && payload.l2tpStats.data?.result);
  const pptpStatsOk = Boolean(payload.pptpStats?.success && payload.pptpStats.data?.result);

  const l2tpConfigured =
    parsedL2tp.hasConfig ||
    l2tpStatsOk ||
    (payload.l2tpStats
      ? !isUnconfiguredErrors(payload.l2tpStats.errors) && Boolean(payload.l2tpStats.data)
      : false);
  const pptpConfigured =
    parsedPptp.hasConfig ||
    pptpStatsOk ||
    (payload.pptpStats
      ? !isUnconfiguredErrors(payload.pptpStats.errors) && Boolean(payload.pptpStats.data)
      : false);

  parsedL2tp.config.configured = l2tpConfigured;
  parsedPptp.config.configured = pptpConfigured;

  const l2tpSessions = payload.l2tpSessions?.success
    ? mapSessions(payload.l2tpSessions.data?.result, 'l2tp')
    : [];
  const pptpSessions = payload.pptpSessions?.success
    ? mapSessions(payload.pptpSessions.data?.result, 'pptp')
    : [];

  const sessions = [...l2tpSessions, ...pptpSessions].sort((a, b) =>
    a.ifname.localeCompare(b.ifname, undefined, { numeric: true }),
  );

  const l2tpSessStats = payload.l2tpStats?.data?.result?.sessions;
  const pptpSessStats = payload.pptpStats?.data?.result?.sessions;

  const activeCount = Math.max(
    sessions.filter((s) => s.state === 'active').length,
    toNum(l2tpSessStats?.active, 0) + toNum(pptpSessStats?.active, 0),
  );
  const startingCount = Math.max(
    sessions.filter((s) => s.state === 'starting').length,
    toNum(l2tpSessStats?.starting, 0) + toNum(pptpSessStats?.starting, 0),
  );
  const finishingCount = Math.max(
    sessions.filter((s) => s.state === 'finishing').length,
    toNum(l2tpSessStats?.finishing, 0) + toNum(pptpSessStats?.finishing, 0),
  );

  const uptime = toStr(
    payload.l2tpStats?.data?.result?.uptime ?? payload.pptpStats?.data?.result?.uptime,
  );
  const cpuLoadPercent = toNum(
    payload.l2tpStats?.data?.result?.cpu_load_percentage ??
      payload.pptpStats?.data?.result?.cpu_load_percentage,
    0,
  );

  const pools = [...parsedL2tp.pools, ...parsedPptp.pools];
  const localUsers = [...parsedL2tp.localUsers, ...parsedPptp.localUsers];

  return {
    configured: l2tpConfigured || pptpConfigured,
    l2tpConfigured,
    pptpConfigured,
    activeCount,
    startingCount,
    finishingCount,
    uptime,
    cpuLoadPercent,
    l2tpConfig: parsedL2tp.config,
    pptpConfig: parsedPptp.config,
    pools,
    sessions,
    localUsers,
  };
}
