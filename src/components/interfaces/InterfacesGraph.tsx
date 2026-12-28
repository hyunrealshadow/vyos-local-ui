import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  NodeToolbar,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useNodesState,
  useReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Info, Power, PowerOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Sheet, SheetContent, SheetTitle } from '@unrealshadow/ui-kit/components/sheet';
import type { InterfaceTopologyEdge, NetworkInterfaceItem } from '@/api/types';
import { InterfaceTypeIcon } from '@/components/common/InterfaceTypeIcon';
import { formatCounter } from '@/components/vrf/utils';
import { CloseCircleButton, MenuActionItem, StatusDot } from '@/components/vyos';
import { useTheme } from '@/context/ThemeContext';
import { useIsMobile, useMediaQuery } from '@/hooks/useMediaQuery';
import { getConnectedNodeIds, matchesInterfaceSearch } from './utils';

interface InterfacesGraphProps {
  items: NetworkInterfaceItem[];
  edges: InterfaceTopologyEdge[];
  mode: 'simple' | 'detailed';
  search: string;
  mutatingName: string | null;
  onMoreInfo: (item: NetworkInterfaceItem) => void;
  onToggleInterface: (item: NetworkInterfaceItem) => void;
}

interface InterfaceNodeData extends Record<string, unknown> {
  item: NetworkInterfaceItem;
  mode: 'simple' | 'detailed';
  isDesktop: boolean;
  isMobile: boolean;
  isSelected: boolean;
  showContextMenu: boolean;
  isConnected: boolean;
  isDimmed: boolean;
  isSearchHighlighted: boolean;
  hasInPort: boolean;
  hasOutPort: boolean;
  canToggle: boolean;
  busy: boolean;
  width: number;
  height: number;
  labels: {
    address: string;
    in: string;
    out: string;
    error: string;
    moreInfo: string;
    activate: string;
    deactivate: string;
  };
  onMoreInfo: (item: NetworkInterfaceItem) => void;
  onToggleInterface: (item: NetworkInterfaceItem) => void;
  onCloseMenu: () => void;
  onOpenContextMenu: (name: string) => void;
  onLongPressFired: () => void;
}

type InterfaceFlowNodeType = Node<InterfaceNodeData, 'interfaceNode'>;

