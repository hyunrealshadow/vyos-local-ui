import { queryOptions } from '@tanstack/react-query';
import {
  L2tpOverviewDocument,
  ResetL2tpConnectionDocument,
} from '@/graphql/generated/graphql';
import { assertNotAuthExpired } from '@/api/errors';
import { vyosHttp, type VyosConfigCommand } from '@/api/http';
import {
  mapL2tpOverview,
  type VyosL2tpGraphqlPayload,
} from '@/api/mappers/l2tp';
import type {
  L2tpIpPoolInput,
  L2tpIpPoolItem,
  L2tpLocalUserInput,
  L2tpLocalUserItem,
  L2tpOverviewData,
  L2tpProtocol,
  L2tpServerConfig,
  L2tpSettingsInput,
} from '@/api/types';

const MOCK_L2TP_OVERVIEW: L2tpOverviewData = {
  configured: true,
  l2tpConfigured: true,
  pptpConfigured: true,
  activeCount: 2,
  startingCount: 0,
  finishingCount: 0,
  uptime: '02:15:40',
  cpuLoadPercent: 0,
  l2tpConfig: {
    configured: true,
    outsideAddress: '172.17.0.4',
    gatewayAddress: '10.100.10.1',
    defaultPool: 'l2tp-pool',
    nameServers: ['1.1.1.1', '8.8.8.8'],
    authMode: 'local',
    hasIpsecPsk: false,
  },
  pptpConfig: {
    configured: true,
    outsideAddress: '172.17.0.4',
    gatewayAddress: '10.100.20.1',
    defaultPool: 'pptp-pool',
    nameServers: ['1.1.1.1'],
    authMode: 'local',
    hasIpsecPsk: false,
  },
  pools: [
    {
      protocol: 'l2tp',
      name: 'l2tp-pool',
      ranges: ['10.100.10.10-10.100.10.50'],
      nextPool: '',
      isDefault: true,
      capacity: 41,
    },
    {
      protocol: 'pptp',
      name: 'pptp-pool',
      ranges: ['10.100.20.10-10.100.20.50'],
      nextPool: '',
      isDefault: true,
      capacity: 41,
    },
  ],
  sessions: [
    {
      id: 'l2tp:l2tp0:1',
      ifname: 'l2tp0',
      username: 'a.larson',
      ip: '10.100.10.10',
      ip6: '',
      rateLimit: '10000/10000',
      type: 'l2tp',
      comp: '—',
      state: 'active',
      rxBytes: 1258291,
      rxBytesLabel: '1.2 MiB',
      txBytes: 348160,
      txBytesLabel: '340.0 KiB',
      uptimeSeconds: 4520,
      uptimeLabel: '01:15:20',
      callingSid: '203.0.113.10',
      calledSid: '172.17.0.4',
      sid: '1',
    },
    {
      id: 'pptp:pptp0:2',
      ifname: 'pptp0',
      username: 'p.alice',
      ip: '10.100.20.10',
      ip6: '',
      rateLimit: '—',
      type: 'pptp',
      comp: '—',
      state: 'active',
      rxBytes: 81920,
      rxBytesLabel: '80.0 KiB',
      txBytes: 24576,
      txBytesLabel: '24.0 KiB',
      uptimeSeconds: 1845,
      uptimeLabel: '00:30:45',
      callingSid: '198.51.100.22',
      calledSid: '172.17.0.4',
      sid: '2',
    },
  ],
  localUsers: [
    {
      protocol: 'l2tp',
      username: 'a.larson',
      staticIp: '',
      rateLimitDownload: 10000,
      rateLimitUpload: 10000,
      disabled: false,
    },
    {
      protocol: 'l2tp',
      username: 'b.barrows',
      staticIp: '10.100.10.12',
      disabled: false,
    },
    {
      protocol: 'l2tp',
      username: 'c.disabled',
      staticIp: '',
      disabled: true,
    },
    {
      protocol: 'pptp',
      username: 'p.alice',
      staticIp: '',
      disabled: false,
    },
  ],
};

