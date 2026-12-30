import type { IpsecOverviewData, IpsecTunnelItem, IpsecTunnelState } from '../types';
import type { VyosGraphqlEnvelope } from './shared';

interface VyosIpsecRawSaChild {
  name?: string;
  state?: string;
  install_time?: string | number;
  'install-time'?: string | number;
  bytes_in?: string | number;
  'bytes-in'?: string | number;
  bytes_out?: string | number;
  'bytes-out'?: string | number;
  packets_in?: string | number;
  'packets-in'?: string | number;
  packets_out?: string | number;
  'packets-out'?: string | number;
  encr_alg?: string;
  'encr-alg'?: string;
  encr_keysize?: string | number;
  'encr-keysize'?: string | number;
  integ_alg?: string;
  'integ-alg'?: string;
  dh_group?: string;
  'dh-group'?: string;
}

interface VyosIpsecRawSaParent {
  state?: string;
  remote_host?: string;
  'remote-host'?: string;
  remote_id?: string;
  'remote-id'?: string;
  child_sas?: Record<string, VyosIpsecRawSaChild>;
  'child-sas'?: Record<string, VyosIpsecRawSaChild>;
}

interface VyosIpsecRawProposal {
  cipher?: string | null;
  mode?: string | null;
  key_size?: string | number | null;
  hash?: string | null;
  dh?: string | null;
}

interface VyosIpsecRawConnectionChild {
  name?: string;
  state?: string;
  local_ts?: string[];
  remote_ts?: string[];
  sa?: VyosIpsecRawSaChild;
  esp_proposal?: VyosIpsecRawProposal;
}

interface VyosIpsecRawConnection {
  ike_connection_name?: string;
  ike_connection_state?: string;
  ike_remote_address?: string[];
  local_id?: string;
  remote_id?: string;
  children?: VyosIpsecRawConnectionChild[];
}

interface VyosIpsecRawSummary {
  total?: number;
  up?: number;
  down?: number;
}

export interface VyosIpsecGraphqlPayload {
  ShowConnectionsIpsec?: VyosGraphqlEnvelope<VyosIpsecRawConnection[]>;
  ShowConnectionsSummaryIpsec?: VyosGraphqlEnvelope<VyosIpsecRawSummary>;
  ShowSaIpsec?: VyosGraphqlEnvelope<Array<Record<string, VyosIpsecRawSaParent>>>;
}

function toNonNegNumber(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === '') return null;
  const num = Number(raw);
  return Number.isFinite(num) && num >= 0 ? num : null;
}

function isUnconfiguredErrors(errors?: ReadonlyArray<string | null> | null): boolean {
  if (!errors || errors.length === 0) return false;
  const msg = errors.filter(Boolean).join(' ').toLowerCase();
  return (
    msg.includes('unconfigured') ||
    msg.includes('not configured') ||
    msg.includes('vici') ||
    msg.includes('not running')
  );
}

function formatUptime(seconds: number | null): string {
  if (seconds === null) return 'N/A';
  const total = Math.max(0, Math.floor(seconds));
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;

  if (days > 0) return hours > 0 ? `${days}d${hours}h` : `${days}d`;
  if (hours > 0) return minutes > 0 ? `${hours}h${minutes}m` : `${hours}h`;
  if (minutes > 0) return secs > 0 ? `${minutes}m${secs}s` : `${minutes}m`;
  return `${secs}s`;
}

function formatCompactBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0B';
  const units = ['B', 'K', 'M', 'G', 'T'];
  let value = bytes;
  let unitIdx = 0;
  while (value >= 1024 && unitIdx < units.length - 1) {
    value /= 1024;
    unitIdx += 1;
  }
  const rounded = value >= 10 || unitIdx === 0 ? Math.round(value) : Math.round(value * 10) / 10;
  return `${rounded}${units[unitIdx]}`;
}

function formatCompactPackets(packets: number): string {
  if (!Number.isFinite(packets) || packets <= 0) return '0';
  const units = ['', 'K', 'M', 'G'];
  let value = packets;
  let unitIdx = 0;
  while (value >= 1000 && unitIdx < units.length - 1) {
    value /= 1000;
    unitIdx += 1;
  }
  const rounded = value >= 10 || unitIdx === 0 ? Math.round(value) : Math.round(value * 10) / 10;
  return `${rounded}${units[unitIdx]}`;
}

function formatSaProposal(sa?: VyosIpsecRawSaChild): string {
  if (!sa) return '';
  const encrAlg = sa.encr_alg ?? sa['encr-alg'];
  if (!encrAlg) return '';
  const keySize = sa.encr_keysize ?? sa['encr-keysize'];
  const integAlg = sa.integ_alg ?? sa['integ-alg'];
  const dhGroup = sa.dh_group ?? sa['dh-group'];

  let out = encrAlg;
  if (keySize !== undefined && keySize !== null && String(keySize) !== '') {
    out = `${out}_${keySize}`;
  }
  if (integAlg) out = `${out}/${integAlg}`;
  if (dhGroup) out = `${out}/${dhGroup}`;
  return out;
}

function formatEspProposal(prop?: VyosIpsecRawProposal): string {
  if (!prop?.cipher) return '';
  let out = prop.mode ? `${prop.cipher}_${prop.mode}` : prop.cipher;
  if (prop.key_size !== undefined && prop.key_size !== null && String(prop.key_size) !== '') {
    out = `${out}_${prop.key_size}`;
  }
  if (prop.hash) out = `${out}/${prop.hash}`;
  if (prop.dh) out = `${out}/${prop.dh}`;
  return out;
}

