import type {
  DashboardData,
  InfoDetailItem,
  InterfaceDetailInfo,
  InterfaceTopologyEdge,
  InterfacesOverviewData,
  NetworkInterfaceCategory,
  NetworkInterfaceItem,
  RouteEntry,
  RouteNexthop,
  RouteProtocolCount,
  RoutingTableInfo,
  VrfInterfaceSummary,
  VrfItem,
  VrfOverviewData,
  VrfSummary,
} from './types';

export interface VyosSystemStatusResult {
  host_name?: string;
  version?: {
    version?: string;
    flavor?: string;
    built_by?: string;
    built_on?: string;
    build_uuid?: string;
    build_git?: string;
    build_branch?: string;
    release_train?: string;
    architecture?: string;
    build_type?: string;
    build_comment?: string;
    system_arch?: string;
    system_type?: string;
    boot_via?: string;
    secure_boot?: string;
    hardware_vendor?: string;
    hardware_model?: string;
    hardware_serial?: string;
    hardware_uuid?: string;
    lts_build?: string;
  };
  uptime?: {
    uptime?: string;
    load_average?: {
      '1'?: number;
      '5'?: number;
      '15'?: number;
    };
  };
  ram?: {
    total?: number;
    free?: number;
    used?: number;
    buffers?: number;
    cached?: number;
  };
}

export interface VyosCpuEntry {
  vendor?: string;
  model?: string;
  threads_per_core?: number;
  cores_per_socket?: number;
  sockets?: number;
}

export interface VyosCpuSummary {
  count?: number;
  models?: string[];
}

export interface VyosRouteSummaryResult {
  routes?: Array<{
    type?: string;
    fib?: number;
    rib?: number;
  }>;
  routes_total?: number;
  routes_total_fib?: number;
}

export interface VyosRawRouteEntry {
  protocol?: string;
  prefix?: string;
  prefix_len?: number;
  distance?: number;
  metric?: number;
  selected?: boolean;
  dest_selected?: boolean;
  installed?: boolean;
  tag?: number;
  vrf_id?: number;
  vrf_name?: string;
  uptime?: string;
  table?: number;
  internal_status?: number;
  internal_flags?: number;
  internal_next_hop_num?: number;
  internal_next_hop_active_num?: number;
  nexthop_group_id?: number;
  installed_nexthop_group_id?: number;
  nexthops?: Array<{
    ip?: string;
    afi?: string;
    flags?: number;
    interface_index?: number;
    interface_name?: string;
    weight?: number;
    active?: boolean;
    fib?: boolean;
    blackhole?: boolean;
    unreachable?: boolean;
    directly_connected?: boolean;
  }>;
}

export interface VyosDhcpPoolStat {
  pool?: string;
  size?: number;
  leases?: number;
  available?: number;
  use_percentage?: number;
}

export interface VyosGraphqlEnvelope<T = unknown> {
  success?: boolean | null;
  errors?: ReadonlyArray<string | null> | null;
  data?: {
    result?: T | null;
  } | null;
}

export interface VyosStorageResult {
  filesystem?: string;
  size?: number | string;
  used?: number | string;
  avail?: number | string;
  available?: number | string;
  free?: number | string;
  total?: number | string;
  use_percentage?: number | string;
}

export interface VyosIpsecConnectionsSummary {
  total?: number;
  up?: number;
  down?: number;
  tunnels?: unknown[];
}

export interface VyosAccelpppStats {
  cpu_load_percentage?: number;
  sessions?: {
    starting?: string | number;
    active?: string | number;
    finishing?: string | number;
  };
  config_option?: Record<string, unknown>;
}

export interface VyosOpenvpnEntry {
  mode?: string;
  intf?: string;
  state?: string;
  description?: string;
  local_host?: string;
  local_port?: string;
  clients?: Array<Record<string, unknown>>;
  configured_clients?: string[];
}

export interface VyosDashboardGraphqlPayload {
  SystemStatus?: VyosGraphqlEnvelope<VyosSystemStatusResult>;
  ShowSummaryCpu?: VyosGraphqlEnvelope<VyosCpuSummary>;
  ShowCpu?: VyosGraphqlEnvelope<VyosCpuEntry[]>;
  cpuDetail?: VyosGraphqlEnvelope<string>;
  ShowStorage?: VyosGraphqlEnvelope<VyosStorageResult>;
  r4?: VyosGraphqlEnvelope<VyosRouteSummaryResult>;
  r6?: VyosGraphqlEnvelope<VyosRouteSummaryResult>;
  ShowSummaryBgp?: VyosGraphqlEnvelope<Record<string, unknown>>;
  ShowConnectionsSummaryIpsec?: VyosGraphqlEnvelope<VyosIpsecConnectionsSummary>;
  ShowServerPoolStatisticsDhcp?: VyosGraphqlEnvelope<VyosDhcpPoolStat[]>;
  dhcpCfg?: VyosGraphqlEnvelope<string>;
  l2tpStats?: VyosGraphqlEnvelope<VyosAccelpppStats>;
  pptpStats?: VyosGraphqlEnvelope<VyosAccelpppStats>;
  ovpnServer?: VyosGraphqlEnvelope<VyosOpenvpnEntry[]>;
  ovpnS2s?: VyosGraphqlEnvelope<VyosOpenvpnEntry[]>;
  ovpnClient?: VyosGraphqlEnvelope<VyosOpenvpnEntry[]>;
  ovpnCfg?: VyosGraphqlEnvelope<string>;
}

export const ROUTE_COLORS: Record<string, { color: string; bgLight: string; bgDark: string }> = {
  kernel: {
    color: '#FF9101',
    bgLight: 'rgba(255, 145, 1, 0.3)',
    bgDark: 'rgba(255, 145, 1, 0.3)',
  },
  connected: {
    color: '#47D682',
    bgLight: 'rgba(71, 214, 130, 0.3)',
    bgDark: 'rgba(71, 214, 130, 0.3)',
  },
  local: {
    color: '#40EBE1',
    bgLight: 'rgba(64, 235, 225, 0.3)',
    bgDark: 'rgba(64, 235, 225, 0.3)',
  },
  static: {
    color: '#A4D21F',
    bgLight: 'rgba(164, 210, 31, 0.3)',
    bgDark: 'rgba(164, 210, 31, 0.3)',
  },
  rip: {
    color: '#A3AEB3',
    bgLight: 'rgba(163, 174, 179, 0.3)',
    bgDark: 'rgba(163, 174, 179, 0.3)',
  },
  ospf: {
    color: '#2F80ED',
    bgLight: 'rgba(47, 128, 237, 0.3)',
    bgDark: 'rgba(47, 128, 237, 0.3)',
  },
  ospf6: {
    color: '#2F80ED',
    bgLight: 'rgba(47, 128, 237, 0.3)',
    bgDark: 'rgba(47, 128, 237, 0.3)',
  },
  isis: {
    color: '#C255F6',
    bgLight: 'rgba(194, 85, 246, 0.3)',
    bgDark: 'rgba(194, 85, 246, 0.3)',
  },
  bgp: {
    color: '#F65555',
    bgLight: 'rgba(246, 85, 85, 0.3)',
    bgDark: 'rgba(246, 85, 85, 0.3)',
  },
  ebgp: {
    color: '#F65555',
    bgLight: 'rgba(246, 85, 85, 0.3)',
    bgDark: 'rgba(246, 85, 85, 0.3)',
  },
  ibgp: {
    color: '#FFBF12',
    bgLight: 'rgba(255, 191, 18, 0.3)',
    bgDark: 'rgba(255, 191, 18, 0.3)',
  },
  nhrp: {
    color: '#A4D21F',
    bgLight: 'rgba(164, 210, 31, 0.3)',
    bgDark: 'rgba(164, 210, 31, 0.3)',
  },
  babel: {
    color: '#40EBE1',
    bgLight: 'rgba(64, 235, 225, 0.3)',
    bgDark: 'rgba(64, 235, 225, 0.3)',
  },
};

