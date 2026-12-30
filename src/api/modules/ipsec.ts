import { queryOptions } from '@tanstack/react-query';
import { IpsecOverviewDocument } from '@/graphql/generated/graphql';
import { assertNotAuthExpired } from '@/api/errors';
import { vyosHttp } from '@/api/http';
import {
  mapIpsecOverview,
  type VyosIpsecGraphqlPayload,
} from '@/api/mappers/ipsec';
import type { IpsecOverviewData } from '@/api/types';

const MOCK_IPSEC_OVERVIEW: IpsecOverviewData = {
  configured: true,
  upCount: 3,
  downCount: 3,
  totalCount: 6,
  tunnels: [
    {
      id: 'peer-backup-eu:peer-backup-eu-tunnel-1',
      connection: 'peer-backup-eu-tunnel-1',
      ikeName: 'peer-backup-eu',
      state: 'down',
      uptimeSeconds: null,
      uptimeLabel: 'N/A',
      bytesIn: null,
      bytesOut: null,
      bytesLabel: 'N/A',
      packetsIn: null,
      packetsOut: null,
      packetsLabel: 'N/A',
      remoteAddress: 'N/A',
      remoteId: 'N/A',
      proposal: 'N/A',
      localTs: ['10.220.1.0/24'],
      remoteTs: ['10.220.2.0/24'],
    },
    {
      id: 'peer-branch-a:peer-branch-a-tunnel-1',
      connection: 'peer-branch-a-tunnel-1',
      ikeName: 'peer-branch-a',
      state: 'up',
      uptimeSeconds: 738,
      uptimeLabel: '12m18s',
      bytesIn: 1048576,
      bytesOut: 578560,
      bytesLabel: '1M/565K',
      packetsIn: 4000,
      packetsOut: 4000,
      packetsLabel: '4K/4K',
      remoteAddress: '172.17.0.5',
      remoteId: 'branch-a',
      proposal: 'AES_GCM_16_256/ECP_256',
      localTs: ['10.202.1.0/24'],
      remoteTs: ['10.202.2.0/24'],
    },
    {
      id: 'peer-branch-b:peer-branch-b-tunnel-1',
      connection: 'peer-branch-b-tunnel-1',
      ikeName: 'peer-branch-b',
      state: 'up',
      uptimeSeconds: 1450,
      uptimeLabel: '24m10s',
      bytesIn: 41943040,
      bytesOut: 15728640,
      bytesLabel: '40M/15M',
      packetsIn: 47000,
      packetsOut: 33000,
      packetsLabel: '47K/33K',
      remoteAddress: '172.17.0.5',
      remoteId: '172.17.0.5',
      proposal: 'AES_CBC_128/HMAC_SHA1_96',
      localTs: ['10.200.1.0/24'],
      remoteTs: ['10.200.2.0/24'],
    },
    {
      id: 'peer-branch-b:peer-branch-b-tunnel-2',
      connection: 'peer-branch-b-tunnel-2',
      ikeName: 'peer-branch-b',
      state: 'up',
      uptimeSeconds: 435,
      uptimeLabel: '7m15s',
      bytesIn: 0,
      bytesOut: 0,
      bytesLabel: '0B/0B',
      packetsIn: 0,
      packetsOut: 0,
      packetsLabel: '0/0',
      remoteAddress: '172.17.0.5',
      remoteId: '172.17.0.5',
      proposal: 'AES_CBC_128/HMAC_SHA1_96/MODP_2048',
      localTs: ['10.201.1.0/24'],
      remoteTs: ['10.201.2.0/24'],
    },
    {
      id: 'peer-dc-east:peer-dc-east-tunnel-1',
      connection: 'peer-dc-east-tunnel-1',
      ikeName: 'peer-dc-east',
      state: 'down',
      uptimeSeconds: null,
      uptimeLabel: 'N/A',
      bytesIn: null,
      bytesOut: null,
      bytesLabel: 'N/A',
      packetsIn: null,
      packetsOut: null,
      packetsLabel: 'N/A',
      remoteAddress: 'N/A',
      remoteId: 'N/A',
      proposal: 'N/A',
      localTs: ['10.211.1.0/24'],
      remoteTs: ['10.211.2.0/24'],
    },
    {
      id: 'peer-dc-west:peer-dc-west-tunnel-1',
      connection: 'peer-dc-west-tunnel-1',
      ikeName: 'peer-dc-west',
      state: 'down',
      uptimeSeconds: null,
      uptimeLabel: 'N/A',
      bytesIn: null,
      bytesOut: null,
      bytesLabel: 'N/A',
      packetsIn: null,
      packetsOut: null,
      packetsLabel: 'N/A',
      remoteAddress: 'N/A',
      remoteId: 'N/A',
      proposal: 'N/A',
      localTs: ['10.210.1.0/24'],
      remoteTs: ['10.210.2.0/24'],
    },
  ],
};

export async function fetchIpsecOverview(): Promise<IpsecOverviewData> {
  if (vyosHttp.isMock) {
    return MOCK_IPSEC_OVERVIEW;
  }

  const payload = await vyosHttp.execute(IpsecOverviewDocument);
  assertNotAuthExpired(
    payload.ShowConnectionsIpsec?.errors,
    payload.ShowConnectionsSummaryIpsec?.errors,
    payload.ShowSaIpsec?.errors,
  );

  return mapIpsecOverview(payload as unknown as VyosIpsecGraphqlPayload);
}

export function ipsecOverviewQueryOptions() {
  return queryOptions({
    queryKey: ['ipsecOverview'] as const,
    queryFn: fetchIpsecOverview,
    staleTime: 10_000,
    refetchInterval: 15_000,
  });
}
