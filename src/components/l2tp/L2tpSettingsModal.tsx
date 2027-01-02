import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { Eye, EyeOff, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@unrealshadow/ui-kit/components/select';
import { AuthExpiredError, WriteApiUnavailableError } from '@/api/errors';
import {
  deleteRemoteAccessServer,
  saveRemoteAccessSettings,
} from '@/api/modules/l2tp';
import type {
  L2tpIpPoolItem,
  L2tpProtocol,
  L2tpServerConfig,
} from '@/api/types';
import {
  AlertBanner,
  ConfirmAction,
  FormField,
  ResponsiveModal,
  VyosInput,
  showSuccessToast,
  vyosDropdownContentClass,
  vyosSelectTriggerClass,
} from '@/components/vyos';
import { useAuth } from '@/context/AuthContext';

interface L2tpSettingsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  protocol: L2tpProtocol;
  config: L2tpServerConfig | undefined;
  pools: L2tpIpPoolItem[];
  onDeleted?: () => void;
}

const IPV4_REGEX =
  /^(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)$/;

const IPV4_CIDR_REGEX =
  /^(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\/(?:3[0-2]|[12]?\d)$/;

const POOL_RANGE_REGEX =
  /^(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)-(?:(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3})?(?:25[0-5]|2[0-4]\d|1?\d?\d)$/;

const NAME_REGEX = /^[A-Za-z0-9._-]+$/;

function isValidPoolSpec(spec: string): boolean {
  const trimmed = spec.trim();
  return POOL_RANGE_REGEX.test(trimmed) || IPV4_CIDR_REGEX.test(trimmed);
}

function splitDns(raw: string): string[] {
  return Array.from(
    new Set(
      raw
        .split(/[\s,;]+/)
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  );
}

export function L2tpSettingsModal({
  open,
  onOpenChange,
  protocol,
  config,
  pools,
  onDeleted,
}: L2tpSettingsModalProps) {
  const { t } = useTranslation();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const protoLabel = protocol.toUpperCase();
  const isConfigured = Boolean(config?.configured);
  const needsInitialPool = !isConfigured || pools.length === 0;

  const [outsideAddress, setOutsideAddress] = useState('');
  const [gatewayAddress, setGatewayAddress] = useState('');
  const [defaultPool, setDefaultPool] = useState('');
  const [initialPoolName, setInitialPoolName] = useState('');
  const [initialPoolRange, setInitialPoolRange] = useState('');
  const [initialUsername, setInitialUsername] = useState('');
  const [initialPassword, setInitialPassword] = useState('');
  const [showInitPassword, setShowInitPassword] = useState(false);
  const [nameServersRaw, setNameServersRaw] = useState('');
  const [ipsecPsk, setIpsecPsk] = useState('');
  const [showPsk, setShowPsk] = useState(false);
  const [mtu, setMtu] = useState('');
  const [maxSessions, setMaxSessions] = useState('');
  const [touched, setTouched] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [cliFallback, setCliFallback] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setOutsideAddress(config?.outsideAddress ?? '');
      setGatewayAddress(config?.gatewayAddress ?? '');
      setDefaultPool(config?.defaultPool || pools[0]?.name || '');
      setInitialPoolName(`${protocol}-pool`);
      setInitialPoolRange(
        protocol === 'pptp'
          ? '10.100.20.10-10.100.20.50'
          : '10.100.10.10-10.100.10.50',
      );
      setInitialUsername('');
      setInitialPassword('');
      setShowInitPassword(false);
      setNameServersRaw((config?.nameServers ?? []).join('\n'));
      setIpsecPsk('');
      setShowPsk(false);
      setMtu(config?.mtu ? String(config.mtu) : '');
      setMaxSessions(config?.maxSessions ? String(config.maxSessions) : '');
      setTouched(false);
      setSubmitError(null);
      setCliFallback(null);
    }
  }, [open, protocol, config, pools]);

  const outsideError = !IPV4_REGEX.test(outsideAddress.trim())
    ? t('l2tp.settingsModal.errors.invalidOutside')
    : undefined;

  const gatewayError = !IPV4_REGEX.test(gatewayAddress.trim())
    ? t('l2tp.settingsModal.errors.invalidGateway')
    : undefined;

  const initPoolNameError =
    needsInitialPool && !NAME_REGEX.test(initialPoolName.trim())
      ? t('l2tp.settingsModal.errors.invalidPoolName')
      : undefined;

  const initPoolRangeError =
    needsInitialPool && !isValidPoolSpec(initialPoolRange)
      ? t('l2tp.settingsModal.errors.invalidPoolRange')
      : undefined;

  const initUserError =
    !isConfigured && !NAME_REGEX.test(initialUsername.trim())
      ? t('l2tp.settingsModal.errors.invalidUsername')
      : undefined;

  const initPassError =
    !isConfigured && !initialPassword.trim()
      ? t('l2tp.settingsModal.errors.emptyPassword')
      : undefined;

  const nameServers = splitDns(nameServersRaw);
  const invalidDns = nameServers.find((ns) => !IPV4_REGEX.test(ns));
  const dnsError = invalidDns
    ? t('l2tp.settingsModal.errors.invalidDns', { value: invalidDns })
    : nameServers.length > 2
      ? t('l2tp.settingsModal.errors.tooManyDns')
      : undefined;

  const trimmedMtu = mtu.trim();
  const parsedMtu = trimmedMtu
    ? /^\d+$/.test(trimmedMtu)
      ? Number(trimmedMtu)
      : NaN
    : undefined;
  const mtuError =
    trimmedMtu &&
    (parsedMtu === undefined ||
      !Number.isInteger(parsedMtu) ||
      parsedMtu < 68 ||
      parsedMtu > 1500)
      ? t('l2tp.settingsModal.errors.invalidMtu')
      : undefined;

  const trimmedMax = maxSessions.trim();
  const parsedMax = trimmedMax
    ? /^\d+$/.test(trimmedMax)
      ? Number(trimmedMax)
      : NaN
    : undefined;
  const maxError =
    trimmedMax &&
    (parsedMax === undefined || !Number.isInteger(parsedMax) || parsedMax < 1)
      ? t('l2tp.settingsModal.errors.invalidMaxSessions')
      : undefined;

  const hasValidationError = Boolean(
    outsideError ||
      gatewayError ||
      initPoolNameError ||
      initPoolRangeError ||
      initUserError ||
      initPassError ||
      dnsError ||
      mtuError ||
      maxError,
  );

  const handleError = (err: unknown) => {
    if (err instanceof AuthExpiredError) {
      logout();
      void navigate({ to: '/login', replace: true });
      return;
    }
    if (err instanceof WriteApiUnavailableError) {
      setSubmitError(t('routing.writeApiUnavailable'));
      setCliFallback(err.commands.join('\n'));
    } else {
      setSubmitError(
        err instanceof Error
          ? err.message
          : t('l2tp.settingsModal.errors.saveFailed', { protocol: protoLabel }),
      );
      setCliFallback(null);
    }
  };

  const mutation = useMutation({
    mutationFn: () =>
      saveRemoteAccessSettings(
        {
          protocol,
          outsideAddress: outsideAddress.trim(),
          gatewayAddress: gatewayAddress.trim(),
          defaultPool: !needsInitialPool ? defaultPool || undefined : undefined,
          initialPoolName: needsInitialPool ? initialPoolName.trim() : undefined,
          initialPoolRange: needsInitialPool
            ? initialPoolRange.trim()
            : undefined,
          initialUsername: !isConfigured ? initialUsername.trim() : undefined,
          initialPassword: !isConfigured ? initialPassword : undefined,
          nameServers,
          ipsecPsk: protocol === 'l2tp' ? ipsecPsk : undefined,
          mtu: parsedMtu,
          maxSessions: parsedMax,
        },
        config,
      ),
    onSuccess: () => {
      showSuccessToast(
        t('l2tp.toasts.settingsSavedTitle', { protocol: protoLabel }),
        t('l2tp.toasts.settingsSavedDesc'),
      );
      void queryClient.invalidateQueries({ queryKey: ['l2tpOverview'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      onOpenChange(false);
    },
    onError: handleError,
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteRemoteAccessServer(protocol),
    onSuccess: () => {
      showSuccessToast(
        t('l2tp.toasts.serverDeletedTitle', { protocol: protoLabel }),
        t('l2tp.toasts.serverDeletedDesc'),
      );
      void queryClient.invalidateQueries({ queryKey: ['l2tpOverview'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      onDeleted?.();
      onOpenChange(false);
    },
    onError: handleError,
  });

  const busy = mutation.isPending || deleteMutation.isPending;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    setSubmitError(null);
    setCliFallback(null);
    if (hasValidationError) return;
    mutation.mutate();
  };

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      title={t(
        isConfigured
          ? 'l2tp.settingsModal.editTitle'
          : 'l2tp.settingsModal.configureTitle',
        { protocol: protoLabel },
      )}
      submitLabel={t(
        isConfigured
          ? 'l2tp.settingsModal.save'
          : 'l2tp.settingsModal.create',
      )}
      cancelLabel={t('l2tp.config.cancel')}
      closeLabel={t('common.close')}
      submitDisabled={busy}
      onSubmit={handleSubmit}
    >
      {submitError && (
        <AlertBanner variant="error" codeBlock={cliFallback ?? undefined}>
          {submitError}
        </AlertBanner>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField
          id="ra-outside-addr"
          label={t('l2tp.settingsModal.outsideAddressLabel')}
          error={touched ? outsideError : undefined}
        >
          <VyosInput
            id="ra-outside-addr"
            value={outsideAddress}
            onChange={(e) => setOutsideAddress(e.target.value)}
            placeholder="203.0.113.1"
            error={Boolean(touched && outsideError)}
          />
        </FormField>

        <FormField
          id="ra-gateway-addr"
          label={t('l2tp.settingsModal.gatewayAddressLabel')}
          error={touched ? gatewayError : undefined}
        >
          <VyosInput
            id="ra-gateway-addr"
            value={gatewayAddress}
            onChange={(e) => setGatewayAddress(e.target.value)}
            placeholder={protocol === 'pptp' ? '10.100.20.1' : '10.100.10.1'}
            error={Boolean(touched && gatewayError)}
          />
        </FormField>
      </div>

      {needsInitialPool ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_1.6fr]">
          <FormField
            id="ra-init-pool-name"
            label={t('l2tp.settingsModal.initialPoolNameLabel')}
            error={touched ? initPoolNameError : undefined}
          >
            <VyosInput
              id="ra-init-pool-name"
              value={initialPoolName}
              onChange={(e) => setInitialPoolName(e.target.value)}
              placeholder={`${protocol}-pool`}
              error={Boolean(touched && initPoolNameError)}
            />
          </FormField>

          <FormField
            id="ra-init-pool-range"
            label={t('l2tp.settingsModal.initialPoolRangeLabel')}
            error={touched ? initPoolRangeError : undefined}
          >
            <VyosInput
              id="ra-init-pool-range"
              value={initialPoolRange}
              onChange={(e) => setInitialPoolRange(e.target.value)}
              placeholder={t('l2tp.settingsModal.initialPoolRangePlaceholder')}
              error={Boolean(touched && initPoolRangeError)}
            />
          </FormField>
        </div>
      ) : (
        <FormField
          id="ra-default-pool"
          label={t('l2tp.settingsModal.defaultPoolLabel')}
        >
          <Select
            value={defaultPool}
            onValueChange={(v) => {
              if (v) setDefaultPool(v);
            }}
          >
            <SelectTrigger
              id="ra-default-pool"
              className={vyosSelectTriggerClass('w-full', 'md')}
            >
              <SelectValue placeholder={defaultPool} />
            </SelectTrigger>
            <SelectContent className={vyosDropdownContentClass('min-w-[220px]')}>
              {pools.map((p) => (
                <SelectItem key={p.name} value={p.name}>
                  {p.name}
                  {p.ranges[0] ? ` (${p.ranges[0]})` : ''}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="mt-1 font-sans text-[12px] text-[#A3AEB3] dark:text-[#676D7C]">
            {t('l2tp.settingsModal.defaultPoolHint')}
          </p>
        </FormField>
      )}

      {!isConfigured && (
        <div className="flex flex-col gap-3 rounded-[6px] border border-[#EAEBED] bg-[#F6F8FA] p-3.5 dark:border-[#454852] dark:bg-[#2A2C33]">
          <div className="flex flex-col gap-0.5">
            <span className="font-sans text-[13px] font-semibold text-[#202027] dark:text-white">
              {t('l2tp.settingsModal.initialUserSection')}
            </span>
            <span className="font-sans text-[12px] text-[#676D7C] dark:text-[#A3AEB3]">
              {t('l2tp.settingsModal.initialUserHint')}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField
              id="ra-init-user"
              label={t('l2tp.settingsModal.initialUsernameLabel')}
              error={touched ? initUserError : undefined}
            >
              <VyosInput
                id="ra-init-user"
                value={initialUsername}
                onChange={(e) => setInitialUsername(e.target.value)}
                placeholder="alice"
                error={Boolean(touched && initUserError)}
              />
            </FormField>

            <FormField
              id="ra-init-password"
              label={t('l2tp.settingsModal.initialPasswordLabel')}
              error={touched ? initPassError : undefined}
            >
              <div className="relative">
                <VyosInput
                  id="ra-init-password"
                  type={showInitPassword ? 'text' : 'password'}
                  value={initialPassword}
                  onChange={(e) => setInitialPassword(e.target.value)}
                  placeholder="••••••••"
                  error={Boolean(touched && initPassError)}
                  className="pr-9"
                />
                <button
                  type="button"
                  onClick={() => setShowInitPassword((prev) => !prev)}
                  aria-label={t(
                    showInitPassword ? 'login.hidePassword' : 'login.showPassword',
                  )}
                  className="absolute top-1/2 right-2.5 flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-[4px] text-[#A3AEB3] transition-colors hover:text-[#303237] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] dark:hover:text-white"
                >
                  {showInitPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
            </FormField>
          </div>
        </div>
      )}

      <FormField
        id="ra-dns-servers"
        label={t('l2tp.settingsModal.nameServersLabel')}
        error={touched ? dnsError : undefined}
      >
        <textarea
          id="ra-dns-servers"
          rows={2}
          value={nameServersRaw}
          onChange={(e) => setNameServersRaw(e.target.value)}
          placeholder={'1.1.1.1\n8.8.8.8'}
          className={`w-full rounded-[4px] border bg-white px-3.5 py-2 font-mono text-[13px] leading-[20px] text-[#303237] placeholder:text-[#A3AEB3] focus-visible:outline-none dark:bg-[#303237] dark:text-white dark:placeholder:text-[#676D7C] ${
            touched && dnsError
              ? 'border-[#F65555] ring-1 ring-inset ring-[#F65555]'
              : 'border-[#D5E0E7] focus-visible:border-[#FF9101] focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[#FF9101] dark:border-[#676D7C]/50'
          }`}
        />
        <p className="mt-1 font-sans text-[12px] text-[#A3AEB3] dark:text-[#676D7C]">
          {t('l2tp.settingsModal.nameServersHint')}
        </p>
      </FormField>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField
          id="ra-mtu"
          label={t('l2tp.settingsModal.mtuLabel')}
          error={touched ? mtuError : undefined}
        >
          <VyosInput
            id="ra-mtu"
            inputMode="numeric"
            value={mtu}
            onChange={(e) => setMtu(e.target.value)}
            placeholder="1400"
            error={Boolean(touched && mtuError)}
          />
        </FormField>

        <FormField
          id="ra-max-sessions"
          label={t('l2tp.settingsModal.maxSessionsLabel')}
          error={touched ? maxError : undefined}
        >
          <VyosInput
            id="ra-max-sessions"
            inputMode="numeric"
            value={maxSessions}
            onChange={(e) => setMaxSessions(e.target.value)}
            placeholder="100"
            error={Boolean(touched && maxError)}
          />
        </FormField>
      </div>

      {protocol === 'l2tp' && (
        <FormField
          id="l2tp-ipsec-psk"
          label={t('l2tp.settingsModal.ipsecPskLabel')}
        >
          <div className="relative">
            <VyosInput
              id="l2tp-ipsec-psk"
              type={showPsk ? 'text' : 'password'}
              value={ipsecPsk}
              onChange={(e) => setIpsecPsk(e.target.value)}
              placeholder={
                config?.hasIpsecPsk
                  ? t('l2tp.settingsModal.pskEditPlaceholder')
                  : t('l2tp.settingsModal.pskPlaceholder')
              }
              className="pr-9"
            />
            <button
              type="button"
              onClick={() => setShowPsk((prev) => !prev)}
              aria-label={t(
                showPsk ? 'login.hidePassword' : 'login.showPassword',
              )}
              className="absolute top-1/2 right-2.5 flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-[4px] text-[#A3AEB3] transition-colors hover:text-[#303237] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] dark:hover:text-white"
            >
              {showPsk ? (
                <EyeOff className="size-4" />
              ) : (
                <Eye className="size-4" />
              )}
            </button>
          </div>
        </FormField>
      )}

      {isConfigured && (
        <div className="flex items-center justify-end border-t border-[#EAEBED] pt-3 dark:border-[#454852]">
          <ConfirmAction
            message={t('l2tp.config.deleteServerConfirm', {
              protocol: protoLabel,
            })}
            confirmLabel={t('l2tp.actions.delete')}
            cancelLabel={t('l2tp.config.cancel')}
            confirmTone="danger"
            ariaLabel={t('l2tp.config.deleteServer', { protocol: protoLabel })}
            hideTooltip
            disabled={busy}
            onConfirm={() => deleteMutation.mutate()}
            triggerClassName="inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-[4px] px-2.5 font-sans text-[13px] font-medium text-[#676D7C] transition-colors hover:bg-[#F65555]/10 hover:text-[#F65555] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] disabled:cursor-not-allowed disabled:opacity-40 dark:text-[#A3AEB3] dark:hover:bg-[#F65555]/15 dark:hover:text-[#FF7070]"
          >
            <Trash2 className="size-3.5" />
            {t('l2tp.config.deleteServer', { protocol: protoLabel })}
          </ConfirmAction>
        </div>
      )}
    </ResponsiveModal>
  );
}
