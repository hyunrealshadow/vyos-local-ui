import type { LogEntry } from '../types';

type RawRecord = Record<string, unknown>;

function readString(raw: RawRecord, ...keys: string[]): string | undefined {
  for (const key of keys) {
    const val = raw[key];
    if (val === undefined || val === null) continue;
    if (typeof val === 'string') {
      const trimmed = val.trim();
      if (trimmed) return trimmed;
    } else if (typeof val === 'number' || typeof val === 'boolean') {
      return String(val);
    } else if (Array.isArray(val)) {
      const joined = val.map((v) => String(v)).join(', ').trim();
      if (joined) return joined;
    }
  }
  return undefined;
}

function parseTimestampMs(raw: RawRecord): number {
  const micro = readString(
    raw,
    'realtime_timestamp',
    '__REALTIME_TIMESTAMP',
    'source_realtime_timestamp',
    '_SOURCE_REALTIME_TIMESTAMP',
  );
  if (micro) {
    const num = Number(micro);
    if (Number.isFinite(num) && num > 0) {
      return Math.floor(num / 1000);
    }
  }
  return 0;
}

export function mapSystemLogs(rawResult: unknown): LogEntry[] {
  if (!Array.isArray(rawResult)) return [];

  const entries: LogEntry[] = [];

  for (let i = 0; i < rawResult.length; i += 1) {
    const item = rawResult[i];
    if (!item || typeof item !== 'object') continue;
    const raw = item as RawRecord;

    const message = readString(raw, 'message', 'MESSAGE');
    if (!message) continue;

    const syslogIdentifier = readString(raw, 'syslog_identifier', 'SYSLOG_IDENTIFIER');
    const comm = readString(raw, 'comm', '_COMM');
    const systemdUnit = readString(raw, 'systemd_unit', '_SYSTEMD_UNIT');
    const pid = readString(raw, 'pid', '_PID');
    const syslogPid = readString(raw, 'syslog_pid', 'SYSLOG_PID');
    const displayPid = pid ?? syslogPid;

    const baseName =
      syslogIdentifier ??
      comm ??
      (systemdUnit ? systemdUnit.replace(/\.service$/i, '') : undefined) ??
      'system';

    const component = displayPid ? `${baseName}[${displayPid}]` : baseName;
    const timestampMs = parseTimestampMs(raw);
    const cursor = readString(raw, 'cursor', '__CURSOR');

    entries.push({
      id: cursor ?? `${timestampMs}-${i}`,
      timestampMs,
      component,
      message,
      priority: readString(raw, 'priority', 'PRIORITY'),
      syslogIdentifier,
      pid,
      syslogPid,
      comm,
      hostname: readString(raw, 'hostname', '_HOSTNAME'),
      systemdUnit,
      systemdSlice: readString(raw, 'systemd_slice', '_SYSTEMD_SLICE'),
      systemdCgroup: readString(raw, 'systemd_cgroup', '_SYSTEMD_CGROUP'),
      systemdInvocationId: readString(
        raw,
        'systemd_invocation_id',
        '_SYSTEMD_INVOCATION_ID',
      ),
      cmdline: readString(raw, 'cmdline', '_CMDLINE'),
      exe: readString(raw, 'exe', '_EXE'),
      uid: readString(raw, 'uid', '_UID'),
      gid: readString(raw, 'gid', '_GID'),
      capEffective: readString(raw, 'cap_effective', '_CAP_EFFECTIVE'),
      transport: readString(raw, 'transport', '_TRANSPORT'),
      syslogFacility: readString(raw, 'syslog_facility', 'SYSLOG_FACILITY'),
      syslogTimestamp: readString(raw, 'syslog_timestamp', 'SYSLOG_TIMESTAMP'),
      realtimeTimestamp: readString(raw, 'realtime_timestamp', '__REALTIME_TIMESTAMP'),
      sourceRealtimeTimestamp: readString(
        raw,
        'source_realtime_timestamp',
        '_SOURCE_REALTIME_TIMESTAMP',
      ),
      monotonicTimestamp: readString(
        raw,
        'monotonic_timestamp',
        '__MONOTONIC_TIMESTAMP',
      ),
      bootId: readString(raw, 'boot_id', '_BOOT_ID'),
      machineId: readString(raw, 'machine_id', '_MACHINE_ID'),
      cursor,
    });
  }

  return entries;
}