function remoteAccessBase(protocol: L2tpProtocol): string[] {
  return ['vpn', protocol, 'remote-access'];
}

export async function fetchL2tpOverview(): Promise<L2tpOverviewData> {
  if (vyosHttp.isMock) {
    return MOCK_L2TP_OVERVIEW;
  }

  const payload = await vyosHttp.execute(L2tpOverviewDocument);
  assertNotAuthExpired(
    payload.l2tpStats?.errors,
    payload.l2tpSessions?.errors,
    payload.pptpStats?.errors,
    payload.pptpSessions?.errors,
    payload.l2tpCfg?.errors,
    payload.pptpCfg?.errors,
  );

  return mapL2tpOverview(payload as unknown as VyosL2tpGraphqlPayload);
}

export function l2tpOverviewQueryOptions() {
  return queryOptions({
    queryKey: ['l2tpOverview'] as const,
    queryFn: fetchL2tpOverview,
    staleTime: 10_000,
    refetchInterval: 15_000,
  });
}

export function buildSaveRemoteAccessSettingsCommands(
  input: L2tpSettingsInput,
  prev?: L2tpServerConfig,
): VyosConfigCommand[] {
  const base = remoteAccessBase(input.protocol);
  const cmds: VyosConfigCommand[] = [];

  if (input.outsideAddress.trim()) {
    cmds.push({
      op: 'set',
      path: [...base, 'outside-address', input.outsideAddress.trim()],
    });
  }
  if (input.gatewayAddress.trim()) {
    cmds.push({
      op: 'set',
      path: [...base, 'gateway-address', input.gatewayAddress.trim()],
    });
  }

  const prevDns = new Set(prev?.nameServers ?? []);
  const nextDns = new Set(input.nameServers.map((s) => s.trim()).filter(Boolean));
  for (const ns of prevDns) {
    if (!nextDns.has(ns)) {
      cmds.push({ op: 'delete', path: [...base, 'name-server', ns] });
    }
  }
  for (const ns of nextDns) {
    if (!prevDns.has(ns)) {
      cmds.push({ op: 'set', path: [...base, 'name-server', ns] });
    }
  }

  if (input.mtu && input.mtu > 0) {
    cmds.push({
      op: 'set',
      path: [...base, 'mtu', String(input.mtu)],
    });
  } else if (prev?.mtu) {
    cmds.push({ op: 'delete', path: [...base, 'mtu'] });
  }

  if (input.maxSessions && input.maxSessions > 0) {
    cmds.push({
      op: 'set',
      path: [...base, 'max-concurrent-sessions', String(input.maxSessions)],
    });
  } else if (prev?.maxSessions) {
    cmds.push({ op: 'delete', path: [...base, 'max-concurrent-sessions'] });
  }

  if (input.protocol === 'l2tp' && input.ipsecPsk?.trim()) {
    cmds.push({
      op: 'set',
      path: [...base, 'ipsec-settings', 'authentication', 'mode', 'pre-shared-secret'],
    });
    cmds.push({
      op: 'set',
      path: [
        ...base,
        'ipsec-settings',
        'authentication',
        'pre-shared-secret',
        input.ipsecPsk.trim(),
      ],
    });
  }

  if (!prev?.configured) {
    cmds.push({ op: 'set', path: [...base, 'authentication', 'mode', 'local'] });

    const poolName = input.initialPoolName?.trim() || `${input.protocol}-pool`;
    const poolRange = input.initialPoolRange?.trim();
    if (poolRange) {
      cmds.push({
        op: 'set',
        path: [...base, 'client-ip-pool', poolName, 'range', poolRange],
      });
      cmds.push({ op: 'set', path: [...base, 'default-pool', poolName] });
    }

    const initUser = input.initialUsername?.trim();
    const initPass = input.initialPassword?.trim();
    if (initUser && initPass) {
      cmds.push({
        op: 'set',
        path: [
          ...base,
          'authentication',
          'local-users',
          'username',
          initUser,
          'password',
          initPass,
        ],
      });
    }
  } else if (input.defaultPool && input.defaultPool !== prev.defaultPool) {
    cmds.push({ op: 'set', path: [...base, 'default-pool', input.defaultPool] });
  } else if (input.initialPoolName?.trim() && input.initialPoolRange?.trim()) {
    const poolName = input.initialPoolName.trim();
    cmds.push({
      op: 'set',
      path: [...base, 'client-ip-pool', poolName, 'range', input.initialPoolRange.trim()],
    });
    cmds.push({ op: 'set', path: [...base, 'default-pool', poolName] });
  }

  return cmds;
}

