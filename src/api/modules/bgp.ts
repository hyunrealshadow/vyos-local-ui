import { queryOptions } from '@tanstack/react-query';
import {
  BgpRoutesDocument,
  BgpSummaryAndNeighborsDocument,
  type BgpRoutesQueryVariables,
} from '@/graphql/generated/graphql';
import { assertNotAuthExpired } from '@/api/errors';
import { vyosHttp } from '@/api/http';
import {
  mapBgpOverview,
  mapBgpRoutes,
  type BgpOverviewGraphqlPayload,
  type BgpRoutesGraphqlPayload,
} from '@/api/mappers/bgp';
import type {
  BgpOverviewData,
  BgpRouteItem,
  BgpRoutesData,
  BgpRoutesQueryParams,
} from '@/api/types';

export const BGP_LARGE_TABLE_THRESHOLD = 5000;

const MOCK_BGP_OVERVIEW: BgpOverviewData = {
  configured: true,
  routerId: '203.0.113.79',
  localAs: 64517,
  vrfId: 0,
  ribCount: 6,
  ipv4RibCount: 6,
  ipv6RibCount: 0,
  ribMemoryBytes: 1152,
  peerCount: 3,
  peerMemoryBytes: 92088,
  neighbors: [
    {
      address: '10.91.19.1',
      remoteAs: 64512,
      msgRcvd: 42,
      msgSent: 38,
      inQ: 0,
      outQ: 0,
      uptime: '04:12:08',
      uptimeMsec: 15128000,
      state: 'Established',
      rawState: 'Established',
      pfxRcd: 6,
      pfxSnt: 2,
      description: 'ISP Primary',
    },
    {
      address: '10.91.19.5',
      remoteAs: 64518,
      msgRcvd: 0,
      msgSent: 0,
      inQ: 0,
      outQ: 0,
      uptime: 'Never',
      uptimeMsec: 0,
      state: 'Active',
      rawState: 'Active',
      pfxRcd: 0,
      pfxSnt: 0,
      description: 'ISP Backup',
    },
    {
      address: '10.91.19.10',
      remoteAs: 64517,
      msgRcvd: 0,
      msgSent: 0,
      inQ: 0,
      outQ: 0,
      uptime: 'Never',
      uptimeMsec: 0,
      state: 'Connect',
      rawState: 'Connect',
      pfxRcd: 0,
      pfxSnt: 0,
      description: 'Core Peer',
    },
  ],
};

const MOCK_BGP_ROUTES: BgpRouteItem[] = [
  {
    id: 'ipv4:203.0.113.0/24:10.91.19.1:10.91.19.1:0',
    family: 'ipv4',
    statusCode: 'BEx',
    statusFlags: ['B', 'E', 'x'],
    network: '203.0.113.0/24',
    nextHop: '10.91.19.1',
    learned: '10.91.19.1 (64512)',
    metric: 0,
    locPrf: 140,
    weight: 0,
    path: '64512, 35586',
    origin: 'IGP',
    roa: 'valid',
    lastUpdateEpoch: Math.floor(Date.now() / 1000) - 3600,
  },
];

export async function getBgpOverview(): Promise<BgpOverviewData> {
  if (vyosHttp.isMock) {
    return MOCK_BGP_OVERVIEW;
  }

  const payload = await vyosHttp.execute(BgpSummaryAndNeighborsDocument);
  assertNotAuthExpired(
    payload.ShowSummaryBgp?.errors,
    payload.ShowNeighborsBgp?.errors,
  );

  return mapBgpOverview(payload as unknown as BgpOverviewGraphqlPayload);
}

export async function getBgpRoutes(
  params: BgpRoutesQueryParams,
): Promise<BgpRoutesData> {
  const trimmed = params.filterValue?.trim() ?? '';

  if (vyosHttp.isMock) {
    const filtered = MOCK_BGP_ROUTES.filter((r) => {
      if (r.family !== params.family) return false;
      if (!trimmed) return true;
      if (params.filterMode === 'regex') {
        return r.path.toLowerCase().includes(trimmed.toLowerCase());
      }
      return r.network.toLowerCase().includes(trimmed.toLowerCase());
    });
    return {
      family: params.family,
      routes: filtered,
      lastUpdateEpoch: filtered[0]?.lastUpdateEpoch,
    };
  }

  const variables: BgpRoutesQueryVariables = {
    family: params.family === 'ipv6' ? 'inet6' : 'inet',
  };

  if (trimmed && params.filterMode === 'prefix') {
    variables.prefix = trimmed;
    variables.longerPrefixes = true;
  } else if (trimmed && params.filterMode === 'regex') {
    variables.regex = trimmed;
  }

  const payload = await vyosHttp.execute(BgpRoutesDocument, variables);
  assertNotAuthExpired(payload.ShowBgp?.errors);

  if (payload.ShowBgp && !payload.ShowBgp.success) {
    const msg = (payload.ShowBgp.errors ?? []).filter(Boolean).join('; ');
    throw new Error(msg || 'ShowBgp failed');
  }

  return mapBgpRoutes(
    payload as unknown as BgpRoutesGraphqlPayload,
    params.family,
  );
}

export const bgpOverviewQueryOptions = () =>
  queryOptions({
    queryKey: ['bgpOverview'] as const,
    queryFn: () => getBgpOverview(),
    staleTime: 10_000,
  });

export const bgpRoutesQueryOptions = (
  params: BgpRoutesQueryParams,
  enabled: boolean,
) =>
  queryOptions({
    queryKey: [
      'bgpRoutes',
      params.family,
      params.filterMode ?? '',
      params.filterValue?.trim() ?? '',
    ] as const,
    queryFn: () => getBgpRoutes(params),
    enabled,
    staleTime: 10_000,
  });
