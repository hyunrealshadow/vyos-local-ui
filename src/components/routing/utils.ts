import type { TFunction } from 'i18next';
import type {
  InfoDetailCardGroup,
  InfoDetailItem,
  RouteEntry,
  RouteNexthop,
} from '@/api/types';

export interface ProtocolOption {
  key: string;
  label: string;
}

export const PROTOCOL_OPTIONS: ProtocolOption[] = [
  { key: 'kernel', label: 'kernel' },
  { key: 'connected', label: 'connected' },
  { key: 'static', label: 'static' },
  { key: 'rip', label: 'RIP' },
  { key: 'ospf', label: 'OSPF' },
  { key: 'isis', label: 'IS-IS' },
  { key: 'bgp', label: 'BGP' },
];

export type SortField = 'prefix' | 'nexthop' | 'protocol' | 'distance' | 'uptime';
export type SortDirection = 'asc' | 'desc';

export interface SortState {
  field: SortField;
  dir: SortDirection;
}

export const SORT_MENU_OPTIONS: Array<{
  field: SortField;
  dir: SortDirection;
  labelKey: string;
}> = [
  { field: 'prefix', dir: 'asc', labelKey: 'routing.sortOptions.prefixAsc' },
  { field: 'prefix', dir: 'desc', labelKey: 'routing.sortOptions.prefixDesc' },
  { field: 'nexthop', dir: 'asc', labelKey: 'routing.sortOptions.nexthopAsc' },
  { field: 'nexthop', dir: 'desc', labelKey: 'routing.sortOptions.nexthopDesc' },
  { field: 'protocol', dir: 'asc', labelKey: 'routing.sortOptions.protocolAsc' },
  { field: 'protocol', dir: 'desc', labelKey: 'routing.sortOptions.protocolDesc' },
  { field: 'distance', dir: 'asc', labelKey: 'routing.sortOptions.distanceAsc' },
  { field: 'distance', dir: 'desc', labelKey: 'routing.sortOptions.distanceDesc' },
  { field: 'uptime', dir: 'asc', labelKey: 'routing.sortOptions.uptimeAsc' },
  { field: 'uptime', dir: 'desc', labelKey: 'routing.sortOptions.uptimeDesc' },
];

export const RESERVED_TABLE_IDS = new Set([0, 253, 254, 255]);

export function normalizeProtocolKey(protocol: string): string {
  const lower = protocol.toLowerCase();
  if (lower === 'ebgp' || lower === 'ibgp') return 'bgp';
  if (lower === 'ospf6') return 'ospf';
  if (lower === 'ripng') return 'rip';
  if (lower === 'is-is') return 'isis';
  if (lower === 'local') return 'connected';
  return lower;
}

export function formatNexthopLabel(nh: RouteNexthop | undefined, t: TFunction): string {
  if (!nh) return '—';
  if (nh.blackhole) return t('routing.blackhole');
  if (nh.ip) return nh.ip;
  if (nh.interfaceName) return nh.interfaceName;
  if (nh.directlyConnected) return t('routing.directlyConnected');
  return '—';
}

export function filterRoutes(
  routes: RouteEntry[],
  selectedProtocols: string[],
  search: string,
): RouteEntry[] {
  const raw = search.trim().toLowerCase();
  const protoSet = selectedProtocols.length > 0 ? new Set(selectedProtocols) : null;
  const byProtocol = protoSet
    ? routes.filter((r) => protoSet.has(normalizeProtocolKey(r.protocol)))
    : routes;

  if (!raw) return byProtocol;

  if (raw.startsWith('host:')) {
    const hostRaw = raw.slice(5).trim();
    if (!hostRaw) return byProtocol;
    const ipOnly = hostRaw.split('/')[0];
    const v4 = ipv4ToBigInt(ipOnly);
    const v6 = v4 === null ? ipv6ToBigInt(ipOnly) : null;
    if (v4 !== null || v6 !== null) {
      const ipFamily: 'inet' | 'inet6' = v4 !== null ? 'inet' : 'inet6';
      const ipVal = (v4 ?? v6) as bigint;
      const matches: Array<{ route: RouteEntry; maskBits: number }> = [];
      for (const r of byProtocol) {
        const cidr = parseCidr(r.prefix);
        if (cidr && cidr.family === ipFamily && cidrContainsIp(cidr, ipFamily, ipVal)) {
          matches.push({ route: r, maskBits: cidr.maskBits });
        }
      }
      if (matches.length === 0) return [];
      const maxMask = Math.max(...matches.map((m) => m.maskBits));
      return matches.filter((m) => m.maskBits === maxMask).map((m) => m.route);
    }
    return matchesSubstring(byProtocol, hostRaw);
  }

  return matchesSubstring(byProtocol, raw);
}

