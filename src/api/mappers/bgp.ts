import type {
  BgpNeighborItem,
  BgpOverviewData,
  BgpPeerState,
  BgpRouteFamily,
  BgpRouteItem,
  BgpRoutesData,
} from '../types';
import type { VyosGraphqlEnvelope } from './shared';

type RawRecord = Record<string, unknown>;

export interface BgpOverviewGraphqlPayload {
  ShowSummaryBgp?: VyosGraphqlEnvelope<RawRecord>;
  ShowNeighborsBgp?: VyosGraphqlEnvelope<unknown[]>;
  bgpCfg?: VyosGraphqlEnvelope<string>;
}

interface ParsedBgpNeighborCfg {
  address: string;
  remoteAs: number;
  description: string;
  shutdown: boolean;
  updateSource?: string;
  ebgpMultihop?: number;
  ipv4Unicast: boolean;
  ipv6Unicast: boolean;
}

interface ParsedBgpConfig {
  systemAs: number;
  routerId: string;
  ipv4Networks: string[];
  ipv6Networks: string[];
  neighbors: Map<string, ParsedBgpNeighborCfg>;
}

function unquote(val: string): string {
  const t = val.trim();
  if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
    return t.slice(1, -1);
  }
  return t;
}

function parseBgpConfig(raw?: string): ParsedBgpConfig {
  const result: ParsedBgpConfig = {
    systemAs: 0,
    routerId: '',
    ipv4Networks: [],
    ipv6Networks: [],
    neighbors: new Map(),
  };
  if (!raw || typeof raw !== 'string') return result;

  const stack: string[] = [];
  let currentNeighbor: ParsedBgpNeighborCfg | null = null;

  for (const rawLine of raw.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;

    if (line === '}') {
      const closed = stack.pop();
      if (closed?.startsWith('neighbor:')) {
        if (currentNeighbor) {
          result.neighbors.set(currentNeighbor.address, currentNeighbor);
          currentNeighbor = null;
        }
      }
      continue;
    }

    if (line.endsWith('{')) {
      const header = line.slice(0, -1).trim();
      const parts = header.split(/\s+/);

      if (parts[0] === 'neighbor' && parts[1] && stack.length === 0) {
        const addr = unquote(parts[1]);
        currentNeighbor = {
          address: addr,
          remoteAs: 0,
          description: '',
          shutdown: false,
          ipv4Unicast: false,
          ipv6Unicast: false,
        };
        stack.push(`neighbor:${addr}`);
        continue;
      }

      if (currentNeighbor && stack.length === 2 && stack[1] === 'address-family') {
        if (parts[0] === 'ipv4-unicast') currentNeighbor.ipv4Unicast = true;
        if (parts[0] === 'ipv6-unicast') currentNeighbor.ipv6Unicast = true;
      }

      if (
        !currentNeighbor &&
        stack.length === 2 &&
        stack[0] === 'address-family' &&
        parts[0] === 'network' &&
        parts[1]
      ) {
        const cidr = unquote(parts[1]);
        if (stack[1] === 'ipv4-unicast' && !result.ipv4Networks.includes(cidr)) {
          result.ipv4Networks.push(cidr);
        } else if (stack[1] === 'ipv6-unicast' && !result.ipv6Networks.includes(cidr)) {
          result.ipv6Networks.push(cidr);
        }
      }

      stack.push(parts[0] || header);
      continue;
    }

    // Leaf lines
    const tokens = line.split(/\s+/);
    const key = tokens[0];
    const rest = unquote(line.slice(key.length).trim());

    if (stack.length === 0 && key === 'system-as') {
      result.systemAs = toNum(rest, 0);
      continue;
    }

    if (stack.length === 1 && stack[0] === 'parameters' && key === 'router-id') {
      result.routerId = rest;
      continue;
    }

    if (currentNeighbor && stack.length === 1) {
      if (key === 'remote-as') currentNeighbor.remoteAs = toNum(rest, 0);
      else if (key === 'description') currentNeighbor.description = rest;
      else if (key === 'update-source') currentNeighbor.updateSource = rest;
      else if (key === 'ebgp-multihop') {
        const n = toNum(rest, 0);
        if (n > 0) currentNeighbor.ebgpMultihop = n;
      } else if (key === 'shutdown') {
        currentNeighbor.shutdown = true;
      }
      continue;
    }

    if (currentNeighbor && stack.length === 2 && stack[1] === 'address-family') {
      if (key === 'ipv4-unicast') currentNeighbor.ipv4Unicast = true;
      if (key === 'ipv6-unicast') currentNeighbor.ipv6Unicast = true;
    }
  }

  return result;
}

