import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { Power, PowerOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Skeleton } from '@unrealshadow/ui-kit/components/skeleton';
import { AuthExpiredError, WriteApiUnavailableError } from '@/api/errors';
import {
  interfaceDetailQueryOptions,
  setInterfaceDisabled,
} from '@/api/modules/interfaces';
import type { NetworkInterfaceItem } from '@/api/types';
import {
  InterfaceTypeIcon,
  getInterfaceCategory,
} from '@/components/common/InterfaceTypeIcon';
import { VrfIcon } from '@/components/common/VrfIcon';
import {
  AlertBanner,
  InterfaceChip,
  MenuActionItem,
  ResponsiveDrawer,
  StatusDot,
  showSuccessToast,
} from '@/components/vyos';
import { useAuth } from '@/context/AuthContext';
import { formatCounter } from './utils';

interface VrfInterfaceDrawerProps {
  interfaceName: string | null;
  configType?: string;
  vrfName?: string | null;
  initialData?: NetworkInterfaceItem | null;
  onSelectConnection?: (ifName: string) => void;
  onClose: () => void;
}

export function VrfInterfaceDrawer({
  interfaceName,
  configType,
  vrfName,
  initialData,
  onSelectConnection,
  onClose,
}: VrfInterfaceDrawerProps) {
  const { t } = useTranslation();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const open = Boolean(interfaceName);
  const useInitial = Boolean(initialData && initialData.name === interfaceName);
  const detailQuery = useQuery({
    ...interfaceDetailQueryOptions(interfaceName ?? '', configType, vrfName),
    enabled: open && !useInitial,
  });

  const detail = useInitial && initialData ? initialData : detailQuery.data;
  const resolvedConfigType = configType ?? detail?.configType;
  const category = getInterfaceCategory(interfaceName ?? '', resolvedConfigType);
  const subtitle =
    category === 'bond'
      ? t('interfaces.types.bond')
      : category === 'bridge'
        ? t('interfaces.types.bridge')
        : t('vrf.interfaceDrawer.subtitle');

  const toggleMutation = useMutation({
    mutationFn: async (disabled: boolean) => {
      if (!interfaceName || !resolvedConfigType) return;
      await setInterfaceDisabled(interfaceName, resolvedConfigType, disabled);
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
      void queryClient.invalidateQueries({ queryKey: ['interfacesOverview'] });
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

  const canToggle = Boolean(
    resolvedConfigType && interfaceName && interfaceName !== 'lo' && detail,
  );
  const isLoading = !useInitial && detailQuery.isPending;
  const hasError = !useInitial && Boolean(detailQuery.error);

  const footer =
    canToggle && detail ? (
      <div className="shrink-0 border-t border-[#D5E0E7] dark:border-[#454852]">
        <MenuActionItem
          density="drawer"
          tone={detail.adminDisabled ? 'success' : 'danger'}
          disabled={toggleMutation.isPending}
          onClick={() => toggleMutation.mutate(!detail.adminDisabled)}
          icon={detail.adminDisabled ? <Power /> : <PowerOff />}
        >
          <span>
            {detail.adminDisabled
              ? t('vrf.interfaceDrawer.activate')
              : t('vrf.interfaceDrawer.deactivate')}
          </span>
        </MenuActionItem>
      </div>
    ) : undefined;

  const addressLabel =
    detail && detail.addresses.length > 1
      ? t('vrf.interfaceDrawer.addresses')
      : t('interfaces.columns.address');

  return (
    <ResponsiveDrawer
      open={open}
      onClose={onClose}
      title={interfaceName ?? ''}
      subtitle={subtitle}
      titleIcon={
        <InterfaceTypeIcon
          name={interfaceName ?? ''}
          configType={resolvedConfigType}
          category={category}
          muted={Boolean(detail && !detail.active)}
          className="size-4 shrink-0"
        />
      }
      closePanelLabel={t('common.closePanel')}
      closeLabel={t('common.close')}
      footer={footer}
    >
      {isLoading ? (
        <div className="flex flex-col gap-4">
          <Skeleton className="h-10 w-full rounded-[4px]" />
          <Skeleton className="h-10 w-full rounded-[4px]" />
          <Skeleton className="h-10 w-full rounded-[4px]" />
          <Skeleton className="h-16 w-full rounded-[4px]" />
        </div>
      ) : hasError ? (
        <AlertBanner variant="error">{t('vrf.interfaceDrawer.loadError')}</AlertBanner>
      ) : detail ? (
        <>
          <div className="flex flex-col gap-1 text-[14px]">
            <span className="font-heading text-[#676D7C] dark:text-[#A3AEB3]">
              {t('vrf.interfaceDrawer.status')}
            </span>
            <div className="flex items-center gap-2 font-sans font-medium text-[#202027] dark:text-white">
              <StatusDot
                status={detail.active ? 'active' : 'disabled'}
                size="md"
                bordered={false}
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
              {addressLabel}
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

          {detail.vrf && (
            <div className="flex flex-col gap-1 text-[14px]">
              <span className="font-heading text-[#676D7C] dark:text-[#A3AEB3]">
                {t('routing.vrfLabel')}
              </span>
              <div className="flex items-center gap-1.5 font-sans font-medium text-[#202027] dark:text-white">
                <VrfIcon className="size-4 shrink-0 text-[#676D7C] dark:text-[#A3AEB3]" />
                <span>{detail.vrf}</span>
              </div>
            </div>
          )}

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
                  const isVrfChip = Boolean(vrfName && conn === vrfName);
                  return (
                    <InterfaceChip
                      key={conn}
                      name={conn}
                      isVrf={isVrfChip}
                      size="md"
                      onClick={
                        !isVrfChip && onSelectConnection
                          ? () => onSelectConnection(conn)
                          : undefined
                      }
                    />
                  );
                })}
              </div>
            </div>
          )}

          {toggleMutation.error && !(toggleMutation.error instanceof AuthExpiredError) && (
            <AlertBanner
              variant="error"
              codeBlock={
                toggleMutation.error instanceof WriteApiUnavailableError
                  ? toggleMutation.error.commands.join('\n')
                  : undefined
              }
            >
              {toggleMutation.error instanceof WriteApiUnavailableError
                ? t('routing.writeApiUnavailable')
                : toggleMutation.error instanceof Error
                  ? toggleMutation.error.message
                  : 'Failed to update interface'}
            </AlertBanner>
          )}
        </>
      ) : null}
    </ResponsiveDrawer>
  );
}
