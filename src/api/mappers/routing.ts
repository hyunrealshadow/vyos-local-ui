import type { RouteEntry, RouteNexthop, RouteProtocolCount } from '../types';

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

export function mapRoutes(result?: VyosRouteSummaryResult | null): {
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