export interface BgpRoutesGraphqlPayload {
  ShowBgp?: VyosGraphqlEnvelope<unknown[]>;
}

function toNum(val: unknown, fallback = 0): number {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string' && val.trim() !== '') {
    const n = Number(val);
    if (Number.isFinite(n)) return n;
  }
  return fallback;
}

function toStr(val: unknown, fallback = ''): string {
  if (typeof val === 'string') return val.trim();
  if (typeof val === 'number' || typeof val === 'boolean') return String(val);
  return fallback;
}

export function formatBgpMemory(bytes: number): string {
  const safe = Number.isFinite(bytes) && bytes > 0 ? bytes : 0;
  if (safe < 1024) return `${safe} bytes`;
  if (safe < 1024 * 1024) return `${Math.round(safe / 1024)} KiB`;
  return `${(safe / (1024 * 1024)).toFixed(1)} MiB`;
}

function normalizePeerState(rawState: unknown): BgpPeerState {
  const str = toStr(rawState);
  if (!str) return 'Down';
  // FRR summary puts numeric prefix count as state when Established
  if (/^\d+$/.test(str)) return 'Established';
  const lower = str.toLowerCase();
  if (lower.includes('admin') || lower === 'disabled') return 'Disabled';
  if (lower === 'established') return 'Established';
  if (lower === 'active') return 'Active';
  if (lower === 'connect') return 'Connect';
  if (lower === 'idle') return 'Idle';
  if (lower === 'opensent') return 'OpenSent';
  if (lower === 'openconfirm') return 'OpenConfirm';
  return 'Down';
}

function normalizePeerKey(key: string, idType?: string): string {
  if (key.includes('.') || key.includes(':')) return key;
  if (idType === 'ipv4' || /^\d+_\d+_\d+_\d+$/.test(key)) {
    return key.replace(/_/g, '.');
  }
  if (idType === 'ipv6') {
    return key.replace(/_/g, ':');
  }
  return key;
}

function deriveStatus(raw: RawRecord): { statusCode: string; statusFlags: string[] } {
  const flags: string[] = [];
  const isBest = Boolean(raw.bestpath ?? raw.bestPath);
  const isBestExternal = Boolean(raw.best_external ?? raw.bestExternal);
  const isValid = Boolean(raw.valid);
  const isMultipath = Boolean(raw.multipath);
  const isStale = Boolean(raw.stale);

  const peerObj = (raw.peer as RawRecord | undefined) ?? undefined;
  const peerType = toStr(peerObj?.type ?? raw.path_from ?? raw.pathFrom).toLowerCase();

  if (isBest) flags.push('B');
  if (peerType === 'external') {
    flags.push('E');
  } else if (peerType === 'internal') {
    flags.push('I');
  }
  if (isBestExternal) flags.push('x');
  if (isMultipath) flags.push('M');
  if (isStale) flags.push('S');
  if (flags.length === 0 && isValid) flags.push('V');

  const statusCode = flags.length > 0 ? flags.join('') : '—';
  return { statusCode, statusFlags: flags };
}

function normalizeAsPath(raw: RawRecord): string {
  const aspathObj = raw.aspath;
  if (typeof aspathObj === 'string') {
    const trimmed = aspathObj.trim();
    return trimmed ? trimmed.split(/\s+/).join(', ') : '—';
  }
  if (aspathObj && typeof aspathObj === 'object') {
    const str = toStr((aspathObj as RawRecord).string);
    return str ? str.split(/\s+/).join(', ') : '—';
  }
  const pathStr = toStr(raw.path);
  return pathStr ? pathStr.split(/\s+/).join(', ') : '—';
}

