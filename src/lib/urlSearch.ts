import type { BgpPeerState } from '@/api/types';

export type SortDirection = 'asc' | 'desc';

export interface SortParam<F extends string> {
  field: F;
  dir: SortDirection;
}

export const PAGE_SIZE_OPTIONS = [10, 25, 50, 100] as const;

export function parseSearchQuery(raw: unknown): string | undefined {
  if (typeof raw === 'string') {
    return raw.length > 0 ? raw : undefined;
  }
  if (typeof raw === 'number' || typeof raw === 'boolean') {
    return String(raw);
  }
  return undefined;
}

export function parseTrimmedParam(raw: unknown): string | undefined {
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }
  if (typeof raw === 'number' || typeof raw === 'boolean') {
    const trimmed = String(raw).trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }
  return undefined;
}

export function parsePositiveInt(raw: unknown, min = 1): number | undefined {
  let num: number | undefined;
  if (typeof raw === 'number' && Number.isInteger(raw)) {
    num = raw;
  } else if (typeof raw === 'string' && /^\d+$/.test(raw)) {
    num = Number(raw);
  }
  if (num === undefined || !Number.isInteger(num) || num < min) {
    return undefined;
  }
  return num;
}

export function parsePageSize(
  raw: unknown,
  allowed: readonly number[] = PAGE_SIZE_OPTIONS,
  defaultSize = 10,
): number | undefined {
  const num = parsePositiveInt(raw, 1);
  if (num === undefined || num === defaultSize || !allowed.includes(num)) {
    return undefined;
  }
  return num;
}

export function parseEnum<T extends string>(
  raw: unknown,
  allowed: readonly T[],
  defaultValue?: T,
): T | undefined {
  if (typeof raw !== 'string') return undefined;
  if (defaultValue !== undefined && raw === defaultValue) return undefined;
  return (allowed as readonly string[]).includes(raw) ? (raw as T) : undefined;
}

export function parseSort<F extends string>(
  raw: unknown,
  allowedFields: readonly F[],
): SortParam<F> | undefined {
  if (typeof raw !== 'string') return undefined;
  const idx = raw.indexOf(':');
  if (idx <= 0) return undefined;
  const field = raw.slice(0, idx);
  const dir = raw.slice(idx + 1);
  if (dir !== 'asc' && dir !== 'desc') return undefined;
  if (!(allowedFields as readonly string[]).includes(field)) return undefined;
  return { field: field as F, dir };
}

export function formatSort<F extends string>(
  sort: SortParam<F> | null | undefined,
): string | undefined {
  return sort ? `${sort.field}:${sort.dir}` : undefined;
}

export function parseStringList<T extends string>(
  raw: unknown,
  allowed: readonly T[],
): T[] {
  let tokens: string[] = [];
  if (typeof raw === 'string') {
    tokens = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  } else if (Array.isArray(raw)) {
    tokens = raw
      .filter((item): item is string => typeof item === 'string')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  if (tokens.length === 0) return [];
  const tokenSet = new Set(tokens);
  return allowed.filter((item) => tokenSet.has(item));
}

export function formatStringList(values: readonly string[]): string | undefined {
  return values.length > 0 ? values.join(',') : undefined;
}

export function parseDateParam(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw.trim());
  if (!match) return undefined;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return undefined;
  }
  return `${match[1]}-${match[2]}-${match[3]}`;
}

export function dateParamToDate(param: string | undefined): Date | undefined {
  if (!param) return undefined;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(param);
  if (!match) return undefined;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

export function dateToDateParam(date: Date | undefined): string | undefined {
  if (!date || Number.isNaN(date.getTime())) return undefined;
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function cleanSearch<T extends Record<string, unknown>>(obj: T): T {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined && value !== '') {
      out[key] = value;
    }
  }
  return out as T;
}

// ---------------------------------------------------------------------------
// Route field constants & search schemas
// ---------------------------------------------------------------------------

export const ROUTING_PROTOCOLS = [
  'kernel',
  'connected',
  'static',
  'rip',
  'ospf',
  'isis',
  'bgp',
] as const;

export const ROUTING_SORT_FIELDS = [
  'prefix',
  'nexthop',
  'protocol',
  'distance',
  'uptime',
] as const;

export const VRF_SORT_FIELDS = ['name', 'table', 'interfaces'] as const;

export const BGP_PEER_STATE_VALUES: readonly BgpPeerState[] = [
  'Established',
  'Active',
  'Connect',
  'Idle',
  'OpenSent',
  'OpenConfirm',
  'Down',
  'Disabled',
] as const;

export const BGP_NEIGHBOR_SORT_FIELDS = [
  'address',
  'remoteAs',
  'msgRcvd',
  'msgSent',
  'inQ',
  'outQ',
  'uptime',
  'state',
] as const;

export const BGP_ROUTE_SORT_FIELDS = [
  'status',
  'network',
  'nextHop',
  'learned',
  'metric',
  'locPrf',
  'weight',
  'path',
  'origin',
  'roa',
] as const;