const DEFAULT_ROUTE_PALETTE = {
  color: '#A3AEB3',
  bgLight: 'rgba(163, 174, 179, 0.3)',
  bgDark: 'rgba(163, 174, 179, 0.3)',
};

export function getRoutePalette(protocol: string) {
  return ROUTE_COLORS[protocol.toLowerCase()] ?? DEFAULT_ROUTE_PALETTE;
}

function cleanHostname(raw?: string): string {
  if (!raw) return 'vyos';
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('sudo:'));
  return lines[lines.length - 1] || 'vyos';
}

function formatBytes(bytes: number): { value: string; unit: string; text: string } {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return { value: '0', unit: 'MB', text: '0 MB' };
  }
  const gib = bytes / 1024 ** 3;
  if (gib >= 10) {
    const val = gib.toFixed(1).replace(/\.0$/, '');
    return { value: val, unit: 'GB', text: `${val} GB` };
  }
  const mib = bytes / 1024 ** 2;
  if (mib >= 1) {
    const val = Math.round(mib).toString();
    return { value: val, unit: 'MB', text: `${val} MB` };
  }
  const kib = Math.round(bytes / 1024);
  return { value: String(kib), unit: 'KB', text: `${kib} KB` };
}

function formatBytesPrecise(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0.00 MB';
  const gib = bytes / 1024 ** 3;
  if (gib >= 1) return `${gib.toFixed(2)} GB`;
  const mib = bytes / 1024 ** 2;
  return `${mib.toFixed(2)} MB`;
}

function formatTotalGbOrMb(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '—';
  const gib = bytes / 1024 ** 3;
  if (gib >= 1) return `${gib.toFixed(1).replace(/\.0$/, '')} GB`;
  return `${Math.round(bytes / 1024 ** 2)} MB`;
}

function ipv4ToUint32(ip: string): number | null {
  const parts = ip.trim().split('.');
  if (parts.length !== 4) return null;
  let num = 0;
  for (const part of parts) {
    const n = Number(part);
    if (!Number.isInteger(n) || n < 0 || n > 255) return null;
    num = ((num << 8) | n) >>> 0;
  }
  return num;
}

