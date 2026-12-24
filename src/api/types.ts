export interface AuthUser {
  username: string;
  initial: string;
  fullName?: string;
  role?: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: AuthUser;
}

export interface PublicRouterInfo {
  banner: string;
  hostname: string;
  version: string;
}

export interface InfoDetailItem {
  label: string;
  labelKey?: string;
  value: string;
  collapsible?: boolean;
}

export interface InfoDetailCardGroup {
  heading: string;
  headingKey?: string;
  cards: InfoDetailItem[][];
}

export interface RouterMeta {
  hostname: string;
  versionLabel: string;
  loginSubtitle: string;
  alertsCount: number;
}

export interface CpuStats {
  model: string;
  loadPercent: number;
  load1m: number;
  load5m: number;
  load15m: number;
  progressPercent: number;
  details: InfoDetailItem[];
}

export interface RamStats {
  totalLabel: string;
  freeValue: string;
  freeUnit: string;
  usedPercent: number;
  details: InfoDetailItem[];
}

export interface StorageStats {
  totalLabel: string;
  freeValue: string;
  freeUnit: string;
  usedPercent: number;
  details: InfoDetailItem[];
}

export interface RouteProtocolCount {
  protocol: string;
  count: number;
  color: string;
  barBgLight: string;
  barBgDark: string;
}

export interface RoutesWidgetData {
  ipv4Total: number;
  ipv6Total: number;
  xTicks: number[];
  maxTick: number;
  ipv4: RouteProtocolCount[];
  ipv6: RouteProtocolCount[];
}

export interface DonutSegment {
  label: string;
  labelKey?: string;
  count: number;
  color: string;
}

export interface BgpSummary {
  routerId: string;
  asn: number;
  total: number;
  segments: DonutSegment[];
}

export interface IpsecSummary {
  subtitle: string;
  total: number;
  segments: DonutSegment[];
}

export interface DhcpServerItem {
  id: string;
  name: string;
  subnet: string;
  poolCount?: number;
  extraPoolsCount?: number;
  poolLabel?: string;
  poolHintType?: 'additional' | 'range';
  poolHintValue?: string;
  usagePercent: number;
}

export interface L2tpServerItem {
  id: string;
  poolRange: string;
  activeUsers: number;
  usagePercent: number;
}

export interface OpenVpnItem {
  id: string;
  interfaceName: string;
  description: string;
  activeUsers: number;
  usagePercent: number;
}

export interface RouteNexthop {
  ip?: string;
  interfaceName?: string;
  active: boolean;
  fib: boolean;
  blackhole: boolean;
  directlyConnected: boolean;
  flags?: number;
  afi?: string;
  interfaceIndex?: number;
  weight?: number;
}

export interface RouteEntry {
  id: string;
  prefix: string;
  prefixLen?: number;
  protocol: string;
  color: string;
  barBgLight: string;
  barBgDark: string;
  vrfId?: number;
  vrf: string;
  distance: number;
  metric: number;
  selected: boolean;
  destSelected?: boolean;
  installed: boolean;
  tag?: number;
  table?: number;
  internalStatus?: number;
  internalFlags?: number;
  internalNextHopNum?: number;
  internalNextHopActiveNum?: number;
  nexthopGroupId?: number;
  installedNexthopGroupId?: number;
  uptime: string;
  nexthops: RouteNexthop[];
}

export interface RoutingTableInfo {
  id: number;
  name: string;
  isDefault?: boolean;
}

export interface CreateStaticRouteInput {
  tableId: number;
  prefix: string;
  family: 'inet' | 'inet6';
  gatewayType: 'next-hop' | 'interface' | 'blackhole';
  gateway: string;
  distance?: number;
}

export interface CreateRoutingTableInput {
  tableId: number;
  name: string;
}

export interface VrfSummary {
  name: string;
  tableId?: string;
}

export interface DashboardData {
  router: RouterMeta;
  buildInfoSubtitle: string;
  buildInfo: InfoDetailItem[];
  cpu: CpuStats;
  ram: RamStats;
  storage: StorageStats;
  routes: RoutesWidgetData;
  bgp: BgpSummary;
  ipsec: IpsecSummary;
  dhcp: {
    serversCount: number;
    items: DhcpServerItem[];
  };
  l2tp: {
    serversCount: number;
    items: L2tpServerItem[];
  };
  openvpn: {
    vpnsCount: number;
    items: OpenVpnItem[];
  };
}