export async function saveRemoteAccessSettings(
  input: L2tpSettingsInput,
  prev?: L2tpServerConfig,
): Promise<void> {
  await vyosHttp.configureCommands(buildSaveRemoteAccessSettingsCommands(input, prev));
}

export async function deleteRemoteAccessServer(protocol: L2tpProtocol): Promise<void> {
  await vyosHttp.configureCommands([
    { op: 'delete', path: remoteAccessBase(protocol) },
  ]);
}

export function buildSaveClientIpPoolCommands(
  input: L2tpIpPoolInput,
  prev?: L2tpIpPoolItem,
): VyosConfigCommand[] {
  const base = remoteAccessBase(input.protocol);
  const name = input.name.trim();
  const poolPath = [...base, 'client-ip-pool', name];
  const cmds: VyosConfigCommand[] = [];

  const prevRanges = new Set(prev?.ranges ?? []);
  const nextRanges = new Set(input.ranges.map((r) => r.trim()).filter(Boolean));
  for (const r of prevRanges) {
    if (!nextRanges.has(r)) {
      cmds.push({ op: 'delete', path: [...poolPath, 'range', r] });
    }
  }
  for (const r of nextRanges) {
    if (!prevRanges.has(r)) {
      cmds.push({ op: 'set', path: [...poolPath, 'range', r] });
    }
  }

  const nextPool = input.nextPool.trim();
  if (nextPool) {
    cmds.push({ op: 'set', path: [...poolPath, 'next-pool', nextPool] });
  } else if (prev?.nextPool) {
    cmds.push({ op: 'delete', path: [...poolPath, 'next-pool'] });
  }

  if (input.setAsDefault) {
    cmds.push({ op: 'set', path: [...base, 'default-pool', name] });
  }

  return cmds;
}

export async function saveClientIpPool(
  input: L2tpIpPoolInput,
  prev?: L2tpIpPoolItem,
): Promise<void> {
  await vyosHttp.configureCommands(buildSaveClientIpPoolCommands(input, prev));
}

export async function setDefaultClientIpPool(
  protocol: L2tpProtocol,
  poolName: string,
): Promise<void> {
  await vyosHttp.configureCommands([
    {
      op: 'set',
      path: [...remoteAccessBase(protocol), 'default-pool', poolName.trim()],
    },
  ]);
}

export async function deleteClientIpPool(
  protocol: L2tpProtocol,
  poolName: string,
  protocolPools: L2tpIpPoolItem[],
): Promise<void> {
  const base = remoteAccessBase(protocol);
  const target = poolName.trim();
  const cmds: VyosConfigCommand[] = [];

  // Clear references from other pools pointing next-pool to the deleted pool
  for (const other of protocolPools) {
    if (other.name !== target && other.nextPool === target) {
      cmds.push({
        op: 'delete',
        path: [...base, 'client-ip-pool', other.name, 'next-pool'],
      });
    }
  }

  const current = protocolPools.find((p) => p.name === target);
  if (current?.isDefault) {
    const remaining = protocolPools.filter((p) => p.name !== target);
    if (remaining.length > 0) {
      cmds.push({
        op: 'set',
        path: [...base, 'default-pool', remaining[0].name],
      });
    } else {
      cmds.push({ op: 'delete', path: [...base, 'default-pool'] });
    }
  }

  cmds.push({ op: 'delete', path: [...base, 'client-ip-pool', target] });
  await vyosHttp.configureCommands(cmds);
}

