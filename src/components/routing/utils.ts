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
  const q = raw.startsWith('host:') ? raw.slice(5).trim() : raw;
  const protoSet = selectedProtocols.length > 0 ? new Set(selectedProtocols) : null;

  return routes.filter((r) => {
    if (protoSet && !protoSet.has(normalizeProtocolKey(r.protocol))) {
      return false;
    }
    if (!q) return true;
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

export function sortRoutes(routes: RouteEntry[], sort: SortState): RouteEntry[] {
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
  const parts = ip.split('.');
  if (parts.length !== 4) return false;
  return parts.every((p) => /^\d+$/.test(p) && Number(p) >= 0 && Number(p) <= 255);
}

export function isValidIpv6(ip: string): boolean {
  if (!ip.includes(':')) return false;
  return /^[0-9a-fA-F:]+$/.test(ip);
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
