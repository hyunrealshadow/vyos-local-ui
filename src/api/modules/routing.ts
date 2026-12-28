import { queryOptions } from '@tanstack/react-query';
import {
  RoutesListDocument,
  RoutingTablesConfigDocument,
  VrfConfigDocument,
  type FamilyRoute,
} from '@/graphql/generated/graphql';
import { assertNotAuthExpired, isAuthExpired, AuthExpiredError } from '@/api/errors';
import { vyosHttp, type VyosConfigCommand } from '@/api/http';
import { mergeRoutingTables } from '@/api/mappers/config';
import { mapRoutesTable, type VyosRawRouteEntry } from '@/api/mappers/routing';
import type {
  CreateRoutingTableInput,
  CreateStaticRouteInput,
  RouteEntry,
  RoutingTableInfo,
} from '@/api/types';

export function normalizeRoutePrefix(value: string, family: 'inet' | 'inet6'): string {
  const trimmed = value.trim();
  if (trimmed.includes('/')) return trimmed;
  return `${trimmed}${family === 'inet6' ? '/128' : '/32'}`;
}

export function buildStaticRouteCommands(input: CreateStaticRouteInput): VyosConfigCommand[] {
  const normalizedPrefix = normalizeRoutePrefix(input.prefix, input.family);
  const routeLeaf = input.family === 'inet6' ? 'route6' : 'route';
  const basePath = input.vrfName
    ? ['vrf', 'name', input.vrfName, 'protocols', 'static', routeLeaf, normalizedPrefix]
    : [
        'protocols',
        'static',
        ...(input.tableId > 0 ? ['table', String(input.tableId)] : []),
        routeLeaf,
        normalizedPrefix,
      ];

  const dist =
    input.distance !== undefined && Number.isFinite(input.distance) && input.distance > 0
      ? String(Math.round(input.distance))
      : undefined;

  if (input.gatewayType === 'blackhole') {
    return [
      {
        op: 'set',
        path: dist ? [...basePath, 'blackhole', 'distance', dist] : [...basePath, 'blackhole'],
      },
    ];
  }

  const leaf = input.gatewayType === 'interface' ? 'interface' : 'next-hop';
  const gwPath = [...basePath, leaf, input.gateway.trim()];
  return [{ op: 'set', path: dist ? [...gwPath, 'distance', dist] : gwPath }];
}

export function buildRoutingTableCommands(
  input: CreateRoutingTableInput,
): VyosConfigCommand[] {
  return [
    {
      op: 'set',
      path: ['protocols', 'static', 'table', String(input.tableId), 'description', input.name.trim()],
    },
  ];
}

export async function getRoutes(
  family: FamilyRoute,
  options?: { table?: number; vrf?: string },
): Promise<RouteEntry[]> {
  const data = await vyosHttp.execute(RoutesListDocument, {
    family,
    ...(options?.table && options.table > 0 ? { table: options.table } : {}),
    ...(options?.vrf && options.vrf !== 'default' ? { vrf: options.vrf } : {}),
  });

  const errs = data.ShowRoute?.errors;
  if (isAuthExpired(errs)) {
    throw new AuthExpiredError();
  }

  if (!data.ShowRoute?.success) {
    if (
      options?.table &&
      options.table > 0 &&
      errs?.some((e) => {
        const msg = e ?? '';
        return msg.includes('JSONDecodeError') || msg.includes('Expecting value');
      })
    ) {
      return [];
    }
    throw new Error(errs?.find((e): e is string => Boolean(e)) || 'Failed to load routes');
  }

  return mapRoutesTable(data.ShowRoute.data?.result as VyosRawRouteEntry[] | undefined);
}

export async function getRoutingTables(): Promise<RoutingTableInfo[]> {
  if (vyosHttp.isMock) {
    return [{ id: 0, name: 'Default', isDefault: true }];
  }
  const [staticRes, vrfRes] = await Promise.all([
    vyosHttp.execute(RoutingTablesConfigDocument),
    vyosHttp.execute(VrfConfigDocument),
  ]);
  assertNotAuthExpired(staticRes.ShowConfig?.errors, vrfRes.ShowConfig?.errors);
  const staticRaw = staticRes.ShowConfig?.success
    ? (staticRes.ShowConfig.data?.result as string | undefined)
    : undefined;
  const vrfRaw = vrfRes.ShowConfig?.success
    ? (vrfRes.ShowConfig.data?.result as string | undefined)
    : undefined;
  return mergeRoutingTables(staticRaw, vrfRaw);
}

export async function createStaticRoute(input: CreateStaticRouteInput): Promise<void> {
  await vyosHttp.configureCommands(buildStaticRouteCommands(input));
}

export async function createRoutingTable(input: CreateRoutingTableInput): Promise<void> {
  await vyosHttp.configureCommands(buildRoutingTableCommands(input));
}

export const routesQueryOptions = (family: FamilyRoute, tableId = 0) =>
  queryOptions({
    queryKey: ['routes', family, tableId] as const,
    queryFn: () => getRoutes(family, tableId > 0 ? { table: tableId } : undefined),
  });

export const routingTablesQueryOptions = () =>
  queryOptions({
    queryKey: ['routingTables'] as const,
    queryFn: () => getRoutingTables(),
    staleTime: 15_000,
  });