export function buildSaveL2tpUserCommands(
  input: L2tpLocalUserInput,
  prev?: L2tpLocalUserItem,
): VyosConfigCommand[] {
  const userBase = [
    ...remoteAccessBase(input.protocol),
    'authentication',
    'local-users',
    'username',
    input.username.trim(),
  ];
  const cmds: VyosConfigCommand[] = [];

  if (input.password.trim()) {
    cmds.push({ op: 'set', path: [...userBase, 'password', input.password.trim()] });
  }

  const staticIp = input.staticIp.trim();
  if (staticIp) {
    cmds.push({ op: 'set', path: [...userBase, 'static-ip', staticIp] });
  } else if (prev?.staticIp) {
    cmds.push({ op: 'delete', path: [...userBase, 'static-ip'] });
  }

  if (input.rateLimitDownload && input.rateLimitDownload > 0) {
    cmds.push({
      op: 'set',
      path: [...userBase, 'rate-limit', 'download', String(input.rateLimitDownload)],
    });
  } else if (prev?.rateLimitDownload) {
    cmds.push({ op: 'delete', path: [...userBase, 'rate-limit', 'download'] });
  }

  if (input.rateLimitUpload && input.rateLimitUpload > 0) {
    cmds.push({
      op: 'set',
      path: [...userBase, 'rate-limit', 'upload', String(input.rateLimitUpload)],
    });
  } else if (prev?.rateLimitUpload) {
    cmds.push({ op: 'delete', path: [...userBase, 'rate-limit', 'upload'] });
  }

  if (input.disabled) {
    cmds.push({ op: 'set', path: [...userBase, 'disable'] });
  } else if (prev?.disabled) {
    cmds.push({ op: 'delete', path: [...userBase, 'disable'] });
  }

  return cmds;
}

export async function saveL2tpLocalUser(
  input: L2tpLocalUserInput,
  prev?: L2tpLocalUserItem,
): Promise<void> {
  await vyosHttp.configureCommands(buildSaveL2tpUserCommands(input, prev));
}

export async function setL2tpLocalUserDisabled(
  protocol: L2tpProtocol,
  username: string,
  disabled: boolean,
): Promise<void> {
  await vyosHttp.configureCommands([
    {
      op: disabled ? 'set' : 'delete',
      path: [
        ...remoteAccessBase(protocol),
        'authentication',
        'local-users',
        'username',
        username.trim(),
        'disable',
      ],
    },
  ]);
}

export async function deleteL2tpLocalUser(
  protocol: L2tpProtocol,
  username: string,
): Promise<void> {
  await vyosHttp.configureCommands([
    {
      op: 'delete',
      path: [
        ...remoteAccessBase(protocol),
        'authentication',
        'local-users',
        'username',
        username.trim(),
      ],
    },
  ]);
}

export async function disconnectL2tpSession(params: {
  protocol: L2tpProtocol;
  interfaceName?: string;
  username?: string;
}): Promise<void> {
  if (vyosHttp.isMock) return;
  const res = await vyosHttp.execute(ResetL2tpConnectionDocument, {
    protocol: params.protocol,
    interface: params.interfaceName,
    username: params.username,
  });
  assertNotAuthExpired(res.ResetConnResetVpn?.errors);
  if (res.ResetConnResetVpn && !res.ResetConnResetVpn.success) {
    const msg = (res.ResetConnResetVpn.errors ?? []).filter(Boolean).join('; ');
    throw new Error(msg || 'Failed to disconnect session');
  }
}
