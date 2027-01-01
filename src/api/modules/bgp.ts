import { queryOptions } from '@tanstack/react-query';
import {
  BgpRoutesDocument,
  BgpSummaryAndNeighborsDocument,
  ResetBgpDocument,
  type BgpRoutesQueryVariables,
} from '@/graphql/generated/graphql';
import { assertNotAuthExpired } from '@/api/errors';
import { vyosHttp, type VyosConfigCommand } from '@/api/http';
import {
  mapBgpOverview,
  mapBgpRoutes,
  type BgpOverviewGraphqlPayload,
  type BgpRoutesGraphqlPayload,
} from '@/api/mappers/bgp';
import type {
  BgpNeighborInput,
  BgpNeighborItem,
  BgpOverviewData,
  BgpRouteItem,
  BgpRoutesData,
  BgpRoutesQueryParams,
  BgpSettingsInput,
} from '@/api/types';

export const BGP_LARGE_TABLE_THRESHOLD = 5000;

const MOCK_BGP_OVERVIEW: BgpOverviewData = {
  configured: true,
  routerId: '203.0.113.79',
  configRouterId: '203.0.113.79',
  localAs: 64517,
  vrfId: 0,
  ribCount: 6,
  ipv4RibCount: 6,
  ipv6RibCount: 0,
  ribMemoryBytes: 1152,
  peerCount: 3,
  peerMemoryBytes: 92088,
  ipv4Networks: ['203.0.113.0/24'],
  ipv6Networks: [],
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
      adminDisabled: false,
      ipv4Unicast: true,
      ipv6Unicast: false,
      configured: true,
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
      adminDisabled: false,
      ipv4Unicast: true,
      ipv6Unicast: false,
      configured: true,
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
      adminDisabled: false,
      ipv4Unicast: true,
      ipv6Unicast: false,
      configured: true,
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
    payload.bgpCfg?.errors,
  );

  return mapBgpOverview(payload as unknown as BgpOverviewGraphqlPayload);
}

export function buildSaveBgpSettingsCommands(
  input: BgpSettingsInput,
  prev?: {
    routerId?: string;
    ipv4Networks?: string[];
    ipv6Networks?: string[];
  },
): VyosConfigCommand[] {
  const cmds: VyosConfigCommand[] = [
    { op: 'set', path: ['protocols', 'bgp', 'system-as', String(input.localAs)] },
  ];

  const rid = input.routerId.trim();
  if (rid) {
    cmds.push({ op: 'set', path: ['protocols', 'bgp', 'parameters', 'router-id', rid] });
  } else if (prev?.routerId) {
    cmds.push({ op: 'delete', path: ['protocols', 'bgp', 'parameters', 'router-id'] });
  }

  const prevV4 = new Set(prev?.ipv4Networks ?? []);
  const nextV4 = new Set(input.ipv4Networks.map((s) => s.trim()).filter(Boolean));
  for (const net of prevV4) {
    if (!nextV4.has(net)) {
      cmds.push({
        op: 'delete',
        path: ['protocols', 'bgp', 'address-family', 'ipv4-unicast', 'network', net],
      });
    }
  }
  for (const net of nextV4) {
    if (!prevV4.has(net)) {
      cmds.push({
        op: 'set',
        path: ['protocols', 'bgp', 'address-family', 'ipv4-unicast', 'network', net],
      });
    }
  }

  const prevV6 = new Set(prev?.ipv6Networks ?? []);
  const nextV6 = new Set(input.ipv6Networks.map((s) => s.trim()).filter(Boolean));
  for (const net of prevV6) {
    if (!nextV6.has(net)) {
      cmds.push({
        op: 'delete',
        path: ['protocols', 'bgp', 'address-family', 'ipv6-unicast', 'network', net],
      });
    }
  }
  for (const net of nextV6) {
    if (!prevV6.has(net)) {
      cmds.push({
        op: 'set',
        path: ['protocols', 'bgp', 'address-family', 'ipv6-unicast', 'network', net],
      });
    }
  }

  return cmds;
}

