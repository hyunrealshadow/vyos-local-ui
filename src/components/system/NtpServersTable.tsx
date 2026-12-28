import { useMemo, useState } from 'react';
import { Clock, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { NtpServerEntry } from '@/api/types';
import {
  ConfirmAction,
  ResponsiveTable,
  cycleSort,
  type ResponsiveColumn,
  type ResponsiveSortState,
} from '@/components/vyos';

interface NtpServersTableProps {
  servers: NtpServerEntry[];
  onRemove: (server: string) => void;
}

type NtpSortField = 'server' | 'refId' | 'poll';

function sortNtpServers(
  items: NtpServerEntry[],
  sort: ResponsiveSortState<NtpSortField> | null,
): NtpServerEntry[] {
  if (!sort) return items;
  const dir = sort.dir === 'asc' ? 1 : -1;
  return [...items].sort((a, b) => {
    if (sort.field === 'poll') {
      const an = Number(a.poll);
      const bn = Number(b.poll);
      if (Number.isFinite(an) && Number.isFinite(bn)) return (an - bn) * dir;
    }
    return a[sort.field].localeCompare(b[sort.field], undefined, { numeric: true }) * dir;
  });
}

export function NtpServersTable({ servers, onRemove }: NtpServersTableProps) {
  const { t } = useTranslation();
  const [sort, setSort] = useState<ResponsiveSortState<NtpSortField> | null>(null);

  const sorted = useMemo(() => sortNtpServers(servers, sort), [servers, sort]);

  const columns = useMemo<Array<ResponsiveColumn<NtpServerEntry, NtpSortField>>>(
    () => [
      {
        id: 'server',
        header: t('system.ntpTable.server'),
        sortField: 'server',
        headerClassName: 'w-[54%]',
        cellClassName: 'w-[54%]',
        cell: (entry) => (
          <div className="flex min-w-0 items-center gap-2.5">
            <Clock className="size-4 shrink-0 text-[#676D7C] dark:text-[#A3AEB3]" />
            <span className="truncate font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em] text-[#303237] dark:text-[#F3F5F8]">
              {entry.server}
            </span>
          </div>
        ),
      },
      {
        id: 'refId',
        header: t('system.ntpTable.refId'),
        sortField: 'refId',
        headerClassName: 'w-[20%]',
        cellClassName: 'w-[20%]',
        cell: (entry) => (
          <span className="font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em] text-[#303237] dark:text-[#F3F5F8]">
            {entry.refId}
          </span>
        ),
      },
      {
        id: 'poll',
        header: t('system.ntpTable.poll'),
        sortField: 'poll',
        headerClassName: 'w-[18%]',
        cellClassName: 'w-[18%]',
        cell: (entry) => (
          <span className="font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em] text-[#303237] dark:text-[#F3F5F8]">
            {entry.poll}
          </span>
        ),
      },
    ],
    [t],
  );

  if (servers.length === 0) {
    return (
      <div className="max-w-[669px] rounded-[4px] border border-dashed border-[#D5E0E7] px-4 py-5 text-center font-sans text-[14px] font-medium tracking-[-0.03em] text-[#A3AEB3] dark:border-[#454852] dark:text-[#676D7C]">
        {t('system.ntpTable.empty')}
      </div>
    );
  }

  return (
    <div className="max-w-[669px]">
      <ResponsiveTable
        data={sorted}
        columns={columns}
        getRowKey={(entry) => entry.server}
        sort={sort}
        onSortColumn={(field) => setSort((prev) => cycleSort(prev, field))}
        minTableWidthClass="min-w-[420px]"
        actionsColumnClassName="w-[44px]"
        actions={(entry) => (
          <ConfirmAction
            confirmTone="danger"
            ariaLabel={t('system.ntpTable.deleteAria', { server: entry.server })}
            tooltip={t('vrf.actions.delete')}
            message={t('system.ntpTable.confirmDelete', { server: entry.server })}
            confirmLabel={t('vrf.actions.delete')}
            cancelLabel={t('vrf.actions.cancel')}
            onConfirm={() => onRemove(entry.server)}
          >
            <Trash2 className="size-4" />
          </ConfirmAction>
        )}
      />
    </div>
  );
}
