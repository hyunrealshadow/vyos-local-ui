import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { AlertCircle, Power, PowerOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Skeleton } from '@unrealshadow/ui-kit/components/skeleton';
import { AuthExpiredError, WriteApiUnavailableError, vyosApi } from '@/api/client';
import { interfaceDetailQueryOptions } from '@/api/queries';
import { InterfaceIcon } from '@/components/common/InterfaceIcon';
import { ResponsiveDrawer, showSuccessToast } from '@/components/vyos';
import { useAuth } from '@/context/AuthContext';
import { formatCounter } from './utils';

interface VrfInterfaceDrawerProps {
  interfaceName: string | null;
  configType?: string;
  vrfName?: string | null;
  onClose: () => void;
}

export function VrfInterfaceDrawer({
  interfaceName,
  configType,
  vrfName,
  onClose,
}: VrfInterfaceDrawerProps) {
  const { t } = useTranslation();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const open = Boolean(interfaceName);
  const detailQuery = useQuery(
    interfaceDetailQueryOptions(interfaceName ?? '', configType, vrfName),
  );

  const toggleMutation = useMutation({
    mutationFn: async (disabled: boolean) => {
      if (!interfaceName || !configType) return;
      await vyosApi.setInterfaceDisabled(interfaceName, configType, disabled);
    },
    onSuccess: (_data, disabled) => {
      if (!interfaceName) return;
      showSuccessToast(
        t(disabled ? 'vrf.toasts.ifDeactivatedTitle' : 'vrf.toasts.ifActivatedTitle'),
        t(disabled ? 'vrf.toasts.ifDeactivatedDesc' : 'vrf.toasts.ifActivatedDesc', {
          name: interfaceName,
        }),
      );
      void queryClient.invalidateQueries({ queryKey: ['interfaceDetail', interfaceName] });
      void queryClient.invalidateQueries({ queryKey: ['vrfOverview'] });
    },
    onError: (err) => {
      if (err instanceof AuthExpiredError) {
        onClose();
        logout();
        void navigate({ to: '/login', replace: true });
      }
    },
  });

  const detail = detailQuery.data;
  const canToggle = Boolean(configType && interfaceName && interfaceName !== 'lo' && detail);

  const footer =
    canToggle && detail ? (
      <div className="shrink-0 border-t border-[#D5E0E7] dark:border-[#454852]">
        <button
          type="button"
          disabled={toggleMutation.isPending}
          onClick={() => toggleMutation.mutate(!detail.adminDisabled)}
          className={`flex h-[48px] w-full cursor-pointer items-center gap-2.5 px-6 font-sans text-[14px] font-semibold tracking-[-0.03em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#FF9101] disabled:opacity-50 md:px-8 ${
            detail.adminDisabled
              ? 'text-[#47D682] hover:bg-[#47D682]/10'
              : 'text-[#F65555] hover:bg-[#F65555]/10'
          }`}
        >
          {detail.adminDisabled ? (
            <Power className="size-4 shrink-0" />
          ) : (
            <PowerOff className="size-4 shrink-0" />
          )}
          <span>
            {detail.adminDisabled
              ? t('vrf.interfaceDrawer.activate')
              : t('vrf.interfaceDrawer.deactivate')}
          </span>
        </button>
      </div>
    ) : undefined;

  return (
    <ResponsiveDrawer
      open={open}
      onClose={onClose}
      title={interfaceName ?? ''}
      subtitle={t('vrf.interfaceDrawer.subtitle')}
      titleIcon={<InterfaceIcon className="size-4 shrink-0 text-[#2F80ED]" />}
      closePanelLabel={t('common.closePanel')}
      closeLabel={t('common.close')}
      footer={footer}
    >
      {detailQuery.isPending ? (
        <div className="flex flex-col gap-4">
          <Skeleton className="h-10 w-full rounded-[4px]" />
          <Skeleton className="h-10 w-full rounded-[4px]" />
          <Skeleton className="h-10 w-full rounded-[4px]" />
          <Skeleton className="h-16 w-full rounded-[4px]" />
        </div>
      ) : detailQuery.error ? (
        <div className="flex items-center gap-2 rounded-[4px] border border-[#F65555]/30 bg-[#F65555]/10 p-3 text-[13px] text-[#F65555]">
          <AlertCircle className="size-4 shrink-0" />
          <span>{t('vrf.interfaceDrawer.loadError')}</span>
        </div>
      ) : detail ? (
        <>
          <div className="flex flex-col gap-1 text-[14px]">
            <span className="font-heading text-[#676D7C] dark:text-[#A3AEB3]">
              {t('vrf.interfaceDrawer.status')}
            </span>
            <div className="flex items-center gap-2 font-sans font-medium text-[#202027] dark:text-white">
              <span
                aria-hidden="true"
                className={`size-2 rounded-full ${
                  detail.active ? 'bg-[#47D682]' : 'bg-[#A3AEB3] dark:bg-[#676D7C]'
                }`}
              />
              <span>
                {detail.active
                  ? t('vrf.interfaceDrawer.active')
                  : t('vrf.interfaceDrawer.inactive')}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-1 text-[14px]">
            <span className="font-heading text-[#676D7C] dark:text-[#A3AEB3]">
              {t('vrf.interfaceDrawer.addresses')}
            </span>
            {detail.addresses.length === 0 ? (
              <span className="font-sans font-medium text-[#202027] dark:text-white">—</span>
            ) : (
              <div className="flex flex-col gap-1">
                {detail.addresses.map((addr) => (
                  <span
                    key={addr}
                    className="break-all font-sans font-medium tracking-[-0.04em] text-[#202027] dark:text-white"
                  >
                    {addr}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-1 text-[14px]">
            <span className="font-heading text-[#676D7C] dark:text-[#A3AEB3]">
              {t('vrf.interfaceDrawer.inBytes')}
            </span>
            <span className="font-sans font-medium text-[#202027] dark:text-white">
              {formatCounter(detail.rxBytes)}
            </span>
          </div>

          <div className="flex flex-col gap-1 text-[14px]">
            <span className="font-heading text-[#676D7C] dark:text-[#A3AEB3]">
              {t('vrf.interfaceDrawer.outBytes')}
            </span>
            <span className="font-sans font-medium text-[#202027] dark:text-white">
              {formatCounter(detail.txBytes)}
            </span>
          </div>

          <div className="flex flex-col gap-1 text-[14px]">
            <span className="font-heading text-[#676D7C] dark:text-[#A3AEB3]">
              {t('vrf.interfaceDrawer.errors')}
            </span>
            <span
              className={`font-sans font-medium ${
                detail.errors > 0
                  ? 'text-[#F65555]'
                  : 'text-[#202027] dark:text-white'
              }`}
            >
              {formatCounter(detail.errors)}
            </span>
          </div>

          <div className="flex flex-col gap-1 text-[14px]">
            <span className="font-heading text-[#676D7C] dark:text-[#A3AEB3]">
              {t('vrf.interfaceDrawer.description')}
            </span>
            <span className="break-words font-sans font-medium text-[#202027] dark:text-white">
              {detail.description || '—'}
            </span>
          </div>

          {detail.connections.length > 0 && (
            <div className="flex flex-col gap-2 text-[14px]">
              <span className="font-heading text-[#676D7C] dark:text-[#A3AEB3]">
                {t('vrf.interfaceDrawer.connection')}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {detail.connections.map((conn) => {
                  const iconColor = conn.startsWith('bond')
                    ? 'text-[#47D682]'
                    : conn.startsWith('br')
                      ? 'text-[#FF9101]'
                      : 'text-[#2F80ED]';
                  return (
                    <span
                      key={conn}
                      className="inline-flex h-6 items-center gap-1 rounded-[4px] border border-[#D5E0E7] bg-white px-2 font-sans text-[12px] font-medium text-[#303237] dark:border-[#303237] dark:bg-[#202027] dark:text-white"
                    >
                      <InterfaceIcon className={`size-4 shrink-0 ${iconColor}`} />
                      <span>{conn}</span>
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {toggleMutation.error && !(toggleMutation.error instanceof AuthExpiredError) && (
            <div
              role="alert"
              className="flex flex-col gap-2 rounded-[4px] border border-[#F65555]/30 bg-[#F65555]/10 p-3 text-[13px] text-[#F65555]"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <span>
                  {toggleMutation.error instanceof WriteApiUnavailableError
                    ? t('routing.writeApiUnavailable')
                    : toggleMutation.error instanceof Error
                      ? toggleMutation.error.message
                      : 'Failed to update interface'}
                </span>
              </div>
              {toggleMutation.error instanceof WriteApiUnavailableError && (
                <pre className="overflow-x-auto rounded-[4px] bg-[#202027] p-2.5 font-mono text-[12px] text-[#FFBF12]">
                  {toggleMutation.error.commands.join('\n')}
                </pre>
              )}
            </div>
          )}
        </>
      ) : null}
    </ResponsiveDrawer>
  );
}
