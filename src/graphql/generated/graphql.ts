/* eslint-disable */
import type { DocumentTypeDecoration } from '@graphql-typed-document-node/core';
/** Internal type. DO NOT USE DIRECTLY. */
type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
/** Internal type. DO NOT USE DIRECTLY. */
export type Incremental<T> = T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
export type FamilyBgp =
  | 'inet'
  | 'inet6'
  | 'l2vpn';

export type FamilyRoute =
  | 'inet'
  | 'inet6';

export type AlertsOverviewQueryVariables = Exact<{
  logCount?: number | null | undefined;
}>;


export type AlertsOverviewQuery = { ShowLog: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null, ShowInterfaces: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null, ifCfg: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null, ShowSummaryBgp: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null, ShowConnectionsSummaryIpsec: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null };

export type AuthTokenMutationVariables = Exact<{
  username: string;
  password: string;
}>;


export type AuthTokenMutation = { AuthToken: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null };

export type BgpSummaryAndNeighborsQueryVariables = Exact<{ [key: string]: never; }>;


export type BgpSummaryAndNeighborsQuery = { ShowSummaryBgp: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null, ShowNeighborsBgp: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null, bgpCfg: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null };

export type ResetBgpMutationVariables = Exact<{
  command: string;
}>;


export type ResetBgpMutation = { ResetBgp: { success: boolean, errors: Array<string | null> | null } | null };

export type BgpRoutesQueryVariables = Exact<{
  family: FamilyBgp;
  prefix?: string | null | undefined;
  longerPrefixes?: boolean | null | undefined;
  regex?: string | null | undefined;
}>;


export type BgpRoutesQuery = { ShowBgp: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null };

export type DashboardOverviewQueryVariables = Exact<{ [key: string]: never; }>;


export type DashboardOverviewQuery = { SystemStatus: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null, ShowSummaryCpu: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null, ShowCpu: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null, cpuDetail: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null, ShowStorage: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null, r4: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null, r6: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null, ShowSummaryBgp: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null, ShowConnectionsSummaryIpsec: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null, ShowServerPoolStatisticsDhcp: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null, dhcpCfg: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null, l2tpStats: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null, pptpStats: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null, ovpnServer: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null, ovpnS2s: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null, ovpnClient: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null, ovpnCfg: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null };

export type InterfacesOverviewQueryVariables = Exact<{ [key: string]: never; }>;


export type InterfacesOverviewQuery = { ShowInterfaces: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null, ifCfg: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null, vrfCfg: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null };

export type IpsecOverviewQueryVariables = Exact<{ [key: string]: never; }>;


export type IpsecOverviewQuery = { ShowConnectionsIpsec: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null, ShowConnectionsSummaryIpsec: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null, ShowSaIpsec: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null };

export type L2tpOverviewQueryVariables = Exact<{ [key: string]: never; }>;


export type L2tpOverviewQuery = { l2tpStats: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null, l2tpSessions: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null, pptpStats: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null, pptpSessions: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null, l2tpCfg: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null, pptpCfg: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null };

export type ResetL2tpConnectionMutationVariables = Exact<{
  protocol: string;
  username?: string | null | undefined;
  interface?: string | null | undefined;
}>;


export type ResetL2tpConnectionMutation = { ResetConnResetVpn: { success: boolean, errors: Array<string | null> | null } | null };

export type SystemLogsQueryVariables = Exact<{
  count?: number | null | undefined;
  reverse?: boolean | null | undefined;
}>;


export type SystemLogsQuery = { ShowLog: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null };

export type OpenVpnOverviewQueryVariables = Exact<{ [key: string]: never; }>;


export type OpenVpnOverviewQuery = { ovpnServer: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null, ovpnClient: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null, ovpnS2s: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null, ovpnCfg: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null, ovpnIfaces: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null };

export type RoutesListQueryVariables = Exact<{
  family: FamilyRoute;
  table?: number | null | undefined;
  vrf?: string | null | undefined;
  net?: string | null | undefined;
}>;


export type RoutesListQuery = { ShowRoute: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null };

export type RoutingTablesConfigQueryVariables = Exact<{ [key: string]: never; }>;


export type RoutingTablesConfigQuery = { ShowConfig: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null };

export type InterfacesConfigQueryVariables = Exact<{ [key: string]: never; }>;


export type InterfacesConfigQuery = { ShowConfig: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null };

export type VrfConfigQueryVariables = Exact<{ [key: string]: never; }>;


export type VrfConfigQuery = { ShowConfig: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null };

export type ConfigureCommandsMutationVariables = Exact<{
  commands: Array<unknown> | unknown;
  save?: boolean | null | undefined;
}>;


