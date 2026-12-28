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

export const routesQueryOptions = (family: FamilyRoute, tableId = 0) =>
  queryOptions({
    queryKey: ['routes', family, tableId] as const,
    queryFn: () => vyosApi.getRoutes(family, tableId > 0 ? { table: tableId } : undefined),
  });

export const routingTablesQueryOptions = () =>
  queryOptions({
    queryKey: ['routingTables'] as const,
    queryFn: () => vyosApi.getRoutingTables(),
    staleTime: 15_000,
  });

export const interfacesListQueryOptions = () =>
  queryOptions({
    queryKey: ['interfacesList'] as const,
    queryFn: () => vyosApi.getInterfaceNames(),
    staleTime: 30_000,
  });

export const vrfsQueryOptions = () =>
  queryOptions({
    queryKey: ['vrfs'] as const,
    queryFn: () => vyosApi.getVrfs(),
    staleTime: 30_000,
  });

export const vrfOverviewQueryOptions = () =>
  queryOptions({
    queryKey: ['vrfOverview'] as const,
    queryFn: () => vyosApi.getVrfOverview(),
  });

export const interfaceDetailQueryOptions = (
  ifName: string,
  configType?: string,
  vrfName?: string | null,
) =>
  queryOptions({
    queryKey: ['interfaceDetail', ifName] as const,
    queryFn: () => vyosApi.getInterfaceDetail(ifName, configType, vrfName),
    enabled: Boolean(ifName),
  });

export const interfacesOverviewQueryOptions = () =>
  queryOptions({
    queryKey: ['interfacesOverview'] as const,
    queryFn: () => vyosApi.getInterfacesOverview(),
    refetchInterval: 15_000,
    refetchIntervalInBackground: false,
  });
