import type {
  VrfInterfaceSummary,
  VrfItem,
  VrfOverviewData,
} from '../types';
import {
  parseInterfaceTypesMap,
  parseInterfaceVrfMap,
  parseRoutingTablesConfig,
  parseVrfConfigDetailed,
} from './config';
import type { VyosGraphqlEnvelope } from './shared';

export interface VrfOverviewGraphqlPayload {
  ShowVrf?: VyosGraphqlEnvelope<unknown>;
  vrfCfg?: VyosGraphqlEnvelope<string>;
  ShowSummaryInterfaces?: VyosGraphqlEnvelope<
    Array<{
      ifname?: string;
      oper_state?: string;
      admin_state?: string;
      addr?: string[];
      description?: string;
      vrf?: string | null;
    }>
  >;
  ifCfg?: VyosGraphqlEnvelope<string>;
  staticCfg?: VyosGraphqlEnvelope<string>;
}

export function mapVrfOverview(payload: VrfOverviewGraphqlPayload): VrfOverviewData {
  const cfgVrfs = parseVrfConfigDetailed(
    payload.vrfCfg?.success ? payload.vrfCfg.data?.result ?? undefined : undefined,
  );
  const rawIfCfg = payload.ifCfg?.success ? payload.ifCfg.data?.result ?? undefined : undefined;
  const ifTypeMap = parseInterfaceTypesMap(rawIfCfg);
  const ifVrfFallbackMap = parseInterfaceVrfMap(rawIfCfg);

  const routingTables = parseRoutingTablesConfig(
    payload.staticCfg?.success ? payload.staticCfg.data?.result ?? undefined : undefined,
  );

  // ShowVrf returns string "VRF is not configured" when empty — guard with Array.isArray
  const runtimeRaw = payload.ShowVrf?.success ? payload.ShowVrf.data?.result : null;
  const runtimeStateMap = new Map<string, string>();
  if (Array.isArray(runtimeRaw)) {
    for (const entry of runtimeRaw as Array<{ ifname?: string; operstate?: string }>) {
      if (entry?.ifname) {
        runtimeStateMap.set(entry.ifname, String(entry.operstate || 'unknown').toLowerCase());
      }
    }
  }

  const rawIfList = payload.ShowSummaryInterfaces?.success
    ? payload.ShowSummaryInterfaces.data?.result
    : null;
  const interfaces: VrfInterfaceSummary[] = [];
  const membersByVrf = new Map<string, string[]>();

  if (Array.isArray(rawIfList)) {
    for (const entry of rawIfList) {
      const name = entry?.ifname;
      if (!name) continue;
      const vrf = entry.vrf ?? ifVrfFallbackMap[name] ?? null;
      interfaces.push({
        name,
        configType: ifTypeMap[name],
        adminUp: String(entry.admin_state || '').toLowerCase() !== 'down',
        operState: String(entry.oper_state || 'unknown').toLowerCase(),
        addresses: Array.isArray(entry.addr) ? entry.addr : [],
        description: entry.description || '',
        vrf,
      });
      if (vrf) {
        const list = membersByVrf.get(vrf) ?? [];
        if (!list.includes(name)) list.push(name);
        membersByVrf.set(vrf, list);
      }
    }
  } else {
    for (const [name, configType] of Object.entries(ifTypeMap)) {
      const vrf = ifVrfFallbackMap[name] ?? null;
      interfaces.push({
        name,
        configType,
        adminUp: true,
        operState: 'unknown',
        addresses: [],
        description: '',
        vrf,
      });
      if (vrf) {
        const list = membersByVrf.get(vrf) ?? [];
        if (!list.includes(name)) list.push(name);
        membersByVrf.set(vrf, list);
      }
    }
  }

  interfaces.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));

  const vrfs: VrfItem[] = cfgVrfs.map((cfg) => {
    const members = (membersByVrf.get(cfg.name) ?? []).sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true }),
    );
    const operState = cfg.disabled ? 'down' : runtimeStateMap.get(cfg.name) ?? 'unknown';
    return {
      name: cfg.name,
      tableId: cfg.tableId,
      tableName: undefined,
      disabled: cfg.disabled,
      operState,
      description: cfg.description,
      interfaces: members,
    };
  });

  return {
    vrfs,
    interfaces,
    routingTables,
  };
}