function InterfaceFlowNode({ data }: NodeProps<InterfaceFlowNodeType>) {
  const {
    item,
    mode,
    isDesktop,
    isMobile,
    isSelected,
    showContextMenu,
    isConnected,
    isDimmed,
    isSearchHighlighted,
    hasInPort,
    hasOutPort,
    canToggle,
    busy,
    width,
    height,
    labels,
    onMoreInfo,
    onToggleInterface,
    onCloseMenu,
    onOpenContextMenu,
    onLongPressFired,
  } = data;

  const longPressTimerRef = useRef<number | null>(null);
  const touchOriginRef = useRef<{ x: number; y: number } | null>(null);

  const cancelLongPress = useCallback(() => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    touchOriginRef.current = null;
  }, []);

  useEffect(() => cancelLongPress, [cancelLongPress]);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.pointerType !== 'touch') return;
      cancelLongPress();
      touchOriginRef.current = { x: e.clientX, y: e.clientY };
      longPressTimerRef.current = window.setTimeout(() => {
        longPressTimerRef.current = null;
        touchOriginRef.current = null;
        onLongPressFired();
        try {
          navigator.vibrate?.(10);
        } catch {
          // Ignore unsupported/blocked vibration calls
        }
        onOpenContextMenu(item.name);
      }, 450);
    },
    [cancelLongPress, item.name, onLongPressFired, onOpenContextMenu],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!touchOriginRef.current) return;
      const dx = e.clientX - touchOriginRef.current.x;
      const dy = e.clientY - touchOriginRef.current.y;
      if (Math.hypot(dx, dy) > 8) {
        cancelLongPress();
      }
    },
    [cancelLongPress],
  );

  const isConnectedHighlight = isConnected && !isSelected;
  const isOrangePort = isSelected || isConnectedHighlight;

  const borderClass = isSelected
    ? 'border-[#FF9101] border-[1.5px]'
    : isConnectedHighlight
      ? 'border-[#FF9101]'
      : isSearchHighlighted
        ? 'border-[#FFBF12]/30'
        : 'border-[#D5E0E7] hover:border-[#A3AEB3] dark:border-[#303237] dark:hover:border-[#676D7C]';

  const bgClass = isSearchHighlighted
    ? 'bg-[#FFF5DB] dark:bg-[#362B23]'
    : 'bg-white dark:bg-[#202027]';

  const opacityClass = isDimmed
    ? mode === 'detailed'
      ? 'opacity-40'
      : 'opacity-30'
    : 'opacity-100';

  const handleClass = `!size-[6px] !min-h-0 !min-w-0 !rounded-full !border !bg-white dark:!bg-[#202027] ${
    isOrangePort
      ? '!border-[#FF9101]'
      : '!border-[#A3AEB3] dark:!border-[#676D7C]'
  }`;

  const detailMutedClass = item.active
    ? 'text-[#676D7C] dark:text-[#A3AEB3]'
    : 'text-[#A3AEB3] dark:text-[#676D7C]';

  const detailValueClass = item.active
    ? 'text-[#303237] dark:text-[#F3F5F8]'
    : 'text-[#A3AEB3] dark:text-[#676D7C]';

  return (
    <div
      style={{ width, height, WebkitTouchCallout: 'none' }}
      className="relative select-none"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={cancelLongPress}
      onPointerCancel={cancelLongPress}
      onPointerLeave={cancelLongPress}
    >
      <NodeToolbar
        isVisible={showContextMenu && !isMobile}
        position={Position.Bottom}
        align="start"
        offset={6}
      >
        <div
          role="menu"
          className="nodrag nopan min-w-[192px] rounded-[4px] border border-[#D5E0E7] bg-white py-2 shadow-[var(--vyos-shadow-dropdown)] dark:border-[#676D7C]/30 dark:bg-[#303237]"
        >
          <MenuActionItem
            role="menuitem"
            density="menu"
            tone="default"
            icon={<Info strokeWidth={1.75} />}
            className="nodrag nopan"
            onClick={(e) => {
              e.stopPropagation();
              onMoreInfo(item);
              onCloseMenu();
            }}
          >
            {labels.moreInfo}
          </MenuActionItem>
          {canToggle && (
            <MenuActionItem
              role="menuitem"
              density="menu"
              tone={item.adminDisabled ? 'success' : 'danger'}
              disabled={busy}
              icon={
                item.adminDisabled ? (
                  <Power strokeWidth={1.75} />
                ) : (
                  <PowerOff strokeWidth={1.75} />
                )
              }
              className="nodrag nopan"
              onClick={(e) => {
                e.stopPropagation();
                onToggleInterface(item);
                onCloseMenu();
              }}
            >
              {item.adminDisabled ? labels.activate : labels.deactivate}
            </MenuActionItem>
          )}
        </div>
      </NodeToolbar>

      <Handle
        type="target"
        position={isDesktop ? Position.Top : Position.Left}
        isConnectable={false}
        className={`${handleClass} ${hasInPort ? '' : '!opacity-0 !pointer-events-none'}`}
      />

      <div
        className={`flex size-full flex-col rounded-[4px] border text-left shadow-[0_2px_8px_rgba(0,0,0,0.06)] transition-colors dark:shadow-[0_2px_10px_rgba(0,0,0,0.35)] ${bgClass} ${borderClass} ${opacityClass}`}
      >
        {mode === 'simple' ? (
          <div className="flex size-full items-center justify-center gap-1.5 px-2.5">
            <StatusDot status={item.active ? 'active' : 'disabled'} size="sm" />
            <InterfaceTypeIcon
              name={item.name}
              configType={item.configType}
              category={item.category}
              muted={!item.active}
              className="size-4 shrink-0"
            />
            <span className="truncate font-sans text-[12px] font-medium leading-[16px] tracking-[-0.02em] text-[#303237] dark:text-white">
              {item.name}
            </span>
          </div>
        ) : (
          <>
            <div className="flex h-[32px] w-full shrink-0 items-center justify-between border-b border-[#F3F5F8] px-3 dark:border-[#303237]">
              <div className="flex min-w-0 items-center gap-1.5">
                <InterfaceTypeIcon
                  name={item.name}
                  configType={item.configType}
                  category={item.category}
                  muted={!item.active}
                  className="size-4 shrink-0"
                />
                <span className="truncate font-sans text-[12px] font-medium leading-[16px] tracking-[-0.02em] text-[#303237] dark:text-white">
                  {item.name}
                </span>
              </div>
              <StatusDot status={item.active ? 'active' : 'disabled'} size="sm" />
            </div>

            <div className="flex flex-1 flex-col justify-center gap-[2px] px-3 py-1.5 font-sans text-[12px] font-medium leading-[16px] tracking-[-0.02em]">
              <div className="flex items-center justify-between gap-2">
                <span className={`shrink-0 ${detailMutedClass}`}>{labels.address}:</span>
                <span className={`truncate ${detailValueClass}`}>
                  {item.addresses[0] ?? '—'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className={`shrink-0 ${detailMutedClass}`}>{labels.in}:</span>
                <span className={`truncate ${detailValueClass}`}>
                  {formatCounter(item.rxBytes)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className={`shrink-0 ${detailMutedClass}`}>{labels.out}:</span>
                <span className={`truncate ${detailValueClass}`}>
                  {formatCounter(item.txBytes)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className={`shrink-0 ${detailMutedClass}`}>{labels.error}:</span>
                <span
                  className={`truncate ${
                    item.errors > 0 ? 'text-[#F65555]' : detailValueClass
                  }`}
                >
                  {formatCounter(item.errors)}
                </span>
              </div>
            </div>
          </>
        )}
      </div>

      <Handle
        type="source"
        position={isDesktop ? Position.Bottom : Position.Right}
        isConnectable={false}
        className={`${handleClass} ${hasOutPort ? '' : '!opacity-0 !pointer-events-none'}`}
      />
    </div>
  );
}

const nodeTypes = {
  interfaceNode: InterfaceFlowNode,
};

function computeTierLayout(
  items: NetworkInterfaceItem[],
  visibleEdges: InterfaceTopologyEdge[],
  mode: 'simple' | 'detailed',
  isDesktop: boolean,
) {
  const bridges = items
    .filter((i) => i.category === 'bridge')
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));

  const bridgeIndex = new Map(bridges.map((b, i) => [b.name, i]));

  const adjacency = new Map<string, string[]>();
  for (const e of visibleEdges) {
    const a = adjacency.get(e.from) ?? [];
    a.push(e.to);
    adjacency.set(e.from, a);
    const b = adjacency.get(e.to) ?? [];
    b.push(e.from);
    adjacency.set(e.to, b);
  }

  const bonds = items
    .filter((i) => i.category === 'bond')
    .sort((a, b) => {
      const aTargets = (adjacency.get(a.name) ?? [])
        .map((n) => bridgeIndex.get(n))
        .filter((v): v is number => v !== undefined);
      const bTargets = (adjacency.get(b.name) ?? [])
        .map((n) => bridgeIndex.get(n))
        .filter((v): v is number => v !== undefined);
      const aScore = aTargets.length
        ? aTargets.reduce((s, v) => s + v, 0) / aTargets.length
        : Number.POSITIVE_INFINITY;
      const bScore = bTargets.length
        ? bTargets.reduce((s, v) => s + v, 0) / bTargets.length
        : Number.POSITIVE_INFINITY;
      if (aScore !== bScore) return aScore - bScore;
      return a.name.localeCompare(b.name, undefined, { numeric: true });
    });

  const parentOrder = new Map<string, number>();
  bonds.forEach((b, i) => parentOrder.set(b.name, i));
  bridges.forEach((br, i) => parentOrder.set(br.name, bonds.length + i));

  const ifaceList = items
    .filter((i) => i.category === 'interface')
    .sort((a, b) => {
      const baseA = a.name.split('.')[0];
      const baseB = b.name.split('.')[0];
      const getScore = (item: NetworkInterfaceItem, base: string) => {
        const direct = (adjacency.get(item.name) ?? [])
          .map((n) => parentOrder.get(n))
          .filter((v): v is number => v !== undefined);
        if (direct.length > 0) return direct.reduce((s, v) => s + v, 0) / direct.length;
        if (base !== item.name) {
          const parentDirect = (adjacency.get(base) ?? [])
            .map((n) => parentOrder.get(n))
            .filter((v): v is number => v !== undefined);
          if (parentDirect.length > 0) {
            return parentDirect.reduce((s, v) => s + v, 0) / parentDirect.length + 0.1;
          }
        }
        return Number.POSITIVE_INFINITY;
      };
      const aScore = getScore(a, baseA);
      const bScore = getScore(b, baseB);
      if (aScore !== bScore) return aScore - bScore;
      return a.name.localeCompare(b.name, undefined, { numeric: true });
    });

  const tiers = [ifaceList, bonds, bridges].filter((arr) => arr.length > 0);
  const getTierNodeWidth = (tier: NetworkInterfaceItem[]) => {
    if (mode === 'detailed') return 168;
    const maxLen = Math.max(4, ...tier.map((item) => item.name.length));
    return Math.min(188, Math.max(isDesktop ? 88 : 84, Math.round(maxLen * 7.5 + 54)));
  };
  const tierWidths = tiers.map(getTierNodeWidth);
  const nodeH = mode === 'detailed' ? 118 : 32;
  const itemGap = mode === 'detailed' ? 28 : 22;
  const tierGapY = mode === 'detailed' ? 88 : 96;
  const tierGapX = mode === 'detailed' ? 68 : 64;

  const positions = new Map<string, { x: number; y: number; w: number; h: number }>();

  if (isDesktop) {
    const maxRowW = Math.max(
      1,
      ...tiers.map(
        (tier, idx) =>
          tier.length * tierWidths[idx] + Math.max(0, tier.length - 1) * itemGap,
      ),
    );
    tiers.forEach((tier, tIdx) => {
      const nodeW = tierWidths[tIdx];
      const rowW = tier.length * nodeW + Math.max(0, tier.length - 1) * itemGap;
      const startX = Math.round((maxRowW - rowW) / 2);
      const y = tIdx * (nodeH + tierGapY);
      tier.forEach((item, iIdx) => {
        positions.set(item.name, {
          x: startX + iIdx * (nodeW + itemGap),
          y,
          w: nodeW,
          h: nodeH,
        });
      });
    });
    return positions;
  }

  // Tablet & Mobile: Left -> Right columns
  const maxRows = Math.max(1, ...tiers.map((t) => t.length));
  const maxColH = maxRows * nodeH + Math.max(0, maxRows - 1) * itemGap;
  let colX = 0;
  tiers.forEach((tier, tIdx) => {
    const nodeW = tierWidths[tIdx];
    const colH = tier.length * nodeH + Math.max(0, tier.length - 1) * itemGap;
    const startY = Math.round((maxColH - colH) / 2);
    tier.forEach((item, iIdx) => {
      positions.set(item.name, {
        x: colX,
        y: startY + iIdx * (nodeH + itemGap),
        w: nodeW,
        h: nodeH,
      });
    });
    colX += nodeW + tierGapX;
  });

  return positions;
}

