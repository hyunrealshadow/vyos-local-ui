import { queryOptions } from '@tanstack/react-query';
import type { FamilyRoute } from '@/graphql/generated/graphql';
import { vyosApi } from './client';

export const publicInfoQueryOptions = () =>
  queryOptions({
    queryKey: ['publicInfo'] as const,
    queryFn: () => vyosApi.getPublicInfo(),
    staleTime: 60_000,
    retry: false,
  });

export const dashboardQueryOptions = () =>
  queryOptions({
    queryKey: ['dashboard'] as const,
    queryFn: () => vyosApi.getDashboardData(),
    refetchInterval: 15_000,
    refetchIntervalInBackground: false,
  });

export const routesQueryOptions = (family: FamilyRoute, vrf: string) =>
  queryOptions({
    queryKey: ['routes', family, vrf] as const,
    queryFn: () => vyosApi.getRoutes(family, vrf),
  });

export const vrfsQueryOptions = () =>
  queryOptions({
    queryKey: ['vrfs'] as const,
    queryFn: () => vyosApi.getVrfs(),
    staleTime: 30_000,
  });