function normalizeOrigin(raw: RawRecord): string {
  const origin = toStr(raw.origin);
  if (!origin) return '—';
  if (origin.toLowerCase() === 'igp') return 'IGP';
  if (origin.toLowerCase() === 'egp') return 'EGP';
  if (origin.toLowerCase() === 'incomplete') return 'Incomplete';
  return origin;
}

function mapRoutes(rawList: unknown, family: 'ipv4' | 'ipv6'): BgpRouteItem[] {
  if (!Array.isArray(rawList)) return [];
  const routes: BgpRouteItem[] = [];

  for (let i = 0; i < rawList.length; i += 1) {
    const item = rawList[i];
    if (!item || typeof item !== 'object') continue;
    const raw = item as RawRecord;

    const network =
      toStr(raw.route_key) ||
      toStr(raw.network) ||
      toStr(raw.prefix);
    if (!network) continue;

    const nexthops = Array.isArray(raw.nexthops) ? (raw.nexthops as RawRecord[]) : [];
    const firstNh = nexthops[0];
    const nextHop =
      toStr(firstNh?.ip) ||
      toStr(raw.nexthop) ||
      toStr(raw.next_hop) ||
      '—';

    const peerObj = (raw.peer as RawRecord | undefined) ?? undefined;
    const peerIp = toStr(peerObj?.peer_ip ?? peerObj?.peerIp ?? raw.peer_ip);
    const peerId = toStr(peerObj?.peer_id ?? peerObj?.peerId ?? raw.peer_id);
    const remoteAs = toStr(peerObj?.remote_as ?? raw.remote_as);
    const learned = peerIp
      ? remoteAs
        ? `${peerIp} (${remoteAs})`
        : peerIp
      : peerId || 'Local';

    const lastUpdateObj = (raw.last_update as RawRecord | undefined) ?? undefined;
    const lastUpdateEpochRaw =
      lastUpdateObj?.epoch ?? raw.lastUpdateEpoch ?? raw.last_update_epoch;
    const lastUpdateEpoch =
      lastUpdateEpochRaw !== undefined ? toNum(lastUpdateEpochRaw, 0) || undefined : undefined;

    const { statusCode, statusFlags } = deriveStatus(raw);

    routes.push({
      id: `${family}:${network}:${nextHop}:${peerIp || peerId}:${i}`,
      family,
      statusCode,
      statusFlags,
      network,
      nextHop,
      learned,
      metric: toNum(raw.med ?? raw.metric, 0),
      locPrf: toNum(raw.locprf ?? raw.local_pref ?? raw.loc_prf, 100),
      weight: toNum(raw.weight, 0),
      path: normalizeAsPath(raw),
      origin: normalizeOrigin(raw),
      roa: toStr(raw.rpki_validation_state ?? raw.roa) || '—',
      lastUpdateEpoch,
    });
  }

  return routes;
}

