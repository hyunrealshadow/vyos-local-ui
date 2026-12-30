import type {
  OpenVpnClientItem,
  OpenVpnConnectedClient,
  OpenVpnOverviewData,
  OpenVpnServerItem,
  OpenVpnSiteToSiteItem,
  OpenVpnStatus,
} from '../types';
import type { VyosGraphqlEnvelope } from './shared';

interface RawOpenvpnClient {
  name?: string;
  remote_host?: string;
  remote_port?: string;
  tunnel?: string;
  local_host?: string;
  rx_bytes?: string | number;
  tx_bytes?: string | number;
  online_since?: string;
  connected_since?: string;
}

interface RawOpenvpnEntry {
  mode?: string;
  intf?: string;
  state?: string;
  description?: string;
  local_host?: string;
  local_port?: string;
  remote_host?: string;
  remote_port?: string;
  date?: string;
  clients?: RawOpenvpnClient[];
  configured_clients?: string[];
}

export interface OpenVpnGraphqlPayload {
  ovpnServer?: VyosGraphqlEnvelope<RawOpenvpnEntry[]>;
  ovpnClient?: VyosGraphqlEnvelope<RawOpenvpnEntry[]>;
  ovpnS2s?: VyosGraphqlEnvelope<RawOpenvpnEntry[]>;
  ovpnCfg?: VyosGraphqlEnvelope<string>;
}

interface ParsedOpenVpnInterfaceCfg {
  vtun: string;
  mode: 'server' | 'client' | 'site-to-site' | 'unknown';
  description: string;
  disabled: boolean;
  maxConnections?: number;
  subnet?: string;
  remoteHost?: string;
  remotePort?: string;
  localPort?: string;
  configuredClientsCount: number;
}

function estimateIpv4PoolCapacity(cidr: string): number {
  const m = cidr.match(/^(\d+\.\d+\.\d+\.\d+)\/(\d+)$/);
  if (!m) return 0;
  const prefix = Number(m[2]);
  if (!Number.isFinite(prefix) || prefix < 0 || prefix > 32) return 0;
  if (prefix >= 31) return prefix === 32 ? 1 : 2;
  return Math.max(0, 2 ** (32 - prefix) - 2);
}

