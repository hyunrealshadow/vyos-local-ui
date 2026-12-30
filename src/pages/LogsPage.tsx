import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { AuthExpiredError } from '@/api/errors';
import { systemLogsQueryOptions } from '@/api/modules/logs';
import type { LogEntry } from '@/api/types';
import {
  LogDateRangePicker,
  formatLogDateRange,
  type LogDateRange,
} from '@/components/logs/LogDateRangePicker';
import { LogDetailDrawer } from '@/components/logs/LogDetailDrawer';
import { LogsTable } from '@/components/logs/LogsTable';
import {
  AlertBanner,
  EmptyState,
  SearchField,
  VyosButton,
  VyosPaginator,
} from '@/components/vyos';
import { useAuth } from '@/context/AuthContext';
import {
  cleanSearch,
  dateParamToDate,
  dateToDateParam,
  type LogsSearch,
} from '@/lib/urlSearch';

export function LogsPage() {
  const { t, i18n } = useTranslation();
  const { logout } = useAuth();
  const navigate = useNavigate({ from: '/logs' });
  const routeSearch = useSearch({ from: '/_authenticated/logs' });

  const logsQuery = useQuery(systemLogsQueryOptions(500));

  const updateSearch = useCallback(
    (patch: Partial<LogsSearch>) => {
      void navigate({
        search: (prev) => cleanSearch({ ...prev, ...patch }),
        replace: true,
        resetScroll: false,
      });
    },
    [navigate],
  );

  const search = routeSearch.q ?? '';
  const dateRange = useMemo<LogDateRange | undefined>(() => {
    if (!routeSearch.from) return undefined;
    return {
      from: dateParamToDate(routeSearch.from),
      to: dateParamToDate(routeSearch.to),
    };
  }, [routeSearch.from, routeSearch.to]);
  const pageSize = routeSearch.pageSize ?? 10;
  const currentPage = routeSearch.page ?? 1;
  const [selectedEntry, setSelectedEntry] = useState<LogEntry | null>(null);

  useEffect(() => {
    if (logsQuery.error instanceof AuthExpiredError) {
      logout();
      void navigate({ to: '/login', replace: true });
    }
  }, [logsQuery.error, logout, navigate]);

  const allLogs = logsQuery.data ?? [];
  const isInitialLoading = logsQuery.isPending && !logsQuery.data;

  const filteredLogs = useMemo(() => {
    const query = search.trim().toLowerCase();
    const startMs = dateRange?.from
      ? new Date(
          dateRange.from.getFullYear(),
          dateRange.from.getMonth(),
          dateRange.from.getDate(),
          0,
          0,
          0,
          0,
        ).getTime()
      : null;
    const endDate = dateRange?.to ?? dateRange?.from;
    const endMs = endDate
      ? new Date(
          endDate.getFullYear(),
          endDate.getMonth(),
          endDate.getDate(),
          23,
          59,
          59,
          999,
        ).getTime()
      : null;

    return allLogs.filter((entry) => {
      if (startMs !== null && endMs !== null && entry.timestampMs > 0) {
        if (entry.timestampMs < startMs || entry.timestampMs > endMs) {
          return false;
        }
      }
      if (!query) return true;
      return (
        entry.component.toLowerCase().includes(query) ||
        entry.message.toLowerCase().includes(query) ||
        (entry.systemdUnit?.toLowerCase().includes(query) ?? false) ||
        (entry.hostname?.toLowerCase().includes(query) ?? false)
      );
    });
  }, [allLogs, search, dateRange]);

  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const pageItems = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredLogs.slice(start, start + pageSize);
  }, [filteredLogs, safePage, pageSize]);

  const hasFilters = Boolean(search.trim() || dateRange?.from);

  const handleClearFilters = () => {
    updateSearch({
      q: undefined,
      from: undefined,
      to: undefined,
      page: undefined,
    });
  };

  const loadError =
    logsQuery.error && !(logsQuery.error instanceof AuthExpiredError)
      ? logsQuery.error instanceof Error
        ? logsQuery.error.message
        : 'Unknown error'
      : null;

  if (loadError && !logsQuery.data) {
    return (
      <AlertBanner
        variant="error"
        action={
          <VyosButton size="sm" onClick={() => void logsQuery.refetch()}>
            {t('dashboard.retry')}
          </VyosButton>
        }
      >
        {t('logs.errorLoad')} ({loadError})
      </AlertBanner>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Toolbar */}
      <div className="flex flex-col gap-2.5">
        <div className="flex items-end justify-between gap-3">
          <SearchField
            id="logs-search"
            size="md"
            label={t('logs.searchLabel')}
            value={search}
            disabled={isInitialLoading}
            onChange={(val) => {
              updateSearch({ q: val || undefined, page: undefined });
            }}
            placeholder={t('logs.searchPlaceholder')}
            clearLabel={t('common.close')}
            className="min-w-0 flex-1 md:max-w-[321px] md:flex-none md:w-[321px]"
          />

          <LogDateRangePicker
            value={dateRange}
            disabled={isInitialLoading}
            onChange={(next) => {
              updateSearch({
                from: dateToDateParam(next?.from),
                to: dateToDateParam(next?.to),
                page: undefined,
              });
            }}
          />
        </div>

        {dateRange?.from && (
          <p className="font-sans text-[13px] font-medium tracking-[-0.02em] text-[#A3AEB3] md:hidden dark:text-[#676D7C]">
            {t('logs.resultFor')}{' '}
            <span className="text-[#303237] dark:text-[#D5E0E7]">
              {formatLogDateRange(dateRange, i18n.language)}
            </span>
          </p>
        )}
      </div>

      {/* Table or Empty State */}
      {isInitialLoading || pageItems.length > 0 ? (
        <div className="flex flex-col">
          <LogsTable
            items={pageItems}
            loading={isInitialLoading}
            onSelect={setSelectedEntry}
          />
          {!isInitialLoading && (
            <VyosPaginator
              totalItems={filteredLogs.length}
              pageSize={pageSize}
              currentPage={safePage}
              onPageSizeChange={(nextSize) => {
                updateSearch({
                  pageSize: nextSize === 10 ? undefined : nextSize,
                  page: undefined,
                });
              }}
              onPageChange={(page) =>
                updateSearch({ page: page <= 1 ? undefined : page })
              }
            />
          )}
        </div>
      ) : (
        <EmptyState
          isFiltered={hasFilters}
          filteredMessage={t('logs.emptyFiltered')}
          clearLabel={t('logs.clearFilters')}
          onClear={handleClearFilters}
          emptyTitle={t('logs.emptyTitle')}
          emptyDescription={t('logs.emptyDescription')}
        />
      )}

      <LogDetailDrawer
        entry={selectedEntry}
        onClose={() => setSelectedEntry(null)}
      />
    </div>
  );
}
