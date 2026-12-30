import { queryOptions } from '@tanstack/react-query';
import { OpenVpnOverviewDocument } from '@/graphql/generated/graphql';
import { assertNotAuthExpired } from '@/api/errors';
import { vyosHttp } from '@/api/http';
import {
  mapOpenVpnOverview,
  type OpenVpnGraphqlPayload,
} from '@/api/mappers/openvpn';
import type { OpenVpnOverviewData } from '@/api/types';

const MOCK_OPENVPN_OVERVIEW: OpenVpnOverviewData = {
  servers: [
    {
      vtun: 'vtun0',
      users: 20,
      activeUsers: 3,
      description: 'Remote Workers',
      status: 'on',
      clients: [
        {
          id: 'vtun0:a.larson:166.132.37.217:43081:0',
          name: 'a.larson',
          remoteHost: '166.132.37.217:43081',
          localHost: '10.8.0.2',
          txBytes: 5120,
          txBytesLabel: '5.0 KB',
          rxBytes: 3993,
          rxBytesLabel: '3.9 KB',
          connectedSince: '2026-12-30 13:24:52',
        },
        {
          id: 'vtun0:d.willms:82.138.156.52:61807:1',
          name: 'd.willms',
          remoteHost: '82.138.156.52:61807',
          localHost: '10.8.0.3',
          txBytes: 53145,
          txBytesLabel: '51.9 KB',
          rxBytes: 81817,
          rxBytesLabel: '79.9 KB',
          connectedSince: '2026-12-30 12:57:46',
        },
        {
          id: 'vtun0:b.barrows:180.74.131.120:55318:2',
          name: 'b.barrows',
          remoteHost: '180.74.131.120:55318',
          localHost: '10.8.0.4',
          txBytes: 20377,
          txBytesLabel: '19.9 KB',
          rxBytes: 3072,
          rxBytesLabel: '3.0 KB',
          connectedSince: '2026-12-30 11:50:21',
        },
      ],
    },
    {
      vtun: 'vtun1',
      users: 100,
      activeUsers: 1,
      description: 'Test',
      status: 'on',
      clients: [],
    },
    {
      vtun: 'vtun2',
      users: 10,
      activeUsers: 0,
      description: 'Sales Team',
      status: 'off',
      clients: [],
    },
  ],
  clients: [
    {
      vtun: 'vtun10',
      server: '127.0.0.1',
      description: 'Branch Office Uplink',
      status: 'on',
    },
    {
      vtun: 'vtun11',
      server: '198.51.100.10',
      description: 'Backup Tunnel',
      status: 'off',
    },
  ],
  siteToSite: [
    {
      vtun: 'vtun20',
      remote: '127.0.0.1:1198',
      description: 'HQ to DC1',
      status: 'on',
    },
    {
      vtun: 'vtun21',
      remote: '127.0.0.1:1197',
      description: 'DC1 to HQ',
      status: 'off',
    },
  ],
};

export async function getOpenVpnOverview(): Promise<OpenVpnOverviewData> {
  if (vyosHttp.isMock) {
    return MOCK_OPENVPN_OVERVIEW;
  }

  const payload = await vyosHttp.execute(OpenVpnOverviewDocument);
  assertNotAuthExpired(
    payload.ovpnServer?.errors,
    payload.ovpnClient?.errors,
    payload.ovpnS2s?.errors,
    payload.ovpnCfg?.errors,
  );

  return mapOpenVpnOverview(payload as unknown as OpenVpnGraphqlPayload);
}

export const openVpnOverviewQueryOptions = () =>
  queryOptions({
    queryKey: ['openVpnOverview'] as const,
    queryFn: () => getOpenVpnOverview(),
    staleTime: 10_000,
  });
