import { queryOptions } from '@tanstack/react-query';
import { VrfConfigDocument, VrfOverviewDocument } from '@/graphql/generated/graphql';
import { assertNotAuthExpired } from '@/api/errors';
import { vyosHttp, type VyosConfigCommand } from '@/api/http';
import { parseVrfConfig } from '@/api/mappers/config';
import { mapVrfOverview, type VrfOverviewGraphqlPayload } from '@/api/mappers/vrf';
import type { CreateVrfInput, VrfOverviewData, VrfSummary } from '@/api/types';

export function buildCreateVrfCommands(input: CreateVrfInput): VyosConfigCommand[] {
  const vrfName = input.name.trim();
  const cmds: VyosConfigCommand[] = [
    {
      op: 'set',
      path: ['vrf', 'name', vrfName, 'table', String(input.tableId)],
    },
  ];
  for (const iface of input.interfaces) {
    if (iface.name && iface.configType) {
      cmds.push({
        op: 'set',
        path: ['interfaces', iface.configType, iface.name, 'vrf', vrfName],
      });
    }
  }
  return cmds;
}

export function buildDeleteVrfCommands(
  name: string,
  boundInterfaces: Array<{ name: string; configType?: string }>,
): VyosConfigCommand[] {
  const cmds: VyosConfigCommand[] = [];
  for (const iface of boundInterfaces) {
    if (iface.name && iface.configType) {
      cmds.push({
        op: 'delete',
        path: ['interfaces', iface.configType, iface.name, 'vrf'],
      });
    }
  }
  cmds.push({ op: 'delete', path: ['vrf', 'name', name] });
  return cmds;
}

export function buildToggleVrfCommands(name: string, disabled: boolean): VyosConfigCommand[] {
  return [{ op: disabled ? 'set' : 'delete', path: ['vrf', 'name', name, 'disable'] }];
}

export async function getVrfs(): Promise<VrfSummary[]> {
  const data = await vyosHttp.execute(VrfConfigDocument);
  if (!data.ShowConfig?.success) {
    return [];
  }
  return parseVrfConfig(data.ShowConfig.data?.result as string | undefined);
}

export async function getVrfOverview(): Promise<VrfOverviewData> {
  if (vyosHttp.isMock) {
    return {
      vrfs: [],
      interfaces: [],
      routingTables: [{ id: 0, name: 'Default', isDefault: true }],
    };
  }
  const payload = await vyosHttp.execute(VrfOverviewDocument);
  assertNotAuthExpired(
    payload.vrfCfg?.errors,
    payload.ShowVrf?.errors,
    payload.ShowSummaryInterfaces?.errors,
  );
  return mapVrfOverview(payload as unknown as VrfOverviewGraphqlPayload);
}

export async function createVrf(input: CreateVrfInput): Promise<void> {
  await vyosHttp.configureCommands(buildCreateVrfCommands(input));
}

export async function deleteVrf(
  name: string,
  boundInterfaces: Array<{ name: string; configType?: string }>,
): Promise<void> {
  await vyosHttp.configureCommands(buildDeleteVrfCommands(name, boundInterfaces));
}

export async function setVrfDisabled(name: string, disabled: boolean): Promise<void> {
  await vyosHttp.configureCommands(buildToggleVrfCommands(name, disabled));
}

export const vrfsQueryOptions = () =>
  queryOptions({
    queryKey: ['vrfs'] as const,
    queryFn: () => getVrfs(),
    staleTime: 30_000,
  });

export const vrfOverviewQueryOptions = () =>
  queryOptions({
    queryKey: ['vrfOverview'] as const,
    queryFn: () => getVrfOverview(),
  });
