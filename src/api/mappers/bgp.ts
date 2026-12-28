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

      neighbors.push({
        address,
        remoteAs: toNum(peer.remote_as ?? peer.remoteAs ?? detail?.remote_as, 0),
        msgRcvd: toNum(peer.msg_rcvd ?? peer.msgRcvd, 0),
        msgSent: toNum(peer.msg_sent ?? peer.msgSent, 0),
        inQ: toNum(peer.inq ?? peer.inQ, 0),
        outQ: toNum(peer.outq ?? peer.outQ, 0),
        uptime,
        uptimeMsec: toNum(peer.peer_uptime_msec ?? peer.peerUptimeMsec, 0),
        state,
        rawState: rawState || state,
        pfxRcd: toNum(peer.pfx_rcd ?? peer.pfxRcd, 0),
        pfxSnt: toNum(peer.pfx_snt ?? peer.pfxSnt, 0),
        description: toStr(peer.desc ?? detail?.nbr_desc),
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
      neighbors.push({
        address,
        remoteAs: toNum(rec.remote_as, 0),
        msgRcvd: 0,
        msgSent: 0,
        inQ: 0,
        outQ: 0,
        uptime: 'Never',
        uptimeMsec: 0,
        state: normalizePeerState(rawState),
        rawState: rawState || 'Down',
        pfxRcd: 0,
        pfxSnt: 0,
        description: toStr(rec.nbr_desc),
      });
    }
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

  const localAs = toNum(afSummary?.as, 0);
  const routerId = toStr(afSummary?.router_id ?? afSummary?.routerId);
  const configured = Boolean(localAs > 0 || routerId || neighbors.length > 0 || ribCount > 0);

  return {
    configured,
    routerId: routerId || '—',
    localAs,
    vrfId: toNum(afSummary?.vrf_id ?? afSummary?.vrfId, 0),
    ribCount,
    ipv4RibCount,
    ipv6RibCount,
    ribMemoryBytes,
    peerCount,
    peerMemoryBytes,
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