export type ConfigureCommandsMutation = { Configure: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null };

export type SystemSettingsQueryVariables = Exact<{ [key: string]: never; }>;


export type SystemSettingsQuery = { sysCfg: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null, ntpCfg: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null, dateShow: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null, ntpSources: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null };

export type VrfOverviewQueryVariables = Exact<{ [key: string]: never; }>;


export type VrfOverviewQuery = { ShowVrf: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null, vrfCfg: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null, ShowSummaryInterfaces: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null, ifCfg: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null, staticCfg: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null };

export type InterfaceDetailQueryVariables = Exact<{
  name: string;
}>;


export type InterfaceDetailQuery = { ShowInterfaces: { success: boolean, errors: Array<string | null> | null, data: { result: unknown } | null } | null };

export class TypedDocumentString<TResult, TVariables>
  extends String
  implements DocumentTypeDecoration<TResult, TVariables>
{
  __apiType?: NonNullable<DocumentTypeDecoration<TResult, TVariables>['__apiType']>;
  private value: string;
  public __meta__?: Record<string, any> | undefined;

  constructor(value: string, __meta__?: Record<string, any> | undefined) {
    super(value);
    this.value = value;
    this.__meta__ = __meta__;
  }

  override toString(): string & DocumentTypeDecoration<TResult, TVariables> {
    return this.value;
  }
}

export const AlertsOverviewDocument = new TypedDocumentString(`
    query AlertsOverview($logCount: Int = 150) {
  ShowLog(data: { count: $logCount, reverse: true }) {
    success
    errors
    data {
      result
    }
  }
  ShowInterfaces(
    data: { intf_name: null, intf_type: null, vif: null, vrrp: null }
  ) {
    success
    errors
    data {
      result
    }
  }
  ifCfg: ShowConfig(data: { path: ["interfaces"] }) {
    success
    errors
    data {
      result
    }
  }
  ShowSummaryBgp {
    success
    errors
    data {
      result
    }
  }
  ShowConnectionsSummaryIpsec {
    success
    errors
    data {
      result
    }
  }
}
    `) as unknown as TypedDocumentString<AlertsOverviewQuery, AlertsOverviewQueryVariables>;
export const AuthTokenDocument = new TypedDocumentString(`
    mutation AuthToken($username: String!, $password: String!) {
  AuthToken(data: { username: $username, password: $password }) {
    success
    errors
    data {
      result
    }
  }
}
    `) as unknown as TypedDocumentString<AuthTokenMutation, AuthTokenMutationVariables>;
export const BgpSummaryAndNeighborsDocument = new TypedDocumentString(`
    query BgpSummaryAndNeighbors {
  ShowSummaryBgp {
    success
    errors
    data {
      result
    }
  }
  ShowNeighborsBgp {
    success
    errors
    data {
      result
    }
  }
  bgpCfg: ShowConfig(data: { path: ["protocols", "bgp"] }) {
    success
    errors
    data {
      result
    }
  }
}
    `) as unknown as TypedDocumentString<BgpSummaryAndNeighborsQuery, BgpSummaryAndNeighborsQueryVariables>;
export const ResetBgpDocument = new TypedDocumentString(`
    mutation ResetBgp($command: String!) {
  ResetBgp(data: { command: $command }) {
    success
    errors
  }
}
    `) as unknown as TypedDocumentString<ResetBgpMutation, ResetBgpMutationVariables>;
export const BgpRoutesDocument = new TypedDocumentString(`
    query BgpRoutes($family: FamilyBgp!, $prefix: String, $longerPrefixes: Boolean, $regex: String) {
  ShowBgp(
    data: {
      family: $family
      family_modifier: unicast
      prefix: $prefix
      longer_prefixes: $longerPrefixes
      regex: $regex
    }
  ) {
    success
    errors
    data {
      result
    }
  }
}
    `) as unknown as TypedDocumentString<BgpRoutesQuery, BgpRoutesQueryVariables>;
