import { useTranslation } from 'react-i18next';
import type { LogEntry } from '@/api/types';
import { ResponsiveDrawer } from '@/components/vyos';

interface LogDetailDrawerProps {
  entry: LogEntry | null;
  onClose: () => void;
}

export function LogDetailDrawer({ entry, onClose }: LogDetailDrawerProps) {
  const { t } = useTranslation();

  const rows: Array<{ label: string; value?: string }> = entry
    ? [
        { label: t('logs.fields.systemdSlice'), value: entry.systemdSlice },
        { label: t('logs.fields.monotonicTimestamp'), value: entry.monotonicTimestamp },
        { label: t('logs.fields.priority'), value: entry.priority },
        { label: t('logs.fields.cursor'), value: entry.cursor },
        { label: t('logs.fields.syslogPid'), value: entry.syslogPid },
        { label: t('logs.fields.realtimeTimestamp'), value: entry.realtimeTimestamp },
        { label: t('logs.fields.comm'), value: entry.comm },
        { label: t('logs.fields.machineId'), value: entry.machineId },
        { label: t('logs.fields.hostname'), value: entry.hostname },
        { label: t('logs.fields.systemdInvocationId'), value: entry.systemdInvocationId },
        { label: t('logs.fields.capEffective'), value: entry.capEffective },
        { label: t('logs.fields.message'), value: entry.message },
        {
          label: t('logs.fields.sourceRealtimeTimestamp'),
          value: entry.sourceRealtimeTimestamp,
        },
        { label: t('logs.fields.gid'), value: entry.gid },
        { label: t('logs.fields.syslogTimestamp'), value: entry.syslogTimestamp },
        { label: t('logs.fields.pid'), value: entry.pid },
        { label: t('logs.fields.cmdline'), value: entry.cmdline },
        { label: t('logs.fields.exe'), value: entry.exe },
        { label: t('logs.fields.systemdCgroup'), value: entry.systemdCgroup },
        { label: t('logs.fields.syslogFacility'), value: entry.syslogFacility },
        { label: t('logs.fields.bootId'), value: entry.bootId },
        { label: t('logs.fields.transport'), value: entry.transport },
        { label: t('logs.fields.uid'), value: entry.uid },
        { label: t('logs.fields.syslogIdentifier'), value: entry.syslogIdentifier },
        { label: t('logs.fields.systemdUnit'), value: entry.systemdUnit },
      ].filter((r): r is { label: string; value: string } => Boolean(r.value))
    : [];

  return (
    <ResponsiveDrawer
      open={Boolean(entry)}
      onClose={onClose}
      title={t('logs.detailedInfo')}
      closePanelLabel={t('common.closePanel')}
      closeLabel={t('common.close')}
    >
      <div className="flex flex-col gap-5 px-6 py-5">
        {rows.map((row) => (
          <div key={row.label} className="flex flex-col gap-1">
            <span className="font-sans text-[13px] font-medium leading-[16px] tracking-[-0.02em] text-[#A3AEB3] dark:text-[#676D7C]">
              {row.label}
            </span>
            <span className="break-all font-sans text-[14px] font-medium leading-[20px] tracking-[-0.02em] text-[#202027] dark:text-white">
              {row.value}
            </span>
          </div>
        ))}
      </div>
    </ResponsiveDrawer>
  );
}
