import {
  type FormEvent,
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useQuery } from '@tanstack/react-query';
import { useVirtualizer } from '@tanstack/react-virtual';
import { ChevronDown, Settings, SlidersHorizontal } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@unrealshadow/ui-kit/components/select';
import { Skeleton } from '@unrealshadow/ui-kit/components/skeleton';
import { AuthExpiredError } from '@/api/errors';
import {
  BGP_LARGE_TABLE_THRESHOLD,
  bgpRoutesQueryOptions,
} from '@/api/modules/bgp';
import type {
  BgpRouteFamily,
  BgpRouteFilterMode,
  BgpRouteItem,
} from '@/api/types';
import { InfoIcon } from '@/components/common/InfoIcon';
import {
  AlertBanner,
  EmptyState,
  ResponsiveDrawer,
  SortTriangles,
  VyosButton,
  VyosCheckbox,
  VyosInput,
  cycleSort,
  vyosDropdownContentClass,
  vyosSelectTriggerClass,
  type ResponsiveSortState,
} from '@/components/vyos';
import { useIsMobile } from '@/hooks/useMediaQuery';

interface BgpRoutesTabProps {
  ipv4RibCount: number;
  ipv6RibCount: number;
  summaryLoading: boolean;
  familyParam?: BgpRouteFamily;
  onFamilyChange: (next: BgpRouteFamily) => void;
  filterMode: BgpRouteFilterMode;
  onFilterModeChange: (next: BgpRouteFilterMode) => void;
  appliedFilterValue: string | undefined;
  onApplyFilter: (mode: BgpRouteFilterMode, value: string | undefined) => void;
  sort: ResponsiveSortState<BgpRouteColumnId> | null;
  onSortChange: (next: ResponsiveSortState<BgpRouteColumnId> | null) => void;
  visibleColumns: BgpRouteColumnId[];
  onVisibleColumnsChange: (next: BgpRouteColumnId[]) => void;
  onAuthExpired: () => void;
}

export type BgpRouteColumnId =
  | 'status'
  | 'network'
  | 'nextHop'
  | 'learned'
  | 'metric'
  | 'locPrf'
  | 'weight'
  | 'path'
  | 'origin'
  | 'roa';

interface BgpRouteColumnDef {
  id: BgpRouteColumnId;
  header: string;
  widthClass: string;
}

const COLUMN_WIDTH_CLASS: Record<BgpRouteColumnId, string> = {
  status: 'w-[84px]',
  network: 'w-[168px]',
  nextHop: 'w-[132px]',
  learned: 'w-[152px]',
  metric: 'w-[84px]',
  locPrf: 'w-[96px]',
  weight: 'w-[78px]',
  path: 'w-[180px]',
  origin: 'w-[86px]',
  roa: 'w-[76px]',
};

const ALL_COLUMN_IDS: BgpRouteColumnId[] = [
  'status',
  'network',
  'nextHop',
  'learned',
  'metric',
  'locPrf',
  'weight',
  'path',
  'origin',
  'roa',
];

const INITIAL_DISPLAY_LIMIT = 200;
const LOAD_MORE_STEP_SM = 200;
const LOAD_MORE_STEP_LG = 1000;
const MAX_VIRTUAL_ROWS = 200_000;
const ROW_HEIGHT = 40;

function asciiCompare(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function ipv4Key(str: string): number {
  const len = str.length;
  let i = 0;
  let octets = 0;
  let ip = 0;
  let num = 0;
  let digits = 0;

  while (i < len) {
    const ch = str.charCodeAt(i);
    if (ch >= 48 && ch <= 57) {
      num = num * 10 + (ch - 48);
      if (num > 255) return -1;
      digits++;
    } else if (ch === 46) {
      if (digits === 0 || octets >= 3) return -1;
      ip = ip * 256 + num;
      num = 0;
      digits = 0;
      octets++;
    } else if (ch === 47 || ch === 32) {
      break;
    } else {
      return -1;
    }
    i++;
  }

  if (octets !== 3 || digits === 0) return -1;
  ip = ip * 256 + num;

  let prefixLen = 0;
  if (i < len && str.charCodeAt(i) === 47) {
    i++;
    let pDigits = 0;
    while (i < len) {
      const ch = str.charCodeAt(i);
      if (ch >= 48 && ch <= 57) {
        prefixLen = prefixLen * 10 + (ch - 48);
        if (prefixLen > 32) return -1;
        pDigits++;
      } else {
        break;
      }
      i++;
    }
    if (pDigits === 0) prefixLen = 0;
  }

  return ip * 64 + prefixLen;
}

function sortRoutes(
  items: BgpRouteItem[],
  sort: ResponsiveSortState<BgpRouteColumnId> | null,
): BgpRouteItem[] {
  if (!sort) return items;
  const dir = sort.dir === 'asc' ? 1 : -1;
  const { field } = sort;

  if (field === 'network' || field === 'nextHop' || field === 'learned') {
    const decorated = new Array<{ item: BgpRouteItem; key: number; str: string }>(
      items.length,
    );
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const str = item[field];
      decorated[i] = { item, key: ipv4Key(str), str };
    }
    decorated.sort((a, b) => {
      if (a.key >= 0 && b.key >= 0) {
        return a.key < b.key ? -dir : a.key > b.key ? dir : 0;
      }
      if (a.key >= 0) return -dir;
      if (b.key >= 0) return dir;
      return asciiCompare(a.str, b.str) * dir;
    });
    const out = new Array<BgpRouteItem>(decorated.length);
    for (let i = 0; i < decorated.length; i++) {
      out[i] = decorated[i].item;
    }
    return out;
  }

  return [...items].sort((a, b) => {
    switch (field) {
      case 'status':
        return asciiCompare(a.statusCode, b.statusCode) * dir;
      case 'metric':
        return (a.metric - b.metric) * dir;
      case 'locPrf':
        return (a.locPrf - b.locPrf) * dir;
      case 'weight':
        return (a.weight - b.weight) * dir;
      case 'path':
        return asciiCompare(a.path, b.path) * dir;
      case 'origin':
        return asciiCompare(a.origin, b.origin) * dir;
      case 'roa':
        return asciiCompare(a.roa, b.roa) * dir;
    }
  });
}