function matchesSubstring(routes: RouteEntry[], q: string): RouteEntry[] {
  return routes.filter((r) => {
    const nhText = r.nexthops
      .map(
        (n) =>
          `${n.ip ?? ''} ${n.interfaceName ?? ''} ${n.blackhole ? 'blackhole' : ''} ${n.directlyConnected ? 'connected' : ''}`,
      )
      .join(' ')
      .toLowerCase();
    return (
      r.prefix.toLowerCase().includes(q) ||
      r.protocol.toLowerCase().includes(q) ||
      nhText.includes(q)
    );
  });
}

function getPrimaryNexthopValue(route: RouteEntry): string {
  const nh = route.nexthops[0];
  if (!nh) return '';
  if (nh.ip) return nh.ip;
  if (nh.interfaceName) return nh.interfaceName;
  if (nh.blackhole) return 'blackhole';
  return '';
}

function ipv4Sortable(addr: string): number | null {
  const ip = addr.split('/')[0];
  const parts = ip.split('.');
  if (parts.length !== 4) return null;
  let value = 0;
  for (const part of parts) {
    if (!/^\d+$/.test(part)) return null;
    const n = Number(part);
    if (n < 0 || n > 255) return null;
    value = ((value << 8) | n) >>> 0;
  }
  return value;
}

function compareStringsOrIp(a: string, b: string): number {
  const ipA = ipv4Sortable(a);
  const ipB = ipv4Sortable(b);
  if (ipA !== null && ipB !== null) {
    if (ipA !== ipB) return ipA - ipB;
    const lenA = Number(a.split('/')[1] ?? 32);
    const lenB = Number(b.split('/')[1] ?? 32);
    return lenA - lenB;
  }
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
}

export function sortRoutes(routes: RouteEntry[], sort: SortState | null): RouteEntry[] {
  if (!sort) return routes;
  const factor = sort.dir === 'asc' ? 1 : -1;
  return [...routes].sort((a, b) => {
    let cmp = 0;
    switch (sort.field) {
      case 'prefix':
        cmp = compareStringsOrIp(a.prefix, b.prefix);
        break;
      case 'nexthop':
        cmp = compareStringsOrIp(getPrimaryNexthopValue(a), getPrimaryNexthopValue(b));
        break;
      case 'protocol':
        cmp = a.protocol.localeCompare(b.protocol);
        break;
      case 'distance':
        cmp = a.distance - b.distance;
        break;
      case 'uptime':
        cmp = a.uptime.localeCompare(b.uptime, undefined, { numeric: true });
        break;
    }
    return cmp * factor;
  });
}

export function buildRouteDetailItems(route: RouteEntry, t: TFunction): InfoDetailItem[] {
  const boolText = (val?: boolean) =>
    val ? t('routing.drawerFields.trueValue') : t('routing.drawerFields.falseValue');
  const display = (val: string | number | undefined | null) =>
    val === undefined || val === null || val === '' ? '—' : String(val);

  return [
    { label: 'Prefix', labelKey: 'routing.drawerFields.prefix', value: route.prefix },
    {
      label: 'Prefix Len',
      labelKey: 'routing.drawerFields.prefixLen',
      value: display(route.prefixLen ?? route.prefix.split('/')[1]),
    },
    { label: 'Protocol', labelKey: 'routing.drawerFields.protocol', value: route.protocol },
    { label: 'VRF ID', labelKey: 'routing.drawerFields.vrfId', value: display(route.vrfId) },
    { label: 'VRF Name', labelKey: 'routing.drawerFields.vrfName', value: route.vrf },
    {
      label: 'Selected',
      labelKey: 'routing.drawerFields.selected',
      value: boolText(route.selected),
    },
    {
      label: 'Dest Selected',
      labelKey: 'routing.drawerFields.destSelected',
      value: boolText(route.destSelected ?? route.selected),
    },
    { label: 'Distance', labelKey: 'routing.drawerFields.distance', value: String(route.distance) },
    { label: 'Metric', labelKey: 'routing.drawerFields.metric', value: String(route.metric) },
    {
      label: 'Installed',
      labelKey: 'routing.drawerFields.installed',
      value: boolText(route.installed),
    },
    { label: 'Tag', labelKey: 'routing.drawerFields.tag', value: display(route.tag) },
    { label: 'Table', labelKey: 'routing.drawerFields.table', value: display(route.table) },
    {
      label: 'Internal Status',
      labelKey: 'routing.drawerFields.internalStatus',
      value: display(route.internalStatus),
    },
    {
      label: 'Internal Flags',
      labelKey: 'routing.drawerFields.internalFlags',
      value: display(route.internalFlags),
    },
    {
      label: 'Internal Next Hop Num',
      labelKey: 'routing.drawerFields.internalNextHopNum',
      value: display(route.internalNextHopNum),
    },
    {
      label: 'Internal Next Hop Active Num',
      labelKey: 'routing.drawerFields.internalNextHopActiveNum',
      value: display(route.internalNextHopActiveNum),
    },
    {
      label: 'Nexthop Group ID',
      labelKey: 'routing.drawerFields.nexthopGroupId',
      value: display(route.nexthopGroupId),
    },
    {
      label: 'Installed Nexthop Group ID',
      labelKey: 'routing.drawerFields.installedNexthopGroupId',
      value: display(route.installedNexthopGroupId),
    },
    { label: 'Uptime', labelKey: 'routing.drawerFields.uptime', value: route.uptime },
  ];
}

