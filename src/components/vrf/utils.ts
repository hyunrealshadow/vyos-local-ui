import type { VrfItem } from '@/api/types';

export const VRF_RESERVED_NAMES = new Set([
  'add',
  'all',
  'broadcast',
  'default',
  'delete',
  'dev',
  'down',
  'get',
  'inet',
  'mti',
  'link',
  'type',
  'up',
  'vrf',
]);

export const VRF_RESERVED_TABLE_IDS = new Set([253, 254, 255]);

export type VrfNameError =
  | 'empty'
  | 'spaces'
  | 'format'
  | 'reserved'
  | 'exists'
  | 'interfaceConflict'
  | null;

export type VrfTableError = 'invalid' | 'reserved' | 'used' | null;

export type VrfSortField = 'name' | 'table' | 'interfaces';
export type VrfSortDirection = 'asc' | 'desc';

export interface VrfSortState {
  field: VrfSortField;
  dir: VrfSortDirection;
}

export const VRF_SORT_OPTIONS: Array<{
  field: VrfSortField;
  dir: VrfSortDirection;
  labelKey: string;
}> = [
  { field: 'name', dir: 'asc', labelKey: 'vrf.sortOptions.nameAsc' },
  { field: 'name', dir: 'desc', labelKey: 'vrf.sortOptions.nameDesc' },
  { field: 'table', dir: 'asc', labelKey: 'vrf.sortOptions.tableAsc' },
  { field: 'table', dir: 'desc', labelKey: 'vrf.sortOptions.tableDesc' },
  { field: 'interfaces', dir: 'desc', labelKey: 'vrf.sortOptions.interfacesDesc' },
  { field: 'interfaces', dir: 'asc', labelKey: 'vrf.sortOptions.interfacesAsc' },
];

export function validateVrfName(
  rawName: string,
  existingVrfNames: string[],
  existingInterfaceNames: string[],
): VrfNameError {
  const name = rawName.trim();
  if (!name) return 'empty';
  if (/\s/.test(rawName)) return 'spaces';
  if (VRF_RESERVED_NAMES.has(name.toLowerCase())) return 'reserved';
  if (!/^[A-Za-z][A-Za-z0-9_-]{0,14}$/.test(name)) return 'format';
  if (existingVrfNames.some((n) => n.toLowerCase() === name.toLowerCase())) return 'exists';
  if (existingInterfaceNames.some((n) => n.toLowerCase() === name.toLowerCase())) {
    return 'interfaceConflict';
  }
  return null;
}

export function validateVrfTableId(
  tableId: number,
  usedTableIds: number[],
): VrfTableError {
  if (!Number.isInteger(tableId) || tableId < 100 || tableId > 65535) {
    return 'invalid';
  }
  if (VRF_RESERVED_TABLE_IDS.has(tableId)) {
    return 'reserved';
  }
  if (usedTableIds.includes(tableId)) {
    return 'used';
  }
  return null;
}

export function formatVrfTableLabel(
  vrf: Pick<VrfItem, 'tableId' | 'tableName'>,
  defaultPrefix = 'Table',
): string {
  if (vrf.tableName) {
    return `${vrf.tableName} (${vrf.tableId})`;
  }
  return `${defaultPrefix} ${vrf.tableId}`;
}

export function filterVrfs(vrfs: VrfItem[], search: string): VrfItem[] {
  const q = search.trim().toLowerCase();
  if (!q) return vrfs;
  return vrfs.filter((vrf) => {
    const ifText = vrf.interfaces.join(' ').toLowerCase();
    return (
      vrf.name.toLowerCase().includes(q) ||
      String(vrf.tableId).includes(q) ||
      (vrf.tableName?.toLowerCase().includes(q) ?? false) ||
      ifText.includes(q)
    );
  });
}

export function sortVrfs(vrfs: VrfItem[], sort: VrfSortState | null): VrfItem[] {
  if (!sort) return vrfs;
  const factor = sort.dir === 'asc' ? 1 : -1;
  return [...vrfs].sort((a, b) => {
    let cmp = 0;
    switch (sort.field) {
      case 'name':
        cmp = a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
        break;
      case 'table':
        cmp = a.tableId - b.tableId;
        break;
      case 'interfaces':
        cmp = a.interfaces.length - b.interfaces.length;
        if (cmp === 0) {
          cmp = a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
        }
        break;
    }
    return cmp * factor;
  });
}

export function formatCounter(value: number): string {
  if (!Number.isFinite(value) || value < 0) return '0';
  return Math.round(value).toString();
}