interface BgpRouteRowProps {
  route: BgpRouteItem;
  index: number;
  columns: BgpRouteColumnDef[];
  statusAriaLabel: string;
  onShowStatusTooltip: (flags: string[], el: HTMLElement) => void;
  onHideStatusTooltip: () => void;
}

const BgpRouteRow = memo(function BgpRouteRow({
  route,
  index,
  columns,
  statusAriaLabel,
  onShowStatusTooltip,
  onHideStatusTooltip,
}: BgpRouteRowProps) {
  const isZebra = index % 2 === 0;
  const rowBg = isZebra
    ? 'bg-[#F6F8FA] dark:bg-[#303237]/50'
    : 'bg-white dark:bg-transparent';
  const lastIdx = columns.length - 1;

  return (
    <tr
      data-index={index}
      className={`h-[40px] border-0 transition-colors hover:bg-[#EEF2F6] dark:hover:bg-[#3C3F47]/60 ${rowBg}`}
    >
      {columns.map((col, colIdx) => {
        const isFirst = colIdx === 0;
        const isLast = colIdx === lastIdx;
        const padClass = isFirst ? 'pl-4 pr-2 lg:pl-6' : 'px-2';
        const cornerClass =
          isFirst && isLast
            ? 'rounded-[4px]'
            : isFirst
              ? 'rounded-l-[4px]'
              : isLast
                ? 'rounded-r-[4px]'
                : '';

        let content;
        switch (col.id) {
          case 'status':
            content = (
              <span className="inline-flex items-center gap-1.5">
                <span className="font-sans text-[14px] font-medium tracking-[-0.02em] text-[#303237] dark:text-[#F3F5F8]">
                  {route.statusCode}
                </span>
                <button
                  type="button"
                  aria-label={statusAriaLabel}
                  onMouseEnter={(e) =>
                    onShowStatusTooltip(route.statusFlags, e.currentTarget)
                  }
                  onFocus={(e) =>
                    onShowStatusTooltip(route.statusFlags, e.currentTarget)
                  }
                  onMouseLeave={onHideStatusTooltip}
                  onBlur={onHideStatusTooltip}
                  className="inline-flex size-4 cursor-help items-center justify-center rounded-[4px] text-[#A3AEB3] transition-colors hover:text-[#FF9101] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101]"
                >
                  <InfoIcon className="size-3.5" />
                </button>
              </span>
            );
            break;
          case 'network':
            content = <span className="tabular-nums">{route.network}</span>;
            break;
          case 'nextHop':
            content = <span className="tabular-nums">{route.nextHop}</span>;
            break;
          case 'learned':
            content = <span className="tabular-nums">{route.learned}</span>;
            break;
          case 'metric':
            content = <span className="tabular-nums">{route.metric}</span>;
            break;
          case 'locPrf':
            content = <span className="tabular-nums">{route.locPrf}</span>;
            break;
          case 'weight':
            content = <span className="tabular-nums">{route.weight}</span>;
            break;
          case 'path':
            content = <span className="tabular-nums">{route.path}</span>;
            break;
          case 'origin':
            content = <span>{route.origin}</span>;
            break;
          case 'roa':
            content = <span>{route.roa}</span>;
            break;
        }

        return (
          <td
            key={col.id}
            className={`truncate whitespace-nowrap py-2 font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em] text-[#303237] dark:text-[#F3F5F8] ${padClass} ${cornerClass}`}
          >
            {content}
          </td>
        );
      })}
    </tr>
  );
});

interface HoveredStatusTooltip {
  flags: string[];
  left: number;
  top: number;
}

