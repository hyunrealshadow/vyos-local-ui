import type { InterfaceTopologyEdge, NetworkInterfaceItem } from '@/api/types';
import type { ResponsiveSortState } from '@/components/vyos';

export type InterfaceStatusFilter = 'all' | 'active' | 'inactive';
export type InterfaceViewMode = 'simple' | 'detailed' | 'table';
export type InterfaceSortField = 'name' | 'status' | 'in' | 'out' | 'error';
export type InterfaceSortState = ResponsiveSortState<InterfaceSortField>;

export const INTERFACE_MOBILE_SORT_OPTIONS: Array<{
  field: InterfaceSortField;
  dir: 'asc' | 'desc';
  labelKey: string;
}> = [
  { field: 'name', dir: 'asc', labelKey: 'interfaces.sortOptions.nameAsc' },
  { field: 'name', dir: 'desc', labelKey: 'interfaces.sortOptions.nameDesc' },
  { field: 'status', dir: 'asc', labelKey: 'interfaces.sortOptions.byStatus' },
];

export function filterInterfacesByStatus(
  items: NetworkInterfaceItem[],
  statusFilter: InterfaceStatusFilter,
): NetworkInterfaceItem[] {
  if (statusFilter === 'active') return items.filter((item) => item.active);
  if (statusFilter === 'inactive') return items.filter((item) => !item.active);
  return items;
}

export function matchesInterfaceSearch(
  item: NetworkInterfaceItem,
  search: string,
): boolean {
  const q = search.trim().toLowerCase();
  if (!q) return true;
  if (item.name.toLowerCase().includes(q)) return true;
  if (item.description.toLowerCase().includes(q)) return true;
  if (item.vrf?.toLowerCase().includes(q)) return true;
  if (item.configType?.toLowerCase().includes(q)) return true;
  return item.addresses.some((addr) => addr.toLowerCase().includes(q));
}

export function sortInterfaces(
  items: NetworkInterfaceItem[],
  sort: InterfaceSortState | null,
): NetworkInterfaceItem[] {
  if (!sort) return items;
  const copy = [...items];
  const factor = sort.dir === 'asc' ? 1 : -1;
  copy.sort((a, b) => {
    switch (sort.field) {
      case 'name':
        return a.name.localeCompare(b.name, undefined, { numeric: true }) * factor;
      case 'status': {
        const diff = (a.active === b.active ? 0 : a.active ? -1 : 1) * factor;
        return diff !== 0
          ? diff
          : a.name.localeCompare(b.name, undefined, { numeric: true });
      }
      case 'in':
        return (a.rxBytes - b.rxBytes) * factor;
      case 'out':
        return (a.txBytes - b.txBytes) * factor;
      case 'error':
        return (a.errors - b.errors) * factor;
    }
  });
  return copy;
}

export function getConnectedNodeIds(
  nodeId: string,
  edges: InterfaceTopologyEdge[],
): Set<string> {
  const connected = new Set<string>([nodeId]);
  for (const edge of edges) {
    if (edge.from === nodeId) connected.add(edge.to);
    if (edge.to === nodeId) connected.add(edge.from);
  }
  return connected;
}