export const BGP_ROUTE_COLUMNS = BGP_ROUTE_SORT_FIELDS;

export const INTERFACE_SORT_FIELDS = [
  'name',
  'status',
  'in',
  'out',
  'error',
] as const;

export const OPENVPN_SERVER_SORT_FIELDS = [
  'vtun',
  'users',
  'activeUsers',
  'description',
  'status',
] as const;

export const OPENVPN_CLIENT_SORT_FIELDS = [
  'vtun',
  'server',
  'description',
  'status',
] as const;

export const OPENVPN_S2S_SORT_FIELDS = [
  'vtun',
  'remote',
  'description',
  'status',
] as const;

export const OPENVPN_DETAIL_SORT_FIELDS = [
  'name',
  'remoteHost',
  'localHost',
  'txBytes',
  'rxBytes',
  'connectedSince',
] as const;

export const IPSEC_COLUMNS = [
  'connection',
  'state',
  'uptime',
  'bytes',
  'packets',
  'remoteAddress',
  'remoteId',
  'proposal',
] as const;

export const IPSEC_SORT_FIELDS = IPSEC_COLUMNS;

export const L2TP_SESSION_COLUMNS = [
  'ifname',
  'username',
  'ip',
  'rateLimit',
  'type',
  'comp',
  'state',
  'rxBytes',
  'txBytes',
  'uptime',
] as const;

export const L2TP_POOL_SORT_FIELDS = ['name', 'protocol', 'capacity'] as const;

export const L2TP_USER_SORT_FIELDS = [
  'username',
  'protocol',
  'staticIp',
  'rateLimit',
  'status',
] as const;

// 1. Dashboard
export interface DashboardSearch {
  routes?: 'ipv6';
}

export function validateDashboardSearch(
  search: Record<string, unknown>,
): DashboardSearch {
  const routes = parseEnum(search.routes, ['ipv4', 'ipv6'] as const, 'ipv4');
  return routes === 'ipv6' ? { routes } : {};
}

// 2. Routing (IPv4 & IPv6)
export interface RoutingSearch {
  vrf?: string;
  table?: number;
  q?: string;
  proto?: string;
  sort?: string;
  page?: number;
  pageSize?: number;
}

export function validateRoutingSearch(
  search: Record<string, unknown>,
): RoutingSearch {
  const rawVrf = parseTrimmedParam(search.vrf);
  const vrf = rawVrf && rawVrf !== 'default' ? rawVrf : undefined;
  const table = parsePositiveInt(search.table, 1);
  const q = parseSearchQuery(search.q);
  const protoList = parseStringList(search.proto, ROUTING_PROTOCOLS);
  const proto = formatStringList(protoList);
  const sort = formatSort(parseSort(search.sort, ROUTING_SORT_FIELDS));
  const page = parsePositiveInt(search.page, 2);
  const pageSize = parsePageSize(search.pageSize);
  return cleanSearch({ vrf, table, q, proto, sort, page, pageSize });
}

// 3. VRF
export interface VrfSearch {
  q?: string;
  sort?: string;
}

export function validateVrfSearch(search: Record<string, unknown>): VrfSearch {
  const q = parseSearchQuery(search.q);
  const sort = formatSort(parseSort(search.sort, VRF_SORT_FIELDS));
  return cleanSearch({ q, sort });
}

// 4. BGP
export interface BgpSearch {
  tab?: 'routes';
  state?: BgpPeerState;
  nsort?: string;
  family?: 'ipv4' | 'ipv6';
  fmode?: 'regex';
  fq?: string;
  rsort?: string;
  cols?: string;
}

export function validateBgpSearch(search: Record<string, unknown>): BgpSearch {
  const tab = parseEnum(search.tab, ['neighbors', 'routes'] as const, 'neighbors');
  const state = parseEnum(search.state, BGP_PEER_STATE_VALUES);
  const nsort = formatSort(parseSort(search.nsort, BGP_NEIGHBOR_SORT_FIELDS));
  const family = parseEnum(search.family, ['ipv4', 'ipv6'] as const);
  const fmode = parseEnum(search.fmode, ['prefix', 'regex'] as const, 'prefix');
  const fq = parseTrimmedParam(search.fq);
  const rsort = formatSort(parseSort(search.rsort, BGP_ROUTE_SORT_FIELDS));
  const colList = parseStringList(search.cols, BGP_ROUTE_COLUMNS);
  const cols =
    colList.length > 0 && colList.length < BGP_ROUTE_COLUMNS.length
      ? formatStringList(colList)
      : undefined;
  return cleanSearch({
    tab: tab === 'routes' ? tab : undefined,
    state,
    nsort,
    family,
    fmode: fmode === 'regex' ? fmode : undefined,
    fq,
    rsort,
    cols,
  });
}

// 5. Interfaces
export interface InterfacesSearch {
  view?: 'simple' | 'detailed' | 'table';
  status?: 'active' | 'inactive';
  q?: string;
  isort?: string;
  bsort?: string;
  brsort?: string;
}