function InterfacesFlowCanvas({
  items,
  edges,
  mode,
  search,
  mutatingName,
  onMoreInfo,
  onToggleInterface,
}: InterfacesGraphProps) {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const isMobile = useIsMobile();
  const { fitView } = useReactFlow();

  const [selectedName, setSelectedName] = useState<string | null>(null);
  const [contextMenuName, setContextMenuName] = useState<string | null>(null);
  const [nodes, setNodes, onNodesChange] = useNodesState<InterfaceFlowNodeType>([]);
  const lastLayoutKeyRef = useRef<string>('');
  const longPressFiredRef = useRef(false);
  const longPressResetTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (longPressResetTimerRef.current !== null) {
        window.clearTimeout(longPressResetTimerRef.current);
      }
    };
  }, []);

  const visibleEdges = useMemo(() => {
    const visibleIds = new Set(items.map((i) => i.name));
    return edges.filter((e) => visibleIds.has(e.from) && visibleIds.has(e.to));
  }, [items, edges]);

  const portSets = useMemo(() => {
    const inSet = new Set<string>();
    const outSet = new Set<string>();
    for (const e of visibleEdges) {
      outSet.add(e.from);
      inSet.add(e.to);
    }
    return { inSet, outSet };
  }, [visibleEdges]);

  const hasSearch = Boolean(search.trim());
  const connectedIds = useMemo(
    () => (selectedName ? getConnectedNodeIds(selectedName, visibleEdges) : null),
    [selectedName, visibleEdges],
  );

  const contextMenuItem = useMemo(
    () => (contextMenuName ? items.find((i) => i.name === contextMenuName) ?? null : null),
    [items, contextMenuName],
  );

  useEffect(() => {
    if (selectedName && !items.some((i) => i.name === selectedName)) {
      setSelectedName(null);
      setContextMenuName(null);
    } else if (contextMenuName && !items.some((i) => i.name === contextMenuName)) {
      setContextMenuName(null);
    }
  }, [items, selectedName, contextMenuName]);

  useEffect(() => {
    if (!selectedName && !contextMenuName) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setContextMenuName(null);
        setSelectedName(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedName, contextMenuName]);

  const closeMenu = useCallback(() => setContextMenuName(null), []);

  const openContextMenu = useCallback((name: string) => {
    setSelectedName(name);
    setContextMenuName(name);
  }, []);

  const handleLongPressFired = useCallback(() => {
    longPressFiredRef.current = true;
    if (longPressResetTimerRef.current !== null) {
      window.clearTimeout(longPressResetTimerRef.current);
    }
    longPressResetTimerRef.current = window.setTimeout(() => {
      longPressFiredRef.current = false;
      longPressResetTimerRef.current = null;
    }, 500);
  }, []);

  const labels = useMemo(
    () => ({
      address: t('interfaces.columns.address'),
      in: t('interfaces.columns.in'),
      out: t('interfaces.columns.out'),
      error: t('interfaces.columns.error'),
      moreInfo: t('interfaces.actions.moreInfo'),
      activate: t('interfaces.actions.activateInterface'),
      deactivate: t('interfaces.actions.deactivateInterface'),
    }),
    [t],
  );

  const layoutKey = useMemo(() => {
    const ids = items.map((i) => i.name).join(',');
    const edgeStr = visibleEdges.map((e) => e.id).join(',');
    return `${mode}|${isDesktop ? 'D' : 'M'}|${ids}|${edgeStr}`;
  }, [items, visibleEdges, mode, isDesktop]);

  useEffect(() => {
    const shouldRelayout = layoutKey !== lastLayoutKeyRef.current;
    const positions = computeTierLayout(items, visibleEdges, mode, isDesktop);

    setNodes((prev) => {
      const prevMap = new Map(prev.map((n) => [n.id, n]));
      return items.map((item) => {
        const pos = positions.get(item.name) ?? {
          x: 0,
          y: 0,
          w: mode === 'detailed' ? 168 : 96,
          h: mode === 'detailed' ? 118 : 32,
        };
        const existing = prevMap.get(item.name);
        const isSelected = selectedName === item.name;
        const isConnected = connectedIds ? connectedIds.has(item.name) : false;
        const isSearchMatch = hasSearch ? matchesInterfaceSearch(item, search) : false;
        const isDimmed = selectedName !== null && !isConnected;
        const isSearchHighlighted =
          selectedName === null && hasSearch && isSearchMatch;

        return {
          id: item.name,
          type: 'interfaceNode' as const,
          position: shouldRelayout || !existing ? { x: pos.x, y: pos.y } : existing.position,
          selected: isSelected,
          data: {
            item,
            mode,
            isDesktop,
            isMobile,
            isSelected,
            showContextMenu: contextMenuName === item.name,
            isConnected,
            isDimmed,
            isSearchHighlighted,
            hasInPort: portSets.inSet.has(item.name),
            hasOutPort: portSets.outSet.has(item.name),
            canToggle: item.name !== 'lo',
            busy: mutatingName === item.name,
            width: pos.w,
            height: pos.h,
            labels,
            onMoreInfo,
            onToggleInterface,
            onCloseMenu: closeMenu,
            onOpenContextMenu: openContextMenu,
            onLongPressFired: handleLongPressFired,
          },
        };
      });
    });

    if (shouldRelayout) {
      lastLayoutKeyRef.current = layoutKey;
      const raf = window.requestAnimationFrame(() => {
        void fitView({ padding: 0.14, duration: 150 });
      });
      return () => window.cancelAnimationFrame(raf);
    }
  }, [
    layoutKey,
    items,
    visibleEdges,
    mode,
    isDesktop,
    isMobile,
    selectedName,
    contextMenuName,
    connectedIds,
    hasSearch,
    search,
    portSets,
    mutatingName,
    labels,
    onMoreInfo,
    onToggleInterface,
    closeMenu,
    openContextMenu,
    handleLongPressFired,
    setNodes,
    fitView,
  ]);

  const flowEdges = useMemo<Edge[]>(
    () =>
      visibleEdges.map((edge) => {
        const isHighlighted =
          selectedName !== null &&
          (edge.from === selectedName || edge.to === selectedName);
        const isDimmed = selectedName !== null && !isHighlighted;
        return {
          id: edge.id,
          source: edge.from,
          target: edge.to,
          type: 'default',
          zIndex: isHighlighted ? 10 : 0,
          style: {
            stroke: isHighlighted
              ? '#FF9101'
              : theme === 'dark'
                ? '#676D7C'
                : '#A3AEB3',
            strokeWidth: isHighlighted ? 1.5 : 1,
            opacity: isDimmed ? 0.2 : 1,
          },
        };
      }),
    [visibleEdges, selectedName, theme],
  );

  return (
    <div className="vyos-flow relative h-[560px] w-full overflow-hidden rounded-[4px] border border-[#D5E0E7] bg-[#F3F5F8]/50 lg:h-[600px] dark:border-[#676D7C]/50 dark:bg-[#303237]">
      <ReactFlow
        nodes={nodes}
        edges={flowEdges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onNodeClick={(_e, node) => {
          if (longPressFiredRef.current) {
            longPressFiredRef.current = false;
            if (longPressResetTimerRef.current !== null) {
              window.clearTimeout(longPressResetTimerRef.current);
              longPressResetTimerRef.current = null;
            }
            return;
          }
          setSelectedName((prev) => (prev === node.id ? null : node.id));
          setContextMenuName(null);
        }}
        onNodeContextMenu={(e, node) => {
          longPressFiredRef.current = false;
          e.preventDefault();
          openContextMenu(node.id);
        }}
        onNodeDragStart={() => setContextMenuName(null)}
        onPaneClick={() => {
          setSelectedName(null);
          setContextMenuName(null);
        }}
        nodesDraggable={true}
        nodesConnectable={false}
        elementsSelectable={true}
        fitView
        fitViewOptions={{ padding: 0.14 }}
        minZoom={0.3}
        maxZoom={2}
        colorMode={theme}
        attributionPosition="bottom-left"
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={17}
          size={1.2}
          color={theme === 'dark' ? 'rgba(103, 109, 124, 0.45)' : '#D5E0E7'}
        />
        <Controls showInteractive={false} position="bottom-right" />
      </ReactFlow>

      {/* Mobile Context Menu Bottom Sheet */}
      {isMobile && (
        <Sheet
          open={Boolean(contextMenuItem)}
          onOpenChange={(open) => {
            if (!open) setContextMenuName(null);
          }}
        >
          <SheetContent
            side="bottom"
            showCloseButton={false}
            className="flex flex-col gap-0 rounded-t-[8px] border-t border-[#D5E0E7] bg-white p-0 dark:border-[#676D7C]/30 dark:bg-[#202027]"
          >
            {contextMenuItem && (
              <>
                <div className="flex items-center justify-between border-b border-[#D5E0E7] px-5 py-3.5 dark:border-[#454852]">
                  <div className="flex min-w-0 items-center gap-2">
                    <InterfaceTypeIcon
                      name={contextMenuItem.name}
                      configType={contextMenuItem.configType}
                      category={contextMenuItem.category}
                      muted={!contextMenuItem.active}
                      className="size-4 shrink-0"
                    />
                    <SheetTitle className="truncate font-heading text-[18px] font-semibold tracking-[-0.04em] text-[#202027] dark:text-white">
                      {contextMenuItem.name}
                    </SheetTitle>
                    <StatusDot
                      status={contextMenuItem.active ? 'active' : 'disabled'}
                      size="md"
                      bordered={false}
                    />
                  </div>
                  <CloseCircleButton
                    size="sm"
                    onClick={() => setContextMenuName(null)}
                    ariaLabel={t('common.close')}
                  />
                </div>

                <div className="flex flex-col gap-2 border-b border-[#D5E0E7] px-5 py-4 font-sans text-[14px] font-medium dark:border-[#454852]">
                  <div className="flex items-center justify-between gap-3">
                    <span className="shrink-0 text-[#676D7C] dark:text-[#A3AEB3]">
                      {t('interfaces.columns.address')}:
                    </span>
                    <span className="truncate text-[#303237] dark:text-white">
                      {contextMenuItem.addresses[0] ?? '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="shrink-0 text-[#676D7C] dark:text-[#A3AEB3]">
                      {t('interfaces.columns.in')}:
                    </span>
                    <span className="text-[#303237] dark:text-white">
                      {formatCounter(contextMenuItem.rxBytes)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="shrink-0 text-[#676D7C] dark:text-[#A3AEB3]">
                      {t('interfaces.columns.out')}:
                    </span>
                    <span className="text-[#303237] dark:text-white">
                      {formatCounter(contextMenuItem.txBytes)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="shrink-0 text-[#676D7C] dark:text-[#A3AEB3]">
                      {t('interfaces.columns.error')}:
                    </span>
                    <span
                      className={
                        contextMenuItem.errors > 0
                          ? 'text-[#F65555]'
                          : 'text-[#303237] dark:text-white'
                      }
                    >
                      {formatCounter(contextMenuItem.errors)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col py-2 pb-4">
                  <MenuActionItem
                    density="sheet"
                    tone="default"
                    icon={<Info strokeWidth={1.75} />}
                    onClick={() => {
                      onMoreInfo(contextMenuItem);
                      setContextMenuName(null);
                    }}
                  >
                    {t('interfaces.actions.moreInfo')}
                  </MenuActionItem>
                  {contextMenuItem.name !== 'lo' && (
                    <MenuActionItem
                      density="sheet"
                      tone={contextMenuItem.adminDisabled ? 'success' : 'danger'}
                      disabled={mutatingName === contextMenuItem.name}
                      icon={
                        contextMenuItem.adminDisabled ? (
                          <Power strokeWidth={1.75} />
                        ) : (
                          <PowerOff strokeWidth={1.75} />
                        )
                      }
                      onClick={() => {
                        onToggleInterface(contextMenuItem);
                        setContextMenuName(null);
                      }}
                    >
                      {contextMenuItem.adminDisabled
                        ? t('interfaces.actions.activateInterface')
                        : t('interfaces.actions.deactivateInterface')}
                    </MenuActionItem>
                  )}
                </div>
              </>
            )}
          </SheetContent>
        </Sheet>
      )}
    </div>
  );
}

export function InterfacesGraph(props: InterfacesGraphProps) {
  return (
    <ReactFlowProvider>
      <InterfacesFlowCanvas {...props} />
    </ReactFlowProvider>
  );
}
