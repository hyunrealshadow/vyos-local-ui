/* eslint-disable */
import * as types from './graphql';



/**
 * Map of all GraphQL operations in the project.
 *
 * This map has several performance disadvantages:
 * 1. It is not tree-shakeable, so it will include all operations in the project.
 * 2. It is not minifiable, so the string of a GraphQL query will be multiple times inside the bundle.
 * 3. It does not support dead code elimination, so it will add unused operations.
 *
 * Therefore it is highly recommended to use the babel or swc plugin for production.
 * Learn more about it here: https://the-guild.dev/graphql/codegen/plugins/presets/preset-client#reducing-bundle-size
 */
type Documents = {
    "mutation AuthToken($username: String!, $password: String!) {\n  AuthToken(data: {username: $username, password: $password}) {\n    success\n    errors\n    data {\n      result\n    }\n  }\n}": typeof types.AuthTokenDocument,
    "query DashboardOverview {\n  SystemStatus {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  ShowSummaryCpu {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  ShowCpu {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  cpuDetail: Show(data: {path: [\"hardware\", \"cpu\", \"detail\"]}) {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  ShowStorage {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  r4: ShowSummaryRoute(data: {family: inet}) {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  r6: ShowSummaryRoute(data: {family: inet6}) {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  ShowSummaryBgp {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  ShowConnectionsSummaryIpsec {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  ShowServerPoolStatisticsDhcp(data: {family: inet}) {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  dhcpCfg: ShowConfig(data: {path: [\"service\", \"dhcp-server\"]}) {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  l2tpStats: ShowStatisticsAccelppp(data: {protocol: \"l2tp\"}) {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  pptpStats: ShowStatisticsAccelppp(data: {protocol: \"pptp\"}) {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  ovpnServer: ShowOpenvpn(data: {mode: server}) {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  ovpnS2s: ShowOpenvpn(data: {mode: site_to_site}) {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  ovpnClient: ShowOpenvpn(data: {mode: client}) {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  ovpnCfg: ShowConfig(data: {path: [\"interfaces\", \"openvpn\"]}) {\n    success\n    errors\n    data {\n      result\n    }\n  }\n}": typeof types.DashboardOverviewDocument,
    "query RoutesList($family: FamilyRoute!, $vrf: String) {\n  ShowRoute(data: {family: $family, vrf: $vrf}) {\n    success\n    errors\n    data {\n      result\n    }\n  }\n}\n\nquery VrfConfig {\n  ShowConfig(data: {path: [\"vrf\"]}) {\n    success\n    errors\n    data {\n      result\n    }\n  }\n}": typeof types.RoutesListDocument,
};
const documents: Documents = {
    "mutation AuthToken($username: String!, $password: String!) {\n  AuthToken(data: {username: $username, password: $password}) {\n    success\n    errors\n    data {\n      result\n    }\n  }\n}": types.AuthTokenDocument,
    "query DashboardOverview {\n  SystemStatus {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  ShowSummaryCpu {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  ShowCpu {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  cpuDetail: Show(data: {path: [\"hardware\", \"cpu\", \"detail\"]}) {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  ShowStorage {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  r4: ShowSummaryRoute(data: {family: inet}) {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  r6: ShowSummaryRoute(data: {family: inet6}) {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  ShowSummaryBgp {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  ShowConnectionsSummaryIpsec {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  ShowServerPoolStatisticsDhcp(data: {family: inet}) {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  dhcpCfg: ShowConfig(data: {path: [\"service\", \"dhcp-server\"]}) {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  l2tpStats: ShowStatisticsAccelppp(data: {protocol: \"l2tp\"}) {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  pptpStats: ShowStatisticsAccelppp(data: {protocol: \"pptp\"}) {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  ovpnServer: ShowOpenvpn(data: {mode: server}) {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  ovpnS2s: ShowOpenvpn(data: {mode: site_to_site}) {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  ovpnClient: ShowOpenvpn(data: {mode: client}) {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  ovpnCfg: ShowConfig(data: {path: [\"interfaces\", \"openvpn\"]}) {\n    success\n    errors\n    data {\n      result\n    }\n  }\n}": types.DashboardOverviewDocument,
    "query RoutesList($family: FamilyRoute!, $vrf: String) {\n  ShowRoute(data: {family: $family, vrf: $vrf}) {\n    success\n    errors\n    data {\n      result\n    }\n  }\n}\n\nquery VrfConfig {\n  ShowConfig(data: {path: [\"vrf\"]}) {\n    success\n    errors\n    data {\n      result\n    }\n  }\n}": types.RoutesListDocument,
};

/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "mutation AuthToken($username: String!, $password: String!) {\n  AuthToken(data: {username: $username, password: $password}) {\n    success\n    errors\n    data {\n      result\n    }\n  }\n}"): typeof import('./graphql').AuthTokenDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "query DashboardOverview {\n  SystemStatus {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  ShowSummaryCpu {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  ShowCpu {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  cpuDetail: Show(data: {path: [\"hardware\", \"cpu\", \"detail\"]}) {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  ShowStorage {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  r4: ShowSummaryRoute(data: {family: inet}) {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  r6: ShowSummaryRoute(data: {family: inet6}) {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  ShowSummaryBgp {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  ShowConnectionsSummaryIpsec {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  ShowServerPoolStatisticsDhcp(data: {family: inet}) {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  dhcpCfg: ShowConfig(data: {path: [\"service\", \"dhcp-server\"]}) {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  l2tpStats: ShowStatisticsAccelppp(data: {protocol: \"l2tp\"}) {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  pptpStats: ShowStatisticsAccelppp(data: {protocol: \"pptp\"}) {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  ovpnServer: ShowOpenvpn(data: {mode: server}) {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  ovpnS2s: ShowOpenvpn(data: {mode: site_to_site}) {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  ovpnClient: ShowOpenvpn(data: {mode: client}) {\n    success\n    errors\n    data {\n      result\n    }\n  }\n  ovpnCfg: ShowConfig(data: {path: [\"interfaces\", \"openvpn\"]}) {\n    success\n    errors\n    data {\n      result\n    }\n  }\n}"): typeof import('./graphql').DashboardOverviewDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "query RoutesList($family: FamilyRoute!, $vrf: String) {\n  ShowRoute(data: {family: $family, vrf: $vrf}) {\n    success\n    errors\n    data {\n      result\n    }\n  }\n}\n\nquery VrfConfig {\n  ShowConfig(data: {path: [\"vrf\"]}) {\n    success\n    errors\n    data {\n      result\n    }\n  }\n}"): typeof import('./graphql').RoutesListDocument;


export function graphql(source: string) {
  return (documents as any)[source] ?? {};
}
