import { queryOptions } from '@tanstack/react-query';
import { DashboardOverviewDocument } from '@/graphql/generated/graphql';
import { assertNotAuthExpired } from '@/api/errors';
import { vyosHttp } from '@/api/http';
import {
  mapVyosDashboard,
  type VyosDashboardGraphqlPayload,
} from '@/api/mappers/dashboard';
import { mockDashboardData } from '@/api/mockData';
import type { DashboardData } from '@/api/types';

export async function getDashboardData(): Promise<DashboardData> {
  if (vyosHttp.isMock) {
    return mockDashboardData;
  }

  const payload = await vyosHttp.execute(DashboardOverviewDocument);
  assertNotAuthExpired(payload.SystemStatus?.errors);
  return mapVyosDashboard(payload as unknown as VyosDashboardGraphqlPayload);
}

export const dashboardQueryOptions = () =>
  queryOptions({
    queryKey: ['dashboard'] as const,
    queryFn: () => getDashboardData(),
    refetchInterval: 15_000,
    refetchIntervalInBackground: false,
  });
