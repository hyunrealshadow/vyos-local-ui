import type { RoutingTableInfo, VrfSummary } from '../types';

export function parseRoutingTablesConfig(rawConfig?: string): RoutingTableInfo[] {
  const tables: RoutingTableInfo[] = [{ id: 0, name: 'Default', isDefault: true }];
  if (!rawConfig || typeof rawConfig !== 'string') return tables;

  const headerRe = /\btable\s+(\d+)\s*\{/g;
  let match: RegExpExecArray | null;
  const seen = new Set<number>([0]);

  while ((match = headerRe.exec(rawConfig)) !== null) {
    const id = Number(match[1]);
    let depth = 1;
    let i = headerRe.lastIndex;
    while (i < rawConfig.length && depth > 0) {
      if (rawConfig[i] === '{') depth++;
      else if (rawConfig[i] === '}') depth--;
      i++;
    }
    const body = rawConfig.slice(headerRe.lastIndex, i - 1);
    headerRe.lastIndex = i;
    if (!Number.isInteger(id) || seen.has(id)) continue;
    seen.add(id);

    const descMatch = body.match(/description\s+(?:"([^"]*)"|([^\s]+))/);
    const name = (descMatch ? (descMatch[1] ?? descMatch[2]) : '')?.trim() || `Table ${id}`;
    tables.push({ id, name });
  }

  return tables.sort((a, b) => a.id - b.id);
}

export function mergeRoutingTables(
  staticRaw?: string,
  vrfRaw?: string,
): RoutingTableInfo[] {
  const staticTables = parseRoutingTablesConfig(staticRaw);
  const vrfs = parseVrfConfigDetailed(vrfRaw);
  const vrfTableIds = new Set(
    vrfs.filter((v) => v.tableId > 0).map((v) => v.tableId),
  );

  const standaloneStatic = staticTables.filter(
    (tbl) => !tbl.isDefault && !vrfTableIds.has(tbl.id),
  );

  const vrfTables: RoutingTableInfo[] = vrfs
    .filter((v) => v.tableId > 0)
    .sort((a, b) => a.tableId - b.tableId)
    .map((v) => ({
      id: v.tableId,
      name: v.name,
      vrfName: v.name,
      vrfDisabled: v.disabled,
    }));

  return [
    { id: 0, name: 'Default', isDefault: true },
    ...standaloneStatic,
    ...vrfTables,
  ];
}

export function parseInterfaceNamesConfig(rawConfig?: string): string[] {
  if (!rawConfig || typeof rawConfig !== 'string') return [];
  const names = new Set<string>();
  const lines = rawConfig.split(/\r?\n/);
  const topRe = /^\s*(?:ethernet|dummy|loopback|bonding|bridge|openvpn|wireguard|tunnel|vti|vxlan|pppoe|pseudo-ethernet|macsec|geneve|l2tpv3|input|wwan)\s+([^\s{]+)\s*\{/;
  for (const line of lines) {
    const m = line.match(topRe);
    if (m?.[1]) names.add(m[1]);
  }
  return Array.from(names).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}

export function parseVrfConfig(rawConfig?: string): VrfSummary[] {
  return parseVrfConfigDetailed(rawConfig).map((v) => ({
    name: v.name,
    tableId: v.tableId > 0 ? String(v.tableId) : undefined,
  }));
}

const IFACE_TYPE_PATTERN =
  'ethernet|dummy|loopback|bonding|bridge|openvpn|wireguard|tunnel|vti|vxlan|pppoe|pseudo-ethernet|macsec|geneve|l2tpv3|input|wwan';

export function parseInterfaceTypesMap(rawConfig?: string): Record<string, string> {
  const map: Record<string, string> = {};
  if (!rawConfig || typeof rawConfig !== 'string') return map;
  const headerRe = new RegExp(`(?:^|\\n)\\s*(${IFACE_TYPE_PATTERN})\\s+([^\\s{]+)\\s*\\{`, 'g');
  let match: RegExpExecArray | null;
  while ((match = headerRe.exec(rawConfig)) !== null) {
    const configType = match[1];
    const ifName = match[2];
    map[ifName] = configType;
    let depth = 1;
    let i = headerRe.lastIndex;
    while (i < rawConfig.length && depth > 0) {
      if (rawConfig[i] === '{') depth++;
      else if (rawConfig[i] === '}') depth--;
      i++;
    }
    headerRe.lastIndex = i;
  }
  return map;
}

export function parseInterfaceVrfMap(rawConfig?: string): Record<string, string> {
  const map: Record<string, string> = {};
  if (!rawConfig || typeof rawConfig !== 'string') return map;
  const headerRe = new RegExp(`(?:^|\\n)\\s*(${IFACE_TYPE_PATTERN})\\s+([^\\s{]+)\\s*\\{`, 'g');
  let match: RegExpExecArray | null;
  while ((match = headerRe.exec(rawConfig)) !== null) {
    const ifName = match[2];
    let depth = 1;
    let i = headerRe.lastIndex;
    while (i < rawConfig.length && depth > 0) {
      if (rawConfig[i] === '{') depth++;
      else if (rawConfig[i] === '}') depth--;
      i++;
    }
    const body = rawConfig.slice(headerRe.lastIndex, i - 1);
    headerRe.lastIndex = i;
    const vrfMatch = body.match(/^\s*vrf\s+(?:"([^"]+)"|([^\s]+))/m);
    if (vrfMatch) {
      map[ifName] = vrfMatch[1] ?? vrfMatch[2];
    }
  }
  return map;
}

export function parseVrfConfigDetailed(
  rawConfig?: string,
): Array<{ name: string; tableId: number; disabled: boolean; description?: string }> {
  if (!rawConfig || typeof rawConfig !== 'string') return [];
  const vrfs: Array<{ name: string; tableId: number; disabled: boolean; description?: string }> =
    [];
  const headerRe = /(?:^|\n)\s*name\s+([^\s{]+)\s*\{/g;
  let match: RegExpExecArray | null;
  while ((match = headerRe.exec(rawConfig)) !== null) {
    const name = match[1];
    let depth = 1;
    let i = headerRe.lastIndex;
    while (i < rawConfig.length && depth > 0) {
      if (rawConfig[i] === '{') depth++;
      else if (rawConfig[i] === '}') depth--;
      i++;
    }
    const body = rawConfig.slice(headerRe.lastIndex, i - 1);
    headerRe.lastIndex = i;
    const tableMatch = body.match(/^\s*table\s+(\d+)/m);
    const descMatch = body.match(/^\s*description\s+(?:"([^"]*)"|([^\s]+))/m);
    const disabled = /^\s*disable\s*$/m.test(body);
    vrfs.push({
      name,
      tableId: tableMatch ? Number(tableMatch[1]) : 0,
      disabled,
      description: descMatch ? (descMatch[1] ?? descMatch[2]) : undefined,
    });
  }
  return vrfs;
}


export function parseInterfaceMembersMap(rawConfig?: string): Record<string, string[]> {
  const map: Record<string, string[]> = {};
  if (!rawConfig || typeof rawConfig !== 'string') return map;
  const headerRe = /(?:^|\n)\s*(bonding|bridge)\s+([^\s{]+)\s*\{/g;
  let match: RegExpExecArray | null;
  while ((match = headerRe.exec(rawConfig)) !== null) {
    const parentName = match[2];
    let depth = 1;
    let i = headerRe.lastIndex;
    while (i < rawConfig.length && depth > 0) {
      if (rawConfig[i] === '{') depth++;
      else if (rawConfig[i] === '}') depth--;
      i++;
    }
    const body = rawConfig.slice(headerRe.lastIndex, i - 1);
    headerRe.lastIndex = i;
    const members: string[] = [];
    const memberRe = /member\s*\{([^}]*)\}/g;
    let mMatch: RegExpExecArray | null;
    while ((mMatch = memberRe.exec(body)) !== null) {
      const ifRe = /\binterface\s+(?:"([^"]+)"|([^\s{}]+))/g;
      let iMatch: RegExpExecArray | null;
      while ((iMatch = ifRe.exec(mMatch[1])) !== null) {
        const name = iMatch[1] ?? iMatch[2];
        if (name && !members.includes(name)) members.push(name);
      }
    }
    if (members.length > 0) {
      map[parentName] = members;
    }
  }
  return map;
}

