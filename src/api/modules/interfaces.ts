import { queryOptions } from '@tanstack/react-query';
import {
  InterfaceDetailDocument,
  InterfacesConfigDocument,
  InterfacesOverviewDocument,
} from '@/graphql/generated/graphql';
import { AuthExpiredError, assertNotAuthExpired, isAuthExpired } from '@/api/errors';
import { vyosHttp, type VyosConfigCommand } from '@/api/http';
import { parseInterfaceNamesConfig } from '@/api/mappers/config';
import {
  mapInterfaceDetail,
  mapInterfacesOverview,
  type InterfacesOverviewGraphqlPayload,
} from '@/api/mappers/interfaces';
import type { InterfaceDetailInfo, InterfacesOverviewData } from '@/api/types';

export function buildToggleInterfaceCommands(
  ifName: string,
  configType: string,
  disabled: boolean,
): VyosConfigCommand[] {
  return [
    { op: disabled ? 'set' : 'delete', path: ['interfaces', configType, ifName, 'disable'] },
  ];
}

export async function getInterfaceNames(): Promise<string[]> {
  if (vyosHttp.isMock) {
    return ['eth0', 'eth1', 'lo'];
  }
  const data = await vyosHttp.execute(InterfacesConfigDocument);
  if (!data.ShowConfig?.success) {
    return [];
  }
  return parseInterfaceNamesConfig(data.ShowConfig.data?.result as string | undefined);
}

export async function getInterfaceDetail(
  ifName: string,
  configType?: string,
  vrfName?: string | null,
): Promise<InterfaceDetailInfo> {
  const data = await vyosHttp.execute(InterfaceDetailDocument, { name: ifName });
  const errs = data.ShowInterfaces?.errors;
  if (isAuthExpired(errs)) {
    throw new AuthExpiredError();
  }
  if (!data.ShowInterfaces?.success) {
    throw new Error(
      errs?.find((e): e is string => Boolean(e)) || 'Failed to load interface details',
    );
  }
  return mapInterfaceDetail(data.ShowInterfaces.data?.result, ifName, configType, vrfName);
}

export async function getInterfacesOverview(): Promise<InterfacesOverviewData> {
  if (vyosHttp.isMock) {
    return { interfaces: [], edges: [] };
  }
  const payload = await vyosHttp.execute(InterfacesOverviewDocument);
  assertNotAuthExpired(
    payload.ShowInterfaces?.errors,
    payload.ifCfg?.errors,
    payload.vrfCfg?.errors,
  );
  return mapInterfacesOverview(payload as unknown as InterfacesOverviewGraphqlPayload);
}

export async function setInterfaceDisabled(
  ifName: string,
  configType: string,
  disabled: boolean,
): Promise<void> {
  await vyosHttp.configureCommands(buildToggleInterfaceCommands(ifName, configType, disabled));
}

export const interfacesListQueryOptions = () =>
  queryOptions({
    queryKey: ['interfacesList'] as const,
    queryFn: () => getInterfaceNames(),
    staleTime: 30_000,
  });

export const interfaceDetailQueryOptions = (
  ifName: string,
  configType?: string,
  vrfName?: string | null,
) =>
  queryOptions({
    queryKey: ['interfaceDetail', ifName] as const,
    queryFn: () => getInterfaceDetail(ifName, configType, vrfName),
    enabled: Boolean(ifName),
  });

export const interfacesOverviewQueryOptions = () =>
  queryOptions({
    queryKey: ['interfacesOverview'] as const,
    queryFn: () => getInterfacesOverview(),
    refetchInterval: 15_000,
    refetchIntervalInBackground: false,
  });
