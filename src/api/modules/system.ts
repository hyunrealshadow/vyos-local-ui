import { queryOptions } from '@tanstack/react-query';
import { SystemSettingsDocument } from '@/graphql/generated/graphql';
import { assertNotAuthExpired } from '@/api/errors';
import { vyosHttp, type VyosConfigCommand } from '@/api/http';
import {
  mapSystemSettings,
  type SystemSettingsGraphqlPayload,
} from '@/api/mappers/system';
import type { SystemSettingsData, SystemSettingsUpdateInput } from '@/api/types';

export function buildSystemConfigCommands(
  prev: SystemSettingsData,
  next: SystemSettingsUpdateInput,
): VyosConfigCommand[] {
  const cmds: VyosConfigCommand[] = [];
  const nextHost = next.hostname.trim();
  const nextDomain = next.domainName.trim();
  const nextTz = next.timeZone.trim();

  if (nextHost !== prev.hostname) {
    cmds.push(
      nextHost
        ? { op: 'set', path: ['system', 'host-name', nextHost] }
        : { op: 'delete', path: ['system', 'host-name'] },
    );
  }

  if (nextDomain !== prev.domainName) {
    cmds.push(
      nextDomain
        ? { op: 'set', path: ['system', 'domain-name', nextDomain] }
        : { op: 'delete', path: ['system', 'domain-name'] },
    );
  }

  if (nextTz !== prev.timeZone) {
    cmds.push(
      nextTz
        ? { op: 'set', path: ['system', 'time-zone', nextTz] }
        : { op: 'delete', path: ['system', 'time-zone'] },
    );
  }

  if (next.versioningEnabled !== prev.versioningEnabled) {
    if (next.versioningEnabled) {
      cmds.push({
        op: 'set',
        path: ['system', 'config-management', 'commit-revisions', String(next.commitRevisions)],
      });
    } else {
      cmds.push({ op: 'delete', path: ['system', 'config-management', 'commit-revisions'] });
    }
  } else if (next.versioningEnabled && next.commitRevisions !== prev.commitRevisions) {
    cmds.push({
      op: 'set',
      path: ['system', 'config-management', 'commit-revisions', String(next.commitRevisions)],
    });
  }

  if (next.rebootOnPanic !== prev.rebootOnPanic) {
    cmds.push({
      op: next.rebootOnPanic ? 'set' : 'delete',
      path: ['system', 'option', 'reboot-on-panic'],
    });
  }

  if (next.autoResizeRoot !== prev.autoResizeRoot) {
    cmds.push({
      op: next.autoResizeRoot ? 'set' : 'delete',
      path: ['system', 'option', 'root-partition-auto-resize'],
    });
  }

  // NTP diff
  if (!next.ntpEnabled && prev.ntpEnabled) {
    cmds.push({ op: 'delete', path: ['service', 'ntp'] });
  } else if (next.ntpEnabled) {
    const prevMap = new Map(prev.ntpServers.map((s) => [s.server, s]));
    const nextMap = new Map(next.ntpServers.map((s) => [s.server.trim(), s]));

    for (const prevSrv of prev.ntpServers) {
      if (!nextMap.has(prevSrv.server)) {
        cmds.push({ op: 'delete', path: ['service', 'ntp', 'server', prevSrv.server] });
      }
    }

    for (const [host, nextSrv] of nextMap.entries()) {
      if (!host) continue;
      const oldSrv = prevMap.get(host);
      if (!oldSrv) {
        cmds.push({ op: 'set', path: ['service', 'ntp', 'server', host] });
        if (nextSrv.pool) {
          cmds.push({ op: 'set', path: ['service', 'ntp', 'server', host, 'pool'] });
        }
      } else if (nextSrv.pool !== oldSrv.pool) {
        cmds.push({
          op: nextSrv.pool ? 'set' : 'delete',
          path: ['service', 'ntp', 'server', host, 'pool'],
        });
      }
    }
  }

  return cmds;
}

const MOCK_SYSTEM_SETTINGS: SystemSettingsData = {
  hostname: 'office-router',
  domainName: 'vyos.io',
  timeZone: 'Europe/Kyiv',
  routerDateIso: new Date().toISOString(),
  ntpEnabled: true,
  ntpServers: [
    { server: '0.pool.ntp.org', pool: true, refId: '.POOL.', poll: '64' },
    { server: '1.pool.ntp.org', pool: true, refId: '.POOL.', poll: '64' },
    { server: '2.pool.ntp.org', pool: true, refId: '.POOL.', poll: '64' },
  ],
  versioningEnabled: true,
  commitRevisions: 200,
  rebootOnPanic: true,
  autoResizeRoot: true,
};

export async function getSystemSettings(): Promise<SystemSettingsData> {
  if (vyosHttp.isMock) {
    return MOCK_SYSTEM_SETTINGS;
  }

  const payload = await vyosHttp.execute(SystemSettingsDocument);
  assertNotAuthExpired(
    payload.sysCfg?.errors,
    payload.ntpCfg?.errors,
    payload.dateShow?.errors,
    payload.ntpSources?.errors,
  );
  return mapSystemSettings(payload as unknown as SystemSettingsGraphqlPayload);
}

export async function updateSystemSettings(
  prev: SystemSettingsData,
  next: SystemSettingsUpdateInput,
): Promise<void> {
  const commands = buildSystemConfigCommands(prev, next);
  if (commands.length === 0) return;
  await vyosHttp.configureCommands(commands);
}

export const systemSettingsQueryOptions = () =>
  queryOptions({
    queryKey: ['systemSettings'] as const,
    queryFn: () => getSystemSettings(),
    staleTime: 15_000,
  });
