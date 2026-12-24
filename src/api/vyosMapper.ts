import type { DashboardData, InfoDetailItem, RouteProtocolCount } from './types';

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

export interface VyosGraphqlEnvelope<T = unknown> {
  success: boolean;
  errors?: string[] | null;
  data?: {
    result?: T;
  } | null;
}

export interface VyosDashboardGraphqlPayload {
  SystemStatus?: VyosGraphqlEnvelope<VyosSystemStatusResult>;
  ShowSummaryCpu?: VyosGraphqlEnvelope<VyosCpuSummary>;
  ShowCpu?: VyosGraphqlEnvelope<VyosCpuEntry[]>;
  ShowStorage?: VyosGraphqlEnvelope<Record<string, unknown>>;
  r4?: VyosGraphqlEnvelope<VyosRouteSummaryResult>;
  r6?: VyosGraphqlEnvelope<VyosRouteSummaryResult>;
  ShowSummaryBgp?: VyosGraphqlEnvelope<Record<string, unknown>>;
  ShowConnectionsSummaryIpsec?: VyosGraphqlEnvelope<Record<string, unknown>>;
  ShowServerPoolStatisticsDhcp?: VyosGraphqlEnvelope<Record<string, unknown>>;
  ShowSessionsAccelppp?: VyosGraphqlEnvelope<Record<string, unknown>>;
}

const ROUTE_COLORS: Record<string, { color: string; bgLight: string; bgDark: string }> = {
  kernel: {
    color: '#FF9101',
    bgLight: 'rgba(255, 145, 1, 0.28)',
    bgDark: 'rgba(255, 145, 1, 0.28)',
  },
  connected: {
    color: '#47D682',
    bgLight: 'rgba(71, 214, 130, 0.28)',
    bgDark: 'rgba(71, 214, 130, 0.3)',
  },
  local: {
    color: '#40EBE1',
    bgLight: 'rgba(64, 235, 225, 0.35)',
    bgDark: 'rgba(64, 235, 225, 0.35)',
  },
  static: {
    color: '#A4D21F',
    bgLight: 'rgba(164, 210, 31, 0.28)',
    bgDark: 'rgba(164, 210, 31, 0.3)',
  },
  rip: {
    color: '#A3AEB3',
    bgLight: 'rgba(163, 174, 179, 0.3)',
    bgDark: 'rgba(163, 174, 179, 0.32)',
  },
  ospf: {
    color: '#2F80ED',
    bgLight: 'rgba(47, 128, 237, 0.25)',
    bgDark: 'rgba(47, 128, 237, 0.3)',
  },
  ospf6: {
    color: '#2F80ED',
    bgLight: 'rgba(47, 128, 237, 0.25)',
    bgDark: 'rgba(47, 128, 237, 0.3)',
  },
  isis: {
    color: '#C255F6',
    bgLight: 'rgba(194, 85, 246, 0.28)',
    bgDark: 'rgba(194, 85, 246, 0.3)',
  },
  bgp: {
    color: '#F65555',
    bgLight: 'rgba(246, 85, 85, 0.28)',
    bgDark: 'rgba(246, 85, 85, 0.3)',
  },
  ebgp: {
    color: '#F65555',
    bgLight: 'rgba(246, 85, 85, 0.28)',
    bgDark: 'rgba(246, 85, 85, 0.3)',
  },
  ibgp: {
    color: '#FFBF12',
    bgLight: 'rgba(255, 191, 18, 0.28)',
    bgDark: 'rgba(255, 191, 18, 0.3)',
  },
  nhrp: {
    color: '#A4D21F',
    bgLight: 'rgba(164, 210, 31, 0.28)',
    bgDark: 'rgba(164, 210, 31, 0.3)',
  },
  babel: {
    color: '#40EBE1',
    bgLight: 'rgba(64, 235, 225, 0.35)',
    bgDark: 'rgba(64, 235, 225, 0.35)',
  },
};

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

function formatTotalGbOrMb(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '—';
  const gib = bytes / 1024 ** 3;
  if (gib >= 1) return `${gib.toFixed(1).replace(/\.0$/, '')} GB`;
  return `${Math.round(bytes / 1024 ** 2)} MB`;
}

