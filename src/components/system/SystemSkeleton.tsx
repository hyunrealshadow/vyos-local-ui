import { HelpCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Skeleton } from '@unrealshadow/ui-kit/components/skeleton';

const headingClass =
  'font-sans text-[18px] font-semibold leading-[21px] tracking-[-0.04em] text-[#202027] dark:text-white';
const labelClass =
  'font-sans text-[14px] font-medium leading-[16px] tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]';

export function SystemSkeleton() {
  const { t } = useTranslation();

  return (
    <div className="flex w-full flex-col gap-9" aria-busy="true">
      {/* Host & Domain */}
      <section className="flex flex-col gap-4">
        <h2 className={headingClass}>{t('system.sections.hostAndDomain')}</h2>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-[321px_321px] md:gap-[27px]">
          <div className="flex flex-col gap-1.5">
            <span className={labelClass}>{t('system.fields.hostname')}</span>
            <Skeleton className="h-10 w-full rounded-[4px]" />
          </div>
          <div className="flex flex-col gap-1.5">
            <span className={labelClass}>{t('system.fields.domain')}</span>
            <Skeleton className="h-10 w-full rounded-[4px]" />
          </div>
        </div>
      </section>

      {/* Date */}
      <section className="flex flex-col gap-4">
        <h2 className={headingClass}>{t('system.sections.date')}</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-[321px_321px] md:items-end md:gap-[27px]">
          <div className="grid grid-cols-[minmax(64px,1fr)_minmax(112px,1.7fr)_minmax(84px,1.2fr)] gap-3 md:grid-cols-[65px_120px_88px] md:gap-6">
            <div className="flex flex-col gap-1.5">
              <span className={labelClass}>{t('system.fields.day')}</span>
              <Skeleton className="h-10 w-full rounded-[4px]" />
            </div>
            <div className="flex flex-col gap-1.5">
              <span className={labelClass}>{t('system.fields.month')}</span>
              <Skeleton className="h-10 w-full rounded-[4px]" />
            </div>
            <div className="flex flex-col gap-1.5">
              <span className={labelClass}>{t('system.fields.year')}</span>
              <Skeleton className="h-10 w-full rounded-[4px]" />
            </div>
          </div>
          <div className="flex h-10 items-center gap-2.5">
            <Skeleton className="size-4 rounded-[3px]" />
            <span className={labelClass}>{t('system.fields.syncWithInternet')}</span>
          </div>
        </div>
      </section>

      {/* Timezone & NTP */}
      <section className="flex flex-col gap-4">
        <h2 className={headingClass}>{t('system.sections.timezoneAndNtp')}</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-[321px_1fr] md:items-end md:gap-[27px]">
          <div className="flex flex-col gap-1.5">
            <span className={labelClass}>{t('system.fields.timezone')}</span>
            <Skeleton className="h-10 w-full rounded-[4px]" />
          </div>
          <div className="flex min-h-10 flex-col justify-center gap-1.5">
            <span className={labelClass}>{t('system.fields.currentTime')}</span>
            <Skeleton className="h-4 w-[220px] rounded-[4px]" />
          </div>
        </div>
        <div className="flex items-center gap-3 pt-1">
          <Skeleton className="h-[22px] w-[36px] rounded-full" />
          <span className={labelClass}>{t('system.fields.enableNtp')}</span>
        </div>
      </section>

      {/* Versioning */}
      <section className="flex flex-col gap-4">
        <h2 className={headingClass}>{t('system.sections.versioning')}</h2>
        <div className="flex w-full max-w-[321px] flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Skeleton className="h-[22px] w-[36px] rounded-full" />
            <span className={labelClass}>{t('system.fields.enableVersioning')}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <span className={labelClass}>{t('system.fields.revisions')}</span>
            <Skeleton className="h-10 w-[64px] rounded-[4px]" />
          </div>
        </div>
      </section>

      {/* Additional Settings */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center gap-1.5">
          <h2 className={headingClass}>{t('system.sections.additionalSettings')}</h2>
          <HelpCircle className="size-4 text-[#A3AEB3]" />
        </div>
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <Skeleton className="h-[22px] w-[36px] rounded-full" />
            <span className={labelClass}>{t('system.fields.rebootOnPanic')}</span>
          </div>
          <div className="flex items-center gap-3">
            <Skeleton className="h-[22px] w-[36px] rounded-full" />
            <span className={labelClass}>{t('system.fields.autoResizeRoot')}</span>
          </div>
        </div>
      </section>

      {/* Appearance & Language */}
      <section className="flex flex-col gap-4">
        <h2 className={headingClass}>{t('system.sections.appearanceAndLanguage')}</h2>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-[321px_321px] md:gap-[27px]">
          <div className="flex flex-col gap-1.5">
            <span className={labelClass}>{t('system.fields.themeMode')}</span>
            <Skeleton className="h-10 w-full rounded-[4px]" />
          </div>
          <div className="flex flex-col gap-1.5">
            <span className={labelClass}>{t('system.fields.language')}</span>
            <Skeleton className="h-10 w-full rounded-[4px]" />
          </div>
        </div>
        <div className="flex w-full max-w-[321px] flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-3">
            <Skeleton className="h-[22px] w-[36px] rounded-full" />
            <span className={labelClass}>{t('system.fields.autoSwitchAfter')}</span>
          </div>
          <Skeleton className="h-10 w-[100px] rounded-[4px]" />
        </div>
      </section>

      {/* Action bar */}
      <div className="flex items-center justify-end gap-5 pt-2">
        <Skeleton className="h-10 w-[112px] rounded-[4px]" />
        <Skeleton className="h-10 w-[184px] rounded-[4px]" />
      </div>
    </div>
  );
}