export function formatOpenVpnBytes(bytes: number): string {
  const safe = Number.isFinite(bytes) && bytes > 0 ? bytes : 0;
  if (safe < 1024) return `${safe.toFixed(safe === 0 ? 0 : 1)} B`;
  const kb = safe / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(1)} MB`;
  return `${(mb / 1024).toFixed(2)} GB`;
}

function parseBytesValue(raw: string | number | undefined): {
  bytes: number;
  label: string;
} {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return { bytes: raw, label: formatOpenVpnBytes(raw) };
  }
  const str = typeof raw === 'string' ? raw.trim() : '';
  if (!str || str === 'N/A') {
    return { bytes: 0, label: '0 B' };
  }
  const m = str.match(/^([\d.]+)\s*(B|KB|KiB|MB|MiB|GB|GiB|TB|TiB)?$/i);
  if (!m) {
    return { bytes: 0, label: str };
  }
  const num = Number(m[1]);
  if (!Number.isFinite(num)) {
    return { bytes: 0, label: str };
  }
  const unit = (m[2] || 'B').toUpperCase();
  const factor =
    unit === 'KB' || unit === 'KIB'
      ? 1024
      : unit === 'MB' || unit === 'MIB'
        ? 1024 ** 2
        : unit === 'GB' || unit === 'GIB'
          ? 1024 ** 3
          : unit === 'TB' || unit === 'TIB'
            ? 1024 ** 4
            : 1;
  return { bytes: num * factor, label: str };
}

function parseOpenVpnConfig(rawConfig?: string): Record<string, ParsedOpenVpnInterfaceCfg> {
  const result: Record<string, ParsedOpenVpnInterfaceCfg> = {};
  if (!rawConfig || typeof rawConfig !== 'string') return result;

  const headerRe = /openvpn\s+([^\s{]+)\s*\{/g;
  let match: RegExpExecArray | null;
  while ((match = headerRe.exec(rawConfig)) !== null) {
    const vtun = match[1];
    let depth = 1;
    let i = headerRe.lastIndex;
    while (i < rawConfig.length && depth > 0) {
      if (rawConfig[i] === '{') depth++;
      else if (rawConfig[i] === '}') depth--;
      i++;
    }
    const body = rawConfig.slice(headerRe.lastIndex, i - 1);
    const modeMatch = body.match(/^\s*mode\s+(server|client|site-to-site)\b/m);
    const descMatch = body.match(/^\s*description\s+(?:"([^"]*)"|([^\s]+))/m);
    const disabled = /^\s*disable\s*$/m.test(body);
    const maxConnMatch = body.match(/^\s*max-connections\s+(\d+)/m);
    const subnetMatch = body.match(/^\s*subnet\s+(\d+\.\d+\.\d+\.\d+\/\d+)/m);
    const remoteHostMatch = body.match(/^\s*remote-host\s+(?:"([^"]*)"|([^\s]+))/m);
    const remotePortMatch = body.match(/^\s*remote-port\s+(\d+)/m);
    const localPortMatch = body.match(/^\s*local-port\s+(\d+)/m);
    const clientBlocks = body.match(/^\s*client\s+[^\s{]+\s*\{/gm);

    result[vtun] = {
      vtun,
      mode: (modeMatch?.[1] as ParsedOpenVpnInterfaceCfg['mode']) ?? 'unknown',
      description: descMatch ? (descMatch[1] ?? descMatch[2] ?? '') : '',
      disabled,
      maxConnections: maxConnMatch ? Number(maxConnMatch[1]) : undefined,
      subnet: subnetMatch?.[1],
      remoteHost: remoteHostMatch ? (remoteHostMatch[1] ?? remoteHostMatch[2]) : undefined,
      remotePort: remotePortMatch?.[1],
      localPort: localPortMatch?.[1],
      configuredClientsCount: clientBlocks ? clientBlocks.length : 0,
    };
  }

  return result;
}

function normalizeStatus(rawState?: string, disabled?: boolean): OpenVpnStatus {
  if (disabled) return 'off';
  const upper = (rawState ?? '').trim().toUpperCase();
  return upper === 'UP' ? 'on' : 'off';
}

function formatEndpoint(host?: string, port?: string): string {
  const cleanHost = (host ?? '').trim().replace(/^udp[46]?:/i, '').replace(/^tcp[46]?:/i, '');
  const cleanPort = (port ?? '').trim();
  if (!cleanHost || cleanHost === 'N/A') return 'N/A';
  return cleanPort && cleanPort !== 'N/A' ? `${cleanHost}:${cleanPort}` : cleanHost;
}

function naturalCompare(a: string, b: string): number {
  return a.localeCompare(b, undefined, { numeric: true });
}

function mapConnectedClients(vtun: string, rawClients?: RawOpenvpnClient[]): OpenVpnConnectedClient[] {
  if (!Array.isArray(rawClients)) return [];
  return rawClients.map((c, idx) => {
    const name = (c.name ?? '').trim() || 'N/A';
    const remoteHost = formatEndpoint(c.remote_host, c.remote_port);
    const tunnel = (c.tunnel ?? '').trim();
    const localHostRaw = (c.local_host ?? '').trim();
    const localHost =
      localHostRaw && localHostRaw !== 'N/A'
        ? localHostRaw
        : tunnel && tunnel !== 'N/A'
          ? tunnel
          : 'N/A';
    const tx = parseBytesValue(c.tx_bytes);
    const rx = parseBytesValue(c.rx_bytes);
    const connectedSince = (c.online_since ?? c.connected_since ?? '').trim() || 'N/A';

    return {
      id: `${vtun}:${name}:${remoteHost}:${idx}`,
      name,
      remoteHost,
      localHost,
      txBytes: tx.bytes,
      txBytesLabel: tx.label,
      rxBytes: rx.bytes,
      rxBytesLabel: rx.label,
      connectedSince,
    };
  });
}

export function mapOpenVpnOverview(payload: OpenVpnGraphqlPayload): OpenVpnOverviewData {
  const cfgMap = parseOpenVpnConfig(
    payload.ovpnCfg?.success ? (payload.ovpnCfg.data?.result ?? undefined) : undefined,
  );

  const serverMap = new Map<string, RawOpenvpnEntry>();
  const clientMap = new Map<string, RawOpenvpnEntry>();
  const s2sMap = new Map<string, RawOpenvpnEntry>();

  if (payload.ovpnServer?.success && Array.isArray(payload.ovpnServer.data?.result)) {
    for (const entry of payload.ovpnServer.data.result) {
      if (entry.intf) serverMap.set(entry.intf, entry);
    }
  }
  if (payload.ovpnClient?.success && Array.isArray(payload.ovpnClient.data?.result)) {
    for (const entry of payload.ovpnClient.data.result) {
      if (entry.intf) clientMap.set(entry.intf, entry);
    }
  }
  if (payload.ovpnS2s?.success && Array.isArray(payload.ovpnS2s.data?.result)) {
    for (const entry of payload.ovpnS2s.data.result) {
      if (entry.intf) s2sMap.set(entry.intf, entry);
    }
  }

  // Merge config-only interfaces so disabled tunnels still appear
  const serverNames = new Set<string>(serverMap.keys());
  const clientNames = new Set<string>(clientMap.keys());
  const s2sNames = new Set<string>(s2sMap.keys());

  for (const cfg of Object.values(cfgMap)) {
    if (cfg.mode === 'server') serverNames.add(cfg.vtun);
    else if (cfg.mode === 'client') clientNames.add(cfg.vtun);
    else if (cfg.mode === 'site-to-site') s2sNames.add(cfg.vtun);
  }

  const servers: OpenVpnServerItem[] = Array.from(serverNames)
    .sort(naturalCompare)
    .map((vtun) => {
      const entry = serverMap.get(vtun);
      const cfg = cfgMap[vtun];
      const clients = mapConnectedClients(vtun, entry?.clients);
      const users =
        cfg?.maxConnections ||
        (Array.isArray(entry?.configured_clients) ? entry.configured_clients.length : 0) ||
        cfg?.configuredClientsCount ||
        (cfg?.subnet ? estimateIpv4PoolCapacity(cfg.subnet) : 0);

      return {
        vtun,
        users,
        activeUsers: clients.length,
        description: (entry?.description ?? '').trim() || cfg?.description || '',
        status: normalizeStatus(entry?.state, cfg?.disabled),
        clients,
      };
    });

  const clients: OpenVpnClientItem[] = Array.from(clientNames)
    .sort(naturalCompare)
    .map((vtun) => {
      const entry = clientMap.get(vtun);
      const cfg = cfgMap[vtun];
      const firstPeer = entry?.clients?.[0];
      const serverHost =
        (firstPeer?.remote_host ?? '').trim().replace(/^udp[46]?:/i, '') ||
        cfg?.remoteHost ||
        '—';

      return {
        vtun,
        server: serverHost,
        description: (entry?.description ?? '').trim() || cfg?.description || '',
        status: normalizeStatus(entry?.state, cfg?.disabled),
      };
    });

  const siteToSite: OpenVpnSiteToSiteItem[] = Array.from(s2sNames)
    .sort(naturalCompare)
    .map((vtun) => {
      const entry = s2sMap.get(vtun);
      const cfg = cfgMap[vtun];
      const firstPeer = entry?.clients?.[0];
      const remote =
        firstPeer?.remote_host && firstPeer.remote_host !== 'N/A'
          ? formatEndpoint(firstPeer.remote_host, firstPeer.remote_port ?? cfg?.remotePort)
          : formatEndpoint(cfg?.remoteHost, cfg?.remotePort);

      return {
        vtun,
        remote: remote === 'N/A' ? '—' : remote,
        description: (entry?.description ?? '').trim() || cfg?.description || '',
        status: normalizeStatus(entry?.state, cfg?.disabled),
      };
    });

  return { servers, clients, siteToSite };
}
