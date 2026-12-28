import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { HelpCircle, Languages, Monitor, Moon, Plus, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@unrealshadow/ui-kit/components/select';
import { TimeZoneSelect } from '@unrealshadow/ui-kit/components/time-zone-select';
import { AuthExpiredError, WriteApiUnavailableError } from '@/api/errors';
import {
  systemSettingsQueryOptions,
  updateSystemSettings,
} from '@/api/modules/system';
import type {
  NtpServerEntry,
  SystemSettingsData,
  SystemSettingsUpdateInput,
} from '@/api/types';
import { AddNtpModal } from '@/components/system/AddNtpModal';
import { NtpServersTable } from '@/components/system/NtpServersTable';
import { SystemSkeleton } from '@/components/system/SystemSkeleton';
import {
  AUTO_DARK_TIME_OPTIONS,
  formatRouterTime,
} from '@/components/system/timezones';
import {
  AlertBanner,
  FormField,
  ResponsiveDrawer,
  ToggleSwitch,
  VyosButton,
  VyosCheckbox,
  VyosInput,
  showSuccessToast,
  vyosDropdownContentClass,
  vyosSelectTriggerClass,
} from '@/components/vyos';
import { useAuth } from '@/context/AuthContext';
import { useTheme, type ThemeMode } from '@/context/ThemeContext';
import {
  getLanguagePreference,
  setLanguagePreference,
  subscribeLanguagePreference,
  type LanguagePreference,
} from '@/i18n';

const HOSTNAME_PATTERN = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?$/;
const DOMAIN_PATTERN =
  /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

const MONTHS = [
  'jan',
  'feb',
  'mar',
  'apr',
  'may',
  'jun',
  'jul',
  'aug',
  'sep',
  'oct',
  'nov',
  'dec',
] as const;

const DAYS = Array.from({ length: 31 }, (_, i) => i + 1);
const YEARS = Array.from({ length: 15 }, (_, i) => 2020 + i);

function toDraft(data: SystemSettingsData) {
  return {
    hostname: data.hostname,
    domainName: data.domainName,
    timeZone: data.timeZone || 'UTC',
    ntpEnabled: data.ntpEnabled,
    ntpServers: data.ntpServers,
    versioningEnabled: data.versioningEnabled,
    commitRevisions: String(data.commitRevisions),
    rebootOnPanic: data.rebootOnPanic,
    autoResizeRoot: data.autoResizeRoot,
  };
}

export function SystemPage() {
  const { t, i18n } = useTranslation();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const {
    mode,
    setMode,
    autoDarkEnabled,
    autoDarkTime,
    setAutoDark,
  } = useTheme();
  const langPref = useSyncExternalStore(
    subscribeLanguagePreference,
    getLanguagePreference,
    getLanguagePreference,
  );

  const settingsQuery = useQuery(systemSettingsQueryOptions());

  const [draft, setDraft] = useState<ReturnType<typeof toDraft> | null>(null);
  const [syncWithInternet, setSyncWithInternet] = useState(true);
  const [addNtpOpen, setAddNtpOpen] = useState(false);
  const [helpDrawerOpen, setHelpDrawerOpen] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [cliFallback, setCliFallback] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [manualDate, setManualDate] = useState(() => {
    const d = new Date();
    return { day: d.getUTCDate(), month: d.getUTCMonth(), year: d.getUTCFullYear() };
  });

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (settingsQuery.error instanceof AuthExpiredError) {
      logout();
      void navigate({ to: '/login', replace: true });
    }
  }, [settingsQuery.error, logout, navigate]);

  useEffect(() => {
    if (!settingsQuery.data) return;
    setDraft(toDraft(settingsQuery.data));
    setSyncWithInternet(settingsQuery.data.ntpEnabled);
    if (settingsQuery.data.routerDateIso) {
      const parsed = new Date(settingsQuery.data.routerDateIso);
      if (Number.isFinite(parsed.getTime())) {
        setManualDate({
          day: parsed.getUTCDate(),
          month: parsed.getUTCMonth(),
          year: parsed.getUTCFullYear(),
        });
      }
    }
  }, [settingsQuery.data]);

  const clockOffsetMs = useMemo(() => {
    if (!settingsQuery.data?.routerDateIso) return 0;
    const routerMs = Date.parse(settingsQuery.data.routerDateIso);
    if (!Number.isFinite(routerMs)) return 0;
    return routerMs - (settingsQuery.dataUpdatedAt || Date.now());
  }, [settingsQuery.data?.routerDateIso, settingsQuery.dataUpdatedAt]);

  const hostnameError = useMemo(() => {
    if (!draft) return undefined;
    const val = draft.hostname.trim();
    if (!val) return t('system.validation.hostnameRequired');
    if (!HOSTNAME_PATTERN.test(val)) return t('system.validation.hostnameInvalid');
    return undefined;
  }, [draft, t]);

  const domainError = useMemo(() => {
    if (!draft) return undefined;
    const val = draft.domainName.trim();
    if (val && !DOMAIN_PATTERN.test(val)) return t('system.validation.domainInvalid');
    return undefined;
  }, [draft, t]);

  const revisionsError = useMemo(() => {
    if (!draft || !draft.versioningEnabled) return undefined;
    const n = Number(draft.commitRevisions);
    if (!Number.isInteger(n) || n < 1 || n > 65535) {
      return t('system.validation.revisionsInvalid');
    }
    return undefined;
  }, [draft, t]);

  const isDirty = useMemo(() => {
    if (!settingsQuery.data || !draft) return false;
    const orig = settingsQuery.data;
    if (draft.hostname.trim() !== orig.hostname) return true;
    if (draft.domainName.trim() !== orig.domainName) return true;
    if (draft.timeZone !== (orig.timeZone || 'UTC')) return true;
    if (draft.ntpEnabled !== orig.ntpEnabled) return true;
    if (draft.versioningEnabled !== orig.versioningEnabled) return true;
    if (draft.versioningEnabled && Number(draft.commitRevisions) !== orig.commitRevisions) {
      return true;
    }
    if (draft.rebootOnPanic !== orig.rebootOnPanic) return true;
    if (draft.autoResizeRoot !== orig.autoResizeRoot) return true;
    if (draft.ntpServers.length !== orig.ntpServers.length) return true;
    return draft.ntpServers.some((srv, idx) => {
      const o = orig.ntpServers[idx];
      return !o || srv.server !== o.server || srv.pool !== o.pool;
    });
  }, [settingsQuery.data, draft]);

  const hasValidationError = Boolean(hostnameError || domainError || revisionsError);

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!settingsQuery.data || !draft) return;
      const payload: SystemSettingsUpdateInput = {
        hostname: draft.hostname.trim(),
        domainName: draft.domainName.trim(),
        timeZone: draft.timeZone,
        ntpEnabled: draft.ntpEnabled,
        ntpServers: draft.ntpServers.map((s) => ({ server: s.server, pool: s.pool })),
        versioningEnabled: draft.versioningEnabled,
        commitRevisions: Number(draft.commitRevisions) || 100,
        rebootOnPanic: draft.rebootOnPanic,
        autoResizeRoot: draft.autoResizeRoot,
      };
      await updateSystemSettings(settingsQuery.data, payload);
    },
    onSuccess: () => {
      setSaveError(null);
      setCliFallback(null);
      showSuccessToast(t('system.toasts.savedTitle'), t('system.toasts.savedDesc'));
      void queryClient.invalidateQueries({ queryKey: ['systemSettings'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err) => {
      if (err instanceof AuthExpiredError) {
        logout();
        void navigate({ to: '/login', replace: true });
        return;
      }
      if (err instanceof WriteApiUnavailableError) {
        setSaveError(t('routing.writeApiUnavailable'));
        setCliFallback(err.commands.join('\n'));
      } else {
        setSaveError(err instanceof Error ? err.message : t('system.errorSave'));
        setCliFallback(null);
      }
    },
  });

  const handleCancel = () => {
    if (!settingsQuery.data) return;
    setDraft(toDraft(settingsQuery.data));
    setSyncWithInternet(settingsQuery.data.ntpEnabled);
    setSaveError(null);
    setCliFallback(null);
  };

  const handleAddNtp = (entry: { server: string; pool: boolean }) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const nextEntry: NtpServerEntry = {
        server: entry.server,
        pool: entry.pool,
        refId: entry.pool ? '.POOL.' : '—',
        poll: '—',
      };
      return { ...prev, ntpServers: [...prev.ntpServers, nextEntry] };
    });
  };

  const handleRemoveNtp = (server: string) => {
    setDraft((prev) => {
      if (!prev) return prev;
      return { ...prev, ntpServers: prev.ntpServers.filter((s) => s.server !== server) };
    });
  };

  const loadError =
    settingsQuery.error && !(settingsQuery.error instanceof AuthExpiredError)
      ? settingsQuery.error instanceof Error
        ? settingsQuery.error.message
        : 'Unknown error'
      : null;

  if (settingsQuery.isPending && !draft) {
    return <SystemSkeleton />;
  }

  if (loadError && !draft) {
    return (
      <AlertBanner
        variant="error"
        action={
          <VyosButton size="sm" onClick={() => void settingsQuery.refetch()}>
            {t('dashboard.retry')}
          </VyosButton>
        }
      >
        {t('system.errorLoad')} ({loadError})
      </AlertBanner>
    );
  }

  if (!draft) return null;

  const headingClass =
    'font-sans text-[18px] font-semibold leading-[21px] tracking-[-0.04em] text-[#202027] dark:text-white';
  const subLabelClass =
    'shrink-0 whitespace-nowrap font-sans text-[14px] font-medium leading-[16px] tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]';
  const triggerMdClass = vyosSelectTriggerClass(undefined, 'md');
  const currentTimeStr = formatRouterTime(
    new Date(nowMs + clockOffsetMs),
    draft.timeZone,
    i18n.language,
  );
  const selectedAutoTimeLabel =
    AUTO_DARK_TIME_OPTIONS.find((o) => o.value === autoDarkTime)?.label ?? autoDarkTime;

  return (
    <div className="flex w-full flex-col gap-9 pb-6">
      {saveError && (
        <AlertBanner
          variant="error"
          codeBlock={cliFallback ?? undefined}
          dismissLabel={t('common.close')}
          onDismiss={() => {
            setSaveError(null);
            setCliFallback(null);
          }}
        >
          {saveError}
        </AlertBanner>
      )}

      {/* Host & Domain */}
      <section className="flex flex-col gap-4">
        <h2 className={headingClass}>{t('system.sections.hostAndDomain')}</h2>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-[321px_321px] md:gap-[27px]">
          <FormField
            id="system-hostname"
            label={t('system.fields.hostname')}
            error={hostnameError}
          >
            <VyosInput
              id="system-hostname"
              type="text"
              size="md"
              error={Boolean(hostnameError)}
              value={draft.hostname}
              onChange={(e) => setDraft({ ...draft, hostname: e.target.value })}
              placeholder="office-router"
            />
          </FormField>

          <FormField
            id="system-domain"
            label={t('system.fields.domain')}
            error={domainError}
          >
            <VyosInput
              id="system-domain"
              type="text"
              size="md"
              error={Boolean(domainError)}
              value={draft.domainName}
              onChange={(e) => setDraft({ ...draft, domainName: e.target.value })}
              placeholder="vyos.io"
            />
          </FormField>
        </div>
      </section>

      {/* Date */}
      <section className="flex flex-col gap-4">
        <h2 className={headingClass}>{t('system.sections.date')}</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-[321px_321px] md:items-end md:gap-[27px]">
          <div className="grid grid-cols-[minmax(64px,1fr)_minmax(112px,1.7fr)_minmax(84px,1.2fr)] gap-3 md:grid-cols-[65px_120px_88px] md:gap-6">
            <FormField id="system-date-day" label={t('system.fields.day')}>
              <Select
                disabled={syncWithInternet}
                value={String(manualDate.day)}
                onValueChange={(v) => setManualDate((p) => ({ ...p, day: Number(v) }))}
              >
                <SelectTrigger id="system-date-day" className={`${triggerMdClass} w-full`}>
                  <SelectValue>{manualDate.day}</SelectValue>
                </SelectTrigger>
                <SelectContent className={vyosDropdownContentClass('max-h-[240px] min-w-[65px]')}>
                  {DAYS.map((d) => (
                    <SelectItem key={d} value={String(d)}>
                      {d}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>

            <FormField id="system-date-month" label={t('system.fields.month')}>
              <Select
                disabled={syncWithInternet}
                value={String(manualDate.month)}
                onValueChange={(v) => setManualDate((p) => ({ ...p, month: Number(v) }))}
              >
                <SelectTrigger id="system-date-month" className={`${triggerMdClass} w-full`}>
                  <SelectValue>{t(`system.months.${MONTHS[manualDate.month]}`)}</SelectValue>
                </SelectTrigger>
                <SelectContent className={vyosDropdownContentClass('max-h-[240px] min-w-[120px]')}>
                  {MONTHS.map((m, idx) => (
                    <SelectItem key={m} value={String(idx)}>
                      {t(`system.months.${m}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>

            <FormField id="system-date-year" label={t('system.fields.year')}>
              <Select
                disabled={syncWithInternet}
                value={String(manualDate.year)}
                onValueChange={(v) => setManualDate((p) => ({ ...p, year: Number(v) }))}
              >
                <SelectTrigger id="system-date-year" className={`${triggerMdClass} w-full`}>
                  <SelectValue>{manualDate.year}</SelectValue>
                </SelectTrigger>
                <SelectContent className={vyosDropdownContentClass('max-h-[240px] min-w-[88px]')}>
                  {YEARS.map((y) => (
                    <SelectItem key={y} value={String(y)}>
                      {y}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
          </div>

          <div className="flex h-10 items-center gap-2.5">
            <VyosCheckbox
              id="system-sync-internet"
              checked={syncWithInternet}
              onChange={(checked) => {
                setSyncWithInternet(checked);
                if (checked) {
                  setDraft((prev) => (prev ? { ...prev, ntpEnabled: true } : prev));
                }
              }}
              ariaLabel={t('system.fields.syncWithInternet')}
            />
            <label
              htmlFor="system-sync-internet"
              className="cursor-pointer font-sans text-[14px] font-medium tracking-[-0.04em] text-[#303237] dark:text-white"
            >
              {t('system.fields.syncWithInternet')}
            </label>
          </div>
        </div>
      </section>

      {/* Timezone & NTP */}
      <section className="flex flex-col gap-4">
        <h2 className={headingClass}>{t('system.sections.timezoneAndNtp')}</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-[321px_1fr] md:items-end md:gap-[27px]">
          <FormField
            id="system-timezone"
            label={t('system.fields.timezone')}
            className="w-full"
          >
            <TimeZoneSelect
              id="system-timezone"
              value={draft.timeZone}
              allowBrowser={false}
              locale={i18n.language}
              onValueChange={(nextTz) => {
                if (nextTz) setDraft({ ...draft, timeZone: nextTz });
              }}
              className={vyosSelectTriggerClass('w-full justify-between font-medium', 'md')}
            />
          </FormField>

          <div className="flex min-h-10 flex-col justify-center gap-0.5">
            <span className="font-sans text-[14px] font-medium leading-[16px] tracking-[-0.04em] text-[#A3AEB3] dark:text-[#676D7C]">
              {t('system.fields.currentTime')}
            </span>
            <span className="font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em] text-[#303237] dark:text-[#F3F5F8]">
              {currentTimeStr}
            </span>
          </div>
        </div>

        <div className="flex max-w-[669px] flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-3">
            <ToggleSwitch
              checked={draft.ntpEnabled}
              onChange={(checked) => {
                setDraft({ ...draft, ntpEnabled: checked });
                if (!checked) setSyncWithInternet(false);
              }}
              ariaLabel={t('system.fields.enableNtp')}
            />
            <span className="font-sans text-[14px] font-medium tracking-[-0.04em] text-[#303237] dark:text-white">
              {t('system.fields.enableNtp')}
            </span>
          </div>

          {draft.ntpEnabled && (
            <VyosButton variant="outline" size="sm" onClick={() => setAddNtpOpen(true)}>
              <Plus strokeWidth={2.5} />
              {t('system.addNtp')}
            </VyosButton>
          )}
        </div>

        {draft.ntpEnabled && (
          <NtpServersTable servers={draft.ntpServers} onRemove={handleRemoveNtp} />
        )}
      </section>

      {/* Versioning */}
      <section className="flex flex-col gap-4">
        <h2 className={headingClass}>{t('system.sections.versioning')}</h2>
        <div className="flex w-full max-w-[321px] flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <ToggleSwitch
              checked={draft.versioningEnabled}
              onChange={(checked) => setDraft({ ...draft, versioningEnabled: checked })}
              ariaLabel={t('system.fields.enableVersioning')}
            />
            <span className="whitespace-nowrap font-sans text-[14px] font-medium tracking-[-0.04em] text-[#303237] dark:text-white">
              {t('system.fields.enableVersioning')}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <label htmlFor="system-revisions" className={subLabelClass}>
              {t('system.fields.revisions')}
            </label>
            <VyosInput
              id="system-revisions"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              size="md"
              disabled={!draft.versioningEnabled}
              error={Boolean(revisionsError)}
              value={draft.commitRevisions}
              onChange={(e) =>
                setDraft({ ...draft, commitRevisions: e.target.value.replace(/[^0-9]/g, '') })
              }
              className="w-[64px] shrink-0 px-2 text-center"
            />
          </div>
        </div>
        {revisionsError && (
          <p className="-mt-2 font-sans text-[12px] text-[#F65555]">{revisionsError}</p>
        )}
      </section>

      {/* Additional Settings */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center gap-1.5">
          <h2 className={headingClass}>{t('system.sections.additionalSettings')}</h2>
          <button
            type="button"
            onClick={() => setHelpDrawerOpen(true)}
            aria-label={t('system.helpDrawer.openAria')}
            className="inline-flex size-5 cursor-pointer items-center justify-center rounded-full text-[#A3AEB3] transition-colors hover:text-[#FF9101] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101]"
          >
            <HelpCircle className="size-4" />
          </button>
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <ToggleSwitch
              checked={draft.rebootOnPanic}
              onChange={(checked) => setDraft({ ...draft, rebootOnPanic: checked })}
              ariaLabel={t('system.fields.rebootOnPanic')}
            />
            <span className="font-sans text-[14px] font-medium tracking-[-0.04em] text-[#303237] dark:text-white">
              {t('system.fields.rebootOnPanic')}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <ToggleSwitch
              checked={draft.autoResizeRoot}
              onChange={(checked) => setDraft({ ...draft, autoResizeRoot: checked })}
              ariaLabel={t('system.fields.autoResizeRoot')}
            />
            <span className="font-sans text-[14px] font-medium tracking-[-0.04em] text-[#303237] dark:text-white">
              {t('system.fields.autoResizeRoot')}
            </span>
          </div>
        </div>
      </section>

      {/* Appearance & Language */}
      <section className="flex flex-col gap-4">
        <h2 className={headingClass}>{t('system.sections.appearanceAndLanguage')}</h2>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-[321px_321px] md:gap-[27px]">
          <FormField id="system-theme-mode" label={t('system.fields.themeMode')}>
            <Select
              value={mode}
              onValueChange={(v) => {
                if (v) setMode(v as ThemeMode);
              }}
            >
              <SelectTrigger id="system-theme-mode" className={`${triggerMdClass} w-full`}>
                <SelectValue>
                  <span className="inline-flex items-center gap-2">
                    {mode === 'light' ? (
                      <Sun className="size-4 shrink-0 text-[#676D7C] dark:text-[#A3AEB3]" />
                    ) : mode === 'dark' ? (
                      <Moon className="size-4 shrink-0 text-[#676D7C] dark:text-[#A3AEB3]" />
                    ) : (
                      <Monitor className="size-4 shrink-0 text-[#676D7C] dark:text-[#A3AEB3]" />
                    )}
                    <span>
                      {mode === 'light'
                        ? t('common.themeLight')
                        : mode === 'dark'
                          ? t('common.themeDark')
                          : t('common.themeSystem')}
                    </span>
                  </span>
                </SelectValue>
              </SelectTrigger>
              <SelectContent className={vyosDropdownContentClass('min-w-(--anchor-width)')}>
                <SelectItem value="system">
                  <span className="inline-flex items-center gap-2">
                    <Monitor className="size-4 shrink-0 text-[#676D7C] dark:text-[#A3AEB3]" />
                    {t('common.themeSystem')}
                  </span>
                </SelectItem>
                <SelectItem value="light">
                  <span className="inline-flex items-center gap-2">
                    <Sun className="size-4 shrink-0 text-[#676D7C] dark:text-[#A3AEB3]" />
                    {t('common.themeLight')}
                  </span>
                </SelectItem>
                <SelectItem value="dark">
                  <span className="inline-flex items-center gap-2">
                    <Moon className="size-4 shrink-0 text-[#676D7C] dark:text-[#A3AEB3]" />
                    {t('common.themeDark')}
                  </span>
                </SelectItem>
              </SelectContent>
            </Select>
          </FormField>

          <FormField id="system-language" label={t('system.fields.language')}>
            <Select
              value={langPref}
              onValueChange={(v) => {
                if (v) setLanguagePreference(v as LanguagePreference);
              }}
            >
              <SelectTrigger id="system-language" className={`${triggerMdClass} w-full`}>
                <SelectValue>
                  <span className="inline-flex items-center gap-2">
                    <Languages className="size-4 shrink-0 text-[#676D7C] dark:text-[#A3AEB3]" />
                    <span>
                      {langPref === 'zh-CN'
                        ? t('common.chinese')
                        : langPref === 'en'
                          ? t('common.english')
                          : t('common.languageAuto')}
                    </span>
                  </span>
                </SelectValue>
              </SelectTrigger>
              <SelectContent className={vyosDropdownContentClass('min-w-(--anchor-width)')}>
                <SelectItem value="auto">{t('common.languageAuto')}</SelectItem>
                <SelectItem value="zh-CN">{t('common.chinese')}</SelectItem>
                <SelectItem value="en">{t('common.english')}</SelectItem>
              </SelectContent>
            </Select>
          </FormField>
        </div>

        <div className="flex w-full max-w-[321px] flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-3">
            <ToggleSwitch
              checked={mode === 'light' && autoDarkEnabled}
              disabled={mode !== 'light'}
              onChange={(checked) => setAutoDark(checked, autoDarkTime)}
              ariaLabel={t('system.fields.autoSwitchAfter')}
            />
            <span
              className={`whitespace-nowrap font-sans text-[14px] font-medium tracking-[-0.04em] ${
                mode !== 'light'
                  ? 'text-[#A3AEB3] dark:text-[#676D7C]'
                  : 'text-[#303237] dark:text-white'
              }`}
            >
              {t('system.fields.autoSwitchAfter')}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="system-auto-dark-time"
              className={`${subLabelClass} ${mode !== 'light' || !autoDarkEnabled ? 'opacity-60' : ''}`}
            >
              {t('system.fields.time')}
            </label>
            <Select
              disabled={mode !== 'light' || !autoDarkEnabled}
              value={autoDarkTime}
              onValueChange={(v) => {
                if (v) setAutoDark(autoDarkEnabled, v);
              }}
            >
              <SelectTrigger id="system-auto-dark-time" className={`${triggerMdClass} w-[100px]`}>
                <SelectValue>{selectedAutoTimeLabel}</SelectValue>
              </SelectTrigger>
              <SelectContent className={vyosDropdownContentClass('min-w-[100px]')}>
                {AUTO_DARK_TIME_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </section>

      {/* Action bar */}
      <div className="flex flex-col-reverse items-stretch gap-3 pt-2 sm:flex-row sm:items-center sm:justify-end sm:gap-6">
        <button
          type="button"
          disabled={!isDirty || saveMutation.isPending}
          onClick={handleCancel}
          className="h-10 cursor-pointer rounded-[4px] px-4 font-sans text-[14px] font-semibold tracking-[-0.02em] text-[#303237] transition-colors enabled:hover:text-[#FF9101] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] disabled:cursor-not-allowed disabled:text-[#A3AEB3] dark:text-white dark:disabled:text-[#676D7C]"
        >
          {t('system.cancelChanges')}
        </button>

        <VyosButton
          loading={saveMutation.isPending}
          disabled={!isDirty || hasValidationError}
          onClick={() => saveMutation.mutate()}
          className="sm:min-w-[184px]"
        >
          {t('system.save')}
        </VyosButton>
      </div>

      <AddNtpModal
        open={addNtpOpen}
        onOpenChange={setAddNtpOpen}
        existingServers={draft.ntpServers.map((s) => s.server)}
        onAdd={handleAddNtp}
      />

      <ResponsiveDrawer
        open={helpDrawerOpen}
        onClose={() => setHelpDrawerOpen(false)}
        title={t('system.helpDrawer.title')}
        titleIcon={<HelpCircle className="size-5 text-[#A3AEB3]" />}
        closePanelLabel={t('common.closePanel')}
        closeLabel={t('common.close')}
      >
        <div className="flex flex-col gap-6 px-6 py-5">
          <div className="flex flex-col gap-2">
            <h3 className="font-sans text-[15px] font-semibold tracking-[-0.03em] text-[#202027] dark:text-white">
              {t('system.fields.rebootOnPanic')}
            </h3>
            <p className="font-sans text-[14px] leading-[1.6] tracking-[-0.02em] text-[#676D7C] dark:text-[#D5E0E7]">
              {t('system.helpDrawer.rebootOnPanicDesc')}
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <h3 className="font-sans text-[15px] font-semibold tracking-[-0.03em] text-[#202027] dark:text-white">
              {t('system.fields.autoResizeRoot')}
            </h3>
            <p className="font-sans text-[14px] leading-[1.6] tracking-[-0.02em] text-[#676D7C] dark:text-[#D5E0E7]">
              {t('system.helpDrawer.autoResizeRootDesc')}
            </p>
          </div>
        </div>
      </ResponsiveDrawer>
    </div>
  );
}