function estimateIpv4PoolCapacity(spec: string): number {
  const trimmed = spec.trim();
  if (!trimmed) return 0;

  if (trimmed.includes('/')) {
    const [, prefixStr] = trimmed.split('/');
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

function formatPoolRangeLabel(spec: string): string {
  const trimmed = spec.trim();
  if (!trimmed.includes('-')) return trimmed;
  const [startRaw, stopRaw] = trimmed.split('-').map((s) => s.trim());
  if (/^\d+$/.test(stopRaw)) {
    const parts = startRaw.split('.');
    if (parts.length === 4) {
      return `${startRaw} - ${parts[0]}.${parts[1]}.${parts[2]}.${stopRaw}`;
    }
  }
  return `${startRaw} - ${stopRaw}`;
}

function mapIpsecSummary(raw?: VyosIpsecConnectionsSummary): DashboardData['ipsec'] {
  const up = Math.max(0, Number(raw?.up ?? 0));
  const down = Math.max(0, Number(raw?.down ?? 0));
  const total = Math.max(up + down, Number(raw?.total ?? 0));
  return {
    subtitle: 'Site-to-site',
    total,
    segments: [
      { label: 'Up', labelKey: 'dashboard.ipsec.segments.up', count: up, color: '#47D682' },
      {
        label: 'Down',
        labelKey: 'dashboard.ipsec.segments.down',
        count: down,
        color: '#D5E0E7',
        darkColor: '#676D7C',
      },
    ].filter((s) => s.count > 0),
  };
}

function mapAccelpppStats(
  l2tp?: VyosGraphqlEnvelope<VyosAccelpppStats>,
  pptp?: VyosGraphqlEnvelope<VyosAccelpppStats>,
): DashboardData['l2tp'] {
  const items: DashboardData['l2tp']['items'] = [];
  const entries: Array<[string, VyosGraphqlEnvelope<VyosAccelpppStats> | undefined]> = [
    ['l2tp', l2tp],
    ['pptp', pptp],
  ];

  for (const [proto, env] of entries) {
    if (!env?.success || !env.data?.result) continue;
    const result = env.data.result;
    const cfgRoot = result.config_option;
    const cfg = (cfgRoot?.remote_access as Record<string, unknown> | undefined) ?? cfgRoot;
    const activeUsers = Math.max(0, Number(result.sessions?.active ?? 0));

    const ranges: string[] = [];
    let primaryRange: string | undefined;
    const poolObj = cfg?.client_ip_pool as Record<string, unknown> | undefined;
    if (poolObj && typeof poolObj === 'object') {
      if (typeof poolObj.start === 'string' && typeof poolObj.stop === 'string') {
        const legacy = `${poolObj.start}-${poolObj.stop}`;
        ranges.push(legacy);
        primaryRange = legacy;
      } else {
        const defaultPool = typeof cfg?.default_pool === 'string' ? cfg.default_pool : undefined;
        const normalizedDefault = defaultPool?.replace(/-/g, '_');
        const poolNames = Object.keys(poolObj);
        const preferred =
          defaultPool && poolNames.includes(defaultPool)
            ? defaultPool
            : normalizedDefault && poolNames.includes(normalizedDefault)
              ? normalizedDefault
              : undefined;
        const orderedNames = preferred
          ? [preferred, ...poolNames.filter((n) => n !== preferred)]
          : poolNames;

        for (const name of orderedNames) {
          const entry = poolObj[name] as Record<string, unknown> | undefined;
          const rawRange = entry?.range;
          const poolRanges = Array.isArray(rawRange)
            ? rawRange.filter((r): r is string => typeof r === 'string')
            : typeof rawRange === 'string'
              ? [rawRange]
              : [];
          if (!primaryRange && poolRanges.length > 0) {
            primaryRange = poolRanges[0];
          }
          ranges.push(...poolRanges);
        }
      }
    }

    const totalRangeCapacity = ranges.reduce((acc, r) => acc + estimateIpv4PoolCapacity(r), 0);
    const maxSess = Number(cfg?.max_concurrent_sessions ?? 0);
    const poolCapacity =
      Number.isFinite(maxSess) && maxSess > 0
        ? totalRangeCapacity > 0
          ? Math.min(totalRangeCapacity, maxSess)
          : maxSess
        : totalRangeCapacity;

    const poolRange = primaryRange ? formatPoolRangeLabel(primaryRange) : proto.toUpperCase();
    const usagePercent =
      poolCapacity > 0 ? Math.min(100, Math.round((activeUsers / poolCapacity) * 100)) : 0;

    items.push({
      id: proto,
      poolRange,
      activeUsers,
      usagePercent,
    });
  }

  return {
    serversCount: items.length,
    items,
  };
}

interface ParsedOpenvpnConfig {
  description?: string;
  maxConnections?: number;
  subnet?: string;
}

function parseOpenvpnConfig(rawConfig?: string): Record<string, ParsedOpenvpnConfig> {
  const result: Record<string, ParsedOpenvpnConfig> = {};
  if (!rawConfig || typeof rawConfig !== 'string') return result;

  const headerRe = /openvpn\s+([^\s{]+)\s*\{/g;
  let match: RegExpExecArray | null;
  while ((match = headerRe.exec(rawConfig)) !== null) {
    const intf = match[1];
    let depth = 1;
    let i = headerRe.lastIndex;
    while (i < rawConfig.length && depth > 0) {
      if (rawConfig[i] === '{') depth++;
      else if (rawConfig[i] === '}') depth--;
      i++;
    }
    const body = rawConfig.slice(headerRe.lastIndex, i - 1);
    const descMatch = body.match(/description\s+(?:"([^"]*)"|([^\s]+))/);
    const maxConnMatch = body.match(/max-connections\s+(\d+)/);
    const subnetMatch = body.match(/subnet\s+(\d+\.\d+\.\d+\.\d+\/\d+)/);
    result[intf] = {
      description: descMatch ? (descMatch[1] ?? descMatch[2]) : undefined,
      maxConnections: maxConnMatch ? Number(maxConnMatch[1]) : undefined,
      subnet: subnetMatch ? subnetMatch[1] : undefined,
    };
  }
  return result;
}

function mapOpenvpnStats(
  payload: VyosDashboardGraphqlPayload,
): DashboardData['openvpn'] {
  const combined: VyosOpenvpnEntry[] = [];
  for (const env of [payload.ovpnServer, payload.ovpnS2s, payload.ovpnClient]) {
    if (env?.success && Array.isArray(env.data?.result)) {
      combined.push(...env.data.result);
    }
  }
  if (combined.length === 0) {
    return { vpnsCount: 0, items: [] };
  }

  const parsedCfg = parseOpenvpnConfig(payload.ovpnCfg?.success ? payload.ovpnCfg.data?.result : undefined);
  const byIntf = new Map<string, VyosOpenvpnEntry>();
  for (const entry of combined) {
    const key = entry.intf || '';
    if (!key || byIntf.has(key)) continue;
    byIntf.set(key, entry);
  }

  const sorted = Array.from(byIntf.values()).sort((a, b) =>
    (a.intf || '').localeCompare(b.intf || '', undefined, { numeric: true }),
  );

  const items = sorted.map((entry, idx) => {
    const interfaceName = entry.intf || `vtun${idx}`;
    const cfg = parsedCfg[interfaceName];
    const description =
      entry.description?.trim() ||
      cfg?.description ||
      (entry.mode ? entry.mode.replace(/_/g, '-') : '');
    const activeUsers = Array.isArray(entry.clients) ? entry.clients.length : 0;
    const capacity =
      cfg?.maxConnections ||
      (Array.isArray(entry.configured_clients) ? entry.configured_clients.length : 0) ||
      (cfg?.subnet ? estimateIpv4PoolCapacity(cfg.subnet) : 0) ||
      (entry.mode && entry.mode !== 'server' ? 1 : 0);
    const usagePercent =
      capacity > 0 ? Math.min(100, Math.round((activeUsers / capacity) * 100)) : 0;

    return {
      id: interfaceName,
      interfaceName,
      description,
      activeUsers,
      usagePercent,
    };
  });

  return {
    vpnsCount: items.length,
    items,
  };
}

const ROUTE_PROTOCOL_LABELS: Record<string, string> = {
  kernel: 'kernel',
  connected: 'connected',
  local: 'local',
  static: 'static',
  rip: 'RIP',
  ripng: 'RIP',
  ospf: 'OSPF',
  ospf6: 'OSPF',
  isis: 'IS-IS',
  'is-is': 'IS-IS',
  bgp: 'BGP',
  ebgp: 'eBGP',
  ibgp: 'iBGP',
  nhrp: 'NHRP',
  babel: 'Babel',
};

export function formatRouteProtocolLabel(rawType: string): string {
  return ROUTE_PROTOCOL_LABELS[rawType.toLowerCase()] ?? rawType;
}

function mapRoutes(result?: VyosRouteSummaryResult): {
  items: RouteProtocolCount[];
  total: number;
} {
  const routes = result?.routes ?? [];
  const items: RouteProtocolCount[] = routes.map((r) => {
    const rawType = r.type || 'other';
    const palette = getRoutePalette(rawType);
    return {
      protocol: formatRouteProtocolLabel(rawType),
      count: Number(r.rib ?? r.fib ?? 0),
      color: palette.color,
      barBgLight: palette.bgLight,
      barBgDark: palette.bgDark,
    };
  });

  const total =
    typeof result?.routes_total === 'number'
      ? result.routes_total
      : items.reduce((acc, item) => acc + item.count, 0);

  return { items, total };
}

function computeAxis(maxValue: number): { maxTick: number; xTicks: number[] } {
  const rawMax = Math.max(4, maxValue);
  const step = Math.ceil(rawMax / 4);
  const maxTick = step * 4;
  return {
    maxTick,
    xTicks: [0, step, step * 2, step * 3, maxTick],
  };
}

function mapBgpSummary(raw?: Record<string, unknown>): DashboardData['bgp'] {
  // VyOS 1.5 GraphQL returns snake_case `ipv4_unicast` / `ipv6_unicast` / `router_id`
  const v4 = (raw?.ipv4_unicast ?? raw?.ipv4Unicast) as Record<string, unknown> | undefined;
  const v6 = (raw?.ipv6_unicast ?? raw?.ipv6Unicast) as Record<string, unknown> | undefined;
  const routerId =
    (typeof v4?.router_id === 'string' && v4.router_id) ||
    (typeof v4?.routerId === 'string' && v4.routerId) ||
    (typeof v6?.router_id === 'string' && v6.router_id) ||
    (typeof v6?.routerId === 'string' && v6.routerId) ||
    (typeof raw?.router_id === 'string' && raw.router_id) ||
    (typeof raw?.routerId === 'string' && raw.routerId) ||
    '';
  const asn =
    (typeof v4?.as === 'number' && v4.as) ||
    (typeof v6?.as === 'number' && v6.as) ||
    (typeof raw?.as === 'number' && raw.as) ||
    0;

  const peerMap = new Map<string, { state?: string }>();
  for (const family of [v4, v6]) {
    const familyPeers = family?.peers as Record<string, { state?: string }> | undefined;
    if (!familyPeers || typeof familyPeers !== 'object') continue;
    for (const [key, peer] of Object.entries(familyPeers)) {
      const existing = peerMap.get(key);
      if (!existing) {
        peerMap.set(key, peer);
      } else if (
        (peer?.state || '').toLowerCase() === 'established' &&
        (existing?.state || '').toLowerCase() !== 'established'
      ) {
        peerMap.set(key, peer);
      }
    }
  }

  if (peerMap.size === 0) {
    return {
      routerId,
      asn,
      total: 0,
      segments: [],
    };
  }

  let established = 0;
  let active = 0;
  let connect = 0;
  let idle = 0;
  let other = 0;

  for (const peer of peerMap.values()) {
    const state = (peer?.state || '').toLowerCase();
    if (state === 'established') established++;
    else if (state.startsWith('active')) active++;
    else if (state.startsWith('connect')) connect++;
    else if (state.startsWith('idle')) idle++;
    else other++;
  }

  const total = established + active + connect + idle + other;
  return {
    routerId,
    asn,
    total,
    segments: [
      { label: 'established', labelKey: 'dashboard.bgp.segments.established', count: established, color: '#47D682' },
      {
        label: 'active',
        labelKey: 'dashboard.bgp.segments.active',
        count: active,
        color: '#47D682',
        ringOpacity: 0.4,
        dotOpacity: 0.4,
      },
      { label: 'connect', labelKey: 'dashboard.bgp.segments.connect', count: connect, color: '#FF9101' },
      {
        label: 'idle',
        labelKey: 'dashboard.bgp.segments.idle',
        count: idle,
        color: '#FF9101',
        ringOpacity: 0.4,
        dotOpacity: 0.4,
      },
      {
        label: 'other',
        labelKey: 'dashboard.bgp.segments.other',
        count: other,
        color: '#D5E0E7',
        darkColor: '#676D7C',
        ringOpacity: 0.5,
      },
    ].filter((s) => s.count > 0),
  };
}

interface ParsedDhcpNetwork {
  subnets: string[];
  ranges: string[];
}

function parseDhcpConfig(rawConfig?: string): Record<string, ParsedDhcpNetwork> {
  const result: Record<string, ParsedDhcpNetwork> = {};
  if (!rawConfig || typeof rawConfig !== 'string') return result;

  // Match each `shared-network-name <name> { ... }` block with brace depth tracking
  const headerRe = /shared-network-name\s+([^\s{]+)\s*\{/g;
  let match: RegExpExecArray | null;
  while ((match = headerRe.exec(rawConfig)) !== null) {
    const name = match[1];
    let depth = 1;
    let i = headerRe.lastIndex;
    while (i < rawConfig.length && depth > 0) {
      if (rawConfig[i] === '{') depth++;
      else if (rawConfig[i] === '}') depth--;
      i++;
    }
    const body = rawConfig.slice(headerRe.lastIndex, i - 1);
    const subnets = Array.from(body.matchAll(/subnet\s+([^\s{]+)/g)).map((m) => m[1]);
    const ranges: string[] = [];
    const rangeRe = /range\s+[^\s{]+\s*\{([^}]*)\}/g;
    let rMatch: RegExpExecArray | null;
    while ((rMatch = rangeRe.exec(body)) !== null) {
      const start = rMatch[1].match(/start\s+(\S+)/)?.[1];
      const stop = rMatch[1].match(/stop\s+(\S+)/)?.[1];
      if (start && stop) ranges.push(`${start} - ${stop}`);
    }
    result[name] = { subnets, ranges };
  }
  return result;
}

function mapDhcpStats(
  stats?: VyosDhcpPoolStat[],
  rawConfig?: string,
): DashboardData['dhcp'] {
  if (!Array.isArray(stats) || stats.length === 0) {
    return { serversCount: 0, items: [] };
  }
  const parsed = parseDhcpConfig(rawConfig);
  return {
    serversCount: stats.length,
    items: stats.map((s, idx) => {
      const poolKey = s.pool || `pool-${idx}`;
      const net = parsed[poolKey];
      const subnets = net?.subnets ?? [];
      const ranges = net?.ranges ?? [];
      const size = Number(s.size ?? 0);
      const leases = Number(s.leases ?? 0);
      const usagePercent =
        typeof s.use_percentage === 'number'
          ? Math.round(s.use_percentage)
          : size > 0
            ? Math.round((leases / size) * 100)
            : 0;
      const primarySubnet = subnets[0] || `${leases} / ${size}`;
      const extraPoolsCount = subnets.length > 1 ? subnets.length - 1 : undefined;
      const poolCount = ranges.length || subnets.length || 1;
      const hintValue =
        extraPoolsCount && subnets.length > 1
          ? subnets.slice(1).join(', ')
          : ranges.length > 0
            ? ranges.join(', ')
            : `${s.available ?? Math.max(0, size - leases)} available`;

      return {
        id: poolKey,
        name: poolKey.replace(/-/g, ' '),
        subnet: primarySubnet,
        poolCount,
        extraPoolsCount,
        poolHintType: extraPoolsCount ? 'additional' : 'range',
        poolHintValue: hintValue,
        usagePercent: Math.max(0, Math.min(100, usagePercent)),
      };
    }),
  };
}

const CPU_INFO_FIELD_MAP: Array<{ key: string; label: string; labelKey: string; list?: boolean; collapsible?: boolean }> = [
  { key: 'vendor_id', label: 'Vendor ID', labelKey: 'details.cpu.vendorId' },
  { key: 'cpu family', label: 'CPU Family', labelKey: 'details.cpu.cpuFamily' },
  { key: 'model', label: 'Model', labelKey: 'details.cpu.model' },
  { key: 'model name', label: 'Model Name', labelKey: 'details.cpu.modelName' },
  { key: 'stepping', label: 'Stepping', labelKey: 'details.cpu.stepping' },
  { key: 'microcode', label: 'Microcode', labelKey: 'details.cpu.microcode' },
  { key: 'cpu MHz', label: 'CPU MHz', labelKey: 'details.cpu.cpuMhz' },
  { key: 'cache size', label: 'Cache Size', labelKey: 'details.cpu.cacheSize' },
  { key: 'physical id', label: 'Physical ID', labelKey: 'details.cpu.physicalId' },
  { key: 'siblings', label: 'Siblings', labelKey: 'details.cpu.siblings' },
  { key: 'core id', label: 'Core ID', labelKey: 'details.cpu.coreId' },
  { key: 'cpu cores', label: 'CPU Cores', labelKey: 'details.cpu.cpuCores' },
  { key: 'apicid', label: 'APIC ID', labelKey: 'details.cpu.apicId' },
  { key: 'initial apicid', label: 'Initial APIC ID', labelKey: 'details.cpu.initialApicId' },
  { key: 'fpu', label: 'FPU', labelKey: 'details.cpu.fpu' },
  { key: 'fpu_exception', label: 'FPU Exception', labelKey: 'details.cpu.fpuException' },
  { key: 'cpuid level', label: 'CPU ID Level', labelKey: 'details.cpu.cpuIdLevel' },
  { key: 'wp', label: 'WP', labelKey: 'details.cpu.wp' },
  { key: 'flags', label: 'Flags', labelKey: 'details.cpu.flags', list: true, collapsible: true },
  { key: 'vmx flags', label: 'VMX Flags', labelKey: 'details.cpu.vmxFlags', list: true, collapsible: true },
  { key: 'bugs', label: 'Bugs', labelKey: 'details.cpu.bugs', list: true },
  { key: 'bogomips', label: 'BogoMIPS', labelKey: 'details.cpu.bogomips' },
  { key: 'clflush size', label: 'CLFLUSH Size', labelKey: 'details.cpu.clflushSize' },
  { key: 'cache_alignment', label: 'Cache Alignment', labelKey: 'details.cpu.cacheAlignment' },
  { key: 'address sizes', label: 'Address Size', labelKey: 'details.cpu.addressSize' },
  { key: 'power management', label: 'Power Management', labelKey: 'details.cpu.powerManagement' },
];

function parseCpuInfoDetail(rawText?: string): InfoDetailItem[] {
  if (!rawText || typeof rawText !== 'string') return [];
  const kv: Record<string, string> = {};
  const lines = rawText.split(/\r?\n/);
  let inFirstBlock = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('sudo:')) continue;
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx === -1) continue;
    const k = trimmed.slice(0, colonIdx).trim();
    const v = trimmed.slice(colonIdx + 1).trim();
    if (k === 'processor') {
      if (inFirstBlock) break;
      inFirstBlock = true;
      continue;
    }
    if (inFirstBlock || Object.keys(kv).length > 0) {
      kv[k] = v;
    }
  }

  if (Object.keys(kv).length === 0) return [];

  const items: InfoDetailItem[] = [];
  for (const field of CPU_INFO_FIELD_MAP) {
    if (!(field.key in kv)) continue;
    let val = kv[field.key];
    if (!val) {
      if (field.key === 'power management') val = '—';
      else continue;
    } else if (field.list) {
      val = val.split(/\s+/).filter(Boolean).join(', ');
    }
    items.push({
      label: field.label,
      labelKey: field.labelKey,
      value: val,
      collapsible: field.collapsible,
    });
  }
  return items;
}

export function mapRoutesTable(raw?: VyosRawRouteEntry[]): RouteEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((entry, idx) => {
    const protocol = entry.protocol || 'unknown';
    const palette = getRoutePalette(protocol);
    const nexthops: RouteNexthop[] = (entry.nexthops ?? []).map((nh) => ({
      ip: nh.ip,
      interfaceName: nh.interface_name,
      active: Boolean(nh.active),
      fib: Boolean(nh.fib),
      blackhole: Boolean(nh.blackhole || nh.unreachable),
      directlyConnected: Boolean(nh.directly_connected),
      flags: nh.flags,
      afi: nh.afi,
      interfaceIndex: nh.interface_index,
      weight: nh.weight,
    }));
    const prefix = entry.prefix || '—';
    const vrf = entry.vrf_name || 'default';
    return {
      id: `${vrf}-${entry.table ?? 0}-${protocol}-${prefix}-${idx}`,
      prefix,
      prefixLen: entry.prefix_len,
      protocol,
      color: palette.color,
      barBgLight: palette.bgLight,
      barBgDark: palette.bgDark,
      vrfId: entry.vrf_id,
      vrf,
      distance: Number(entry.distance ?? 0),
      metric: Number(entry.metric ?? 0),
      selected: Boolean(entry.selected ?? entry.dest_selected),
      destSelected: entry.dest_selected,
      installed: Boolean(entry.installed),
      tag: entry.tag,
      table: entry.table,
      internalStatus: entry.internal_status,
      internalFlags: entry.internal_flags,
      internalNextHopNum: entry.internal_next_hop_num,
      internalNextHopActiveNum: entry.internal_next_hop_active_num,
      nexthopGroupId: entry.nexthop_group_id,
      installedNexthopGroupId: entry.installed_nexthop_group_id,
      uptime: entry.uptime || '—',
      nexthops,
    };
  });
}

export function parseRoutingTablesConfig(rawConfig?: string): RoutingTableInfo[] {
  const tables: RoutingTableInfo[] = [{ id: 0, name: 'Default', isDefault: true }];
  if (!rawConfig || typeof rawConfig !== 'string') return tables;

  const headerRe = /\btable\s+(\d+)\s*\{/g;
  let match: RegExpExecArray | null;
  const seen = new Set<number>([0]);

  while ((match = headerRe.exec(rawConfig)) !== null) {
    const id = Number(match[1]);
    let depth = 1;
    let i = headerRe.lastIndex;
    while (i < rawConfig.length && depth > 0) {
      if (rawConfig[i] === '{') depth++;
      else if (rawConfig[i] === '}') depth--;
      i++;
    }
    const body = rawConfig.slice(headerRe.lastIndex, i - 1);
    headerRe.lastIndex = i;
    if (!Number.isInteger(id) || seen.has(id)) continue;
    seen.add(id);

    const descMatch = body.match(/description\s+(?:"([^"]*)"|([^\s]+))/);
    const name = (descMatch ? (descMatch[1] ?? descMatch[2]) : '')?.trim() || `Table ${id}`;
    tables.push({ id, name });
  }

  return tables.sort((a, b) => a.id - b.id);
}

export function mergeRoutingTables(
  staticRaw?: string,
  vrfRaw?: string,
): RoutingTableInfo[] {
  const staticTables = parseRoutingTablesConfig(staticRaw);
  const vrfs = parseVrfConfigDetailed(vrfRaw);
  const vrfTableIds = new Set(
    vrfs.filter((v) => v.tableId > 0).map((v) => v.tableId),
  );

  const standaloneStatic = staticTables.filter(
    (tbl) => !tbl.isDefault && !vrfTableIds.has(tbl.id),
  );

  const vrfTables: RoutingTableInfo[] = vrfs
    .filter((v) => v.tableId > 0)
    .sort((a, b) => a.tableId - b.tableId)
    .map((v) => ({
      id: v.tableId,
      name: v.name,
      vrfName: v.name,
      vrfDisabled: v.disabled,
    }));

  return [
    { id: 0, name: 'Default', isDefault: true },
    ...standaloneStatic,
    ...vrfTables,
  ];
}

export function parseInterfaceNamesConfig(rawConfig?: string): string[] {
  if (!rawConfig || typeof rawConfig !== 'string') return [];
  const names = new Set<string>();
  const lines = rawConfig.split(/\r?\n/);
  const topRe = /^\s*(?:ethernet|dummy|loopback|bonding|bridge|openvpn|wireguard|tunnel|vti|vxlan|pppoe|pseudo-ethernet|macsec|geneve|l2tpv3|input|wwan)\s+([^\s{]+)\s*\{/;
  for (const line of lines) {
    const m = line.match(topRe);
    if (m?.[1]) names.add(m[1]);
  }
  return Array.from(names).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}

export function parseVrfConfig(rawConfig?: string): VrfSummary[] {
  return parseVrfConfigDetailed(rawConfig).map((v) => ({
    name: v.name,
    tableId: v.tableId > 0 ? String(v.tableId) : undefined,
  }));
}

const IFACE_TYPE_PATTERN =
  'ethernet|dummy|loopback|bonding|bridge|openvpn|wireguard|tunnel|vti|vxlan|pppoe|pseudo-ethernet|macsec|geneve|l2tpv3|input|wwan';

export function parseInterfaceTypesMap(rawConfig?: string): Record<string, string> {
  const map: Record<string, string> = {};
  if (!rawConfig || typeof rawConfig !== 'string') return map;
  const headerRe = new RegExp(`(?:^|\\n)\\s*(${IFACE_TYPE_PATTERN})\\s+([^\\s{]+)\\s*\\{`, 'g');
  let match: RegExpExecArray | null;
  while ((match = headerRe.exec(rawConfig)) !== null) {
    const configType = match[1];
    const ifName = match[2];
    map[ifName] = configType;
    let depth = 1;
    let i = headerRe.lastIndex;
    while (i < rawConfig.length && depth > 0) {
      if (rawConfig[i] === '{') depth++;
      else if (rawConfig[i] === '}') depth--;
      i++;
    }
    headerRe.lastIndex = i;
  }
  return map;
}

export function parseInterfaceVrfMap(rawConfig?: string): Record<string, string> {
  const map: Record<string, string> = {};
  if (!rawConfig || typeof rawConfig !== 'string') return map;
  const headerRe = new RegExp(`(?:^|\\n)\\s*(${IFACE_TYPE_PATTERN})\\s+([^\\s{]+)\\s*\\{`, 'g');
  let match: RegExpExecArray | null;
  while ((match = headerRe.exec(rawConfig)) !== null) {
    const ifName = match[2];
    let depth = 1;
    let i = headerRe.lastIndex;
    while (i < rawConfig.length && depth > 0) {
      if (rawConfig[i] === '{') depth++;
      else if (rawConfig[i] === '}') depth--;
      i++;
    }
    const body = rawConfig.slice(headerRe.lastIndex, i - 1);
    headerRe.lastIndex = i;
    const vrfMatch = body.match(/^\s*vrf\s+(?:"([^"]+)"|([^\s]+))/m);
    if (vrfMatch) {
      map[ifName] = vrfMatch[1] ?? vrfMatch[2];
    }
  }
  return map;
}

export function parseVrfConfigDetailed(
  rawConfig?: string,
): Array<{ name: string; tableId: number; disabled: boolean; description?: string }> {
  if (!rawConfig || typeof rawConfig !== 'string') return [];
  const vrfs: Array<{ name: string; tableId: number; disabled: boolean; description?: string }> =
    [];
  const headerRe = /(?:^|\n)\s*name\s+([^\s{]+)\s*\{/g;
  let match: RegExpExecArray | null;
  while ((match = headerRe.exec(rawConfig)) !== null) {
    const name = match[1];
    let depth = 1;
    let i = headerRe.lastIndex;
    while (i < rawConfig.length && depth > 0) {
      if (rawConfig[i] === '{') depth++;
      else if (rawConfig[i] === '}') depth--;
      i++;
    }
    const body = rawConfig.slice(headerRe.lastIndex, i - 1);
    headerRe.lastIndex = i;
    const tableMatch = body.match(/^\s*table\s+(\d+)/m);
    const descMatch = body.match(/^\s*description\s+(?:"([^"]*)"|([^\s]+))/m);
    const disabled = /^\s*disable\s*$/m.test(body);
    vrfs.push({
      name,
      tableId: tableMatch ? Number(tableMatch[1]) : 0,
      disabled,
      description: descMatch ? (descMatch[1] ?? descMatch[2]) : undefined,
    });
  }
  return vrfs;
}

export interface VrfOverviewGraphqlPayload {
  ShowVrf?: VyosGraphqlEnvelope<unknown>;
  vrfCfg?: VyosGraphqlEnvelope<string>;
  ShowSummaryInterfaces?: VyosGraphqlEnvelope<
    Array<{
      ifname?: string;
      oper_state?: string;
      admin_state?: string;
      addr?: string[];
      description?: string;
      vrf?: string | null;
    }>
  >;
  ifCfg?: VyosGraphqlEnvelope<string>;
  staticCfg?: VyosGraphqlEnvelope<string>;
}

export function mapVrfOverview(payload: VrfOverviewGraphqlPayload): VrfOverviewData {
  const cfgVrfs = parseVrfConfigDetailed(
    payload.vrfCfg?.success ? payload.vrfCfg.data?.result ?? undefined : undefined,
  );
  const rawIfCfg = payload.ifCfg?.success ? payload.ifCfg.data?.result ?? undefined : undefined;
  const ifTypeMap = parseInterfaceTypesMap(rawIfCfg);
  const ifVrfFallbackMap = parseInterfaceVrfMap(rawIfCfg);

  const routingTables = parseRoutingTablesConfig(
    payload.staticCfg?.success ? payload.staticCfg.data?.result ?? undefined : undefined,
  );

  // ShowVrf returns string "VRF is not configured" when empty — guard with Array.isArray
  const runtimeRaw = payload.ShowVrf?.success ? payload.ShowVrf.data?.result : null;
  const runtimeStateMap = new Map<string, string>();
  if (Array.isArray(runtimeRaw)) {
    for (const entry of runtimeRaw as Array<{ ifname?: string; operstate?: string }>) {
      if (entry?.ifname) {
        runtimeStateMap.set(entry.ifname, String(entry.operstate || 'unknown').toLowerCase());
      }
    }
  }

  const rawIfList = payload.ShowSummaryInterfaces?.success
    ? payload.ShowSummaryInterfaces.data?.result
    : null;
  const interfaces: VrfInterfaceSummary[] = [];
  const membersByVrf = new Map<string, string[]>();

  if (Array.isArray(rawIfList)) {
    for (const entry of rawIfList) {
      const name = entry?.ifname;
      if (!name) continue;
      const vrf = entry.vrf ?? ifVrfFallbackMap[name] ?? null;
      interfaces.push({
        name,
        configType: ifTypeMap[name],
        adminUp: String(entry.admin_state || '').toLowerCase() !== 'down',
        operState: String(entry.oper_state || 'unknown').toLowerCase(),
        addresses: Array.isArray(entry.addr) ? entry.addr : [],
        description: entry.description || '',
        vrf,
      });
      if (vrf) {
        const list = membersByVrf.get(vrf) ?? [];
        if (!list.includes(name)) list.push(name);
        membersByVrf.set(vrf, list);
      }
    }
  } else {
    for (const [name, configType] of Object.entries(ifTypeMap)) {
      const vrf = ifVrfFallbackMap[name] ?? null;
      interfaces.push({
        name,
        configType,
        adminUp: true,
        operState: 'unknown',
        addresses: [],
        description: '',
        vrf,
      });
      if (vrf) {
        const list = membersByVrf.get(vrf) ?? [];
        if (!list.includes(name)) list.push(name);
        membersByVrf.set(vrf, list);
      }
    }
  }

  interfaces.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));

  const vrfs: VrfItem[] = cfgVrfs.map((cfg) => {
    const members = (membersByVrf.get(cfg.name) ?? []).sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true }),
    );
    const operState = cfg.disabled ? 'down' : runtimeStateMap.get(cfg.name) ?? 'unknown';
    return {
      name: cfg.name,
      tableId: cfg.tableId,
      tableName: undefined,
      disabled: cfg.disabled,
      operState,
      description: cfg.description,
      interfaces: members,
    };
  });

  return {
    vrfs,
    interfaces,
    routingTables,
  };
}

export function mapInterfaceDetail(
  raw: unknown,
  fallbackName: string,
  configType?: string,
  vrfName?: string | null,
): InterfaceDetailInfo {
  const entry = Array.isArray(raw)
    ? (raw[0] as Record<string, unknown> | undefined)
    : raw && typeof raw === 'object'
      ? (raw as Record<string, unknown>)
      : undefined;
  const flags = Array.isArray(entry?.flags)
    ? (entry.flags as unknown[]).map((f) => String(f).toUpperCase())
    : [];
  const adminDisabled = flags.length > 0 && !flags.includes('UP');
  const operState = String(entry?.operstate || 'unknown').toLowerCase();
  const active = !adminDisabled && operState !== 'down';

  const addrInfo = Array.isArray(entry?.addr_info)
    ? (entry.addr_info as Array<{ local?: string; prefixlen?: number; scope?: string }>)
    : [];
  const globalAddrs = addrInfo
    .filter((a) => a.local && a.scope !== 'link')
    .map((a) => (a.prefixlen !== undefined ? `${a.local}/${a.prefixlen}` : String(a.local)));
  const allAddrs = addrInfo
    .filter((a) => a.local)
    .map((a) => (a.prefixlen !== undefined ? `${a.local}/${a.prefixlen}` : String(a.local)));
  const addresses = globalAddrs.length > 0 ? globalAddrs : allAddrs;

  const stats = (entry?.stats ?? {}) as {
    rx_bytes?: number;
    tx_bytes?: number;
    rx_errors?: number;
    tx_errors?: number;
  };
  const rxBytes = Number(stats.rx_bytes ?? 0);
  const txBytes = Number(stats.tx_bytes ?? 0);
  const rxErrors = Number(stats.rx_errors ?? 0);
  const txErrors = Number(stats.tx_errors ?? 0);
  const errors = rxErrors + txErrors;

  const connections: string[] = [];
  if (typeof entry?.master === 'string' && entry.master) connections.push(entry.master);
  if (vrfName && !connections.includes(vrfName)) connections.push(vrfName);
  if (typeof entry?.link === 'string' && entry.link && !connections.includes(entry.link)) {
    connections.push(entry.link);
  }

  return {
    name: typeof entry?.ifname === 'string' ? entry.ifname : fallbackName,
    configType,
    active,
    adminDisabled,
    operState,
    addresses,
    rxBytes,
    txBytes,
    rxErrors,
    txErrors,
    errors,
    description: typeof entry?.description === 'string' ? entry.description : '',
    vrf: vrfName ?? null,
    connections,
    mtu: typeof entry?.mtu === 'number' ? entry.mtu : undefined,
    mac: typeof entry?.address === 'string' ? entry.address : undefined,
  };
}

export function parseInterfaceMembersMap(rawConfig?: string): Record<string, string[]> {
  const map: Record<string, string[]> = {};
  if (!rawConfig || typeof rawConfig !== 'string') return map;
  const headerRe = /(?:^|\n)\s*(bonding|bridge)\s+([^\s{]+)\s*\{/g;
  let match: RegExpExecArray | null;
  while ((match = headerRe.exec(rawConfig)) !== null) {
    const parentName = match[2];
    let depth = 1;
    let i = headerRe.lastIndex;
    while (i < rawConfig.length && depth > 0) {
      if (rawConfig[i] === '{') depth++;
      else if (rawConfig[i] === '}') depth--;
      i++;
    }
    const body = rawConfig.slice(headerRe.lastIndex, i - 1);
    headerRe.lastIndex = i;
    const members: string[] = [];
    const memberRe = /member\s*\{([^}]*)\}/g;
    let mMatch: RegExpExecArray | null;
    while ((mMatch = memberRe.exec(body)) !== null) {
      const ifRe = /\binterface\s+(?:"([^"]+)"|([^\s{}]+))/g;
      let iMatch: RegExpExecArray | null;
      while ((iMatch = ifRe.exec(mMatch[1])) !== null) {
        const name = iMatch[1] ?? iMatch[2];
        if (name && !members.includes(name)) members.push(name);
      }
    }
    if (members.length > 0) {
      map[parentName] = members;
    }
  }
  return map;
}

export interface InterfacesOverviewGraphqlPayload {
  ShowInterfaces?: VyosGraphqlEnvelope<unknown>;
  ifCfg?: VyosGraphqlEnvelope<string>;
  vrfCfg?: VyosGraphqlEnvelope<string>;
}

const CATEGORY_TIER: Record<NetworkInterfaceCategory, number> = {
  interface: 0,
  bond: 1,
  bridge: 2,
};

function resolveInterfaceCategory(name: string, configType?: string): NetworkInterfaceCategory {
  if (configType === 'bonding' || /^bond/i.test(name)) return 'bond';
  if (configType === 'bridge' || /^br\d|^bridge/i.test(name)) return 'bridge';
  return 'interface';
}

function inferInterfaceConfigType(name: string): string | undefined {
  if (name === 'lo') return 'loopback';
  if (/^eth\d/i.test(name)) return 'ethernet';
  if (/^bond\d/i.test(name)) return 'bonding';
  if (/^br\d/i.test(name)) return 'bridge';
  if (/^dum\d/i.test(name)) return 'dummy';
  if (/^wg\d/i.test(name)) return 'wireguard';
  if (/^vtun\d/i.test(name)) return 'openvpn';
  if (/^pppoe\d/i.test(name)) return 'pppoe';
  return undefined;
}

export function mapInterfacesOverview(
  payload: InterfacesOverviewGraphqlPayload,
): InterfacesOverviewData {
  const vrfRaw = payload.vrfCfg?.success ? payload.vrfCfg.data?.result ?? undefined : undefined;
  const ifRaw = payload.ifCfg?.success ? payload.ifCfg.data?.result ?? undefined : undefined;

  const vrfNames = new Set(parseVrfConfigDetailed(vrfRaw).map((v) => v.name));
  const ifTypeMap = parseInterfaceTypesMap(ifRaw);
  const ifVrfMap = parseInterfaceVrfMap(ifRaw);
  const membersMap = parseInterfaceMembersMap(ifRaw);

  const rawList = payload.ShowInterfaces?.success ? payload.ShowInterfaces.data?.result : null;
  const items: NetworkInterfaceItem[] = [];
  const itemMap = new Map<string, NetworkInterfaceItem>();
  const connMap = new Map<string, Set<string>>();

  if (Array.isArray(rawList)) {
    for (const raw of rawList) {
      if (!raw || typeof raw !== 'object') continue;
      const entry = raw as Record<string, unknown>;
      const name = typeof entry.ifname === 'string' ? entry.ifname : '';
      if (!name) continue;
      if (vrfNames.has(name)) continue;
      if (/^(pim6?reg|tunl|gre|erspan)/i.test(name)) continue;

      const flags = Array.isArray(entry.flags)
        ? (entry.flags as unknown[]).map((f) => String(f).toUpperCase())
        : [];
      const adminDisabled = flags.length > 0 && !flags.includes('UP');
      const operState = String(entry.operstate || 'unknown').toLowerCase();
      const active = !adminDisabled && operState !== 'down';

      const addrInfo = Array.isArray(entry.addr_info)
        ? (entry.addr_info as Array<{ local?: string; prefixlen?: number; scope?: string }>)
        : [];
      const globalAddrs = addrInfo
        .filter((a) => a.local && a.scope !== 'link')
        .map((a) => (a.prefixlen !== undefined ? `${a.local}/${a.prefixlen}` : String(a.local)));
      const allAddrs = addrInfo
        .filter((a) => a.local)
        .map((a) => (a.prefixlen !== undefined ? `${a.local}/${a.prefixlen}` : String(a.local)));
      const addresses = globalAddrs.length > 0 ? globalAddrs : allAddrs;

      const stats = (entry.stats ?? {}) as {
        rx_bytes?: number;
        tx_bytes?: number;
        rx_errors?: number;
        tx_errors?: number;
      };
      const rxBytes = Number(stats.rx_bytes ?? 0);
      const txBytes = Number(stats.tx_bytes ?? 0);
      const rxErrors = Number(stats.rx_errors ?? 0);
      const txErrors = Number(stats.tx_errors ?? 0);

      let configType = ifTypeMap[name];
      if (!configType && name.includes('.')) {
        const baseName = name.split('.')[0];
        if (ifTypeMap[baseName]) configType = ifTypeMap[baseName];
      }
      if (!configType) {
        configType = inferInterfaceConfigType(name);
      }

      const category = resolveInterfaceCategory(name, configType);
      const rawMaster = typeof entry.master === 'string' && entry.master ? entry.master : undefined;
      const vrf =
        rawMaster && vrfNames.has(rawMaster) ? rawMaster : ifVrfMap[name] ?? null;
      const master = rawMaster && !vrfNames.has(rawMaster) ? rawMaster : undefined;
      const link = typeof entry.link === 'string' && entry.link ? entry.link : undefined;

      const item: NetworkInterfaceItem = {
        name,
        category,
        configType,
        active,
        adminDisabled,
        operState,
        addresses,
        rxBytes,
        txBytes,
        rxErrors,
        txErrors,
        errors: rxErrors + txErrors,
        description: typeof entry.description === 'string' ? entry.description : '',
        vrf,
        master,
        link,
        connections: [],
        mtu: typeof entry.mtu === 'number' ? entry.mtu : undefined,
        mac: typeof entry.address === 'string' ? entry.address : undefined,
      };
      items.push(item);
      itemMap.set(name, item);
      connMap.set(name, new Set<string>());
    }
  }

  const edgeKeys = new Set<string>();
  const edges: InterfaceTopologyEdge[] = [];

  const connect = (a: string, b: string) => {
    if (!a || !b || a === b) return;
    const itemA = itemMap.get(a);
    const itemB = itemMap.get(b);
    if (!itemA || !itemB) return;

    connMap.get(a)?.add(b);
    connMap.get(b)?.add(a);

    const tierA = CATEGORY_TIER[itemA.category];
    const tierB = CATEGORY_TIER[itemB.category];
    let from = a;
    let to = b;
    if (tierB < tierA || (tierA === tierB && b.localeCompare(a, undefined, { numeric: true }) < 0)) {
      from = b;
      to = a;
    }
    const edgeId = `${from}->${to}`;
    if (!edgeKeys.has(edgeId)) {
      edgeKeys.add(edgeId);
      edges.push({ id: edgeId, from, to });
    }
  };

  for (const item of items) {
    if (item.master) connect(item.name, item.master);
    if (item.link) connect(item.name, item.link);
  }
  for (const [parent, members] of Object.entries(membersMap)) {
    for (const member of members) {
      connect(member, parent);
    }
  }

  for (const item of items) {
    const conns = Array.from(connMap.get(item.name) ?? []).sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true }),
    );
    item.connections = conns;
  }

  items.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  return { interfaces: items, edges };
}