export function mapBgpOverview(payload: BgpOverviewGraphqlPayload): BgpOverviewData {
  const cfgRaw = payload.bgpCfg?.success ? payload.bgpCfg.data?.result : undefined;
  const parsedCfg = parseBgpConfig(typeof cfgRaw === 'string' ? cfgRaw : undefined);

  const summaryRoot = payload.ShowSummaryBgp?.success
    ? payload.ShowSummaryBgp.data?.result
    : undefined;

  const v4Summary =
    (summaryRoot?.ipv4_unicast as RawRecord | undefined) ??
    (summaryRoot?.ipv4Unicast as RawRecord | undefined);
  const v6Summary =
    (summaryRoot?.ipv6_unicast as RawRecord | undefined) ??
    (summaryRoot?.ipv6Unicast as RawRecord | undefined);
  const afSummary = v4Summary ?? v6Summary;

  const neighborDetailsRaw = payload.ShowNeighborsBgp?.success
    ? payload.ShowNeighborsBgp.data?.result
    : undefined;
  const detailByKey = new Map<string, RawRecord>();
  const detailList = Array.isArray(neighborDetailsRaw) ? neighborDetailsRaw : [];

  for (const item of detailList) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as RawRecord;
    const addr = toStr(rec.neighbor_addr ?? rec.neighbor);
    if (!addr) continue;
    detailByKey.set(addr, rec);
    detailByKey.set(addr.replace(/[.:]/g, '_'), rec);
  }

  const neighbors: BgpNeighborItem[] = [];
  const seenAddresses = new Set<string>();
  const peerSources = [
    (v4Summary?.peers as RawRecord | undefined) ?? undefined,
    (v6Summary?.peers as RawRecord | undefined) ?? undefined,
  ];

  for (const rawPeers of peerSources) {
    if (!rawPeers || typeof rawPeers !== 'object') continue;
    for (const [peerKey, peerVal] of Object.entries(rawPeers)) {
      if (!peerVal || typeof peerVal !== 'object') continue;
      const peer = peerVal as RawRecord;
      const detail = detailByKey.get(peerKey);
      const idType = toStr(peer.id_type ?? peer.idType);
      const address =
        toStr(detail?.neighbor_addr) || normalizePeerKey(peerKey, idType);
      if (seenAddresses.has(address)) continue;
      seenAddresses.add(address);

      const rawState = toStr(peer.state ?? detail?.bgp_state);
      const state = normalizePeerState(rawState);
      const uptimeRaw = toStr(peer.peer_uptime ?? peer.peerUptime);
      const uptime = !uptimeRaw || uptimeRaw.toLowerCase() === 'never' ? 'Never' : uptimeRaw;

      const cfg = parsedCfg.neighbors.get(address);
      const isAdminDisabled = Boolean(cfg?.shutdown) || state === 'Disabled';

      neighbors.push({
        address,
        remoteAs: toNum(peer.remote_as ?? peer.remoteAs ?? detail?.remote_as, cfg?.remoteAs ?? 0),
        msgRcvd: toNum(peer.msg_rcvd ?? peer.msgRcvd, 0),
        msgSent: toNum(peer.msg_sent ?? peer.msgSent, 0),
        inQ: toNum(peer.inq ?? peer.inQ, 0),
        outQ: toNum(peer.outq ?? peer.outQ, 0),
        uptime,
        uptimeMsec: toNum(peer.peer_uptime_msec ?? peer.peerUptimeMsec, 0),
        state: isAdminDisabled ? 'Disabled' : state,
        rawState: rawState || state,
        pfxRcd: toNum(peer.pfx_rcd ?? peer.pfxRcd, 0),
        pfxSnt: toNum(peer.pfx_snt ?? peer.pfxSnt, 0),
        description: toStr(peer.desc ?? detail?.nbr_desc) || cfg?.description || '',
        adminDisabled: isAdminDisabled,
        updateSource: cfg?.updateSource,
        ebgpMultihop: cfg?.ebgpMultihop,
        ipv4Unicast: cfg ? cfg.ipv4Unicast : !address.includes(':'),
        ipv6Unicast: cfg ? cfg.ipv6Unicast : address.includes(':'),
        configured: Boolean(cfg),
      });
    }
  }

  if (neighbors.length === 0 && detailList.length > 0) {
    for (const item of detailList) {
      if (!item || typeof item !== 'object') continue;
      const rec = item as RawRecord;
      const address = toStr(rec.neighbor_addr ?? rec.neighbor);
      if (!address || seenAddresses.has(address)) continue;
      seenAddresses.add(address);
      const rawState = toStr(rec.bgp_state);
      const cfg = parsedCfg.neighbors.get(address);
      const state = normalizePeerState(rawState);
      const isAdminDisabled = Boolean(cfg?.shutdown) || state === 'Disabled';
      neighbors.push({
        address,
        remoteAs: toNum(rec.remote_as, cfg?.remoteAs ?? 0),
        msgRcvd: 0,
        msgSent: 0,
        inQ: 0,
        outQ: 0,
        uptime: 'Never',
        uptimeMsec: 0,
        state: isAdminDisabled ? 'Disabled' : state,
        rawState: rawState || 'Down',
        pfxRcd: 0,
        pfxSnt: 0,
        description: toStr(rec.nbr_desc) || cfg?.description || '',
        adminDisabled: isAdminDisabled,
        updateSource: cfg?.updateSource,
        ebgpMultihop: cfg?.ebgpMultihop,
        ipv4Unicast: cfg ? cfg.ipv4Unicast : !address.includes(':'),
        ipv6Unicast: cfg ? cfg.ipv6Unicast : address.includes(':'),
        configured: Boolean(cfg),
      });
    }
  }

  // Append configured neighbors not yet present in FRR summary (e.g. freshly created or shutdown)
  for (const cfg of parsedCfg.neighbors.values()) {
    if (seenAddresses.has(cfg.address)) continue;
    seenAddresses.add(cfg.address);
    neighbors.push({
      address: cfg.address,
      remoteAs: cfg.remoteAs,
      msgRcvd: 0,
      msgSent: 0,
      inQ: 0,
      outQ: 0,
      uptime: 'Never',
      uptimeMsec: 0,
      state: cfg.shutdown ? 'Disabled' : 'Idle',
      rawState: cfg.shutdown ? 'Admin' : 'Idle',
      pfxRcd: 0,
      pfxSnt: 0,
      description: cfg.description,
      adminDisabled: cfg.shutdown,
      updateSource: cfg.updateSource,
      ebgpMultihop: cfg.ebgpMultihop,
      ipv4Unicast: cfg.ipv4Unicast,
      ipv6Unicast: cfg.ipv6Unicast,
      configured: true,
    });
  }

  const ipv4RibCount = toNum(v4Summary?.rib_count ?? v4Summary?.ribCount, 0);
  const ipv6RibCount = toNum(v6Summary?.rib_count ?? v6Summary?.ribCount, 0);
  const ribCount = ipv4RibCount + ipv6RibCount;
  const ribMemoryBytes =
    toNum(v4Summary?.rib_memory ?? v4Summary?.ribMemory, 0) +
    toNum(v6Summary?.rib_memory ?? v6Summary?.ribMemory, 0);
  const peerCount = Math.max(
    toNum(v4Summary?.peer_count ?? v4Summary?.peerCount, 0),
    toNum(v6Summary?.peer_count ?? v6Summary?.peerCount, 0),
    neighbors.length,
  );
  const peerMemoryBytes =
    toNum(v4Summary?.peer_memory ?? v4Summary?.peerMemory, 0) +
    toNum(v6Summary?.peer_memory ?? v6Summary?.peerMemory, 0);

  const localAs = toNum(afSummary?.as, 0) || parsedCfg.systemAs;
  const frrRouterId = toStr(afSummary?.router_id ?? afSummary?.routerId);
  const routerId = frrRouterId || parsedCfg.routerId;
  const configured = Boolean(
    localAs > 0 ||
      parsedCfg.systemAs > 0 ||
      parsedCfg.routerId ||
      routerId ||
      neighbors.length > 0 ||
      parsedCfg.neighbors.size > 0 ||
      ribCount > 0,
  );

  return {
    configured,
    routerId: routerId || '—',
    configRouterId: parsedCfg.routerId,
    localAs,
    vrfId: toNum(afSummary?.vrf_id ?? afSummary?.vrfId, 0),
    ribCount,
    ipv4RibCount,
    ipv6RibCount,
    ribMemoryBytes,
    peerCount,
    peerMemoryBytes,
    ipv4Networks: parsedCfg.ipv4Networks,
    ipv6Networks: parsedCfg.ipv6Networks,
    neighbors,
  };
}

export function mapBgpRoutes(
  payload: BgpRoutesGraphqlPayload,
  family: BgpRouteFamily,
): BgpRoutesData {
  const routes = payload.ShowBgp?.success
    ? mapRoutes(payload.ShowBgp.data?.result, family)
    : [];

  let latestEpoch: number | undefined;
  for (const r of routes) {
    if (r.lastUpdateEpoch && (!latestEpoch || r.lastUpdateEpoch > latestEpoch)) {
      latestEpoch = r.lastUpdateEpoch;
    }
  }

  return {
    family,
    routes,
    lastUpdateEpoch: latestEpoch,
  };
}
