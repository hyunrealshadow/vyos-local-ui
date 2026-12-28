import type {
  InterfaceDetailInfo,
  InterfaceTopologyEdge,
  InterfacesOverviewData,
  NetworkInterfaceCategory,
  NetworkInterfaceItem,
} from '../types';
import {
  parseInterfaceMembersMap,
  parseInterfaceTypesMap,
  parseInterfaceVrfMap,
  parseVrfConfigDetailed,
} from './config';
import type { VyosGraphqlEnvelope } from './shared';

export function mapInterfaceDetail(
  raw: unknown,
  fallbackName: string,
  configType?: string,
  vrfName?: string | null,
): InterfaceDetailInfo {
  const entry = Array.isArray(raw)
    ? (raw[0] as Record<string, unknown> | undefined)
    : raw && typeof raw === 'object'
      ? (raw as Record<string, unknown>)
      : undefined;
  const flags = Array.isArray(entry?.flags)
    ? (entry.flags as unknown[]).map((f) => String(f).toUpperCase())
    : [];
  const adminDisabled = flags.length > 0 && !flags.includes('UP');
  const operState = String(entry?.operstate || 'unknown').toLowerCase();
  const active = !adminDisabled && operState !== 'down';

  const addrInfo = Array.isArray(entry?.addr_info)
    ? (entry.addr_info as Array<{ local?: string; prefixlen?: number; scope?: string }>)
    : [];
  const globalAddrs = addrInfo
    .filter((a) => a.local && a.scope !== 'link')
    .map((a) => (a.prefixlen !== undefined ? `${a.local}/${a.prefixlen}` : String(a.local)));
  const allAddrs = addrInfo
    .filter((a) => a.local)
    .map((a) => (a.prefixlen !== undefined ? `${a.local}/${a.prefixlen}` : String(a.local)));
  const addresses = globalAddrs.length > 0 ? globalAddrs : allAddrs;

  const stats = (entry?.stats ?? {}) as {
    rx_bytes?: number;
    tx_bytes?: number;
    rx_errors?: number;
    tx_errors?: number;
  };
  const rxBytes = Number(stats.rx_bytes ?? 0);
  const txBytes = Number(stats.tx_bytes ?? 0);
  const rxErrors = Number(stats.rx_errors ?? 0);
  const txErrors = Number(stats.tx_errors ?? 0);
  const errors = rxErrors + txErrors;

  const connections: string[] = [];
  if (typeof entry?.master === 'string' && entry.master) connections.push(entry.master);
  if (vrfName && !connections.includes(vrfName)) connections.push(vrfName);
  if (typeof entry?.link === 'string' && entry.link && !connections.includes(entry.link)) {
    connections.push(entry.link);
  }

  return {
    name: typeof entry?.ifname === 'string' ? entry.ifname : fallbackName,
    configType,
    active,
    adminDisabled,
    operState,
    addresses,
    rxBytes,
    txBytes,
    rxErrors,
    txErrors,
    errors,
    description: typeof entry?.description === 'string' ? entry.description : '',
    vrf: vrfName ?? null,
    connections,
    mtu: typeof entry?.mtu === 'number' ? entry.mtu : undefined,
    mac: typeof entry?.address === 'string' ? entry.address : undefined,
  };
}


export interface InterfacesOverviewGraphqlPayload {
  ShowInterfaces?: VyosGraphqlEnvelope<unknown>;
  ifCfg?: VyosGraphqlEnvelope<string>;
  vrfCfg?: VyosGraphqlEnvelope<string>;
}

const CATEGORY_TIER: Record<NetworkInterfaceCategory, number> = {
  interface: 0,
  bond: 1,
  bridge: 2,
};

function resolveInterfaceCategory(name: string, configType?: string): NetworkInterfaceCategory {
  if (configType === 'bonding' || /^bond/i.test(name)) return 'bond';
  if (configType === 'bridge' || /^br\d|^bridge/i.test(name)) return 'bridge';
  return 'interface';
}

function inferInterfaceConfigType(name: string): string | undefined {
  if (name === 'lo') return 'loopback';
  if (/^eth\d/i.test(name)) return 'ethernet';
  if (/^bond\d/i.test(name)) return 'bonding';
  if (/^br\d/i.test(name)) return 'bridge';
  if (/^dum\d/i.test(name)) return 'dummy';
  if (/^wg\d/i.test(name)) return 'wireguard';
  if (/^vtun\d/i.test(name)) return 'openvpn';
  if (/^pppoe\d/i.test(name)) return 'pppoe';
  return undefined;
}