export function mapVyosDashboard(payload: VyosDashboardGraphqlPayload): DashboardData {
  const sys = payload.SystemStatus?.data?.result;
  const ver = sys?.version;
  const hostname = cleanHostname(sys?.host_name);
  const versionStr = ver?.version || 'Unknown';
  const versionLabel = /^vyos\b/i.test(versionStr)
    ? versionStr
    : `VyOS ${versionStr}`;

  // Build info drawer — include optional hardware fields when VyOS returns them
  const buildInfo: InfoDetailItem[] = [
    { label: 'Version', labelKey: 'details.build.version', value: ver?.version || '—' },
    { label: 'Built by', labelKey: 'details.build.builtBy', value: ver?.built_by || '—' },
    { label: 'Built on', labelKey: 'details.build.builtOn', value: ver?.built_on || '—' },
    { label: 'Build UUID', labelKey: 'details.build.buildUuid', value: ver?.build_uuid || '—' },
    { label: 'Build Git', labelKey: 'details.build.buildGit', value: ver?.build_git || '—' },
    { label: 'Build Branch', labelKey: 'details.build.buildBranch', value: ver?.build_branch || '—' },
    { label: 'Release Train', labelKey: 'details.build.releaseTrain', value: ver?.release_train || '—' },
    ...(ver?.lts_build
      ? [{ label: 'LTS Build', labelKey: 'details.build.ltsBuild', value: ver.lts_build }]
      : []),
    { label: 'Build Comment', labelKey: 'details.build.buildComment', value: ver?.build_comment || 'None' },
    { label: 'System Arch', labelKey: 'details.build.systemArch', value: ver?.system_arch || '—' },
    { label: 'System Type', labelKey: 'details.build.systemType', value: ver?.system_type || '—' },
    { label: 'Boot Via', labelKey: 'details.build.bootVia', value: ver?.boot_via || '—' },
    ...(ver?.secure_boot
      ? [{ label: 'Secure Boot', labelKey: 'details.build.secureBoot', value: ver.secure_boot }]
      : []),
    ...(ver?.hardware_vendor
      ? [{ label: 'Hardware Vendor', labelKey: 'details.build.hardwareVendor', value: ver.hardware_vendor }]
      : []),
    ...(ver?.hardware_model
      ? [{ label: 'Hardware Model', labelKey: 'details.build.hardwareModel', value: ver.hardware_model }]
      : []),
    ...(ver?.hardware_serial
      ? [{ label: 'Hardware Serial', labelKey: 'details.build.hardwareSerial', value: ver.hardware_serial }]
      : []),
    ...(ver?.hardware_uuid
      ? [{ label: 'Hardware UUID', labelKey: 'details.build.hardwareUuid', value: ver.hardware_uuid }]
      : []),
  ];

  // CPU
  const cpuSummary = payload.ShowSummaryCpu?.data?.result;
  const cpuEntry = payload.ShowCpu?.data?.result?.[0];
  const cpuCount = cpuSummary?.count || 1;
  const loadAvg = sys?.uptime?.load_average;
  const l1 = Number(loadAvg?.['1'] ?? 0);
  const l5 = Number(loadAvg?.['5'] ?? 0);
  const l15 = Number(loadAvg?.['15'] ?? 0);
  const toPct = (v: number) => Math.min(100, Math.round((v / Math.max(1, cpuCount)) * 100));
  const cpuModel = cpuEntry?.model || cpuSummary?.models?.[0] || 'CPU';

  const parsedCpuDetails = payload.cpuDetail?.success
    ? parseCpuInfoDetail(payload.cpuDetail.data?.result)
    : [];

  const cpuDetails: InfoDetailItem[] =
    parsedCpuDetails.length > 0
      ? parsedCpuDetails
      : [
          { label: 'Model', labelKey: 'details.cpu.model', value: cpuModel },
          { label: 'Architecture', labelKey: 'details.cpu.architecture', value: ver?.system_arch || '—' },
          { label: 'CPU(s)', labelKey: 'details.cpu.cpus', value: String(cpuCount) },
          {
            label: 'Thread(s) per core',
            labelKey: 'details.cpu.threadsPerCore',
            value: cpuEntry?.threads_per_core != null ? String(cpuEntry.threads_per_core) : '—',
          },
          {
            label: 'Core(s) per socket',
            labelKey: 'details.cpu.coresPerSocket',
            value: cpuEntry?.cores_per_socket != null ? String(cpuEntry.cores_per_socket) : '—',
          },
          {
            label: 'Load Average (1m / 5m / 15m)',
            labelKey: 'details.cpu.loadAverage',
            value: `${l1.toFixed(2)} / ${l5.toFixed(2)} / ${l15.toFixed(2)}`,
          },
        ];

  // RAM — exact 5 Figma rows formatted to 2 decimal places
  const ram = sys?.ram;
  const ramTotal = Number(ram?.total ?? 0);
  const ramFree = Number(ram?.free ?? 0);
  const ramUsed = Number(ram?.used ?? Math.max(0, ramTotal - ramFree));
  const ramBuffers = Number(ram?.buffers ?? 0);
  const ramCached = Number(ram?.cached ?? 0);
  const ramFreeFmt = formatBytes(ramFree);
  const ramUsedPct = ramTotal > 0 ? Math.min(100, Math.round((ramUsed / ramTotal) * 100)) : 0;

  const ramDetails: InfoDetailItem[] = [
    { label: 'Total', labelKey: 'details.ram.totalMemory', value: formatBytesPrecise(ramTotal) },
    { label: 'Free', labelKey: 'details.ram.freeMemory', value: formatBytesPrecise(ramFree) },
    { label: 'Used', labelKey: 'details.ram.usedMemory', value: formatBytesPrecise(ramUsed) },
    { label: 'Buffers', labelKey: 'details.ram.buffers', value: formatBytesPrecise(ramBuffers) },
    { label: 'Cached', labelKey: 'details.ram.cached', value: formatBytesPrecise(ramCached) },
  ];

  // Storage (matches vyos-1x disk.py: filesystem, size, used, avail, use_percentage)
  const storageRaw = payload.ShowStorage?.success ? payload.ShowStorage.data?.result : undefined;
  const storageTotal = Number(storageRaw?.size ?? storageRaw?.total ?? 0);
  const storageFree = Number(storageRaw?.avail ?? storageRaw?.available ?? storageRaw?.free ?? 0);
  const storageUsed = Number(storageRaw?.used ?? Math.max(0, storageTotal - storageFree));
  const storageHasData = storageTotal > 0;
  const storageFreeFmt = storageHasData
    ? formatBytes(storageFree)
    : { value: 'N/A', unit: '', text: 'N/A' };
  const rawUsePct = storageRaw?.use_percentage != null ? Number(storageRaw.use_percentage) : NaN;
  const storageUsedPct = storageHasData
    ? Number.isFinite(rawUsePct)
      ? Math.min(100, Math.max(0, Math.round(rawUsePct)))
      : Math.min(100, Math.round((storageUsed / storageTotal) * 100))
    : 0;

  const storageDetails: InfoDetailItem[] = storageHasData
    ? [
        ...(storageRaw?.filesystem
          ? [{ label: 'Filesystem', labelKey: 'details.storage.filesystem', value: storageRaw.filesystem }]
          : []),
        { label: 'Total Size', labelKey: 'details.storage.totalSize', value: formatBytesPrecise(storageTotal) },
        {
          label: 'Used Space',
          labelKey: 'details.storage.usedSpace',
          value: `${formatBytesPrecise(storageUsed)} (${storageUsedPct}%)`,
        },
        { label: 'Available Space', labelKey: 'details.storage.availableSpace', value: formatBytesPrecise(storageFree) },
      ]
    : [
        {
          label: 'Total Size',
          labelKey: 'details.storage.totalSize',
          value: 'N/A (container filesystem)',
        },
      ];

  // Routes
  const r4 = mapRoutes(payload.r4?.data?.result);
  const r6 = mapRoutes(payload.r6?.data?.result);
  const maxRouteCount = Math.max(
    ...r4.items.map((i) => i.count),
    ...r6.items.map((i) => i.count),
    0,
  );
  const axis = computeAxis(maxRouteCount);

  // BGP
  const bgp = payload.ShowSummaryBgp?.success
    ? mapBgpSummary(payload.ShowSummaryBgp.data?.result)
    : { routerId: '', asn: 0, total: 0, segments: [] };

  // IPsec
  const ipsec = payload.ShowConnectionsSummaryIpsec?.success
    ? mapIpsecSummary(payload.ShowConnectionsSummaryIpsec.data?.result)
    : { subtitle: 'Site-to-site', total: 0, segments: [] };

  // DHCP
  const dhcp = payload.ShowServerPoolStatisticsDhcp?.success
    ? mapDhcpStats(
        payload.ShowServerPoolStatisticsDhcp.data?.result,
        payload.dhcpCfg?.success ? payload.dhcpCfg.data?.result : undefined,
      )
    : { serversCount: 0, items: [] };

  // L2TP / PPTP (accel-ppp)
  const l2tp = mapAccelpppStats(payload.l2tpStats, payload.pptpStats);

  // OpenVPN
  const openvpn = mapOpenvpnStats(payload);

  return {
    router: {
      hostname,
      versionLabel,
      loginSubtitle: versionStr,
      alertsCount: 0,
    },
    buildInfoSubtitle: versionStr,
    buildInfo,
    cpu: {
      model: cpuModel,
      loadPercent: toPct(l1),
      load1m: toPct(l1),
      load5m: toPct(l5),
      load15m: toPct(l15),
      progressPercent: toPct(l1),
      details: cpuDetails,
    },
    ram: {
      totalLabel: formatTotalGbOrMb(ramTotal),
      freeValue: ramFreeFmt.value,
      freeUnit: ramFreeFmt.unit,
      usedPercent: ramUsedPct,
      details: ramDetails,
    },
    storage: {
      totalLabel: storageHasData ? formatTotalGbOrMb(storageTotal) : 'N/A',
      freeValue: storageFreeFmt.value,
      freeUnit: storageFreeFmt.unit,
      usedPercent: storageUsedPct,
      details: storageDetails,
    },
    routes: {
      ipv4Total: r4.total,
      ipv6Total: r6.total,
      xTicks: axis.xTicks,
      maxTick: axis.maxTick,
      ipv4: r4.items,
      ipv6: r6.items,
    },
    bgp,
    ipsec,
    dhcp,
    l2tp,
    openvpn,
  };
}
