import { useCallback, useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import {
  ChevronDown,
  Pencil,
  Plus,
  Power,
  PowerOff,
  Settings,
  SlidersHorizontal,
  Star,
  Trash2,
  Unplug,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@unrealshadow/ui-kit/components/select';
import { Skeleton } from '@unrealshadow/ui-kit/components/skeleton';
import { AuthExpiredError, WriteApiUnavailableError } from '@/api/errors';
import {
  deleteClientIpPool,
  deleteL2tpLocalUser,
  disconnectL2tpSession,
  l2tpOverviewQueryOptions,
  setDefaultClientIpPool,
  setL2tpLocalUserDisabled,
} from '@/api/modules/l2tp';
import type {
  L2tpIpPoolItem,
  L2tpLocalUserItem,
  L2tpProtocol,
  L2tpSessionItem,
  L2tpSessionState,
} from '@/api/types';
import { L2tpPoolModal } from '@/components/l2tp/L2tpPoolModal';
import { L2tpSettingsModal } from '@/components/l2tp/L2tpSettingsModal';
import {
  L2tpSessionBadge,
  L2tpUserStatusBadge,
} from '@/components/l2tp/L2tpStatusBadge';
import { L2tpUserModal } from '@/components/l2tp/L2tpUserModal';
import {
  ActionTooltip,
  AlertBanner,
  ConfirmAction,
  EmptyState,
  FloatingAddButton,
  ResponsiveDrawer,
  ResponsiveTable,
  SearchField,
  VyosButton,
  VyosCheckbox,
  cycleSort,
  showSuccessToast,
  vyosDropdownContentClass,
  vyosSelectTriggerClass,
  type ResponsiveColumn,
  type ResponsiveSortState,
} from '@/components/vyos';
import { useAuth } from '@/context/AuthContext';
import {
  L2TP_POOL_SORT_FIELDS,
  L2TP_SESSION_COLUMNS,
  L2TP_USER_SORT_FIELDS,
  cleanSearch,
  formatSort,
  formatStringList,
  parseSort,
  parseStringList,
  type L2tpSearch,
} from '@/lib/urlSearch';

type L2tpTab = 'sessions' | 'pools' | 'users';
type L2tpColumnId = (typeof L2TP_SESSION_COLUMNS)[number];
type L2tpPoolSortField = (typeof L2TP_POOL_SORT_FIELDS)[number];
type L2tpUserSortField = (typeof L2TP_USER_SORT_FIELDS)[number];
type StateFilter = 'all' | L2tpSessionState;
type ProtoFilter = 'all' | L2tpProtocol;

function cmpText(a: string, b: string): number {
  return a.localeCompare(b, undefined, { numeric: true });
}

function formatUserRateLimit(u: L2tpLocalUserItem): string {
  if (!u.rateLimitDownload && !u.rateLimitUpload) return '—';
  const dl = u.rateLimitDownload ? `${u.rateLimitDownload}k` : '—';
  const ul = u.rateLimitUpload ? `${u.rateLimitUpload}k` : '—';
  return `${dl} / ${ul}`;
}

export function L2tpPage() {
  const { t } = useTranslation();
  const { logout } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate({ from: '/vpn/l2tp' });
  const routeSearch = useSearch({ from: '/_authenticated/vpn/l2tp' });

  const [manageOpen, setManageOpen] = useState(false);
  const [settingsModal, setSettingsModal] = useState<{
    open: boolean;
    protocol: L2tpProtocol;
  }>({ open: false, protocol: 'l2tp' });
  const [poolModal, setPoolModal] = useState<{
    open: boolean;
    pool: L2tpIpPoolItem | null;
  }>({ open: false, pool: null });
  const [userModal, setUserModal] = useState<{
    open: boolean;
    user: L2tpLocalUserItem | null;
  }>({ open: false, user: null });
  const [expandedSet, setExpandedSet] = useState<Set<string>>(() => new Set());
  const [actionError, setActionError] = useState<string | null>(null);
  const [cliFallback, setCliFallback] = useState<string | null>(null);

  const updateSearch = useCallback(
    (patch: Partial<L2tpSearch>) => {
      void navigate({
        search: (prev) => cleanSearch({ ...prev, ...patch }),
        replace: true,
        resetScroll: false,
      });
    },
    [navigate],
  );

  const activeTab: L2tpTab = routeSearch.tab ?? 'sessions';
  const search = routeSearch.q ?? '';
  const stateFilter: StateFilter = routeSearch.state ?? 'all';
  const protoFilter: ProtoFilter = routeSearch.proto ?? 'all';
  const sort = useMemo<ResponsiveSortState<L2tpColumnId> | null>(
    () => parseSort(routeSearch.sort, L2TP_SESSION_COLUMNS) ?? null,
    [routeSearch.sort],
  );
  const poolSort = useMemo<ResponsiveSortState<L2tpPoolSortField> | null>(
    () => parseSort(routeSearch.psort, L2TP_POOL_SORT_FIELDS) ?? null,
    [routeSearch.psort],
  );
  const userSort = useMemo<ResponsiveSortState<L2tpUserSortField> | null>(
    () => parseSort(routeSearch.usort, L2TP_USER_SORT_FIELDS) ?? null,
    [routeSearch.usort],
  );
  const visibleColumns = useMemo<L2tpColumnId[]>(() => {
    const parsed = parseStringList(routeSearch.cols, L2TP_SESSION_COLUMNS);
    return parsed.length > 0 ? parsed : [...L2TP_SESSION_COLUMNS];
  }, [routeSearch.cols]);

  const query = useQuery(l2tpOverviewQueryOptions());

  useEffect(() => {
    if (query.error instanceof AuthExpiredError) {
      logout();
      void navigate({ to: '/login', replace: true });
    }
  }, [query.error, logout, navigate]);

  const handleMutationError = useCallback(
    (err: unknown, fallback: string) => {
      if (err instanceof AuthExpiredError) {
        logout();
        void navigate({ to: '/login', replace: true });
        return;
      }
      if (err instanceof WriteApiUnavailableError) {
        setActionError(t('routing.writeApiUnavailable'));
        setCliFallback(err.commands.join('\n'));
      } else {
        setActionError(err instanceof Error ? err.message : fallback);
        setCliFallback(null);
      }
    },
    [logout, navigate, t],
  );

  const invalidateL2tp = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ['l2tpOverview'] });
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  }, [queryClient]);

  const disconnectMutation = useMutation({
    mutationFn: (session: L2tpSessionItem) =>
      disconnectL2tpSession({
        protocol: session.type,
        interfaceName: session.ifname !== '—' ? session.ifname : undefined,
        username: session.username !== '—' ? session.username : undefined,
      }),
    onSuccess: (_res, session) => {
      setActionError(null);
      setCliFallback(null);
      showSuccessToast(
        t('l2tp.toasts.disconnectedTitle'),
        t('l2tp.toasts.disconnectedDesc', { username: session.username }),
      );
      invalidateL2tp();
    },
    onError: (err) => handleMutationError(err, 'Failed to disconnect session'),
  });

  const disconnectAllMutation = useMutation({
    mutationFn: async () => {
      const data = query.data;
      if (data?.l2tpConfigured) {
        await disconnectL2tpSession({ protocol: 'l2tp' });
      }
      if (data?.pptpConfigured) {
        await disconnectL2tpSession({ protocol: 'pptp' });
      }
    },
    onSuccess: () => {
      setActionError(null);
      setCliFallback(null);
      showSuccessToast(
        t('l2tp.toasts.disconnectedAllTitle'),
        t('l2tp.toasts.disconnectedAllDesc'),
      );
      invalidateL2tp();
    },
    onError: (err) => handleMutationError(err, 'Failed to disconnect sessions'),
  });

  const setDefaultPoolMutation = useMutation({
    mutationFn: (pool: L2tpIpPoolItem) =>
      setDefaultClientIpPool(pool.protocol, pool.name),
    onSuccess: (_res, pool) => {
      setActionError(null);
      setCliFallback(null);
      showSuccessToast(
        t('l2tp.toasts.poolDefaultTitle'),
        t('l2tp.toasts.poolDefaultDesc', {
          name: pool.name,
          protocol: pool.protocol.toUpperCase(),
        }),
      );
      invalidateL2tp();
    },
    onError: (err) => handleMutationError(err, 'Failed to update default pool'),
  });

  const deletePoolMutation = useMutation({
    mutationFn: (pool: L2tpIpPoolItem) => {
      const protocolPools = (query.data?.pools ?? []).filter(
        (p) => p.protocol === pool.protocol,
      );
      return deleteClientIpPool(pool.protocol, pool.name, protocolPools);
    },
    onSuccess: (_res, pool) => {
      setActionError(null);
      setCliFallback(null);
      showSuccessToast(
        t('l2tp.toasts.poolDeletedTitle'),
        t('l2tp.toasts.poolDeletedDesc', { name: pool.name }),
      );
      invalidateL2tp();
    },
    onError: (err) => handleMutationError(err, 'Failed to delete IP pool'),
  });

  const toggleUserMutation = useMutation({
    mutationFn: (u: L2tpLocalUserItem) =>
      setL2tpLocalUserDisabled(u.protocol, u.username, !u.disabled),
    onSuccess: (_res, u) => {
      setActionError(null);
      setCliFallback(null);
      const nextDisabled = !u.disabled;
      showSuccessToast(
        t(
          nextDisabled
            ? 'l2tp.toasts.userDisabledTitle'
            : 'l2tp.toasts.userEnabledTitle',
        ),
        t(
          nextDisabled
            ? 'l2tp.toasts.userDisabledDesc'
            : 'l2tp.toasts.userEnabledDesc',
          { username: u.username },
        ),
      );
      invalidateL2tp();
    },
    onError: (err) => handleMutationError(err, 'Failed to update user'),
  });

  const deleteUserMutation = useMutation({
    mutationFn: (u: L2tpLocalUserItem) =>
      deleteL2tpLocalUser(u.protocol, u.username),
    onSuccess: (_res, u) => {
      setActionError(null);
      setCliFallback(null);
      showSuccessToast(
        t('l2tp.toasts.userDeletedTitle'),
        t('l2tp.toasts.userDeletedDesc', { username: u.username }),
      );
      invalidateL2tp();
    },
    onError: (err) => handleMutationError(err, 'Failed to delete user'),
  });

  const mutatingSessionId = disconnectMutation.isPending
    ? disconnectMutation.variables?.id ?? null
    : null;
  const mutatingPoolKey = setDefaultPoolMutation.isPending
    ? `${setDefaultPoolMutation.variables?.protocol}:${setDefaultPoolMutation.variables?.name}`
    : deletePoolMutation.isPending
      ? `${deletePoolMutation.variables?.protocol}:${deletePoolMutation.variables?.name}`
      : null;
  const mutatingUserKey = toggleUserMutation.isPending
    ? `${toggleUserMutation.variables?.protocol}:${toggleUserMutation.variables?.username}`
    : deleteUserMutation.isPending
      ? `${deleteUserMutation.variables?.protocol}:${deleteUserMutation.variables?.username}`
      : null;

  const isLoading = query.isPending && !query.data;
  const data = query.data;
  const loadError =
    query.error && !(query.error instanceof AuthExpiredError)
      ? query.error instanceof Error
        ? query.error.message
        : 'Unknown error'
      : null;

  const normalizedSearch = search.trim().toLowerCase();

  const poolCountByProto = useMemo(() => {
    const counts = { l2tp: 0, pptp: 0 };
    for (const p of data?.pools ?? []) {
      counts[p.protocol] += 1;
    }
    return counts;
  }, [data?.pools]);

  const userCountByProto = useMemo(() => {
    const counts = { l2tp: 0, pptp: 0 };
    for (const u of data?.localUsers ?? []) {
      counts[u.protocol] += 1;
    }
    return counts;
  }, [data?.localUsers]);

  const filteredSessions = useMemo(() => {
    const items = data?.sessions ?? [];
    const list = items.filter((s) => {
      if (stateFilter !== 'all' && s.state !== stateFilter) return false;
      if (protoFilter !== 'all' && s.type !== protoFilter) return false;
      if (!normalizedSearch) return true;
      return (
        s.ifname.toLowerCase().includes(normalizedSearch) ||
        s.username.toLowerCase().includes(normalizedSearch) ||
        s.ip.toLowerCase().includes(normalizedSearch) ||
        s.type.toLowerCase().includes(normalizedSearch)
      );
    });
    if (!sort) return list;
    const dir = sort.dir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      switch (sort.field) {
        case 'ifname':
          return cmpText(a.ifname, b.ifname) * dir;
        case 'username':
          return cmpText(a.username, b.username) * dir;
        case 'ip':
          return cmpText(a.ip, b.ip) * dir;
        case 'rateLimit':
          return cmpText(a.rateLimit, b.rateLimit) * dir;
        case 'type':
          return cmpText(a.type, b.type) * dir;
        case 'comp':
          return cmpText(a.comp, b.comp) * dir;
        case 'state':
          return cmpText(a.state, b.state) * dir;
        case 'rxBytes':
          return (a.rxBytes - b.rxBytes) * dir;
        case 'txBytes':
          return (a.txBytes - b.txBytes) * dir;
        case 'uptime':
          return (a.uptimeSeconds - b.uptimeSeconds) * dir;
      }
    });
  }, [data?.sessions, stateFilter, protoFilter, normalizedSearch, sort]);

  const filteredPools = useMemo(() => {
    const items = data?.pools ?? [];
    const list = items.filter((p) => {
      if (protoFilter !== 'all' && p.protocol !== protoFilter) return false;
      if (!normalizedSearch) return true;
      return (
        p.name.toLowerCase().includes(normalizedSearch) ||
        p.protocol.toLowerCase().includes(normalizedSearch) ||
        p.nextPool.toLowerCase().includes(normalizedSearch) ||
        p.ranges.some((r) => r.toLowerCase().includes(normalizedSearch))
      );
    });
    if (!poolSort) return list;
    const dir = poolSort.dir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      switch (poolSort.field) {
        case 'name':
          return cmpText(a.name, b.name) * dir;
        case 'protocol':
          return cmpText(a.protocol, b.protocol) * dir;
        case 'capacity':
          return (a.capacity - b.capacity) * dir;
      }
    });
  }, [data?.pools, protoFilter, normalizedSearch, poolSort]);

  const filteredUsers = useMemo(() => {
    const items = data?.localUsers ?? [];
    const list = items.filter((u) => {
      if (protoFilter !== 'all' && u.protocol !== protoFilter) return false;
      if (!normalizedSearch) return true;
      return (
        u.username.toLowerCase().includes(normalizedSearch) ||
        u.protocol.toLowerCase().includes(normalizedSearch) ||
        u.staticIp.toLowerCase().includes(normalizedSearch)
      );
    });
    if (!userSort) return list;
    const dir = userSort.dir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      switch (userSort.field) {
        case 'username':
          return cmpText(a.username, b.username) * dir;
        case 'protocol':
          return cmpText(a.protocol, b.protocol) * dir;
        case 'staticIp':
          return cmpText(a.staticIp || '—', b.staticIp || '—') * dir;
        case 'rateLimit':
          return (
            ((a.rateLimitDownload ?? 0) - (b.rateLimitDownload ?? 0)) * dir
          );
        case 'status':
          return (Number(a.disabled) - Number(b.disabled)) * dir;
      }
    });
  }, [data?.localUsers, protoFilter, normalizedSearch, userSort]);

  const toggleExpand = (id: string) => {
    setExpandedSet((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleColumn = (id: L2tpColumnId, checked: boolean) => {
    let next: L2tpColumnId[];
    if (checked) {
      if (visibleColumns.includes(id)) return;
      next = L2TP_SESSION_COLUMNS.filter(
        (c) => c === id || visibleColumns.includes(c),
      );
    } else {
      if (visibleColumns.length <= 1) return;
      next = visibleColumns.filter((c) => c !== id);
    }
    updateSearch({
      cols:
        next.length === 0 || next.length === L2TP_SESSION_COLUMNS.length
          ? undefined
          : formatStringList(next),
    });
  };

  const defaultModalProtocol: L2tpProtocol =
    protoFilter === 'pptp' && data?.pptpConfigured
      ? 'pptp'
      : data?.l2tpConfigured
        ? 'l2tp'
        : 'pptp';

  const allSessionColumns = useMemo<
    Array<ResponsiveColumn<L2tpSessionItem, L2tpColumnId>>
  >(
    () => [
      {
        id: 'ifname',
        header: t('l2tp.columns.ifname'),
        sortField: 'ifname',
        cell: (s) => (
          <span className="font-sans text-[14px] font-medium tracking-[-0.04em] text-[#303237] dark:text-[#F3F5F8]">
            {s.ifname}
          </span>
        ),
      },
      {
        id: 'username',
        header: t('l2tp.columns.username'),
        sortField: 'username',
        cell: (s) => (
          <span className="font-sans text-[14px] font-medium tracking-[-0.04em] text-[#303237] dark:text-[#F3F5F8]">
            {s.username}
          </span>
        ),
      },
      {
        id: 'ip',
        header: t('l2tp.columns.ip'),
        sortField: 'ip',
        cell: (s) => <span className="tabular-nums">{s.ip}</span>,
      },
      {
        id: 'rateLimit',
        header: t('l2tp.columns.rateLimit'),
        sortField: 'rateLimit',
        cell: (s) => <span className="tabular-nums">{s.rateLimit}</span>,
      },
      {
        id: 'type',
        header: t('l2tp.columns.type'),
        sortField: 'type',
        cell: (s) => <span className="uppercase">{s.type}</span>,
      },
      {
        id: 'comp',
        header: t('l2tp.columns.comp'),
        sortField: 'comp',
        cell: (s) => <span>{s.comp}</span>,
      },
      {
        id: 'state',
        header: t('l2tp.columns.state'),
        sortField: 'state',
        cell: (s) => <L2tpSessionBadge state={s.state} />,
      },
      {
        id: 'rxBytes',
        header: t('l2tp.columns.rxBytes'),
        sortField: 'rxBytes',
        cell: (s) => <span className="tabular-nums">{s.rxBytesLabel}</span>,
      },
      {
        id: 'txBytes',
        header: t('l2tp.columns.txBytes'),
        sortField: 'txBytes',
        cell: (s) => <span className="tabular-nums">{s.txBytesLabel}</span>,
      },
      {
        id: 'uptime',
        header: t('l2tp.columns.uptime'),
        sortField: 'uptime',
        cell: (s) => <span className="tabular-nums">{s.uptimeLabel}</span>,
      },
    ],
    [t],
  );

  const sessionColumns = useMemo(
    () =>
      allSessionColumns.filter((col) =>
        visibleColumns.includes(col.id as L2tpColumnId),
      ),
    [allSessionColumns, visibleColumns],
  );

  const poolColumns = useMemo<
    Array<ResponsiveColumn<L2tpIpPoolItem, L2tpPoolSortField>>
  >(
    () => [
      {
        id: 'name',
        header: t('l2tp.poolColumns.name'),
        sortField: 'name',
        cell: (p) => (
          <div className="flex items-center gap-2">
            <span className="font-sans text-[14px] font-medium tracking-[-0.04em] text-[#303237] dark:text-[#F3F5F8]">
              {p.name}
            </span>
            {p.isDefault && (
              <span className="inline-flex items-center rounded-[4px] bg-[#FF9101]/12 px-1.5 py-0.5 font-sans text-[11px] font-semibold leading-[14px] text-[#CC7400] dark:bg-[#FF9101]/20 dark:text-[#FFB14D]">
                {t('l2tp.poolColumns.defaultBadge')}
              </span>
            )}
          </div>
        ),
      },
      {
        id: 'protocol',
        header: t('l2tp.poolColumns.protocol'),
        sortField: 'protocol',
        cell: (p) => <span className="uppercase">{p.protocol}</span>,
      },
      {
        id: 'ranges',
        header: t('l2tp.poolColumns.ranges'),
        cell: (p) => (
          <span className="tabular-nums text-[#303237] dark:text-[#F3F5F8]">
            {p.ranges.length > 0 ? p.ranges.join(', ') : '—'}
          </span>
        ),
      },
      {
        id: 'nextPool',
        header: t('l2tp.poolColumns.nextPool'),
        cell: (p) => (
          <span
            className={
              p.nextPool
                ? 'text-[#303237] dark:text-[#F3F5F8]'
                : 'text-[#A3AEB3] dark:text-[#676D7C]'
            }
          >
            {p.nextPool || '—'}
          </span>
        ),
      },
      {
        id: 'capacity',
        header: t('l2tp.poolColumns.capacity'),
        sortField: 'capacity',
        cell: (p) => (
          <span className="tabular-nums text-[#676D7C] dark:text-[#A3AEB3]">
            {t('l2tp.poolColumns.capacityUnit', { count: p.capacity })}
          </span>
        ),
      },
    ],
    [t],
  );

  const userColumns = useMemo<
    Array<ResponsiveColumn<L2tpLocalUserItem, L2tpUserSortField>>
  >(
    () => [
      {
        id: 'username',
        header: t('l2tp.userColumns.username'),
        sortField: 'username',
        cell: (u) => (
          <span className="font-sans text-[14px] font-medium tracking-[-0.04em] text-[#303237] dark:text-[#F3F5F8]">
            {u.username}
          </span>
        ),
      },
      {
        id: 'protocol',
        header: t('l2tp.userColumns.protocol'),
        sortField: 'protocol',
        cell: (u) => <span className="uppercase">{u.protocol}</span>,
      },
      {
        id: 'staticIp',
        header: t('l2tp.userColumns.staticIp'),
        sortField: 'staticIp',
        cell: (u) => (
          <span
            className={`tabular-nums ${
              u.staticIp
                ? 'text-[#303237] dark:text-[#F3F5F8]'
                : 'text-[#A3AEB3] dark:text-[#676D7C]'
            }`}
          >
            {u.staticIp || '—'}
          </span>
        ),
      },
      {
        id: 'rateLimit',
        header: t('l2tp.userColumns.rateLimit'),
        sortField: 'rateLimit',
        cell: (u) => (
          <span
            className={`tabular-nums ${
              u.rateLimitDownload || u.rateLimitUpload
                ? 'text-[#303237] dark:text-[#F3F5F8]'
                : 'text-[#A3AEB3] dark:text-[#676D7C]'
            }`}
          >
            {formatUserRateLimit(u)}
          </span>
        ),
      },
      {
        id: 'status',
        header: t('l2tp.userColumns.status'),
        sortField: 'status',
        cell: (u) => <L2tpUserStatusBadge disabled={u.disabled} />,
      },
    ],
    [t],
  );

  const settingsConfig =
    settingsModal.protocol === 'pptp' ? data?.pptpConfig : data?.l2tpConfig;
  const settingsPools = useMemo(
    () =>
      (data?.pools ?? []).filter((p) => p.protocol === settingsModal.protocol),
    [data?.pools, settingsModal.protocol],
  );

  if (loadError && !data) {
    return (
      <AlertBanner
        variant="error"
        action={
          <VyosButton size="sm" onClick={() => void query.refetch()}>
            {t('dashboard.retry')}
          </VyosButton>
        }
      >
        {t('l2tp.errorLoad')} ({loadError})
      </AlertBanner>
    );
  }

  if (!isLoading && data && !data.configured) {
    return (
      <>
        <div className="flex flex-col items-center gap-3">
          <EmptyState
            isFiltered={false}
            filteredMessage=""
            clearLabel=""
            onClear={() => {}}
            emptyTitle={t('l2tp.emptyTitle')}
            emptyDescription={t('l2tp.emptyDescription')}
            actionLabel={t('l2tp.config.configureL2tp')}
            onAction={() => setSettingsModal({ open: true, protocol: 'l2tp' })}
          />
          <VyosButton
            variant="outline"
            size="sm"
            onClick={() => setSettingsModal({ open: true, protocol: 'pptp' })}
          >
            <Plus className="size-4" />
            {t('l2tp.config.configurePptp')}
          </VyosButton>
        </div>
        <L2tpSettingsModal
          open={settingsModal.open}
          onOpenChange={(open) =>
            setSettingsModal((prev) => ({ ...prev, open }))
          }
          protocol={settingsModal.protocol}
          config={settingsConfig}
          pools={settingsPools}
        />
      </>
    );
  }

  const isSessionFiltered = Boolean(
    normalizedSearch || stateFilter !== 'all' || protoFilter !== 'all',
  );
  const isPoolFiltered = Boolean(normalizedSearch || protoFilter !== 'all');
  const isUserFiltered = Boolean(normalizedSearch || protoFilter !== 'all');
  const showProtoFilter = Boolean(
    (data?.l2tpConfigured && data?.pptpConfigured) || protoFilter !== 'all',
  );
  const defaultPoolSample = data?.pools.find((p) => p.isDefault)?.ranges[0];

  return (
    <div className="flex flex-col gap-5 pb-6">
      {actionError && (
        <AlertBanner
          variant="error"
          codeBlock={cliFallback ?? undefined}
          onDismiss={() => {
            setActionError(null);
            setCliFallback(null);
          }}
          dismissLabel={t('common.close')}
        >
          {actionError}
        </AlertBanner>
      )}

      {/* Summary bar */}
      <section
        aria-label={t('l2tp.summaryAria')}
        className="flex flex-col gap-5 md:flex-row md:items-start md:gap-8 lg:gap-12"
      >
        <div className="flex flex-col gap-1.5">
          <span className="font-sans text-[14px] font-medium leading-[16px] tracking-[-0.04em] text-[#A3AEB3] dark:text-[#676D7C]">
            {t('l2tp.summary.servers')}
          </span>
          {isLoading || !data ? (
            <Skeleton className="h-5 w-[200px] rounded-[4px]" />
          ) : (
            <div className="flex flex-col gap-0.5 font-sans text-[15px] font-semibold leading-[20px] tracking-[-0.03em] tabular-nums text-[#202027] dark:text-white">
              {data.l2tpConfigured && (
                <span>
                  L2TP{' '}
                  <span className="font-medium text-[#676D7C] dark:text-[#A3AEB3]">
                    {data.l2tpConfig.outsideAddress || '—'}
                  </span>
                  {data.l2tpConfig.gatewayAddress && (
                    <span className="ml-2 text-[12px] font-medium text-[#A3AEB3] dark:text-[#676D7C]">
                      GW {data.l2tpConfig.gatewayAddress}
                    </span>
                  )}
                </span>
              )}
              {data.pptpConfigured && (
                <span>
                  PPTP{' '}
                  <span className="font-medium text-[#676D7C] dark:text-[#A3AEB3]">
                    {data.pptpConfig.outsideAddress || '—'}
                  </span>
                  {data.pptpConfig.gatewayAddress && (
                    <span className="ml-2 text-[12px] font-medium text-[#A3AEB3] dark:text-[#676D7C]">
                      GW {data.pptpConfig.gatewayAddress}
                    </span>
                  )}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="font-sans text-[14px] font-medium leading-[16px] tracking-[-0.04em] text-[#A3AEB3] dark:text-[#676D7C]">
            {t('l2tp.summary.ipPools')}
          </span>
          {isLoading || !data ? (
            <Skeleton className="h-5 w-[160px] rounded-[4px]" />
          ) : (
            <div className="flex items-baseline gap-2">
              <span className="font-sans text-[15px] font-semibold leading-[20px] tracking-[-0.03em] tabular-nums text-[#202027] dark:text-white">
                {data.pools.length}
              </span>
              {defaultPoolSample && (
                <span className="font-sans text-[12px] font-medium tabular-nums text-[#A3AEB3] dark:text-[#676D7C]">
                  {defaultPoolSample}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)_1px_minmax(0,1fr)] items-start gap-5 md:contents">
          <div className="flex flex-col gap-1.5">
            <span className="font-sans text-[14px] font-medium leading-[16px] tracking-[-0.04em] text-[#A3AEB3] dark:text-[#676D7C]">
              {t('l2tp.summary.activeSessions')}
            </span>
            {isLoading || !data ? (
              <Skeleton className="h-5 w-[48px] rounded-[4px]" />
            ) : (
              <span className="font-sans text-[15px] font-semibold leading-[20px] tracking-[-0.03em] tabular-nums text-[#202027] dark:text-white">
                {data.activeCount}
              </span>
            )}
          </div>

          <div
            aria-hidden="true"
            className="h-10 w-px bg-[#EAEBED] md:hidden dark:bg-[#303237]"
          />

          <div className="flex flex-col gap-1.5">
            <span className="font-sans text-[14px] font-medium leading-[16px] tracking-[-0.04em] text-[#A3AEB3] dark:text-[#676D7C]">
              {t('l2tp.summary.localUsers')}
            </span>
            {isLoading || !data ? (
              <Skeleton className="h-5 w-[48px] rounded-[4px]" />
            ) : (
              <span className="font-sans text-[15px] font-semibold leading-[20px] tracking-[-0.03em] tabular-nums text-[#202027] dark:text-white">
                {data.localUsers.length}
              </span>
            )}
          </div>
        </div>

        {/* Summary actions: ghost Disconnect All + outline L2TP/PPTP Settings */}
        <div className="flex shrink-0 flex-wrap items-center gap-2 md:ml-auto">
          {data && data.activeCount > 0 && (
            <ConfirmAction
              message={t('l2tp.config.disconnectAllConfirm')}
              confirmLabel={t('l2tp.config.disconnectAll')}
              cancelLabel={t('l2tp.config.cancel')}
              confirmTone="danger"
              ariaLabel={t('l2tp.config.disconnectAll')}
              hideTooltip
              disabled={isLoading || disconnectAllMutation.isPending}
              onConfirm={() => disconnectAllMutation.mutate()}
              triggerClassName="inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-[4px] px-2.5 font-sans text-[14px] font-medium leading-[20px] tracking-[-0.02em] text-[#676D7C] transition-colors hover:bg-[#F65555]/10 hover:text-[#F65555] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] disabled:cursor-not-allowed disabled:opacity-40 dark:text-[#A3AEB3] dark:hover:bg-[#F65555]/15 dark:hover:text-[#FF7070]"
            >
              <Unplug className="size-4" />
              {t('l2tp.config.disconnectAll')}
            </ConfirmAction>
          )}

          <VyosButton
            variant="outline"
            size="sm"
            disabled={isLoading}
            onClick={() => setSettingsModal({ open: true, protocol: 'l2tp' })}
          >
            {data?.l2tpConfigured ? (
              <Settings className="size-4" />
            ) : (
              <Plus className="size-4" />
            )}
            {t(
              data?.l2tpConfigured
                ? 'l2tp.config.l2tpSettings'
                : 'l2tp.config.configureL2tp',
            )}
          </VyosButton>

          <VyosButton
            variant="outline"
            size="sm"
            disabled={isLoading}
            onClick={() => setSettingsModal({ open: true, protocol: 'pptp' })}
          >
            {data?.pptpConfigured ? (
              <Settings className="size-4" />
            ) : (
              <Plus className="size-4" />
            )}
            {t(
              data?.pptpConfigured
                ? 'l2tp.config.pptpSettings'
                : 'l2tp.config.addPptp',
            )}
          </VyosButton>
        </div>
      </section>

      {/* Underline tabs */}
      <div
        role="tablist"
        aria-label={t('l2tp.tabsAria')}
        className="flex shrink-0 items-center gap-6 border-b border-[#D5E0E7] dark:border-[#303237]"
      >
        {(['sessions', 'pools', 'users'] as const).map((tab) => {
          const active = activeTab === tab;
          return (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() =>
                updateSearch({ tab: tab === 'sessions' ? undefined : tab })
              }
              className={`-mb-px cursor-pointer border-b-2 pb-2.5 font-sans text-[15px] font-medium leading-[20px] tracking-[-0.03em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] ${
                active
                  ? 'border-[#FF9101] font-semibold text-[#202027] dark:text-white'
                  : 'border-transparent text-[#676D7C] hover:text-[#202027] dark:text-[#A3AEB3] dark:hover:text-white'
              }`}
            >
              {t(`l2tp.tabs.${tab}`)}
            </button>
          );
        })}
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-end gap-3">
          <SearchField
            id="l2tp-search"
            size="sm"
            label={t('l2tp.searchLabel')}
            clearLabel={t('common.clear')}
            disabled={isLoading}
            value={search}
            onChange={(val) => updateSearch({ q: val || undefined })}
            placeholder={t('l2tp.searchPlaceholder')}
            className="w-full md:w-[321px] md:flex-none"
          />

          {activeTab === 'sessions' && (
            <Select
              disabled={isLoading}
              value={stateFilter}
              onValueChange={(v) => {
                if (v) {
                  updateSearch({
                    state: v === 'all' ? undefined : (v as L2tpSessionState),
                  });
                }
              }}
            >
              <SelectTrigger
                aria-label={t('l2tp.stateFilter')}
                className={vyosSelectTriggerClass('w-[156px]', 'sm')}
              >
                <SelectValue>
                  <span className="truncate">
                    <span className="text-[#676D7C] dark:text-[#A3AEB3]">
                      {t('l2tp.stateFilter')}{' '}
                    </span>
                    <span className="text-[#202027] dark:text-white">
                      {t(`l2tp.states.${stateFilter}`)}
                    </span>
                  </span>
                </SelectValue>
              </SelectTrigger>
              <SelectContent className={vyosDropdownContentClass('min-w-[156px]')}>
                <SelectItem value="all">{t('l2tp.states.all')}</SelectItem>
                <SelectItem value="active">{t('l2tp.states.active')}</SelectItem>
                <SelectItem value="starting">{t('l2tp.states.starting')}</SelectItem>
                <SelectItem value="finishing">{t('l2tp.states.finishing')}</SelectItem>
              </SelectContent>
            </Select>
          )}

          {showProtoFilter && (
            <Select
              disabled={isLoading}
              value={protoFilter}
              onValueChange={(v) => {
                if (v) {
                  updateSearch({
                    proto: v === 'all' ? undefined : (v as L2tpProtocol),
                  });
                }
              }}
            >
              <SelectTrigger
                aria-label={t('l2tp.protocolFilter')}
                className={vyosSelectTriggerClass('w-[144px]', 'sm')}
              >
                <SelectValue>
                  <span className="truncate">
                    <span className="text-[#676D7C] dark:text-[#A3AEB3]">
                      {t('l2tp.protocolFilter')}{' '}
                    </span>
                    <span className="text-[#202027] dark:text-white">
                      {t(`l2tp.protocols.${protoFilter}`)}
                    </span>
                  </span>
                </SelectValue>
              </SelectTrigger>
              <SelectContent className={vyosDropdownContentClass('min-w-[144px]')}>
                <SelectItem value="all">{t('l2tp.protocols.all')}</SelectItem>
                <SelectItem value="l2tp">{t('l2tp.protocols.l2tp')}</SelectItem>
                <SelectItem value="pptp">{t('l2tp.protocols.pptp')}</SelectItem>
              </SelectContent>
            </Select>
          )}
        </div>

        {activeTab === 'sessions' ? (
          <div className="hidden md:block">
            <VyosButton
              variant="outline"
              size="sm"
              disabled={isLoading}
              onClick={() => setManageOpen(true)}
            >
              <SlidersHorizontal className="size-4" />
              {t('l2tp.manageTable')}
            </VyosButton>
          </div>
        ) : activeTab === 'pools' ? (
          <div className="hidden md:block">
            <VyosButton
              variant="primary"
              size="sm"
              disabled={isLoading}
              onClick={() => setPoolModal({ open: true, pool: null })}
            >
              <Plus className="size-4" />
              {t('l2tp.actions.addPool')}
            </VyosButton>
          </div>
        ) : (
          <div className="hidden md:block">
            <VyosButton
              variant="primary"
              size="sm"
              disabled={isLoading}
              onClick={() => setUserModal({ open: true, user: null })}
            >
              <Plus className="size-4" />
              {t('l2tp.actions.addUser')}
            </VyosButton>
          </div>
        )}
      </div>

      {/* Tab Content */}
      {activeTab === 'sessions' ? (
        !isLoading && filteredSessions.length === 0 ? (
          <EmptyState
            isFiltered={isSessionFiltered}
            filteredMessage={t('l2tp.emptySessionsFiltered')}
            clearLabel={t('l2tp.clearFilters')}
            onClear={() =>
              updateSearch({
                q: undefined,
                state: undefined,
                proto: undefined,
              })
            }
            emptyTitle={t('l2tp.emptySessionsTitle')}
            emptyDescription={t('l2tp.emptySessionsDescription')}
          />
        ) : (
          <div className="overflow-x-auto [scrollbar-width:thin]">
            <ResponsiveTable
              data={filteredSessions}
              columns={sessionColumns}
              getRowKey={(s) => s.id}
              loading={isLoading}
              sort={sort}
              onSortColumn={(field) =>
                updateSearch({ sort: formatSort(cycleSort(sort, field)) })
              }
              onSortChange={(next) => updateSearch({ sort: formatSort(next) })}
              sortingLabel={t('l2tp.sortLabel')}
              defaultSortLabel={t('common.sortDefault')}
              sortOptions={[
                { field: 'ifname', dir: 'asc', label: t('l2tp.sort.ifnameAsc') },
                { field: 'username', dir: 'asc', label: t('l2tp.sort.usernameAsc') },
                { field: 'uptime', dir: 'desc', label: t('l2tp.sort.uptimeDesc') },
                { field: 'rxBytes', dir: 'desc', label: t('l2tp.sort.rxDesc') },
                { field: 'txBytes', dir: 'desc', label: t('l2tp.sort.txDesc') },
              ]}
              minTableWidthClass="min-w-[840px]"
              actionsColumnClassName="w-[48px]"
              actions={(s) => (
                <ConfirmAction
                  message={t('l2tp.actions.disconnectConfirm', {
                    username: s.username,
                    ifname: s.ifname,
                  })}
                  confirmLabel={t('l2tp.actions.disconnect')}
                  cancelLabel={t('l2tp.config.cancel')}
                  confirmTone="danger"
                  ariaLabel={t('l2tp.actions.disconnect')}
                  tooltip={t('l2tp.actions.disconnect')}
                  disabled={mutatingSessionId === s.id}
                  onConfirm={() => disconnectMutation.mutate(s)}
                >
                  <Unplug className="size-3.5" />
                </ConfirmAction>
              )}
              renderMobileCard={(s) => {
                const expanded = expandedSet.has(s.id);
                return (
                  <div className="rounded-[6px] bg-[#F3F5F8] px-4 py-3.5 dark:bg-[#303237]">
                    <button
                      type="button"
                      onClick={() => toggleExpand(s.id)}
                      aria-expanded={expanded}
                      className="flex w-full cursor-pointer items-start justify-between gap-3 text-left"
                    >
                      <div className="flex min-w-0 flex-1 flex-col gap-2 font-sans text-[14px]">
                        <div className="grid grid-cols-[78px_1fr] gap-2">
                          <span className="text-[#A3AEB3] dark:text-[#676D7C]">
                            {t('l2tp.columns.ifname')}:
                          </span>
                          <span className="font-semibold text-[#202027] dark:text-white">
                            {s.ifname}
                          </span>
                        </div>
                        <div className="grid grid-cols-[78px_1fr] gap-2">
                          <span className="text-[#A3AEB3] dark:text-[#676D7C]">
                            {t('l2tp.columns.username')}:
                          </span>
                          <span className="font-medium text-[#202027] dark:text-white">
                            {s.username}
                          </span>
                        </div>
                        <div className="grid grid-cols-[78px_1fr] items-center gap-2">
                          <span className="text-[#A3AEB3] dark:text-[#676D7C]">
                            {t('l2tp.columns.state')}:
                          </span>
                          <L2tpSessionBadge state={s.state} />
                        </div>
                        {expanded && (
                          <>
                            <div className="grid grid-cols-[78px_1fr] gap-2">
                              <span className="text-[#A3AEB3] dark:text-[#676D7C]">
                                {t('l2tp.columns.type')}:
                              </span>
                              <span className="uppercase text-[#202027] dark:text-white">
                                {s.type}
                              </span>
                            </div>
                            <div className="grid grid-cols-[78px_1fr] gap-2">
                              <span className="text-[#A3AEB3] dark:text-[#676D7C]">
                                {t('l2tp.columns.ip')}:
                              </span>
                              <span className="tabular-nums text-[#202027] dark:text-white">
                                {s.ip}
                              </span>
                            </div>
                            <div className="grid grid-cols-[78px_1fr] gap-2">
                              <span className="text-[#A3AEB3] dark:text-[#676D7C]">
                                {t('l2tp.columns.rateLimit')}:
                              </span>
                              <span className="tabular-nums text-[#202027] dark:text-white">
                                {s.rateLimit}
                              </span>
                            </div>
                            <div className="grid grid-cols-[78px_1fr] gap-2">
                              <span className="text-[#A3AEB3] dark:text-[#676D7C]">
                                {t('l2tp.columns.rxBytes')}:
                              </span>
                              <span className="tabular-nums text-[#202027] dark:text-white">
                                {s.rxBytesLabel}
                              </span>
                            </div>
                            <div className="grid grid-cols-[78px_1fr] gap-2">
                              <span className="text-[#A3AEB3] dark:text-[#676D7C]">
                                {t('l2tp.columns.txBytes')}:
                              </span>
                              <span className="tabular-nums text-[#202027] dark:text-white">
                                {s.txBytesLabel}
                              </span>
                            </div>
                            <div className="grid grid-cols-[78px_1fr] gap-2">
                              <span className="text-[#A3AEB3] dark:text-[#676D7C]">
                                {t('l2tp.columns.uptime')}:
                              </span>
                              <span className="tabular-nums text-[#202027] dark:text-white">
                                {s.uptimeLabel}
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

                    {expanded && (
                      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#D5E0E7] pt-3 dark:border-[#454852]">
                        <ConfirmAction
                          message={t('l2tp.actions.disconnectConfirm', {
                            username: s.username,
                            ifname: s.ifname,
                          })}
                          confirmLabel={t('l2tp.actions.disconnect')}
                          cancelLabel={t('l2tp.config.cancel')}
                          confirmTone="danger"
                          ariaLabel={t('l2tp.actions.disconnect')}
                          hideTooltip
                          disabled={mutatingSessionId === s.id}
                          onConfirm={() => disconnectMutation.mutate(s)}
                          triggerClassName="inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-[4px] px-2.5 font-sans text-[14px] font-medium leading-[20px] tracking-[-0.02em] text-[#676D7C] transition-colors hover:bg-[#F65555]/10 hover:text-[#F65555] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] disabled:cursor-not-allowed disabled:opacity-40 dark:text-[#A3AEB3] dark:hover:bg-[#F65555]/15 dark:hover:text-[#FF7070]"
                        >
                          <Unplug className="size-3.5" />
                          {t('l2tp.actions.disconnect')}
                        </ConfirmAction>
                      </div>
                    )}
                  </div>
                );
              }}
            />
          </div>
        )
      ) : activeTab === 'pools' ? (
        !isLoading && filteredPools.length === 0 ? (
          <EmptyState
            isFiltered={isPoolFiltered}
            filteredMessage={t('l2tp.emptyPoolsFiltered')}
            clearLabel={t('l2tp.clearFilters')}
            onClear={() => updateSearch({ q: undefined, proto: undefined })}
            emptyTitle={t('l2tp.emptyPoolsTitle')}
            emptyDescription={t('l2tp.emptyPoolsDescription')}
            actionLabel={t('l2tp.actions.addPool')}
            onAction={() => setPoolModal({ open: true, pool: null })}
          />
        ) : (
          <ResponsiveTable
            data={filteredPools}
            columns={poolColumns}
            getRowKey={(p) => `${p.protocol}:${p.name}`}
            loading={isLoading}
            sort={poolSort}
            onSortColumn={(field) =>
              updateSearch({ psort: formatSort(cycleSort(poolSort, field)) })
            }
            onSortChange={(next) => updateSearch({ psort: formatSort(next) })}
            sortingLabel={t('l2tp.sortLabel')}
            defaultSortLabel={t('common.sortDefault')}
            sortOptions={[
              { field: 'name', dir: 'asc', label: t('l2tp.sort.poolNameAsc') },
              {
                field: 'capacity',
                dir: 'desc',
                label: t('l2tp.sort.capacityDesc'),
              },
            ]}
            minTableWidthClass="min-w-[640px]"
            actionsColumnClassName="w-[104px]"
            actions={(p) => {
              const key = `${p.protocol}:${p.name}`;
              const busy = mutatingPoolKey === key;
              const protoCfg =
                p.protocol === 'pptp' ? data?.pptpConfig : data?.l2tpConfig;
              const isLastLocalPool =
                protoCfg?.authMode === 'local' &&
                poolCountByProto[p.protocol] <= 1;
              return (
                <>
                  {!p.isDefault && (
                    <ConfirmAction
                      message={t('l2tp.actions.setDefaultPoolConfirm', {
                        name: p.name,
                        protocol: p.protocol.toUpperCase(),
                      })}
                      confirmLabel={t('l2tp.actions.setDefaultPool')}
                      cancelLabel={t('l2tp.config.cancel')}
                      confirmTone="primary"
                      ariaLabel={t('l2tp.actions.setDefaultPool')}
                      tooltip={t('l2tp.actions.setDefaultPool')}
                      disabled={busy}
                      onConfirm={() => setDefaultPoolMutation.mutate(p)}
                    >
                      <Star className="size-3.5" />
                    </ConfirmAction>
                  )}

                  <ActionTooltip content={t('l2tp.actions.edit')} side="top">
                    <button
                      type="button"
                      disabled={busy}
                      aria-label={t('l2tp.actions.edit')}
                      onClick={() => setPoolModal({ open: true, pool: p })}
                      className="flex size-6 cursor-pointer items-center justify-center rounded-[4px] text-[#A3AEB3] transition-colors hover:bg-[#F3F5F8] hover:text-[#FF9101] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] disabled:cursor-not-allowed disabled:opacity-50 dark:text-[#676D7C] dark:hover:bg-[#303237] dark:hover:text-[#FF9101]"
                    >
                      <Pencil className="size-3.5" />
                    </button>
                  </ActionTooltip>

                  <ConfirmAction
                    message={t('l2tp.actions.deletePoolConfirm', {
                      name: p.name,
                      protocol: p.protocol.toUpperCase(),
                    })}
                    confirmLabel={t('l2tp.actions.delete')}
                    cancelLabel={t('l2tp.config.cancel')}
                    confirmTone="danger"
                    ariaLabel={t('l2tp.actions.delete')}
                    tooltip={
                      isLastLocalPool
                        ? t('l2tp.actions.cannotDeleteLastPool')
                        : t('l2tp.actions.delete')
                    }
                    disabled={busy || isLastLocalPool}
                    onConfirm={() => deletePoolMutation.mutate(p)}
                  >
                    <Trash2 className="size-3.5" />
                  </ConfirmAction>
                </>
              );
            }}
            renderMobileCard={(p) => {
              const key = `${p.protocol}:${p.name}`;
              const busy = mutatingPoolKey === key;
              const protoCfg =
                p.protocol === 'pptp' ? data?.pptpConfig : data?.l2tpConfig;
              const isLastLocalPool =
                protoCfg?.authMode === 'local' &&
                poolCountByProto[p.protocol] <= 1;
              return (
                <div className="flex flex-col gap-2.5 rounded-[6px] bg-[#F3F5F8] px-4 py-3.5 font-sans text-[14px] dark:bg-[#303237]">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[#202027] dark:text-white">
                        {p.name}
                      </span>
                      {p.isDefault && (
                        <span className="inline-flex items-center rounded-[4px] bg-[#FF9101]/12 px-1.5 py-0.5 font-sans text-[11px] font-semibold leading-[14px] text-[#CC7400] dark:bg-[#FF9101]/20 dark:text-[#FFB14D]">
                          {t('l2tp.poolColumns.defaultBadge')}
                        </span>
                      )}
                    </div>
                    <span className="text-[12px] font-semibold uppercase text-[#676D7C] dark:text-[#A3AEB3]">
                      {p.protocol}
                    </span>
                  </div>
                  <div className="grid grid-cols-[88px_1fr] gap-2">
                    <span className="text-[#A3AEB3] dark:text-[#676D7C]">
                      {t('l2tp.poolColumns.ranges')}:
                    </span>
                    <span className="tabular-nums text-[#202027] dark:text-white">
                      {p.ranges.join(', ') || '—'}
                    </span>
                  </div>
                  <div className="grid grid-cols-[88px_1fr] gap-2">
                    <span className="text-[#A3AEB3] dark:text-[#676D7C]">
                      {t('l2tp.poolColumns.nextPool')}:
                    </span>
                    <span className="text-[#202027] dark:text-white">
                      {p.nextPool || '—'}
                    </span>
                  </div>
                  <div className="grid grid-cols-[88px_1fr] gap-2">
                    <span className="text-[#A3AEB3] dark:text-[#676D7C]">
                      {t('l2tp.poolColumns.capacity')}:
                    </span>
                    <span className="tabular-nums text-[#202027] dark:text-white">
                      {t('l2tp.poolColumns.capacityUnit', {
                        count: p.capacity,
                      })}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 border-t border-[#D5E0E7] pt-2.5 dark:border-[#454852]">
                    <VyosButton
                      variant="outline"
                      size="sm"
                      disabled={busy}
                      onClick={() => setPoolModal({ open: true, pool: p })}
                    >
                      <Pencil className="size-3.5" />
                      {t('l2tp.actions.edit')}
                    </VyosButton>
                    {!p.isDefault && (
                      <ConfirmAction
                        message={t('l2tp.actions.setDefaultPoolConfirm', {
                          name: p.name,
                          protocol: p.protocol.toUpperCase(),
                        })}
                        confirmLabel={t('l2tp.actions.setDefaultPool')}
                        cancelLabel={t('l2tp.config.cancel')}
                        confirmTone="primary"
                        ariaLabel={t('l2tp.actions.setDefaultPool')}
                        hideTooltip
                        disabled={busy}
                        onConfirm={() => setDefaultPoolMutation.mutate(p)}
                        triggerClassName="inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-[4px] px-2.5 font-sans text-[14px] font-medium leading-[20px] tracking-[-0.02em] text-[#676D7C] transition-colors hover:bg-[#EAEBED] hover:text-[#202027] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] disabled:cursor-not-allowed disabled:opacity-40 dark:text-[#A3AEB3] dark:hover:bg-[#454852] dark:hover:text-white"
                      >
                        <Star className="size-3.5" />
                        {t('l2tp.actions.setDefaultPool')}
                      </ConfirmAction>
                    )}
                    <ConfirmAction
                      message={t('l2tp.actions.deletePoolConfirm', {
                        name: p.name,
                        protocol: p.protocol.toUpperCase(),
                      })}
                      confirmLabel={t('l2tp.actions.delete')}
                      cancelLabel={t('l2tp.config.cancel')}
                      confirmTone="danger"
                      ariaLabel={t('l2tp.actions.delete')}
                      tooltip={
                        isLastLocalPool
                          ? t('l2tp.actions.cannotDeleteLastPool')
                          : undefined
                      }
                      hideTooltip={!isLastLocalPool}
                      disabled={busy || isLastLocalPool}
                      onConfirm={() => deletePoolMutation.mutate(p)}
                      triggerClassName="inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-[4px] px-2.5 font-sans text-[14px] font-medium leading-[20px] tracking-[-0.02em] text-[#676D7C] transition-colors hover:bg-[#F65555]/10 hover:text-[#F65555] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] disabled:cursor-not-allowed disabled:opacity-40 dark:text-[#A3AEB3] dark:hover:bg-[#F65555]/15 dark:hover:text-[#FF7070]"
                    >
                      <Trash2 className="size-3.5" />
                      {t('l2tp.actions.delete')}
                    </ConfirmAction>
                  </div>
                </div>
              );
            }}
          />
        )
      ) : !isLoading && filteredUsers.length === 0 ? (
        <EmptyState
          isFiltered={isUserFiltered}
          filteredMessage={t('l2tp.emptyUsersFiltered')}
          clearLabel={t('l2tp.clearFilters')}
          onClear={() => updateSearch({ q: undefined, proto: undefined })}
          emptyTitle={t('l2tp.emptyUsersTitle')}
          emptyDescription={t('l2tp.emptyUsersDescription')}
          actionLabel={t('l2tp.actions.addUser')}
          onAction={() => setUserModal({ open: true, user: null })}
        />
      ) : (
        <ResponsiveTable
          data={filteredUsers}
          columns={userColumns}
          getRowKey={(u) => `${u.protocol}:${u.username}`}
          loading={isLoading}
          sort={userSort}
          onSortColumn={(field) =>
            updateSearch({ usort: formatSort(cycleSort(userSort, field)) })
          }
          onSortChange={(next) => updateSearch({ usort: formatSort(next) })}
          sortingLabel={t('l2tp.sortLabel')}
          defaultSortLabel={t('common.sortDefault')}
          sortOptions={[
            { field: 'username', dir: 'asc', label: t('l2tp.sort.usernameAsc') },
          ]}
          minTableWidthClass="min-w-[600px]"
          actionsColumnClassName="w-[104px]"
          actions={(u) => {
            const key = `${u.protocol}:${u.username}`;
            const busy = mutatingUserKey === key;
            const protoCfg =
              u.protocol === 'pptp' ? data?.pptpConfig : data?.l2tpConfig;
            const isLastLocalUser =
              protoCfg?.authMode === 'local' &&
              userCountByProto[u.protocol] <= 1;
            return (
              <>
                <ActionTooltip content={t('l2tp.actions.edit')} side="top">
                  <button
                    type="button"
                    disabled={busy}
                    aria-label={t('l2tp.actions.edit')}
                    onClick={() => setUserModal({ open: true, user: u })}
                    className="flex size-6 cursor-pointer items-center justify-center rounded-[4px] text-[#A3AEB3] transition-colors hover:bg-[#F3F5F8] hover:text-[#FF9101] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] disabled:cursor-not-allowed disabled:opacity-50 dark:text-[#676D7C] dark:hover:bg-[#303237] dark:hover:text-[#FF9101]"
                  >
                    <Pencil className="size-3.5" />
                  </button>
                </ActionTooltip>

                <ConfirmAction
                  message={t(
                    u.disabled
                      ? 'l2tp.actions.enableConfirm'
                      : 'l2tp.actions.disableConfirm',
                    { username: u.username },
                  )}
                  confirmLabel={t(
                    u.disabled ? 'l2tp.actions.enable' : 'l2tp.actions.disable',
                  )}
                  cancelLabel={t('l2tp.config.cancel')}
                  confirmTone={u.disabled ? 'success' : 'danger'}
                  ariaLabel={t(
                    u.disabled ? 'l2tp.actions.enable' : 'l2tp.actions.disable',
                  )}
                  tooltip={t(
                    u.disabled ? 'l2tp.actions.enable' : 'l2tp.actions.disable',
                  )}
                  disabled={busy}
                  onConfirm={() => toggleUserMutation.mutate(u)}
                >
                  {u.disabled ? (
                    <Power className="size-3.5" />
                  ) : (
                    <PowerOff className="size-3.5" />
                  )}
                </ConfirmAction>

                <ConfirmAction
                  message={t('l2tp.actions.deleteConfirm', {
                    username: u.username,
                  })}
                  confirmLabel={t('l2tp.actions.delete')}
                  cancelLabel={t('l2tp.config.cancel')}
                  confirmTone="danger"
                  ariaLabel={t('l2tp.actions.delete')}
                  tooltip={
                    isLastLocalUser
                      ? t('l2tp.actions.cannotDeleteLastUser')
                      : t('l2tp.actions.delete')
                  }
                  disabled={busy || isLastLocalUser}
                  onConfirm={() => deleteUserMutation.mutate(u)}
                >
                  <Trash2 className="size-3.5" />
                </ConfirmAction>
              </>
            );
          }}
          renderMobileCard={(u) => {
            const key = `${u.protocol}:${u.username}`;
            const busy = mutatingUserKey === key;
            const protoCfg =
              u.protocol === 'pptp' ? data?.pptpConfig : data?.l2tpConfig;
            const isLastLocalUser =
              protoCfg?.authMode === 'local' &&
              userCountByProto[u.protocol] <= 1;
            return (
              <div className="flex flex-col gap-2.5 rounded-[6px] bg-[#F3F5F8] px-4 py-3.5 font-sans text-[14px] dark:bg-[#303237]">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-[#202027] dark:text-white">
                      {u.username}
                    </span>
                    <span className="text-[12px] font-semibold uppercase text-[#676D7C] dark:text-[#A3AEB3]">
                      {u.protocol}
                    </span>
                  </div>
                  <L2tpUserStatusBadge disabled={u.disabled} />
                </div>
                <div className="grid grid-cols-[88px_1fr] gap-2">
                  <span className="text-[#A3AEB3] dark:text-[#676D7C]">
                    {t('l2tp.userColumns.staticIp')}:
                  </span>
                  <span className="tabular-nums text-[#202027] dark:text-white">
                    {u.staticIp || '—'}
                  </span>
                </div>
                <div className="grid grid-cols-[88px_1fr] gap-2">
                  <span className="text-[#A3AEB3] dark:text-[#676D7C]">
                    {t('l2tp.userColumns.rateLimit')}:
                  </span>
                  <span className="tabular-nums text-[#202027] dark:text-white">
                    {formatUserRateLimit(u)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 border-t border-[#D5E0E7] pt-2.5 dark:border-[#454852]">
                  <VyosButton
                    variant="outline"
                    size="sm"
                    disabled={busy}
                    onClick={() => setUserModal({ open: true, user: u })}
                  >
                    <Pencil className="size-3.5" />
                    {t('l2tp.actions.edit')}
                  </VyosButton>
                  <ConfirmAction
                    message={t(
                      u.disabled
                        ? 'l2tp.actions.enableConfirm'
                        : 'l2tp.actions.disableConfirm',
                      { username: u.username },
                    )}
                    confirmLabel={t(
                      u.disabled ? 'l2tp.actions.enable' : 'l2tp.actions.disable',
                    )}
                    cancelLabel={t('l2tp.config.cancel')}
                    confirmTone={u.disabled ? 'success' : 'danger'}
                    ariaLabel={t(
                      u.disabled ? 'l2tp.actions.enable' : 'l2tp.actions.disable',
                    )}
                    hideTooltip
                    disabled={busy}
                    onConfirm={() => toggleUserMutation.mutate(u)}
                    triggerClassName={
                      u.disabled
                        ? 'inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-[4px] px-2.5 font-sans text-[14px] font-medium leading-[20px] tracking-[-0.02em] text-[#676D7C] transition-colors hover:bg-[#47D682]/15 hover:text-[#1F8A4C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] disabled:cursor-not-allowed disabled:opacity-40 dark:text-[#A3AEB3] dark:hover:bg-[#47D682]/20 dark:hover:text-[#47D682]'
                        : 'inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-[4px] px-2.5 font-sans text-[14px] font-medium leading-[20px] tracking-[-0.02em] text-[#676D7C] transition-colors hover:bg-[#F65555]/10 hover:text-[#F65555] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] disabled:cursor-not-allowed disabled:opacity-40 dark:text-[#A3AEB3] dark:hover:bg-[#F65555]/15 dark:hover:text-[#FF7070]'
                    }
                  >
                    {u.disabled ? (
                      <Power className="size-3.5" />
                    ) : (
                      <PowerOff className="size-3.5" />
                    )}
                    {t(u.disabled ? 'l2tp.actions.enable' : 'l2tp.actions.disable')}
                  </ConfirmAction>
                  <ConfirmAction
                    message={t('l2tp.actions.deleteConfirm', {
                      username: u.username,
                    })}
                    confirmLabel={t('l2tp.actions.delete')}
                    cancelLabel={t('l2tp.config.cancel')}
                    confirmTone="danger"
                    ariaLabel={t('l2tp.actions.delete')}
                    tooltip={
                      isLastLocalUser
                        ? t('l2tp.actions.cannotDeleteLastUser')
                        : undefined
                    }
                    hideTooltip={!isLastLocalUser}
                    disabled={busy || isLastLocalUser}
                    onConfirm={() => deleteUserMutation.mutate(u)}
                    triggerClassName="inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-[4px] px-2.5 font-sans text-[14px] font-medium leading-[20px] tracking-[-0.02em] text-[#676D7C] transition-colors hover:bg-[#F65555]/10 hover:text-[#F65555] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] disabled:cursor-not-allowed disabled:opacity-40 dark:text-[#A3AEB3] dark:hover:bg-[#F65555]/15 dark:hover:text-[#FF7070]"
                  >
                    <Trash2 className="size-3.5" />
                    {t('l2tp.actions.delete')}
                  </ConfirmAction>
                </div>
              </div>
            );
          }}
        />
      )}

      {activeTab === 'pools' && data?.configured && (
        <FloatingAddButton
          label={t('l2tp.actions.addPool')}
          onClick={() => setPoolModal({ open: true, pool: null })}
        />
      )}

      {activeTab === 'users' && data?.configured && (
        <FloatingAddButton
          label={t('l2tp.actions.addUser')}
          onClick={() => setUserModal({ open: true, user: null })}
        />
      )}

      {/* Manage Table Drawer */}
      <ResponsiveDrawer
        open={manageOpen}
        onClose={() => setManageOpen(false)}
        title={t('l2tp.tableManage')}
        titleIcon={
          <Settings className="size-5 text-[#676D7C] dark:text-[#A3AEB3]" />
        }
        closePanelLabel={t('common.closePanel')}
        closeLabel={t('common.close')}
      >
        <div className="flex flex-col gap-2 px-6 py-5">
          {L2TP_SESSION_COLUMNS.map((id) => {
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
                  ariaLabel={t(`l2tp.columns.${id}`)}
                />
                <span>{t(`l2tp.columns.${id}`)}</span>
              </label>
            );
          })}
        </div>
      </ResponsiveDrawer>

      <L2tpSettingsModal
        open={settingsModal.open}
        onOpenChange={(open) =>
          setSettingsModal((prev) => ({ ...prev, open }))
        }
        protocol={settingsModal.protocol}
        config={settingsConfig}
        pools={settingsPools}
      />

      <L2tpPoolModal
        open={poolModal.open}
        onOpenChange={(open) => setPoolModal((prev) => ({ ...prev, open }))}
        pool={poolModal.pool}
        defaultProtocol={defaultModalProtocol}
        l2tpConfigured={Boolean(data?.l2tpConfigured)}
        pptpConfigured={Boolean(data?.pptpConfigured)}
        allPools={data?.pools ?? []}
      />

      <L2tpUserModal
        open={userModal.open}
        onOpenChange={(open) => setUserModal((prev) => ({ ...prev, open }))}
        user={userModal.user}
        defaultProtocol={defaultModalProtocol}
        l2tpConfigured={Boolean(data?.l2tpConfigured)}
        pptpConfigured={Boolean(data?.pptpConfigured)}
        existingUsers={data?.localUsers ?? []}
      />
    </div>
  );
}
