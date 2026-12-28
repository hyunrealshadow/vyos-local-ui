import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { HelpCircle } from 'lucide-react';
import { AuthExpiredError, WriteApiUnavailableError } from '@/api/errors';
import { createStaticRoute } from '@/api/modules/routing';
import {
  ActionTooltip,
  AlertBanner,
  FormField,
  ResponsiveModal,
  VyosInput,
  showSuccessToast,
  vyosDropdownContentClass,
  vyosFieldShellClass,
} from '@/components/vyos';
import { useAuth } from '@/context/AuthContext';
import type { CreateStaticRouteInput } from '@/api/types';
import {
  detectIpFamily,
  isValidIpAddress,
  isValidPrefix,
  normalizeRoutePrefix,
} from './utils';

interface AddRouteModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tableId: number;
  vrfName?: string;
  interfaces: string[];
}

export function AddRouteModal({
  open,
  onOpenChange,
  tableId,
  vrfName,
  interfaces,
}: AddRouteModalProps) {
  const { t } = useTranslation();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [address, setAddress] = useState('');
  const [gateway, setGateway] = useState('');
  const [metric, setMetric] = useState('1');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [cliFallback, setCliFallback] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (open) {
      setAddress('');
      setGateway('');
      setMetric('1');
      setShowSuggestions(false);
      setSubmitError(null);
      setCliFallback(null);
      setTouched(false);
    }
  }, [open]);

  const addrFamily = detectIpFamily(address);
  const gwTrimmed = gateway.trim();
  const isBlackhole = gwTrimmed.toLowerCase() === 'blackhole';
  const isMatchedInterface = interfaces.includes(gwTrimmed);
  const gwIpCheck = isValidIpAddress(gwTrimmed);
  const gwFamily = !isBlackhole && !isMatchedInterface ? detectIpFamily(gwTrimmed) : null;

  const isAddrPlaceholder = !addrFamily;
  const addressBadge =
    addrFamily === 'inet6'
      ? 'IPv6'
      : addrFamily === 'inet'
        ? 'IPv4'
        : t('routing.typeBadge');

  const isGwPlaceholder = !isBlackhole && !isMatchedInterface && !gwIpCheck.valid;
  const gatewayBadge = isBlackhole
    ? t('routing.blackhole')
    : isMatchedInterface
      ? t('routing.interfaceBadge')
      : gwIpCheck.valid
        ? t('routing.nextHopBadge')
        : t('routing.typeBadge');

  const interfaceSuggestions = useMemo(() => {
    const q = gwTrimmed.toLowerCase();
    return interfaces.filter((name) => !q || name.toLowerCase().includes(q));
  }, [interfaces, gwTrimmed]);

  const showBlackholeOption =
    !gwTrimmed.toLowerCase() || 'blackhole'.includes(gwTrimmed.toLowerCase());

  const protocolMismatch = Boolean(addrFamily && gwFamily && addrFamily !== gwFamily);

  const addressValidationError = (() => {
    if (!touched) return null;
    const check = isValidPrefix(address);
    if (!check.valid) return t('routing.addRouteModal.invalidAddress');
    return null;
  })();

  const gatewayValidationError = (() => {
    if (protocolMismatch) return t('routing.addRouteModal.protocolMismatch');
    if (!touched) return null;
    if (!gwTrimmed) return t('routing.addRouteModal.invalidGateway');
    if (!isBlackhole && !isMatchedInterface && !gwIpCheck.valid) {
      return t('routing.addRouteModal.invalidGateway');
    }
    return null;
  })();

  const metricValidationError = (() => {
    if (!touched || !metric.trim()) return null;
    const n = Number(metric);
    if (!Number.isInteger(n) || n < 1 || n > 255) {
      return t('routing.addRouteModal.invalidMetric');
    }
    return null;
  })();

  const isFormReady = (() => {
    const addrCheck = isValidPrefix(address);
    if (!addrCheck.valid || !addrCheck.family) return false;
    if (protocolMismatch) return false;
    if (!gwTrimmed || (!isBlackhole && !isMatchedInterface && !gwIpCheck.valid)) return false;
    if (metric.trim()) {
      const n = Number(metric);
      if (!Number.isInteger(n) || n < 1 || n > 255) return false;
    }
    return true;
  })();

  const renderHighlightedName = (name: string) => {
    const q = gwTrimmed.toLowerCase();
    if (!q) {
      return (
        <span className="font-sans text-[14px] font-medium tracking-[-0.04em] text-[#676D7C] dark:text-[#D5E0E7]">
          {name}
        </span>
      );
    }
    const idx = name.toLowerCase().indexOf(q);
    if (idx === -1) {
      return (
        <span className="font-sans text-[14px] font-medium tracking-[-0.04em] text-[#676D7C] dark:text-[#D5E0E7]">
          {name}
        </span>
      );
    }
    const before = name.slice(0, idx);
    const match = name.slice(idx, idx + q.length);
    const after = name.slice(idx + q.length);
    return (
      <span className="font-sans text-[14px] font-medium tracking-[-0.04em] text-[#676D7C] dark:text-[#D5E0E7]">
        {before}
        <span className="text-[#FF9101]">{match}</span>
        {after}
      </span>
    );
  };

  const mutation = useMutation({
    mutationFn: (input: CreateStaticRouteInput) => createStaticRoute(input),
    onSuccess: (_data, input) => {
      showSuccessToast(
        t('routing.addRouteModal.successTitle'),
        t('routing.addRouteModal.successDesc', { prefix: input.prefix }),
      );
      void queryClient.invalidateQueries({ queryKey: ['routes'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      onOpenChange(false);
    },
    onError: (err) => {
      if (err instanceof AuthExpiredError) {
        onOpenChange(false);
        logout();
        void navigate({ to: '/login', replace: true });
        return;
      }
      if (err instanceof WriteApiUnavailableError) {
        setSubmitError(t('routing.writeApiUnavailable'));
        setCliFallback(err.commands.join('\n'));
      } else {
        setSubmitError(err instanceof Error ? err.message : 'Unknown error');
        setCliFallback(null);
      }
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    setSubmitError(null);
    setCliFallback(null);

    const addrCheck = isValidPrefix(address);
    if (!addrCheck.valid || !addrCheck.family) return;
    if (protocolMismatch) return;
    if (!gwTrimmed || (!isBlackhole && !isMatchedInterface && !gwIpCheck.valid)) return;

    const metricNum = metric.trim() ? Number(metric) : undefined;
    if (
      metricNum !== undefined &&
      (!Number.isInteger(metricNum) || metricNum < 1 || metricNum > 255)
    ) {
      return;
    }

    mutation.mutate({
      tableId,
      ...(vrfName ? { vrfName } : {}),
      prefix: normalizeRoutePrefix(address, addrCheck.family),
      family: addrCheck.family,
      gatewayType: isBlackhole
        ? 'blackhole'
        : isMatchedInterface
          ? 'interface'
          : 'next-hop',
      gateway: gwTrimmed,
      distance: metricNum,
    });
  };

  const badgeClass = (isError: boolean, isPlaceholder: boolean) =>
    `ml-[9px] flex h-6 shrink-0 items-center rounded-[2px] px-[7px] font-sans text-[12px] font-medium tracking-[-0.04em] ${
      isError
        ? 'bg-[#F65555]/20 text-[#303237] dark:text-white'
        : isPlaceholder
          ? 'bg-[#FFF5DB] text-[#676D7C] dark:bg-[#FFBF12]/20 dark:text-[#A3AEB3]'
          : 'bg-[#FFF5DB] text-[#303237] dark:bg-[#FFBF12]/20 dark:text-white'
    }`;

  const helpTooltip = (
    <ActionTooltip
      content={t('routing.addRouteModal.helpTooltip')}
      side="left"
      className="max-w-[260px]"
    >
      <button
        type="button"
        aria-label="Route format help"
        className="flex size-5 cursor-help items-center justify-center text-[#A3AEB3] dark:text-[#676D7C]"
      >
        <HelpCircle className="size-4" />
      </button>
    </ActionTooltip>
  );

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      title={t('routing.addRouteModal.title')}
      submitLabel={t('routing.addRouteModal.submit')}
      cancelLabel={t('routing.addRouteModal.cancel')}
      closeLabel={t('common.close')}
      submitDisabled={mutation.isPending || !isFormReady}
      onSubmit={handleSubmit}
      footerExtra={helpTooltip}
    >
      {/* Address */}
      <FormField
        id="route-address"
        label={t('routing.addRouteModal.addressLabel')}
        error={addressValidationError ?? undefined}
      >
        <div
          className={vyosFieldShellClass({
            error: Boolean(addressValidationError),
            focusWithin: true,
            className: 'flex items-center',
          })}
        >
          <span className={badgeClass(Boolean(addressValidationError), isAddrPlaceholder)}>
            {addressBadge}
          </span>
          <input
            id="route-address"
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder={t('routing.addRouteModal.addressPlaceholder')}
            className="h-full min-w-0 flex-1 bg-transparent px-[9px] font-sans text-[14px] font-medium tracking-[-0.04em] text-[#303237] placeholder:text-[#A3AEB3] focus:outline-none dark:text-[#F3F5F8] dark:placeholder:text-[#A3AEB3]"
          />
        </div>
      </FormField>

      {/* Gateway with autocomplete */}
      <FormField
        id="route-gateway"
        label={t('routing.addRouteModal.gatewayLabel')}
        error={gatewayValidationError ?? undefined}
        className="relative"
      >
        <div
          className={vyosFieldShellClass({
            error: Boolean(gatewayValidationError),
            focusWithin: true,
            className: 'flex items-center',
          })}
        >
          <span className={badgeClass(Boolean(gatewayValidationError), isGwPlaceholder)}>
            {gatewayBadge}
          </span>
          <input
            id="route-gateway"
            type="text"
            value={gateway}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => window.setTimeout(() => setShowSuggestions(false), 150)}
            onChange={(e) => {
              setGateway(e.target.value);
              setShowSuggestions(true);
            }}
            placeholder={t('routing.addRouteModal.gatewayPlaceholder')}
            className="h-full min-w-0 flex-1 bg-transparent px-[9px] font-sans text-[14px] font-medium tracking-[-0.04em] text-[#303237] placeholder:text-[#A3AEB3] focus:outline-none dark:text-[#F3F5F8] dark:placeholder:text-[#A3AEB3]"
          />
        </div>

        {showSuggestions && (interfaceSuggestions.length > 0 || showBlackholeOption) && (
          <div
            className={vyosDropdownContentClass(
              'absolute top-[63px] left-0 z-40 max-h-[208px] w-full overflow-y-auto py-2',
            )}
          >
            {interfaceSuggestions.map((iface) => (
              <button
                key={iface}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setGateway(iface);
                  setShowSuggestions(false);
                }}
                className="flex h-[34px] w-full cursor-pointer items-center gap-2 px-[18px] text-left transition-colors hover:bg-[#F3F5F8] dark:hover:bg-[#F3F5F8]/10"
              >
                <span className="flex h-6 shrink-0 items-center rounded-[2px] bg-[#FFF5DB] px-[7px] font-sans text-[12px] font-medium tracking-[-0.04em] text-[#303237] dark:bg-[#FFBF12]/20 dark:text-white">
                  {t('routing.interfaceBadge')}
                </span>
                {renderHighlightedName(iface)}
              </button>
            ))}
            {interfaceSuggestions.length > 0 && showBlackholeOption && (
              <div className="my-2 h-px w-full bg-[#D5E0E7] dark:bg-[#454852]" />
            )}
            {showBlackholeOption && (
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setGateway('Blackhole');
                  setShowSuggestions(false);
                }}
                className="flex h-[34px] w-full cursor-pointer items-center px-[18px] text-left font-sans text-[14px] font-medium tracking-[-0.04em] text-[#676D7C] transition-colors hover:bg-[#F3F5F8] dark:text-[#D5E0E7] dark:hover:bg-[#F3F5F8]/10"
              >
                {t('routing.blackhole')}
              </button>
            )}
          </div>
        )}
      </FormField>

      {/* Metric */}
      <FormField
        id="route-metric"
        label={t('routing.addRouteModal.metricLabel')}
        error={metricValidationError ?? undefined}
      >
        <VyosInput
          id="route-metric"
          type="number"
          min={1}
          max={255}
          error={Boolean(metricValidationError)}
          value={metric}
          onChange={(e) => setMetric(e.target.value)}
          placeholder={t('routing.addRouteModal.metricPlaceholder')}
          className="w-[99px] px-[18px]"
        />
      </FormField>

      {/* Submit error / CLI fallback */}
      {submitError && (
        <AlertBanner variant="error" codeBlock={cliFallback ?? undefined}>
          {submitError}
        </AlertBanner>
      )}
    </ResponsiveModal>
  );
}
