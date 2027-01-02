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
  darkColor?: string;
  ringOpacity?: number;
  dotOpacity?: number;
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
  vrfName?: string;
  vrfDisabled?: boolean;
}

export interface CreateStaticRouteInput {
  tableId: number;
  vrfName?: string;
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

export interface VrfInterfaceSummary {
  name: string;
  configType?: string;
  adminUp: boolean;
  operState: string;
  addresses: string[];
  description: string;
  vrf: string | null;
}

export interface VrfItem {
  name: string;
  tableId: number;
  tableName?: string;
  disabled: boolean;
  operState: string;
  description?: string;
  interfaces: string[];
}

export interface VrfOverviewData {
  vrfs: VrfItem[];
  interfaces: VrfInterfaceSummary[];
  routingTables: RoutingTableInfo[];
}

export interface InterfaceDetailInfo {
  name: string;
  configType?: string;
  active: boolean;
  adminDisabled: boolean;
  operState: string;
  addresses: string[];
  rxBytes: number;
  txBytes: number;
  rxErrors?: number;
  txErrors?: number;
  errors: number;
  description: string;
  vrf?: string | null;
  connections: string[];
  mtu?: number;
  mac?: string;
}

export type NetworkInterfaceCategory = 'interface' | 'bond' | 'bridge';

export interface NetworkInterfaceItem {
  name: string;
  category: NetworkInterfaceCategory;
  configType?: string;
  active: boolean;
  adminDisabled: boolean;
  operState: string;
  addresses: string[];
  rxBytes: number;
  txBytes: number;
  rxErrors: number;
  txErrors: number;
  errors: number;
  description: string;
  vrf: string | null;
  master?: string;
  link?: string;
  connections: string[];
  mtu?: number;
  mac?: string;
}

export interface InterfaceTopologyEdge {
  id: string;
  from: string;
  to: string;
}

export interface InterfacesOverviewData {
  interfaces: NetworkInterfaceItem[];
  edges: InterfaceTopologyEdge[];
}

export interface CreateVrfInput {
  name: string;
  tableId: number;
  interfaces: Array<{ name: string; configType: string }>;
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

export type AlertSeverity = 'alert' | 'warning' | 'info';

export interface AlertItem {
  id: string;
  severity: AlertSeverity;
  title: string;
  titleKey?: string;
  titleParams?: Record<string, string | number>;
  description: string;
  descriptionKey?: string;
  descriptionParams?: Record<string, string | number>;
  source?: string;
  timestampMs?: number;
  occurrences?: number;
}

export interface AlertsOverviewData {
  alerts: AlertItem[];
  warnings: AlertItem[];
  info: AlertItem[];
}

export interface NtpServerEntry {
  server: string;
  pool: boolean;
  refId: string;
  poll: string;
}

export interface SystemSettingsData {
  hostname: string;
  domainName: string;
  timeZone: string;
  routerDateIso: string | null;
  ntpEnabled: boolean;
  ntpServers: NtpServerEntry[];
  versioningEnabled: boolean;
  commitRevisions: number;
  rebootOnPanic: boolean;
  autoResizeRoot: boolean;
}

export interface SystemSettingsUpdateInput {
  hostname: string;
  domainName: string;
  timeZone: string;
  ntpEnabled: boolean;
  ntpServers: Array<{ server: string; pool: boolean }>;
  versioningEnabled: boolean;
  commitRevisions: number;
  rebootOnPanic: boolean;
  autoResizeRoot: boolean;
}

export interface LogEntry {
  id: string;
  timestampMs: number;
  component: string;
  message: string;
  priority?: string;
  syslogIdentifier?: string;
  pid?: string;
  syslogPid?: string;
  comm?: string;
  hostname?: string;
  systemdUnit?: string;
  systemdSlice?: string;
  systemdCgroup?: string;
  systemdInvocationId?: string;
  cmdline?: string;
  exe?: string;
  uid?: string;
  gid?: string;
  capEffective?: string;
  transport?: string;
  syslogFacility?: string;
  syslogTimestamp?: string;
  realtimeTimestamp?: string;
  sourceRealtimeTimestamp?: string;
  monotonicTimestamp?: string;
  bootId?: string;
  machineId?: string;
  cursor?: string;
}

export type BgpPeerState =
  | 'Established'
  | 'Active'
  | 'Connect'
  | 'Idle'
  | 'OpenSent'
  | 'OpenConfirm'
  | 'Down'
  | 'Disabled';

export interface BgpNeighborItem {
  address: string;
  remoteAs: number;
  msgRcvd: number;
  msgSent: number;
  inQ: number;
  outQ: number;
  uptime: string;
  uptimeMsec: number;
  state: BgpPeerState;
  rawState: string;
  pfxRcd: number;
  pfxSnt: number;
  description: string;
  adminDisabled: boolean;
  updateSource?: string;
  ebgpMultihop?: number;
  ipv4Unicast: boolean;
  ipv6Unicast: boolean;
  configured: boolean;
}

export interface BgpRouteItem {
  id: string;
  family: 'ipv4' | 'ipv6';
  statusCode: string;
  statusFlags: string[];
  network: string;
  nextHop: string;
  learned: string;
  metric: number;
  locPrf: number;
  weight: number;
  path: string;
  origin: string;
  roa: string;
  lastUpdateEpoch?: number;
}

export type BgpRouteFamily = 'ipv4' | 'ipv6';
export type BgpRouteFilterMode = 'prefix' | 'regex';

export interface BgpRoutesQueryParams {
  family: BgpRouteFamily;
  filterMode?: BgpRouteFilterMode;
  filterValue?: string;
}

export interface BgpRoutesData {
  family: BgpRouteFamily;
  routes: BgpRouteItem[];
  lastUpdateEpoch?: number;
}

export interface BgpOverviewData {
  configured: boolean;
  routerId: string;
  configRouterId: string;
  localAs: number;
  vrfId: number;
  ribCount: number;
  ipv4RibCount: number;
  ipv6RibCount: number;
  ribMemoryBytes: number;
  peerCount: number;
  peerMemoryBytes: number;
  ipv4Networks: string[];
  ipv6Networks: string[];
  neighbors: BgpNeighborItem[];
}

export interface BgpSettingsInput {
  localAs: number;
  routerId: string;
  ipv4Networks: string[];
  ipv6Networks: string[];
}

export interface BgpNeighborInput {
  address: string;
  remoteAs: number;
  description: string;
  updateSource: string;
  ebgpMultihop?: number;
  password: string;
  ipv4Unicast: boolean;
  ipv6Unicast: boolean;
  shutdown: boolean;
}

export type OpenVpnStatus = 'on' | 'off';

export interface OpenVpnConnectedClient {
  id: string;
  name: string;
  remoteHost: string;
  localHost: string;
  txBytes: number;
  txBytesLabel: string;
  rxBytes: number;
  rxBytesLabel: string;
  connectedSince: string;
}

export interface OpenVpnServerItem {
  vtun: string;
  users: number;
  activeUsers: number;
  description: string;
  status: OpenVpnStatus;
  clients: OpenVpnConnectedClient[];
}

export interface OpenVpnClientItem {
  vtun: string;
  server: string;
  description: string;
  status: OpenVpnStatus;
}

export interface OpenVpnSiteToSiteItem {
  vtun: string;
  remote: string;
  description: string;
  status: OpenVpnStatus;
}

export interface OpenVpnOverviewData {
  servers: OpenVpnServerItem[];
  clients: OpenVpnClientItem[];
  siteToSite: OpenVpnSiteToSiteItem[];
}

export type IpsecTunnelState = 'up' | 'down';

export interface IpsecTunnelItem {
  id: string;
  connection: string;
  ikeName: string;
  state: IpsecTunnelState;
  uptimeSeconds: number | null;
  uptimeLabel: string;
  bytesIn: number | null;
  bytesOut: number | null;
  bytesLabel: string;
  packetsIn: number | null;
  packetsOut: number | null;
  packetsLabel: string;
  remoteAddress: string;
  remoteId: string;
  proposal: string;
  localTs: string[];
  remoteTs: string[];
}

export interface IpsecOverviewData {
  configured: boolean;
  upCount: number;
  downCount: number;
  totalCount: number;
  tunnels: IpsecTunnelItem[];
}

export type L2tpProtocol = 'l2tp' | 'pptp';
export type L2tpSessionState = 'active' | 'starting' | 'finishing';

export interface L2tpSessionItem {
  id: string;
  ifname: string;
  username: string;
  ip: string;
  ip6: string;
  rateLimit: string;
  type: L2tpProtocol;
  comp: string;
  state: L2tpSessionState;
  rxBytes: number;
  rxBytesLabel: string;
  txBytes: number;
  txBytesLabel: string;
  uptimeSeconds: number;
  uptimeLabel: string;
  callingSid: string;
  calledSid: string;
  sid: string;
}

export interface L2tpLocalUserItem {
  protocol: L2tpProtocol;
  username: string;
  staticIp: string;
  rateLimitDownload?: number;
  rateLimitUpload?: number;
  disabled: boolean;
}

export interface L2tpIpPoolItem {
  protocol: L2tpProtocol;
  name: string;
  ranges: string[];
  nextPool: string;
  isDefault: boolean;
  capacity: number;
}

export interface L2tpServerConfig {
  configured: boolean;
  outsideAddress: string;
  gatewayAddress: string;
  defaultPool: string;
  nameServers: string[];
  authMode: string;
  hasIpsecPsk: boolean;
  mtu?: number;
  maxSessions?: number;
}

export interface L2tpOverviewData {
  configured: boolean;
  l2tpConfigured: boolean;
  pptpConfigured: boolean;
  activeCount: number;
  startingCount: number;
  finishingCount: number;
  uptime: string;
  cpuLoadPercent: number;
  l2tpConfig: L2tpServerConfig;
  pptpConfig: L2tpServerConfig;
  pools: L2tpIpPoolItem[];
  sessions: L2tpSessionItem[];
  localUsers: L2tpLocalUserItem[];
}

export interface L2tpSettingsInput {
  protocol: L2tpProtocol;
  outsideAddress: string;
  gatewayAddress: string;
  defaultPool?: string;
  /** Used when bootstrapping a new server or when no pools exist yet */
  initialPoolName?: string;
  initialPoolRange?: string;
  /** Required by VyOS when bootstrapping authentication mode local on a new server */
  initialUsername?: string;
  initialPassword?: string;
  nameServers: string[];
  ipsecPsk?: string;
  mtu?: number;
  maxSessions?: number;
}

export interface L2tpIpPoolInput {
  protocol: L2tpProtocol;
  name: string;
  ranges: string[];
  nextPool: string;
  setAsDefault: boolean;
}

export interface L2tpLocalUserInput {
  protocol: L2tpProtocol;
  username: string;
  password: string;
  staticIp: string;
  rateLimitDownload?: number;
  rateLimitUpload?: number;
  disabled: boolean;
}
