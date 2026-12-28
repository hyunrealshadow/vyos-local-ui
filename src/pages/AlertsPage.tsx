import { useEffect } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { AuthExpiredError } from '@/api/errors';
import type { AlertSeverity } from '@/api/types';
import { AlertsColumn } from '@/components/alerts/AlertsColumn';
import { AlertBanner, VyosButton, showSuccessToast } from '@/components/vyos';
import { useAuth } from '@/context/AuthContext';
import { useAlertsData } from '@/hooks/useAlertsData';

export function AlertsPage() {
  const { t } = useTranslation();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const { alerts, warnings, info, loading, error, refetch, clearCategory } = useAlertsData();

  useEffect(() => {
    if (error instanceof AuthExpiredError) {
      logout();
      void navigate({ to: '/login', replace: true });
    }
  }, [error, logout, navigate]);

  const loadError =
    error && !(error instanceof AuthExpiredError)
      ? error instanceof Error
        ? error.message
        : 'Unknown error'
      : null;

  const handleClear = (severity: AlertSeverity) => {
    clearCategory(severity);
    showSuccessToast(
      t('alerts.clearedTitle'),
      t('alerts.clearedDesc', { list: t(`alerts.lists.${severity}`) }),
    );
  };

  return (
    <div className="flex flex-col gap-6">
      {loadError && (
        <AlertBanner
          variant="error"
          action={
            <VyosButton size="sm" onClick={() => void refetch()}>
              {t('dashboard.retry')}
            </VyosButton>
          }
        >
          {t('alerts.errorLoad')} ({loadError})
        </AlertBanner>
      )}

      <div className="grid grid-cols-1 gap-y-6 lg:min-h-[calc(100vh-190px)] lg:grid-cols-[minmax(0,1fr)_1px_minmax(0,1fr)_1px_minmax(0,1fr)] lg:gap-x-6 lg:gap-y-0">
        <AlertsColumn
          severity="alert"
          title={t('alerts.sections.alert')}
          items={alerts}
          loading={loading}
          defaultMobileVisible={2}
          onClear={() => handleClear('alert')}
        />

        <div className="hidden h-full w-px bg-[#D5E0E7] lg:block dark:bg-[#303237]" />

        <AlertsColumn
          severity="warning"
          title={t('alerts.sections.warning')}
          items={warnings}
          loading={loading}
          defaultMobileVisible={2}
          onClear={() => handleClear('warning')}
        />

        <div className="hidden h-full w-px bg-[#D5E0E7] lg:block dark:bg-[#303237]" />

        <AlertsColumn
          severity="info"
          title={t('alerts.sections.info')}
          items={info}
          loading={loading}
          defaultMobileVisible={3}
          onClear={() => handleClear('info')}
          isLast
        />
      </div>
    </div>
  );
}