export function buildRouteNexthopCards(
  route: RouteEntry,
  t: TFunction,
): InfoDetailCardGroup[] {
  if (route.nexthops.length === 0) return [];
  const boolText = (val?: boolean) =>
    val ? t('routing.drawerFields.trueValue') : t('routing.drawerFields.falseValue');

  const cards: InfoDetailItem[][] = route.nexthops.map((nh) => {
    const items: InfoDetailItem[] = [];
    if (nh.flags !== undefined) {
      items.push({
        label: 'Flags',
        labelKey: 'routing.drawerFields.nhFlags',
        value: String(nh.flags),
      });
    }
    items.push({
      label: 'FIB',
      labelKey: 'routing.drawerFields.nhFib',
      value: boolText(nh.fib),
    });
    if (nh.ip) {
      items.push({
        label: 'IP',
        labelKey: 'routing.drawerFields.nhIp',
        value: nh.ip,
      });
    }
    if (nh.blackhole) {
      items.push({
        label: 'Blackhole',
        labelKey: 'routing.blackhole',
        value: boolText(true),
      });
    }
    if (nh.afi) {
      items.push({
        label: 'AFI',
        labelKey: 'routing.drawerFields.nhAfi',
        value: nh.afi,
      });
    }
    if (nh.interfaceIndex !== undefined) {
      items.push({
        label: 'Interface Index',
        labelKey: 'routing.drawerFields.nhIfIndex',
        value: String(nh.interfaceIndex),
      });
    }
    if (nh.interfaceName) {
      items.push({
        label: 'Interface Name',
        labelKey: 'routing.drawerFields.nhIfName',
        value: nh.interfaceName,
      });
    }
    items.push({
      label: 'Active',
      labelKey: 'routing.drawerFields.nhActive',
      value: boolText(nh.active),
    });
    if (nh.weight !== undefined) {
      items.push({
        label: 'Weight',
        labelKey: 'routing.drawerFields.nhWeight',
        value: String(nh.weight),
      });
    }
    return items;
  });

  return [
    {
      heading: 'Nexthops:',
      headingKey: 'routing.drawerFields.nexthopsSection',
      cards,
    },
  ];
}

export function isValidIpv4(ip: string): boolean {
  return ipv4ToBigInt(ip) !== null;
}

export function ipv4ToBigInt(ip: string): bigint | null {
  const parts = ip.trim().split('.');
  if (parts.length !== 4) return null;
  let value = 0n;
  for (const part of parts) {
    if (!/^\d+$/.test(part)) return null;
    const n = Number(part);
    if (n < 0 || n > 255) return null;
    value = (value << 8n) | BigInt(n);
  }
  return value;
}

