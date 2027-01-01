import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { AuthExpiredError, WriteApiUnavailableError } from '@/api/errors';
import { saveBgpSettings } from '@/api/modules/bgp';
import type { BgpOverviewData } from '@/api/types';
import {
  AlertBanner,
  FormField,
  ResponsiveModal,
  VyosInput,
  showSuccessToast,
} from '@/components/vyos';
import { useAuth } from '@/context/AuthContext';

interface BgpSettingsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  data: BgpOverviewData | undefined;
}

const IPV4_REGEX =
  /^(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)$/;

const IPV4_CIDR_REGEX =
  /^(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\/(?:3[0-2]|[12]?\d)$/;

function isValidIpv6Cidr(value: string): boolean {
  const parts = value.split('/');
  if (parts.length !== 2) return false;
  const prefix = Number(parts[1]);
  if (!Number.isInteger(prefix) || prefix < 0 || prefix > 128) return false;
  return parts[0].includes(':') && /^[0-9a-fA-F:]+$/.test(parts[0]);
}

function splitNetworks(raw: string): string[] {
  return Array.from(
    new Set(
      raw
        .split(/[\s,;]+/)
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  );
}

export function BgpSettingsModal({
  open,
  onOpenChange,
  data,
}: BgpSettingsModalProps) {
  const { t } = useTranslation();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [localAs, setLocalAs] = useState('');
  const [routerId, setRouterId] = useState('');
  const [ipv4NetworksRaw, setIpv4NetworksRaw] = useState('');
  const [ipv6NetworksRaw, setIpv6NetworksRaw] = useState('');
  const [touched, setTouched] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [cliFallback, setCliFallback] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setLocalAs(data?.localAs ? String(data.localAs) : '');
      setRouterId(
        data?.configRouterId ||
          (data?.routerId && data.routerId !== '—' ? data.routerId : ''),
      );
      setIpv4NetworksRaw((data?.ipv4Networks ?? []).join('\n'));
      setIpv6NetworksRaw((data?.ipv6Networks ?? []).join('\n'));
      setTouched(false);
      setSubmitError(null);
      setCliFallback(null);
    }
  }, [open, data]);

  const parsedAs = /^\d+$/.test(localAs.trim()) ? Number(localAs.trim()) : NaN;
  const asError =
    !Number.isInteger(parsedAs) || parsedAs < 1 || parsedAs > 4294967295
      ? t('bgp.settingsModal.errors.invalidAs')
      : undefined;

  const trimmedRid = routerId.trim();
  const routerIdError =
    trimmedRid && !IPV4_REGEX.test(trimmedRid)
      ? t('bgp.settingsModal.errors.invalidRouterId')
      : undefined;

  const ipv4Networks = splitNetworks(ipv4NetworksRaw);
  const invalidV4Net = ipv4Networks.find((n) => !IPV4_CIDR_REGEX.test(n));
  const v4NetError = invalidV4Net
    ? t('bgp.settingsModal.errors.invalidIpv4Network', { value: invalidV4Net })
    : undefined;

  const ipv6Networks = splitNetworks(ipv6NetworksRaw);
  const invalidV6Net = ipv6Networks.find((n) => !isValidIpv6Cidr(n));
  const v6NetError = invalidV6Net
    ? t('bgp.settingsModal.errors.invalidIpv6Network', { value: invalidV6Net })
    : undefined;

  const hasValidationError = Boolean(
    asError || routerIdError || v4NetError || v6NetError,
  );

  const mutation = useMutation({
    mutationFn: () =>
      saveBgpSettings(
        {
          localAs: parsedAs,
          routerId: trimmedRid,
          ipv4Networks,
          ipv6Networks,
        },
        {
          routerId: data?.configRouterId,
          ipv4Networks: data?.ipv4Networks,
          ipv6Networks: data?.ipv6Networks,
        },
      ),
    onSuccess: () => {
      showSuccessToast(
        t('bgp.toasts.settingsSavedTitle'),
        t('bgp.toasts.settingsSavedDesc', { as: parsedAs }),
      );
      void queryClient.invalidateQueries({ queryKey: ['bgpOverview'] });
      void queryClient.invalidateQueries({ queryKey: ['bgpRoutes'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      onOpenChange(false);
    },
    onError: (err) => {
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
            : t('bgp.settingsModal.errors.saveFailed'),
        );
        setCliFallback(null);
      }
    },
  });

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
      title={t('bgp.settingsModal.title')}
      submitLabel={t('bgp.settingsModal.save')}
      cancelLabel={t('bgp.config.cancel')}
      closeLabel={t('common.close')}
      submitDisabled={mutation.isPending}
      onSubmit={handleSubmit}
    >
      {submitError && (
        <AlertBanner variant="error" codeBlock={cliFallback ?? undefined}>
          {submitError}
        </AlertBanner>
      )}

      <FormField
        id="bgp-local-as"
        label={t('bgp.settingsModal.localAsLabel')}
        error={touched ? asError : undefined}
      >
        <VyosInput
          id="bgp-local-as"
          inputMode="numeric"
          value={localAs}
          onChange={(e) => setLocalAs(e.target.value)}
          placeholder="64517"
          error={Boolean(touched && asError)}
        />
      </FormField>

      <FormField
        id="bgp-router-id"
        label={t('bgp.settingsModal.routerIdLabel')}
        error={touched ? routerIdError : undefined}
      >
        <VyosInput
          id="bgp-router-id"
          value={routerId}
          onChange={(e) => setRouterId(e.target.value)}
          placeholder="10.0.0.1"
          error={Boolean(touched && routerIdError)}
        />
      </FormField>

      <FormField
        id="bgp-ipv4-networks"
        label={t('bgp.settingsModal.ipv4NetworksLabel')}
        error={touched ? v4NetError : undefined}
      >
        <textarea
          id="bgp-ipv4-networks"
          rows={3}
          value={ipv4NetworksRaw}
          onChange={(e) => setIpv4NetworksRaw(e.target.value)}
          placeholder={'10.200.1.0/24\n192.0.2.0/24'}
          className={`w-full rounded-[4px] border bg-white px-3.5 py-2 font-mono text-[13px] leading-[20px] text-[#303237] placeholder:text-[#A3AEB3] focus-visible:outline-none dark:bg-[#303237] dark:text-white dark:placeholder:text-[#676D7C] ${
            touched && v4NetError
              ? 'border-[#F65555] ring-1 ring-inset ring-[#F65555]'
              : 'border-[#D5E0E7] focus-visible:border-[#FF9101] focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[#FF9101] dark:border-[#676D7C]/50'
          }`}
        />
        <p className="mt-1 font-sans text-[12px] text-[#A3AEB3] dark:text-[#676D7C]">
          {t('bgp.settingsModal.networksHint')}
        </p>
      </FormField>

      <FormField
        id="bgp-ipv6-networks"
        label={t('bgp.settingsModal.ipv6NetworksLabel')}
        error={touched ? v6NetError : undefined}
      >
        <textarea
          id="bgp-ipv6-networks"
          rows={2}
          value={ipv6NetworksRaw}
          onChange={(e) => setIpv6NetworksRaw(e.target.value)}
          placeholder="2001:db8::/48"
          className={`w-full rounded-[4px] border bg-white px-3.5 py-2 font-mono text-[13px] leading-[20px] text-[#303237] placeholder:text-[#A3AEB3] focus-visible:outline-none dark:bg-[#303237] dark:text-white dark:placeholder:text-[#676D7C] ${
            touched && v6NetError
              ? 'border-[#F65555] ring-1 ring-inset ring-[#F65555]'
              : 'border-[#D5E0E7] focus-visible:border-[#FF9101] focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[#FF9101] dark:border-[#676D7C]/50'
          }`}
        />
      </FormField>
    </ResponsiveModal>
  );
}