export function validateInterfacesSearch(
  search: Record<string, unknown>,
): InterfacesSearch {
  const view = parseEnum(search.view, ['simple', 'detailed', 'table'] as const);
  const status = parseEnum(
    search.status,
    ['all', 'active', 'inactive'] as const,
    'all',
  );
  const q = parseSearchQuery(search.q);
  const isort = formatSort(parseSort(search.isort, INTERFACE_SORT_FIELDS));
  const bsort = formatSort(parseSort(search.bsort, INTERFACE_SORT_FIELDS));
  const brsort = formatSort(parseSort(search.brsort, INTERFACE_SORT_FIELDS));
  return cleanSearch({
    view,
    status: status === 'active' || status === 'inactive' ? status : undefined,
    q,
    isort,
    bsort,
    brsort,
  });
}

// 6. Logs
export interface LogsSearch {
  q?: string;
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
}

export function validateLogsSearch(search: Record<string, unknown>): LogsSearch {
  const q = parseSearchQuery(search.q);
  const from = parseDateParam(search.from);
  const parsedTo = parseDateParam(search.to);
  const to = from && parsedTo && parsedTo >= from ? parsedTo : undefined;
  const page = parsePositiveInt(search.page, 2);
  const pageSize = parsePageSize(search.pageSize);
  return cleanSearch({ q, from, to, page, pageSize });
}

// 7. OpenVPN List
export interface OpenVpnSearch {
  q?: string;
  status?: 'on' | 'off';
  ssort?: string;
  csort?: string;
  s2ssort?: string;
}

export function validateOpenVpnSearch(
  search: Record<string, unknown>,
): OpenVpnSearch {
  const q = parseSearchQuery(search.q);
  const status = parseEnum(search.status, ['all', 'on', 'off'] as const, 'all');
  const ssort = formatSort(parseSort(search.ssort, OPENVPN_SERVER_SORT_FIELDS));
  const csort = formatSort(parseSort(search.csort, OPENVPN_CLIENT_SORT_FIELDS));
  const s2ssort = formatSort(parseSort(search.s2ssort, OPENVPN_S2S_SORT_FIELDS));
  return cleanSearch({
    q,
    status: status === 'on' || status === 'off' ? status : undefined,
    ssort,
    csort,
    s2ssort,
  });
}

// 8. OpenVPN Server Detail
export interface OpenVpnDetailSearch {
  q?: string;
  sort?: string;
}

export function validateOpenVpnDetailSearch(
  search: Record<string, unknown>,
): OpenVpnDetailSearch {
  const q = parseSearchQuery(search.q);
  const sort = formatSort(parseSort(search.sort, OPENVPN_DETAIL_SORT_FIELDS));
  return cleanSearch({ q, sort });
}

// 9. IPsec
export interface IpsecSearch {
  sort?: string;
  cols?: string;
}

export function validateIpsecSearch(
  search: Record<string, unknown>,
): IpsecSearch {
  const sort = formatSort(parseSort(search.sort, IPSEC_SORT_FIELDS));
  const colList = parseStringList(search.cols, IPSEC_COLUMNS);
  const cols =
    colList.length > 0 && colList.length < IPSEC_COLUMNS.length
      ? formatStringList(colList)
      : undefined;
  return cleanSearch({ sort, cols });
}

// 10. L2TP/PPTP
export interface L2tpSearch {
  tab?: 'pools' | 'users';
  q?: string;
  state?: 'active' | 'starting' | 'finishing';
  proto?: 'l2tp' | 'pptp';
  sort?: string;
  psort?: string;
  usort?: string;
  cols?: string;
}

export function validateL2tpSearch(
  search: Record<string, unknown>,
): L2tpSearch {
  const tab = parseEnum(
    search.tab,
    ['sessions', 'pools', 'users'] as const,
    'sessions',
  );
  const q = parseSearchQuery(search.q);
  const state = parseEnum(
    search.state,
    ['all', 'active', 'starting', 'finishing'] as const,
    'all',
  );
  const proto = parseEnum(search.proto, ['all', 'l2tp', 'pptp'] as const, 'all');
  const sort = formatSort(parseSort(search.sort, L2TP_SESSION_COLUMNS));
  const psort = formatSort(parseSort(search.psort, L2TP_POOL_SORT_FIELDS));
  const usort = formatSort(parseSort(search.usort, L2TP_USER_SORT_FIELDS));
  const colList = parseStringList(search.cols, L2TP_SESSION_COLUMNS);
  const cols =
    colList.length > 0 && colList.length < L2TP_SESSION_COLUMNS.length
      ? formatStringList(colList)
      : undefined;
  return cleanSearch({
    tab: tab === 'pools' || tab === 'users' ? tab : undefined,
    q,
    state:
      state === 'active' || state === 'starting' || state === 'finishing'
        ? state
        : undefined,
    proto: proto === 'l2tp' || proto === 'pptp' ? proto : undefined,
    sort,
    psort,
    usort,
    cols,
  });
}
