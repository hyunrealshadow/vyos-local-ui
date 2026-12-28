import { queryOptions } from '@tanstack/react-query';
import { SystemLogsDocument } from '@/graphql/generated/graphql';
import { assertNotAuthExpired } from '@/api/errors';
import { vyosHttp } from '@/api/http';
import { mapSystemLogs } from '@/api/mappers/logs';
import type { LogEntry } from '@/api/types';

function createMockLogs(): LogEntry[] {
  const now = Date.now();
  return [
    {
      id: 'mock-log-1',
      timestampMs: now - 15_000,
      component: 'agetty[3593]',
      message: '/dev/ttyS0: not a tty',
      priority: '6',
      syslogIdentifier: 'agetty',
      pid: '3593',
      comm: 'agetty',
      hostname: 'office-router',
      systemdUnit: 'serial-getty@ttyS0.service',
      systemdSlice: 'system.slice',
      systemdCgroup: '/system.slice/serial-getty@ttyS0.service',
      transport: 'syslog',
    },
    {
      id: 'mock-log-2',
      timestampMs: now - 60_000,
      component: 'charon[2897]',
      message: '14[IKE] <peer_10-91-19-1|1> sending retransmit 4 of request message ID 0, seq 1',
      priority: '6',
      syslogIdentifier: 'charon',
      pid: '2897',
      comm: 'charon',
      hostname: 'office-router',
      systemdUnit: 'strongswan-starter.service',
      systemdSlice: 'system.slice',
      transport: 'syslog',
    },
    {
      id: 'mock-log-3',
      timestampMs: now - 120_000,
      component: 'systemd[1]',
      message: 'ppp@pppoe1.service: Scheduled restart job, restart counter is at 45.',
      priority: '6',
      syslogIdentifier: 'systemd',
      pid: '1',
      comm: 'systemd',
      hostname: 'office-router',
      systemdUnit: 'init.scope',
      systemdSlice: '-.slice',
      transport: 'journal',
    },
    {
      id: 'mock-log-4',
      timestampMs: now - 3_600_000,
      component: 'pppd[3594]',
      message: 'Plugin rp-pppoe.so loaded.',
      priority: '6',
      syslogIdentifier: 'pppd',
      pid: '3594',
      comm: 'pppd',
      hostname: 'office-router',
      systemdUnit: 'ppp@pppoe1.service',
      systemdSlice: 'system.slice',
      transport: 'syslog',
    },
    {
      id: 'mock-log-5',
      timestampMs: now - 86_400_000,
      component: 'sshd[8257]',
      message: 'Connection reset by 61.177.173.46 port 31743 [preauth]',
      priority: '6',
      syslogIdentifier: 'sshd',
      pid: '8257',
      syslogPid: '8257',
      comm: 'sshd',
      hostname: 'office-router',
      systemdUnit: 'ssh.service',
      systemdSlice: 'system.slice',
      systemdCgroup: '/system.slice/ssh.service',
      cmdline: 'sshd: [accepted]',
      exe: '/usr/sbin/sshd',
      uid: '0',
      gid: '0',
      syslogFacility: '4',
      transport: 'syslog',
    },
  ];
}

export async function getSystemLogs(count = 500): Promise<LogEntry[]> {
  if (vyosHttp.isMock) {
    return createMockLogs();
  }

  const payload = await vyosHttp.execute(SystemLogsDocument, {
    count,
    reverse: true,
  });
  assertNotAuthExpired(payload.ShowLog?.errors);

  if (!payload.ShowLog?.success) {
    const errText =
      payload.ShowLog?.errors?.filter(Boolean).join('; ') || 'Failed to load logs';
    throw new Error(errText);
  }

  return mapSystemLogs(payload.ShowLog.data?.result);
}

export const systemLogsQueryOptions = (count = 500) =>
  queryOptions({
    queryKey: ['systemLogs', count] as const,
    queryFn: () => getSystemLogs(count),
    staleTime: 10_000,
  });