function mapRoutes(result?: VyosRouteSummaryResult): {
  items: RouteProtocolCount[];
  total: number;
} {
  const routes = result?.routes ?? [];
  const items: RouteProtocolCount[] = routes.map((r) => {
    const rawType = (r.type || 'other').toLowerCase();
    const palette = ROUTE_COLORS[rawType] ?? {
      color: '#A3AEB3',
      bgLight: 'rgba(163, 174, 179, 0.3)',
      bgDark: 'rgba(163, 174, 179, 0.32)',
    };
    return {
      protocol: r.type || 'other',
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
  const ipv4Unicast = raw?.ipv4Unicast as Record<string, unknown> | undefined;
  const routerId =
    (typeof ipv4Unicast?.routerId === 'string' && ipv4Unicast.routerId) ||
    (typeof raw?.routerId === 'string' && raw.routerId) ||
    '';
  const asn =
    (typeof ipv4Unicast?.as === 'number' && ipv4Unicast.as) ||
    (typeof raw?.as === 'number' && raw.as) ||
    0;

  const peers = ipv4Unicast?.peers as Record<string, { state?: string }> | undefined;
  if (!peers || Object.keys(peers).length === 0) {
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

  for (const peer of Object.values(peers)) {
    const state = (peer?.state || '').toLowerCase();
    if (state === 'established') established++;
    else if (state === 'active') active++;
    else if (state === 'connect') connect++;
    else if (state === 'idle') idle++;
    else other++;
  }

  const total = established + active + connect + idle + other;
  return {
    routerId,
    asn,
    total,
    segments: [
      { label: 'established', labelKey: 'dashboard.bgp.segments.established', count: established, color: '#47D682' },
      { label: 'active', labelKey: 'dashboard.bgp.segments.active', count: active, color: '#B4EED0' },
      { label: 'connect', labelKey: 'dashboard.bgp.segments.connect', count: connect, color: '#FF9101' },
      { label: 'idle', labelKey: 'dashboard.bgp.segments.idle', count: idle, color: '#FFD294' },
      { label: 'other', labelKey: 'dashboard.bgp.segments.other', count: other, color: '#D5E0E7' },
    ].filter((s) => s.count > 0),
  };
}

export function mapVyosDashboard(payload: VyosDashboardGraphqlPayload): DashboardData {
  const sys = payload.SystemStatus?.data?.result;
  const ver = sys?.version;
  const hostname = cleanHostname(sys?.host_name);
  const versionStr = ver?.version || 'Unknown';
  const shortVersion = versionStr.split('-').slice(0, 2).join('-');

  // Build info drawer
  const buildInfo: InfoDetailItem[] = [
    { label: 'Version', labelKey: 'details.build.version', value: ver?.version || '—' },
    { label: 'Built by', labelKey: 'details.build.builtBy', value: ver?.built_by || '—' },
    { label: 'Built on', labelKey: 'details.build.builtOn', value: ver?.built_on || '—' },
    { label: 'Build UUID', labelKey: 'details.build.buildUuid', value: ver?.build_uuid || '—' },
    { label: 'Build Git', labelKey: 'details.build.buildGit', value: ver?.build_git || '—' },
    { label: 'Build Branch', labelKey: 'details.build.buildBranch', value: ver?.build_branch || '—' },
    { label: 'Release Train', labelKey: 'details.build.releaseTrain', value: ver?.release_train || '—' },
    { label: 'Build Comment', labelKey: 'details.build.buildComment', value: ver?.build_comment || 'None' },
    { label: 'System Arch', labelKey: 'details.build.systemArch', value: ver?.system_arch || '—' },
    { label: 'System Type', labelKey: 'details.build.systemType', value: ver?.system_type || '—' },
    { label: 'Boot Via', labelKey: 'details.build.bootVia', value: ver?.boot_via || '—' },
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

  const cpuDetails: InfoDetailItem[] = [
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

  // RAM
  const ram = sys?.ram;
  const ramTotal = Number(ram?.total ?? 0);
  const ramFree = Number(ram?.free ?? 0);
  const ramUsed = Number(ram?.used ?? Math.max(0, ramTotal - ramFree));
  const ramBuffers = Number(ram?.buffers ?? 0);
  const ramCached = Number(ram?.cached ?? 0);
  const ramFreeFmt = formatBytes(ramFree);
  const ramUsedPct = ramTotal > 0 ? Math.min(100, Math.round((ramUsed / ramTotal) * 100)) : 0;

  const ramDetails: InfoDetailItem[] = [
    { label: 'Total Memory', labelKey: 'details.ram.totalMemory', value: formatBytes(ramTotal).text },
    {
      label: 'Used Memory',
      labelKey: 'details.ram.usedMemory',
      value: `${formatBytes(ramUsed).text} (${ramUsedPct}%)`,
    },
    {
      label: 'Free Memory',
      labelKey: 'details.ram.freeMemory',
      value: `${ramFreeFmt.text} (${Math.max(0, 100 - ramUsedPct)}%)`,
    },
    { label: 'Buffers', labelKey: 'details.ram.buffers', value: formatBytes(ramBuffers).text },
    { label: 'Cached', labelKey: 'details.ram.cached', value: formatBytes(ramCached).text },
  ];

  // Storage (often unavailable inside containers)
  const storageRaw = payload.ShowStorage?.success ? payload.ShowStorage.data?.result : undefined;
  const storageTotal = Number(storageRaw?.total ?? storageRaw?.size ?? 0);
  const storageFree = Number(storageRaw?.free ?? storageRaw?.available ?? 0);
  const storageUsed = Math.max(0, storageTotal - storageFree);
  const storageHasData = storageTotal > 0;
  const storageFreeFmt = storageHasData
    ? formatBytes(storageFree)
    : { value: 'N/A', unit: '', text: 'N/A' };
  const storageUsedPct = storageHasData
    ? Math.min(100, Math.round((storageUsed / storageTotal) * 100))
    : 0;

  const storageDetails: InfoDetailItem[] = storageHasData
    ? [
        { label: 'Total Size', labelKey: 'details.storage.totalSize', value: formatBytes(storageTotal).text },
        { label: 'Used Space', labelKey: 'details.storage.usedSpace', value: `${formatBytes(storageUsed).text} (${storageUsedPct}%)` },
        { label: 'Available Space', labelKey: 'details.storage.availableSpace', value: formatBytes(storageFree).text },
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

  // IPsec / DHCP / L2TP / OpenVPN (empty states when unconfigured)
  return {
    router: {
      hostname,
      versionLabel: `VyOS ${shortVersion}`,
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
    ipsec: {
      subtitle: 'Site-to-site',
      total: 0,
      segments: [],
    },
    dhcp: {
      serversCount: 0,
      items: [],
    },
    l2tp: {
      serversCount: 0,
      items: [],
    },
    openvpn: {
      vpnsCount: 0,
      items: [],
    },
  };
}