export const DashboardOverviewDocument = new TypedDocumentString(`
    query DashboardOverview {
  SystemStatus {
    success
    errors
    data {
      result
    }
  }
  ShowSummaryCpu {
    success
    errors
    data {
      result
    }
  }
  ShowCpu {
    success
    errors
    data {
      result
    }
  }
  cpuDetail: Show(data: { path: ["hardware", "cpu", "detail"] }) {
    success
    errors
    data {
      result
    }
  }
  ShowStorage {
    success
    errors
    data {
      result
    }
  }
  r4: ShowSummaryRoute(data: { family: inet }) {
    success
    errors
    data {
      result
    }
  }
  r6: ShowSummaryRoute(data: { family: inet6 }) {
    success
    errors
    data {
      result
    }
  }
  ShowSummaryBgp {
    success
    errors
    data {
      result
    }
  }
  ShowConnectionsSummaryIpsec {
    success
    errors
    data {
      result
    }
  }
  ShowServerPoolStatisticsDhcp(data: { family: inet }) {
    success
    errors
    data {
      result
    }
  }
  dhcpCfg: ShowConfig(data: { path: ["service", "dhcp-server"] }) {
    success
    errors
    data {
      result
    }
  }
  l2tpStats: ShowStatisticsAccelppp(data: { protocol: "l2tp" }) {
    success
    errors
    data {
      result
    }
  }
  pptpStats: ShowStatisticsAccelppp(data: { protocol: "pptp" }) {
    success
    errors
    data {
      result
    }
  }
  ovpnServer: ShowOpenvpn(data: { mode: server }) {
    success
    errors
    data {
      result
    }
  }
  ovpnS2s: ShowOpenvpn(data: { mode: site_to_site }) {
    success
    errors
    data {
      result
    }
  }
  ovpnClient: ShowOpenvpn(data: { mode: client }) {
    success
    errors
    data {
      result
    }
  }
  ovpnCfg: ShowConfig(data: { path: ["interfaces", "openvpn"] }) {
    success
    errors
    data {
      result
    }
  }
}
    `) as unknown as TypedDocumentString<DashboardOverviewQuery, DashboardOverviewQueryVariables>;
export const InterfacesOverviewDocument = new TypedDocumentString(`
    query InterfacesOverview {
  ShowInterfaces(
    data: { intf_name: null, intf_type: null, vif: null, vrrp: null }
  ) {
    success
    errors
    data {
      result
    }
  }
  ifCfg: ShowConfig(data: { path: ["interfaces"] }) {
    success
    errors
    data {
      result
    }
  }
  vrfCfg: ShowConfig(data: { path: ["vrf"] }) {
    success
    errors
    data {
      result
    }
  }
}
    `) as unknown as TypedDocumentString<InterfacesOverviewQuery, InterfacesOverviewQueryVariables>;
export const IpsecOverviewDocument = new TypedDocumentString(`
    query IpsecOverview {
  ShowConnectionsIpsec {
    success
    errors
    data {
      result
    }
  }
  ShowConnectionsSummaryIpsec {
    success
    errors
    data {
      result
    }
  }
  ShowSaIpsec {
    success
    errors
    data {
      result
    }
  }
}
    `) as unknown as TypedDocumentString<IpsecOverviewQuery, IpsecOverviewQueryVariables>;
export const L2tpOverviewDocument = new TypedDocumentString(`
    query L2tpOverview {
  l2tpStats: ShowStatisticsAccelppp(data: { protocol: "l2tp" }) {
    success
    errors
    data {
      result
    }
  }
  l2tpSessions: ShowSessionsAccelppp(data: { protocol: "l2tp" }) {
    success
    errors
    data {
      result
    }
  }
  pptpStats: ShowStatisticsAccelppp(data: { protocol: "pptp" }) {
    success
    errors
    data {
      result
    }
  }
  pptpSessions: ShowSessionsAccelppp(data: { protocol: "pptp" }) {
    success
    errors
    data {
      result
    }
  }
  l2tpCfg: ShowConfig(data: { path: ["vpn", "l2tp", "remote-access"] }) {
    success
    errors
    data {
      result
    }
  }
  pptpCfg: ShowConfig(data: { path: ["vpn", "pptp", "remote-access"] }) {
    success
    errors
    data {
      result
    }
  }
}
    `) as unknown as TypedDocumentString<L2tpOverviewQuery, L2tpOverviewQueryVariables>;
export const ResetL2tpConnectionDocument = new TypedDocumentString(`
    mutation ResetL2tpConnection($protocol: String!, $username: String, $interface: String) {
  ResetConnResetVpn(
    data: { protocol: $protocol, username: $username, interface: $interface }
  ) {
    success
    errors
  }
}
    `) as unknown as TypedDocumentString<ResetL2tpConnectionMutation, ResetL2tpConnectionMutationVariables>;
export const SystemLogsDocument = new TypedDocumentString(`
    query SystemLogs($count: Int = 500, $reverse: Boolean = true) {
  ShowLog(data: { count: $count, reverse: $reverse }) {
    success
    errors
    data {
      result
    }
  }
}
    `) as unknown as TypedDocumentString<SystemLogsQuery, SystemLogsQueryVariables>;