interface BgpVirtualizedTableProps {
  routes: BgpRouteItem[];
  columns: BgpRouteColumnDef[];
  loading: boolean;
  sort: ResponsiveSortState<BgpRouteColumnId> | null;
  onSortColumn: (col: BgpRouteColumnId) => void;
  resetScrollKey: string;
}

const BgpVirtualizedTable = memo(function BgpVirtualizedTable({
  routes,
  columns,
  loading,
  sort,
  onSortColumn,
  resetScrollKey,
}: BgpVirtualizedTableProps) {
  const { t } = useTranslation();
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [hoveredStatus, setHoveredStatus] =
    useState<HoveredStatusTooltip | null>(null);
  const hoveredStatusRef = useRef<HoveredStatusTooltip | null>(null);
  hoveredStatusRef.current = hoveredStatus;

  const statusAriaLabel = t('bgp.statusCodes.aria');

  const rowVirtualizer = useVirtualizer({
    count: routes.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 8,
  });

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
    setHoveredStatus(null);
  }, [resetScrollKey]);

  const handleShowStatusTooltip = useCallback(
    (flags: string[], el: HTMLElement) => {
      const rect = el.getBoundingClientRect();
      setHoveredStatus({
        flags,
        left: rect.left + rect.width / 2,
        top: rect.top,
      });
    },
    [],
  );

  const handleHideStatusTooltip = useCallback(() => {
    setHoveredStatus(null);
  }, []);

  const handleScroll = useCallback(() => {
    if (hoveredStatusRef.current !== null) {
      setHoveredStatus(null);
    }
  }, []);

  const virtualItems = rowVirtualizer.getVirtualItems();
  const totalVirtualSize = rowVirtualizer.getTotalSize();
  const paddingTop = virtualItems.length > 0 ? virtualItems[0].start : 0;
  const paddingBottom =
    virtualItems.length > 0
      ? totalVirtualSize - virtualItems[virtualItems.length - 1].end
      : 0;

  return (
    <>
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="min-h-[200px] flex-initial overflow-auto [scrollbar-width:thin] md:min-h-0"
      >
        <table className="w-full min-w-[760px] table-fixed border-collapse text-left">
          <colgroup>
            {columns.map((col) => (
              <col key={col.id} className={col.widthClass} />
            ))}
          </colgroup>
          <thead className="sticky top-0 z-10 bg-white dark:bg-[#202027]">
            <tr className="h-[40px] border-0">
              {columns.map((col, idx) => {
                const isFirst = idx === 0;
                const isActive = Boolean(sort && sort.field === col.id);
                return (
                  <th
                    key={col.id}
                    scope="col"
                    aria-sort={
                      isActive
                        ? sort?.dir === 'asc'
                          ? 'ascending'
                          : 'descending'
                        : 'none'
                    }
                    className={`h-[40px] whitespace-nowrap py-0 font-normal ${
                      isFirst ? 'pl-4 pr-2 lg:pl-6' : 'px-2'
                    }`}
                  >
                    {loading ? (
                      <span className="inline-flex items-center gap-0.5 font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
                        <span>{col.header}</span>
                        <SortTriangles active={false} dir="asc" />
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onSortColumn(col.id)}
                        className="inline-flex cursor-pointer items-center gap-0.5 rounded-[2px] font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em] text-[#676D7C] transition-colors hover:text-[#303237] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] dark:text-[#A3AEB3] dark:hover:text-white"
                      >
                        <span>{col.header}</span>
                        <SortTriangles
                          active={isActive}
                          dir={sort?.dir ?? 'asc'}
                        />
                      </button>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={columns.length} className="p-0">
                  <div className="flex flex-col gap-1">
                    {Array.from({ length: 6 }, (_, idx) => (
                      <Skeleton
                        key={idx}
                        className="h-[38px] w-full rounded-[4px]"
                      />
                    ))}
                  </div>
                </td>
              </tr>
            ) : (
              <>
                {paddingTop > 0 && (
                  <tr aria-hidden="true">
                    <td
                      colSpan={columns.length}
                      style={{ height: paddingTop, padding: 0 }}
                    />
                  </tr>
                )}
                {virtualItems.map((vItem) => {
                  const r = routes[vItem.index];
                  return (
                    <BgpRouteRow
                      key={r.id}
                      route={r}
                      index={vItem.index}
                      columns={columns}
                      statusAriaLabel={statusAriaLabel}
                      onShowStatusTooltip={handleShowStatusTooltip}
                      onHideStatusTooltip={handleHideStatusTooltip}
                    />
                  );
                })}
                {paddingBottom > 0 && (
                  <tr aria-hidden="true">
                    <td
                      colSpan={columns.length}
                      style={{ height: paddingBottom, padding: 0 }}
                    />
                  </tr>
                )}
              </>
            )}
          </tbody>
        </table>
      </div>

      {hoveredStatus && (
        <div
          role="tooltip"
          className="pointer-events-none fixed z-50 rounded-[6px] bg-[var(--vyos-tooltip-bg)] px-3 py-2 font-sans text-[13px] font-medium leading-[18px] text-[var(--vyos-tooltip-fg)] shadow-[var(--vyos-tooltip-shadow)]"
          style={{
            left: hoveredStatus.left,
            top: hoveredStatus.top - 8,
            transform: 'translate(-50%, -100%)',
          }}
        >
          <div className="flex flex-col gap-0.5">
            {hoveredStatus.flags.length > 0 ? (
              hoveredStatus.flags.map((flag) => (
                <div key={flag}>
                  <span className="font-semibold">{flag}</span> -{' '}
                  {t(`bgp.statusCodes.${flag}`, { defaultValue: flag })}
                </div>
              ))
            ) : (
              <span>{t('bgp.statusCodes.unknown')}</span>
            )}
          </div>
        </div>
      )}
    </>
  );
});

interface BgpVirtualizedMobileListProps {
  routes: BgpRouteItem[];
  loading: boolean;
  resetScrollKey: string;
}

const BgpVirtualizedMobileList = memo(function BgpVirtualizedMobileList({
  routes,
  loading,
  resetScrollKey,
}: BgpVirtualizedMobileListProps) {
  const { t } = useTranslation();
  const [expandedSet, setExpandedSet] = useState<Set<string>>(() => new Set());
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const virtualizer = useVirtualizer({
    count: routes.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 136,
    overscan: 6,
  });

  useEffect(() => {
    setExpandedSet(new Set());
    scrollRef.current?.scrollTo({ top: 0 });
  }, [resetScrollKey]);

  const toggleExpand = (id: string) => {
    setExpandedSet((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  if (loading) {
    return (
      <div className="flex flex-col gap-3">
        {[0, 1, 2].map((idx) => (
          <div
            key={idx}
            className="flex flex-col gap-2 rounded-[6px] bg-[#F3F5F8] p-4 dark:bg-[#303237]"
          >
            <Skeleton className="h-4 w-[100px] rounded-[3px]" />
            <Skeleton className="h-4 w-[160px] rounded-[3px]" />
            <Skeleton className="h-4 w-[140px] rounded-[3px]" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div
      ref={scrollRef}
      className="max-h-[min(600px,calc(100vh-300px))] overflow-auto [scrollbar-width:thin]"
    >
      <div
        className="relative w-full"
        style={{ height: virtualizer.getTotalSize() }}
      >
        {virtualizer.getVirtualItems().map((vItem) => {
          const r = routes[vItem.index];
          const expanded = expandedSet.has(r.id);
          return (
            <div
              key={r.id}
              data-index={vItem.index}
              ref={virtualizer.measureElement}
              className="absolute top-0 left-0 w-full pb-3"
              style={{ transform: `translateY(${vItem.start}px)` }}
            >
              <div className="rounded-[6px] bg-[#F3F5F8] px-4 py-3.5 dark:bg-[#303237]">
                <button
                  type="button"
                  onClick={() => toggleExpand(r.id)}
                  aria-expanded={expanded}
                  className="flex w-full cursor-pointer items-start justify-between gap-3 text-left"
                >
                  <div className="flex min-w-0 flex-1 flex-col gap-2 font-sans text-[14px]">
                    <div className="grid grid-cols-[72px_1fr] items-center gap-2">
                      <span className="text-[#A3AEB3] dark:text-[#676D7C]">
                        {t('bgp.routes.columns.status')}:
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="font-sans text-[14px] font-medium tracking-[-0.02em] text-[#303237] dark:text-[#F3F5F8]">
                          {r.statusCode}
                        </span>
                      </span>
                    </div>
                    <div className="grid grid-cols-[72px_1fr] gap-2">
                      <span className="text-[#A3AEB3] dark:text-[#676D7C]">
                        {t('bgp.routes.columns.network')}:
                      </span>
                      <span className="font-semibold text-[#202027] tabular-nums dark:text-white">
                        {r.network}
                      </span>
                    </div>
                    {expanded && (
                      <div className="grid grid-cols-[72px_1fr] gap-2">
                        <span className="text-[#A3AEB3] dark:text-[#676D7C]">
                          {t('bgp.routes.columns.nextHop')}:
                        </span>
                        <span className="font-medium text-[#202027] tabular-nums dark:text-white">
                          {r.nextHop}
                        </span>
                      </div>
                    )}
                    <div className="grid grid-cols-[72px_1fr] gap-2">
                      <span className="text-[#A3AEB3] dark:text-[#676D7C]">
                        {t('bgp.routes.columns.learned')}:
                      </span>
                      <span className="font-medium text-[#202027] tabular-nums dark:text-white">
                        {r.learned}
                      </span>
                    </div>
                    {expanded && (
                      <>
                        <div className="grid grid-cols-[72px_1fr] gap-2">
                          <span className="text-[#A3AEB3] dark:text-[#676D7C]">
                            {t('bgp.routes.columns.metric')}:
                          </span>
                          <span className="tabular-nums text-[#202027] dark:text-white">
                            {r.metric}
                          </span>
                        </div>
                        <div className="grid grid-cols-[72px_1fr] gap-2">
                          <span className="text-[#A3AEB3] dark:text-[#676D7C]">
                            {t('bgp.routes.columns.locPrf')}:
                          </span>
                          <span className="tabular-nums text-[#202027] dark:text-white">
                            {r.locPrf}
                          </span>
                        </div>
                        <div className="grid grid-cols-[72px_1fr] gap-2">
                          <span className="text-[#A3AEB3] dark:text-[#676D7C]">
                            {t('bgp.routes.columns.weight')}:
                          </span>
                          <span className="tabular-nums text-[#202027] dark:text-white">
                            {r.weight}
                          </span>
                        </div>
                        <div className="grid grid-cols-[72px_1fr] gap-2">
                          <span className="text-[#A3AEB3] dark:text-[#676D7C]">
                            {t('bgp.routes.columns.path')}:
                          </span>
                          <span className="tabular-nums text-[#202027] dark:text-white">
                            {r.path}
                          </span>
                        </div>
                        <div className="grid grid-cols-[72px_1fr] gap-2">
                          <span className="text-[#A3AEB3] dark:text-[#676D7C]">
                            {t('bgp.routes.columns.origin')}:
                          </span>
                          <span className="text-[#202027] dark:text-white">
                            {r.origin}
                          </span>
                        </div>
                        <div className="grid grid-cols-[72px_1fr] gap-2">
                          <span className="text-[#A3AEB3] dark:text-[#676D7C]">
                            {t('bgp.routes.columns.roa')}:
                          </span>
                          <span className="text-[#202027] dark:text-white">
                            {r.roa}
                          </span>
                        </div>
                      </>
                    )}
                  </div>

                  <ChevronDown
                    aria-hidden="true"
                    className={`mt-0.5 size-4 shrink-0 text-[#FF9101] transition-transform ${
                      expanded ? 'rotate-180' : ''
                    }`}
                  />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
});

export function BgpRoutesTab({
  ipv4RibCount,
  ipv6RibCount,
  summaryLoading,
  familyParam,
  onFamilyChange,
  filterMode,
  onFilterModeChange,
  appliedFilterValue,
  onApplyFilter,
  sort,
  onSortChange,
  visibleColumns,
  onVisibleColumnsChange,
  onAuthExpired,
}: BgpRoutesTabProps) {
  const { t, i18n } = useTranslation();
  const isMobile = useIsMobile();

  const family: BgpRouteFamily =
    familyParam ?? (ipv4RibCount === 0 && ipv6RibCount > 0 ? 'ipv6' : 'ipv4');
  const [draftFilterValue, setDraftFilterValue] = useState(
    () => appliedFilterValue ?? '',
  );
  useEffect(() => {
    setDraftFilterValue(appliedFilterValue ?? '');
  }, [appliedFilterValue]);

  const appliedFilter = useMemo(
    () =>
      appliedFilterValue
        ? { mode: filterMode, value: appliedFilterValue }
        : null,
    [filterMode, appliedFilterValue],
  );
  const [forceFullLoad, setForceFullLoad] = useState(false);
  const [displayLimit, setDisplayLimit] = useState(INITIAL_DISPLAY_LIMIT);

  const mobileSort: 'networkAsc' | 'networkDesc' | 'metric' =
    sort?.field === 'network' && sort.dir === 'desc'
      ? 'networkDesc'
      : sort?.field === 'metric' && sort.dir === 'asc'
        ? 'metric'
        : 'networkAsc';
  const setMobileSort = (next: 'networkAsc' | 'networkDesc' | 'metric') => {
    if (next === 'networkDesc') onSortChange({ field: 'network', dir: 'desc' });
    else if (next === 'metric') onSortChange({ field: 'metric', dir: 'asc' });
    else onSortChange({ field: 'network', dir: 'asc' });
  };
  const [manageOpen, setManageOpen] = useState(false);

  const activeRibCount = family === 'ipv6' ? ipv6RibCount : ipv4RibCount;
  const isLargeTableGuarded =
    !appliedFilter &&
    !forceFullLoad &&
    activeRibCount > BGP_LARGE_TABLE_THRESHOLD;

  const routesQuery = useQuery(
    bgpRoutesQueryOptions(
      {
        family,
        filterMode: appliedFilter?.mode,
        filterValue: appliedFilter?.value,
      },
      !summaryLoading && !isLargeTableGuarded,
    ),
  );

  useEffect(() => {
    if (routesQuery.error instanceof AuthExpiredError) {
      onAuthExpired();
    }
  }, [routesQuery.error, onAuthExpired]);

  const loading =
    summaryLoading ||
    (!isLargeTableGuarded && routesQuery.isFetching && !routesQuery.data);
  const routes = routesQuery.data?.routes ?? [];
  const lastUpdateEpoch = routesQuery.data?.lastUpdateEpoch;

  const loadError =
    routesQuery.error && !(routesQuery.error instanceof AuthExpiredError)
      ? routesQuery.error instanceof Error
        ? routesQuery.error.message
        : 'Unknown error'
      : null;

  const activeSort = useMemo<ResponsiveSortState<BgpRouteColumnId> | null>(() => {
    if (!isMobile) return sort;
    if (mobileSort === 'networkDesc') return { field: 'network', dir: 'desc' };
    if (mobileSort === 'metric') return { field: 'metric', dir: 'asc' };
    return { field: 'network', dir: 'asc' };
  }, [isMobile, sort, mobileSort]);

  const sortedRoutes = useMemo(
    () => sortRoutes(routes, activeSort),
    [routes, activeSort],
  );

  const maxAllowed = Math.min(displayLimit, MAX_VIRTUAL_ROWS);
  const visibleRoutes = useMemo(
    () => sortedRoutes.slice(0, maxAllowed),
    [sortedRoutes, maxAllowed],
  );

  const totalCount = routes.length;
  const visibleCount = visibleRoutes.length;
  const remainingCount = Math.max(0, totalCount - visibleCount);

  useEffect(() => {
    setDisplayLimit(INITIAL_DISPLAY_LIMIT);
  }, [family, appliedFilter]);

  const resetScrollKey = `${family}:${appliedFilter?.mode ?? ''}:${appliedFilter?.value ?? ''}:${activeSort?.field ?? ''}:${activeSort?.dir ?? ''}`;

  const handleSortColumn = useCallback(
    (col: BgpRouteColumnId) => {
      onSortChange(cycleSort(sort, col));
    },
    [onSortChange, sort],
  );

  const handleFamilyChange = (next: BgpRouteFamily) => {
    if (next === family) return;
    onFamilyChange(next);
    setForceFullLoad(false);
  };

  const handleFilterSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = draftFilterValue.trim();
    onApplyFilter(filterMode, trimmed || undefined);
  };

  const handleClearFilter = () => {
    setDraftFilterValue('');
    onApplyFilter(filterMode, undefined);
  };

  const toggleColumn = (id: BgpRouteColumnId, checked: boolean) => {
    if (checked) {
      if (visibleColumns.includes(id)) return;
      onVisibleColumnsChange(
        ALL_COLUMN_IDS.filter((c) => c === id || visibleColumns.includes(c)),
      );
      return;
    }
    if (visibleColumns.length <= 1) return;
    onVisibleColumnsChange(visibleColumns.filter((c) => c !== id));
  };

  const columns = useMemo<BgpRouteColumnDef[]>(
    () =>
      visibleColumns.map((id) => ({
        id,
        header: t(`bgp.routes.columns.${id}`),
        widthClass: COLUMN_WIDTH_CLASS[id],
      })),
    [visibleColumns, t],
  );

  const lastUpdateText = lastUpdateEpoch
    ? new Intl.DateTimeFormat(i18n.language, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }).format(new Date(lastUpdateEpoch * 1000))
    : null;

  return (
    <div className="flex flex-col gap-4 md:min-h-0 md:flex-1">
      {/* Desktop / Tablet header */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-sans text-[18px] font-semibold leading-[21px] tracking-[-0.04em] text-[#202027] dark:text-white">
            {t('bgp.routes.heading', {
              count: isLargeTableGuarded ? activeRibCount : totalCount,
            })}
          </h2>

          {/* Address family pill toggle */}
          <div
            role="group"
            aria-label={t('bgp.routes.familyAria')}
            className="inline-flex items-center rounded-[4px] bg-[#F3F5F8] p-0.5 dark:bg-[#303237]"
          >
            {(['ipv4', 'ipv6'] as const).map((fam) => {
              const active = family === fam;
              const famCount = fam === 'ipv6' ? ipv6RibCount : ipv4RibCount;
              const label = fam === 'ipv4' ? 'IPv4' : 'IPv6';
              return (
                <button
                  key={fam}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleFamilyChange(fam)}
                  className={`cursor-pointer rounded-[3px] px-2.5 py-1 font-sans text-[12px] font-medium leading-[16px] tracking-[-0.02em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] ${
                    active
                      ? 'bg-white text-[#202027] shadow-[0_1px_2px_rgba(0,0,0,0.06)] dark:bg-[#202027] dark:text-white'
                      : 'text-[#676D7C] hover:text-[#202027] dark:text-[#A3AEB3] dark:hover:text-white'
                  }`}
                >
                  {famCount > 0
                    ? `${label} (${famCount.toLocaleString()})`
                    : label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="hidden md:block">
          <VyosButton
            variant="outline"
            size="sm"
            disabled={loading || isLargeTableGuarded}
            onClick={() => setManageOpen(true)}
          >
            <SlidersHorizontal className="size-4" />
            {t('bgp.manageTable')}
          </VyosButton>
        </div>
      </div>

      {/* Server-side filter toolbar */}
      <form
        onSubmit={handleFilterSubmit}
        className="flex shrink-0 flex-wrap items-center gap-2"
      >
        <Select
          value={filterMode}
          onValueChange={(v) => {
            if (v) onFilterModeChange(v as BgpRouteFilterMode);
          }}
        >
          <SelectTrigger
            aria-label={t('bgp.routes.filterModeAria')}
            className={vyosSelectTriggerClass('w-[148px] shrink-0', 'sm')}
          >
            <SelectValue>
              <span className="truncate">
                {t(`bgp.routes.filterModes.${filterMode}`)}
              </span>
            </SelectValue>
          </SelectTrigger>
          <SelectContent className={vyosDropdownContentClass('min-w-[148px]')}>
            <SelectItem value="prefix">
              {t('bgp.routes.filterModes.prefix')}
            </SelectItem>
            <SelectItem value="regex">
              {t('bgp.routes.filterModes.regex')}
            </SelectItem>
          </SelectContent>
        </Select>

        <VyosInput
          size="sm"
          value={draftFilterValue}
          onChange={(e) => setDraftFilterValue(e.target.value)}
          placeholder={t(`bgp.routes.filterPlaceholder.${filterMode}`)}
          aria-label={t(`bgp.routes.filterModes.${filterMode}`)}
          className="min-w-[200px] flex-1 sm:max-w-[300px]"
        />

        <VyosButton
          type="submit"
          size="sm"
          variant="primary"
          disabled={loading}
        >
          {t('bgp.routes.query')}
        </VyosButton>

        {(appliedFilter || draftFilterValue.trim().length > 0) && (
          <VyosButton
            type="button"
            size="sm"
            variant="outline"
            disabled={loading}
            onClick={handleClearFilter}
          >
            {t('bgp.routes.clear')}
          </VyosButton>
        )}
      </form>

      {/* Mobile sort toolbar */}
      {isMobile && !isLargeTableGuarded && (
        <div className="flex items-center justify-between gap-3">
          <Select
            disabled={loading}
            value={mobileSort}
            onValueChange={(v) => {
              if (v) setMobileSort(v as typeof mobileSort);
            }}
          >
            <SelectTrigger
              aria-label={t('bgp.sortLabel')}
              className={vyosSelectTriggerClass('w-full', 'sm')}
            >
              <SelectValue>
                <span className="truncate">
                  <span className="text-[#A3AEB3]">{t('bgp.sortLabel')} </span>
                  <span className="text-[#202027] dark:text-white">
                    {t(`bgp.routes.sort.${mobileSort}`)}
                  </span>
                </span>
              </SelectValue>
            </SelectTrigger>
            <SelectContent
              className={vyosDropdownContentClass('min-w-(--anchor-width)')}
            >
              <SelectItem value="networkAsc">
                {t('bgp.routes.sort.networkAsc')}
              </SelectItem>
              <SelectItem value="networkDesc">
                {t('bgp.routes.sort.networkDesc')}
              </SelectItem>
              <SelectItem value="metric">
                {t('bgp.routes.sort.metric')}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Content states */}
      {loadError && !routesQuery.data ? (
        <AlertBanner
          variant="error"
          action={
            <VyosButton size="sm" onClick={() => void routesQuery.refetch()}>
              {t('dashboard.retry')}
            </VyosButton>
          }
        >
          {t('bgp.routes.errorLoad')} ({loadError})
        </AlertBanner>
      ) : isLargeTableGuarded ? (
        <div className="flex flex-col items-start gap-3 rounded-[6px] border border-[#D5E0E7] bg-[#F6F8FA] p-6 dark:border-[#454852] dark:bg-[#303237]/40">
          <h3 className="font-sans text-[15px] font-semibold tracking-[-0.03em] text-[#202027] dark:text-white">
            {t('bgp.routes.largeTable.title', {
              count: activeRibCount.toLocaleString(),
            })}
          </h3>
          <p className="font-sans text-[14px] leading-[20px] tracking-[-0.02em] text-[#676D7C] dark:text-[#A3AEB3]">
            {t('bgp.routes.largeTable.description', {
              threshold: BGP_LARGE_TABLE_THRESHOLD.toLocaleString(),
            })}
          </p>
          <VyosButton
            variant="outline"
            size="sm"
            onClick={() => setForceFullLoad(true)}
          >
            {t('bgp.routes.largeTable.loadAnyway')}
          </VyosButton>
        </div>
      ) : !loading && totalCount === 0 ? (
        <EmptyState
          isFiltered={Boolean(appliedFilter)}
          filteredMessage={t('bgp.routes.emptyFiltered')}
          clearLabel={t('bgp.routes.clear')}
          onClear={handleClearFilter}
          emptyTitle={t('bgp.routes.emptyTitle')}
          emptyDescription={t('bgp.routes.emptyDescription')}
        />
      ) : (
        <>
          {isMobile ? (
            <BgpVirtualizedMobileList
              routes={visibleRoutes}
              loading={loading}
              resetScrollKey={resetScrollKey}
            />
          ) : (
            <BgpVirtualizedTable
              routes={visibleRoutes}
              columns={columns}
              loading={loading}
              sort={sort}
              onSortColumn={handleSortColumn}
              resetScrollKey={resetScrollKey}
            />
          )}

          {/* Progressive Load More footer */}
          {!loading && remainingCount > 0 && (
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 font-sans text-[13px] font-medium tracking-[-0.02em] text-[#676D7C] dark:text-[#A3AEB3]">
                <span>
                  {t('bgp.routes.showingOf', {
                    shown: visibleCount.toLocaleString(),
                    total: totalCount.toLocaleString(),
                  })}
                </span>
                {lastUpdateText && (
                  <span className="text-[12px] text-[#A3AEB3] dark:text-[#676D7C]">
                    <span className="font-semibold text-[#676D7C] dark:text-[#A3AEB3]">
                      {t('bgp.lastUpdate')}
                    </span>{' '}
                    {lastUpdateText}
                  </span>
                )}
                {totalCount > MAX_VIRTUAL_ROWS &&
                  visibleCount >= MAX_VIRTUAL_ROWS && (
                    <span className="text-[12px] text-[#A3AEB3] dark:text-[#676D7C]">
                      {t('bgp.routes.maxCapNotice', {
                        max: MAX_VIRTUAL_ROWS.toLocaleString(),
                      })}
                    </span>
                  )}
              </div>

              {visibleCount < MAX_VIRTUAL_ROWS && (
                <div className="flex flex-wrap items-center gap-2">
                  <VyosButton
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setDisplayLimit((n) => n + LOAD_MORE_STEP_SM)
                    }
                  >
                    {t('bgp.routes.loadMore', {
                      count: LOAD_MORE_STEP_SM.toLocaleString(),
                    })}
                  </VyosButton>
                  {remainingCount > LOAD_MORE_STEP_SM && (
                    <VyosButton
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setDisplayLimit((n) => n + LOAD_MORE_STEP_LG)
                      }
                    >
                      {t('bgp.routes.loadMore', {
                        count: LOAD_MORE_STEP_LG.toLocaleString(),
                      })}
                    </VyosButton>
                  )}
                  <VyosButton
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setDisplayLimit(Math.min(totalCount, MAX_VIRTUAL_ROWS))
                    }
                  >
                    {totalCount <= MAX_VIRTUAL_ROWS
                      ? t('bgp.routes.showAll', {
                          count: totalCount.toLocaleString(),
                        })
                      : t('bgp.routes.loadUpToMax', {
                          max: MAX_VIRTUAL_ROWS.toLocaleString(),
                        })}
                  </VyosButton>
                </div>
              )}
            </div>
          )}

          {lastUpdateText && (loading || remainingCount === 0) && (
            <p className="shrink-0 pt-1 font-sans text-[13px] font-medium tracking-[-0.02em] text-[#676D7C] dark:text-[#A3AEB3]">
              <span className="font-semibold text-[#202027] dark:text-white">
                {t('bgp.lastUpdate')}
              </span>{' '}
              {lastUpdateText}
            </p>
          )}
        </>
      )}

      {/* Manage Table Drawer */}
      <ResponsiveDrawer
        open={manageOpen}
        onClose={() => setManageOpen(false)}
        title={t('bgp.tableManage')}
        titleIcon={
          <Settings className="size-5 text-[#676D7C] dark:text-[#A3AEB3]" />
        }
        closePanelLabel={t('common.closePanel')}
        closeLabel={t('common.close')}
      >
        <div className="flex flex-col gap-2 px-6 py-5">
          {ALL_COLUMN_IDS.map((id) => {
            const checked = visibleColumns.includes(id);
            const isOnlyVisible = checked && visibleColumns.length === 1;
            return (
              <label
                key={id}
                className={`flex items-center gap-3 rounded-[4px] bg-[#F6F8FA] px-3.5 py-2.5 font-sans text-[14px] font-medium tracking-[-0.03em] text-[#303237] dark:bg-[#303237] dark:text-white ${
                  isOnlyVisible ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'
                }`}
              >
                <VyosCheckbox
                  checked={checked}
                  disabled={isOnlyVisible}
                  onChange={(next) => toggleColumn(id, next)}
                  ariaLabel={t(`bgp.routes.columns.${id}`)}
                />
                <span>{t(`bgp.routes.columns.${id}`)}</span>
              </label>
            );
          })}
        </div>
      </ResponsiveDrawer>
    </div>
  );
}