interface IndexedChildSa {
  sa: VyosIpsecRawSaChild;
  remoteHost?: string;
  remoteId?: string;
}

function buildChildSaLookup(
  rawSas?: Array<Record<string, VyosIpsecRawSaParent>>,
): Map<string, IndexedChildSa> {
  const map = new Map<string, IndexedChildSa>();
  if (!Array.isArray(rawSas)) return map;

  for (const wrapper of rawSas) {
    if (!wrapper || typeof wrapper !== 'object') continue;
    for (const parent of Object.values(wrapper)) {
      if (!parent || typeof parent !== 'object') continue;
      const remoteHost = parent.remote_host ?? parent['remote-host'];
      const remoteId = parent.remote_id ?? parent['remote-id'];
      const childSas = parent.child_sas ?? parent['child-sas'] ?? {};
      for (const child of Object.values(childSas)) {
        if (!child?.name || child.state !== 'INSTALLED') continue;
        const existing = map.get(child.name);
        if (!existing) {
          map.set(child.name, { sa: child, remoteHost, remoteId });
          continue;
        }
        const curTraffic =
          (toNonNegNumber(child.bytes_in ?? child['bytes-in']) ?? 0) +
          (toNonNegNumber(child.bytes_out ?? child['bytes-out']) ?? 0);
        const prevTraffic =
          (toNonNegNumber(existing.sa.bytes_in ?? existing.sa['bytes-in']) ?? 0) +
          (toNonNegNumber(existing.sa.bytes_out ?? existing.sa['bytes-out']) ?? 0);
        if (curTraffic > prevTraffic) {
          map.set(child.name, { sa: child, remoteHost, remoteId });
        }
      }
    }
  }
  return map;
}

export function mapIpsecOverview(payload: VyosIpsecGraphqlPayload): IpsecOverviewData {
  const connEnv = payload.ShowConnectionsIpsec;
  const saEnv = payload.ShowSaIpsec;

  if (
    (!connEnv?.success && isUnconfiguredErrors(connEnv?.errors)) ||
    (!connEnv?.data?.result && isUnconfiguredErrors(saEnv?.errors))
  ) {
    return {
      configured: false,
      upCount: 0,
      downCount: 0,
      totalCount: 0,
      tunnels: [],
    };
  }

  const rawConns = Array.isArray(connEnv?.data?.result) ? connEnv.data.result : [];
  const rawSas = Array.isArray(saEnv?.data?.result) ? saEnv.data.result : [];
  const saLookup = buildChildSaLookup(rawSas);

  const tunnels: IpsecTunnelItem[] = [];

  for (const conn of rawConns) {
    const ikeName = conn.ike_connection_name ?? '';
    const children = Array.isArray(conn.children) ? conn.children : [];
    const fallbackRemoteAddr = conn.ike_remote_address?.[0] ?? '';

    for (const child of children) {
      const connection = child.name ?? ikeName;
      if (!connection) continue;

      const indexed = saLookup.get(connection);
      const isUp = child.state === 'up' || Boolean(indexed);
      const state: IpsecTunnelState = isUp ? 'up' : 'down';
      const sa = indexed?.sa ?? (child.sa && Object.keys(child.sa).length > 0 ? child.sa : undefined);

      const uptimeSeconds = isUp ? toNonNegNumber(sa?.install_time ?? sa?.['install-time']) : null;
      const bytesIn = isUp ? toNonNegNumber(sa?.bytes_in ?? sa?.['bytes-in']) : null;
      const bytesOut = isUp ? toNonNegNumber(sa?.bytes_out ?? sa?.['bytes-out']) : null;
      const packetsIn = isUp ? toNonNegNumber(sa?.packets_in ?? sa?.['packets-in']) : null;
      const packetsOut = isUp ? toNonNegNumber(sa?.packets_out ?? sa?.['packets-out']) : null;

      const proposal = isUp
        ? formatSaProposal(sa) || formatEspProposal(child.esp_proposal) || 'N/A'
        : 'N/A';

      const remoteAddress = isUp
        ? indexed?.remoteHost || fallbackRemoteAddr || 'N/A'
        : 'N/A';
      const remoteId = isUp
        ? indexed?.remoteId || conn.remote_id || 'N/A'
        : 'N/A';

      tunnels.push({
        id: `${ikeName}:${connection}`,
        connection,
        ikeName,
        state,
        uptimeSeconds,
        uptimeLabel: formatUptime(uptimeSeconds),
        bytesIn,
        bytesOut,
        bytesLabel:
          isUp && bytesIn !== null && bytesOut !== null
            ? `${formatCompactBytes(bytesIn)}/${formatCompactBytes(bytesOut)}`
            : 'N/A',
        packetsIn,
        packetsOut,
        packetsLabel:
          isUp && packetsIn !== null && packetsOut !== null
            ? `${formatCompactPackets(packetsIn)}/${formatCompactPackets(packetsOut)}`
            : 'N/A',
        remoteAddress,
        remoteId,
        proposal,
        localTs: Array.isArray(child.local_ts) ? child.local_ts : [],
        remoteTs: Array.isArray(child.remote_ts) ? child.remote_ts : [],
      });
    }
  }

  tunnels.sort((a, b) =>
    a.connection.localeCompare(b.connection, undefined, { numeric: true }),
  );

  const upCount = tunnels.filter((item) => item.state === 'up').length;
  const downCount = tunnels.filter((item) => item.state === 'down').length;

  return {
    configured: tunnels.length > 0,
    upCount,
    downCount,
    totalCount: tunnels.length,
    tunnels,
  };
}