export const OpenVpnOverviewDocument = new TypedDocumentString(`
    query OpenVpnOverview {
  ovpnServer: ShowOpenvpn(data: { mode: server }) {
    success
    errors
    data {
      result
    }
  }
  ovpnClient: ShowOpenvpn(data: { mode: client }) {
    success
    errors
    data {
      result
    }
  }
  ovpnS2s: ShowOpenvpn(data: { mode: site_to_site }) {
    success
    errors
    data {
      result
    }
  }
  ovpnCfg: ShowConfig(data: { path: ["interfaces", "openvpn"] }) {
    success
    errors
    data {
      result
    }
  }
  ovpnIfaces: ShowInterfaces {
    success
    errors
    data {
      result
    }
  }
}
    `) as unknown as TypedDocumentString<OpenVpnOverviewQuery, OpenVpnOverviewQueryVariables>;
export const RoutesListDocument = new TypedDocumentString(`
    query RoutesList($family: FamilyRoute!, $table: Int, $vrf: String, $net: String) {
  ShowRoute(data: { family: $family, table: $table, vrf: $vrf, net: $net }) {
    success
    errors
    data {
      result
    }
  }
}
    `) as unknown as TypedDocumentString<RoutesListQuery, RoutesListQueryVariables>;
export const RoutingTablesConfigDocument = new TypedDocumentString(`
    query RoutingTablesConfig {
  ShowConfig(data: { path: ["protocols", "static"] }) {
    success
    errors
    data {
      result
    }
  }
}
    `) as unknown as TypedDocumentString<RoutingTablesConfigQuery, RoutingTablesConfigQueryVariables>;
export const InterfacesConfigDocument = new TypedDocumentString(`
    query InterfacesConfig {
  ShowConfig(data: { path: ["interfaces"] }) {
    success
    errors
    data {
      result
    }
  }
}
    `) as unknown as TypedDocumentString<InterfacesConfigQuery, InterfacesConfigQueryVariables>;
export const VrfConfigDocument = new TypedDocumentString(`
    query VrfConfig {
  ShowConfig(data: { path: ["vrf"] }) {
    success
    errors
    data {
      result
    }
  }
}
    `) as unknown as TypedDocumentString<VrfConfigQuery, VrfConfigQueryVariables>;
export const ConfigureCommandsDocument = new TypedDocumentString(`
    mutation ConfigureCommands($commands: [Generic]!, $save: Boolean) {
  Configure(data: { commands: $commands, save: $save }) {
    success
    errors
    data {
      result
    }
  }
}
    `) as unknown as TypedDocumentString<ConfigureCommandsMutation, ConfigureCommandsMutationVariables>;
export const SystemSettingsDocument = new TypedDocumentString(`
    query SystemSettings {
  sysCfg: ShowConfig(data: { path: ["system"] }) {
    success
    errors
    data {
      result
    }
  }
  ntpCfg: ShowConfig(data: { path: ["service", "ntp"] }) {
    success
    errors
    data {
      result
    }
  }
  dateShow: Show(data: { path: ["date"] }) {
    success
    errors
    data {
      result
    }
  }
  ntpSources: Show(data: { path: ["ntp", "sources"] }) {
    success
    errors
    data {
      result
    }
  }
}
    `) as unknown as TypedDocumentString<SystemSettingsQuery, SystemSettingsQueryVariables>;
export const VrfOverviewDocument = new TypedDocumentString(`
    query VrfOverview {
  ShowVrf(data: { name: null }) {
    success
    errors
    data {
      result
    }
  }
  vrfCfg: ShowConfig(data: { path: ["vrf"] }) {
    success
    errors
    data {
      result
    }
  }
  ShowSummaryInterfaces(
    data: { intf_name: null, intf_type: null, vif: null, vrrp: null }
  ) {
    success
    errors
    data {
      result
    }
  }
  ifCfg: ShowConfig(data: { path: ["interfaces"] }) {
    success
    errors
    data {
      result
    }
  }
  staticCfg: ShowConfig(data: { path: ["protocols", "static"] }) {
    success
    errors
    data {
      result
    }
  }
}
    `) as unknown as TypedDocumentString<VrfOverviewQuery, VrfOverviewQueryVariables>;
export const InterfaceDetailDocument = new TypedDocumentString(`
    query InterfaceDetail($name: String!) {
  ShowInterfaces(
    data: { intf_name: $name, intf_type: null, vif: null, vrrp: null }
  ) {
    success
    errors
    data {
      result
    }
  }
}
    `) as unknown as TypedDocumentString<InterfaceDetailQuery, InterfaceDetailQueryVariables>;