export function mapInterfacesOverview(
  payload: InterfacesOverviewGraphqlPayload,
): InterfacesOverviewData {
  const vrfRaw = payload.vrfCfg?.success ? payload.vrfCfg.data?.result ?? undefined : undefined;
  const ifRaw = payload.ifCfg?.success ? payload.ifCfg.data?.result ?? undefined : undefined;

  const vrfNames = new Set(parseVrfConfigDetailed(vrfRaw).map((v) => v.name));
  const ifTypeMap = parseInterfaceTypesMap(ifRaw);
  const ifVrfMap = parseInterfaceVrfMap(ifRaw);
  const membersMap = parseInterfaceMembersMap(ifRaw);

  const rawList = payload.ShowInterfaces?.success ? payload.ShowInterfaces.data?.result : null;
  const items: NetworkInterfaceItem[] = [];
  const itemMap = new Map<string, NetworkInterfaceItem>();
  const connMap = new Map<string, Set<string>>();

  if (Array.isArray(rawList)) {
    for (const raw of rawList) {
      if (!raw || typeof raw !== 'object') continue;
      const entry = raw as Record<string, unknown>;
      const name = typeof entry.ifname === 'string' ? entry.ifname : '';
      if (!name) continue;
      if (vrfNames.has(name)) continue;
      if (/^(pim6?reg|tunl|gre|erspan)/i.test(name)) continue;

      const flags = Array.isArray(entry.flags)
        ? (entry.flags as unknown[]).map((f) => String(f).toUpperCase())
        : [];
      const adminDisabled = flags.length > 0 && !flags.includes('UP');
      const operState = String(entry.operstate || 'unknown').toLowerCase();
      const active = !adminDisabled && operState !== 'down';

      const addrInfo = Array.isArray(entry.addr_info)
        ? (entry.addr_info as Array<{ local?: string; prefixlen?: number; scope?: string }>)
        : [];
      const globalAddrs = addrInfo
        .filter((a) => a.local && a.scope !== 'link')
        .map((a) => (a.prefixlen !== undefined ? `${a.local}/${a.prefixlen}` : String(a.local)));
      const allAddrs = addrInfo
        .filter((a) => a.local)
        .map((a) => (a.prefixlen !== undefined ? `${a.local}/${a.prefixlen}` : String(a.local)));
      const addresses = globalAddrs.length > 0 ? globalAddrs : allAddrs;

      const stats = (entry.stats ?? {}) as {
        rx_bytes?: number;
        tx_bytes?: number;
        rx_errors?: number;
        tx_errors?: number;
      };
      const rxBytes = Number(stats.rx_bytes ?? 0);
      const txBytes = Number(stats.tx_bytes ?? 0);
      const rxErrors = Number(stats.rx_errors ?? 0);
      const txErrors = Number(stats.tx_errors ?? 0);

      let configType: string | undefined = ifTypeMap[name];
      if (!configType && name.includes('.')) {
        const baseName = name.split('.')[0];
        if (ifTypeMap[baseName]) configType = ifTypeMap[baseName];
      }
      if (!configType) {
        configType = inferInterfaceConfigType(name);
      }

      const category = resolveInterfaceCategory(name, configType);
      const rawMaster = typeof entry.master === 'string' && entry.master ? entry.master : undefined;
      const vrf =
        rawMaster && vrfNames.has(rawMaster) ? rawMaster : ifVrfMap[name] ?? null;
      const master = rawMaster && !vrfNames.has(rawMaster) ? rawMaster : undefined;
      const link = typeof entry.link === 'string' && entry.link ? entry.link : undefined;

      const item: NetworkInterfaceItem = {
        name,
        category,
        configType,
        active,
        adminDisabled,
        operState,
        addresses,
        rxBytes,
        txBytes,
        rxErrors,
        txErrors,
        errors: rxErrors + txErrors,
        description: typeof entry.description === 'string' ? entry.description : '',
        vrf,
        master,
        link,
        connections: [],
        mtu: typeof entry.mtu === 'number' ? entry.mtu : undefined,
        mac: typeof entry.address === 'string' ? entry.address : undefined,
      };
      items.push(item);
      itemMap.set(name, item);
      connMap.set(name, new Set<string>());
    }
  }

  const edgeKeys = new Set<string>();
  const edges: InterfaceTopologyEdge[] = [];

  const connect = (a: string, b: string) => {
    if (!a || !b || a === b) return;
    const itemA = itemMap.get(a);
    const itemB = itemMap.get(b);
    if (!itemA || !itemB) return;

    connMap.get(a)?.add(b);
    connMap.get(b)?.add(a);

    const tierA = CATEGORY_TIER[itemA.category];
    const tierB = CATEGORY_TIER[itemB.category];
    let from = a;
    let to = b;
    if (tierB < tierA || (tierA === tierB && b.localeCompare(a, undefined, { numeric: true }) < 0)) {
      from = b;
      to = a;
    }
    const edgeId = `${from}->${to}`;
    if (!edgeKeys.has(edgeId)) {
      edgeKeys.add(edgeId);
      edges.push({ id: edgeId, from, to });
    }
  };

  for (const item of items) {
    if (item.master) connect(item.name, item.master);
    if (item.link) connect(item.name, item.link);
  }
  for (const [parent, members] of Object.entries(membersMap)) {
    for (const member of members) {
      connect(member, parent);
    }
  }

  for (const item of items) {
    const conns = Array.from(connMap.get(item.name) ?? []).sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true }),
    );
    item.connections = conns;
  }

  items.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  return { interfaces: items, edges };
}