export function buildSaveBgpNeighborCommands(
  input: BgpNeighborInput,
  prev?: BgpNeighborItem,
): VyosConfigCommand[] {
  const addr = input.address.trim();
  const base = ['protocols', 'bgp', 'neighbor', addr];
  const cmds: VyosConfigCommand[] = [
    { op: 'set', path: [...base, 'remote-as', String(input.remoteAs)] },
  ];

  const desc = input.description.trim();
  if (desc) {
    cmds.push({ op: 'set', path: [...base, 'description', desc] });
  } else if (prev?.description) {
    cmds.push({ op: 'delete', path: [...base, 'description'] });
  }

  const updateSource = input.updateSource.trim();
  if (updateSource) {
    cmds.push({ op: 'set', path: [...base, 'update-source', updateSource] });
  } else if (prev?.updateSource) {
    cmds.push({ op: 'delete', path: [...base, 'update-source'] });
  }

  if (input.ebgpMultihop && input.ebgpMultihop > 0) {
    cmds.push({
      op: 'set',
      path: [...base, 'ebgp-multihop', String(input.ebgpMultihop)],
    });
  } else if (prev?.ebgpMultihop) {
    cmds.push({ op: 'delete', path: [...base, 'ebgp-multihop'] });
  }

  if (input.password.trim()) {
    cmds.push({ op: 'set', path: [...base, 'password', input.password.trim()] });
  }

  if (input.ipv4Unicast) {
    cmds.push({ op: 'set', path: [...base, 'address-family', 'ipv4-unicast'] });
  } else if (prev?.ipv4Unicast) {
    cmds.push({ op: 'delete', path: [...base, 'address-family', 'ipv4-unicast'] });
  }

  if (input.ipv6Unicast) {
    cmds.push({ op: 'set', path: [...base, 'address-family', 'ipv6-unicast'] });
  } else if (prev?.ipv6Unicast) {
    cmds.push({ op: 'delete', path: [...base, 'address-family', 'ipv6-unicast'] });
  }

  if (input.shutdown) {
    cmds.push({ op: 'set', path: [...base, 'shutdown'] });
  } else if (prev?.adminDisabled) {
    cmds.push({ op: 'delete', path: [...base, 'shutdown'] });
  }

  return cmds;
}

export function buildToggleBgpNeighborCommands(
  address: string,
  shutdown: boolean,
): VyosConfigCommand[] {
  return [
    {
      op: shutdown ? 'set' : 'delete',
      path: ['protocols', 'bgp', 'neighbor', address.trim(), 'shutdown'],
    },
  ];
}

export function buildDeleteBgpNeighborCommands(
  address: string,
): VyosConfigCommand[] {
  return [{ op: 'delete', path: ['protocols', 'bgp', 'neighbor', address.trim()] }];
}

export async function saveBgpSettings(
  input: BgpSettingsInput,
  prev?: {
    routerId?: string;
    ipv4Networks?: string[];
    ipv6Networks?: string[];
  },
): Promise<void> {
  await vyosHttp.configureCommands(buildSaveBgpSettingsCommands(input, prev));
}

export async function saveBgpNeighbor(
  input: BgpNeighborInput,
  prev?: BgpNeighborItem,
): Promise<void> {
  await vyosHttp.configureCommands(buildSaveBgpNeighborCommands(input, prev));
}

export async function setBgpNeighborShutdown(
  address: string,
  shutdown: boolean,
): Promise<void> {
  await vyosHttp.configureCommands(
    buildToggleBgpNeighborCommands(address, shutdown),
  );
}

export async function deleteBgpNeighbor(address: string): Promise<void> {
  await vyosHttp.configureCommands(buildDeleteBgpNeighborCommands(address));
}

export async function resetBgpSession(
  address?: string,
  soft = true,
): Promise<void> {
  if (vyosHttp.isMock) return;
  const command = address
    ? soft
      ? `reset bgp ${address.trim()} soft`
      : `reset bgp ${address.trim()}`
    : soft
      ? 'reset bgp all soft'
      : 'reset bgp all';
  const res = await vyosHttp.execute(ResetBgpDocument, { command });
  assertNotAuthExpired(res.ResetBgp?.errors);
  if (res.ResetBgp && !res.ResetBgp.success) {
    const msg = (res.ResetBgp.errors ?? []).filter(Boolean).join('; ');
    throw new Error(msg || 'Failed to reset BGP session');
  }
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