export function ipv6ToBigInt(ip: string): bigint | null {
  const trimmed = ip.trim();
  if (!trimmed || !trimmed.includes(':')) return null;
  const doubleColonParts = trimmed.split('::');
  if (doubleColonParts.length > 2) return null;

  const parseGroups = (segment: string): number[] | null => {
    if (!segment) return [];
    const parts = segment.split(':');
    const groups: number[] = [];
    for (const part of parts) {
      if (!/^[0-9a-fA-F]{1,4}$/.test(part)) return null;
      groups.push(parseInt(part, 16));
    }
    return groups;
  };

  let fullGroups: number[];
  if (doubleColonParts.length === 2) {
    const left = parseGroups(doubleColonParts[0]);
    const right = parseGroups(doubleColonParts[1]);
    if (!left || !right) return null;
    const missing = 8 - left.length - right.length;
    if (missing < 1) return null;
    fullGroups = [...left, ...Array<number>(missing).fill(0), ...right];
  } else {
    const groups = parseGroups(trimmed);
    if (!groups || groups.length !== 8) return null;
    fullGroups = groups;
  }

  let value = 0n;
  for (const g of fullGroups) {
    value = (value << 16n) | BigInt(g);
  }
  return value;
}

export function isValidIpv6(ip: string): boolean {
  return ipv6ToBigInt(ip) !== null;
}

export function parseCidr(
  prefix: string,
): { family: 'inet' | 'inet6'; network: bigint; maskBits: number } | null {
  const trimmed = prefix.trim();
  if (!trimmed) return null;
  const slashParts = trimmed.split('/');
  if (slashParts.length > 2) return null;
  const [addr, maskStr] = slashParts;

  const v4 = ipv4ToBigInt(addr);
  if (v4 !== null) {
    const maskBits = maskStr === undefined ? 32 : Number(maskStr);
    if (
      maskStr !== undefined &&
      (!/^\d+$/.test(maskStr) || maskBits < 0 || maskBits > 32)
    ) {
      return null;
    }
    return { family: 'inet', network: v4, maskBits };
  }

  const v6 = ipv6ToBigInt(addr);
  if (v6 !== null) {
    const maskBits = maskStr === undefined ? 128 : Number(maskStr);
    if (
      maskStr !== undefined &&
      (!/^\d+$/.test(maskStr) || maskBits < 0 || maskBits > 128)
    ) {
      return null;
    }
    return { family: 'inet6', network: v6, maskBits };
  }

  return null;
}

export function cidrContainsIp(
  cidr: { family: 'inet' | 'inet6'; network: bigint; maskBits: number },
  ipFamily: 'inet' | 'inet6',
  ipVal: bigint,
): boolean {
  if (cidr.family !== ipFamily) return false;
  if (cidr.maskBits === 0) return true;
  const totalBits = ipFamily === 'inet' ? 32n : 128n;
  const shift = totalBits - BigInt(cidr.maskBits);
  return (cidr.network >> shift) === (ipVal >> shift);
}

export function normalizeRoutePrefix(value: string, family: 'inet' | 'inet6'): string {
  const trimmed = value.trim();
  if (trimmed.includes('/')) return trimmed;
  return `${trimmed}${family === 'inet6' ? '/128' : '/32'}`;
}

export function detectIpFamily(value: string): 'inet' | 'inet6' | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const addr = trimmed.split('/')[0];
  if (addr.includes(':') && /^[0-9a-fA-F:]+$/.test(addr)) return 'inet6';
  if (/^\d{1,3}(\.\d{1,3}){0,3}$/.test(addr) && addr.includes('.')) return 'inet';
  return null;
}

export function isValidPrefix(value: string): { valid: boolean; family: 'inet' | 'inet6' | null } {
  const trimmed = value.trim();
  const [addr, maskStr] = trimmed.split('/');
  if (!addr) return { valid: false, family: null };

  if (isValidIpv4(addr)) {
    if (maskStr === undefined) return { valid: true, family: 'inet' };
    if (!/^\d+$/.test(maskStr)) return { valid: false, family: 'inet' };
    const mask = Number(maskStr);
    return { valid: mask >= 0 && mask <= 32, family: 'inet' };
  }

  if (isValidIpv6(addr)) {
    if (maskStr === undefined) return { valid: true, family: 'inet6' };
    if (!/^\d+$/.test(maskStr)) return { valid: false, family: 'inet6' };
    const mask = Number(maskStr);
    return { valid: mask >= 0 && mask <= 128, family: 'inet6' };
  }

  return { valid: false, family: null };
}

export function isValidIpAddress(value: string): { valid: boolean; family: 'inet' | 'inet6' | null } {
  const trimmed = value.trim();
  if (isValidIpv4(trimmed)) return { valid: true, family: 'inet' };
  if (isValidIpv6(trimmed)) return { valid: true, family: 'inet6' };
  return { valid: false, family: null };
}
