import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { AlertCircle, HelpCircle, X } from 'lucide-react';
import { Button } from '@unrealshadow/ui-kit/components/button';
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from '@unrealshadow/ui-kit/components/dialog';
import {
  Sheet,
  SheetContent,
  SheetTitle,
} from '@unrealshadow/ui-kit/components/sheet';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@unrealshadow/ui-kit/components/tooltip';
import { AuthExpiredError, WriteApiUnavailableError, vyosApi } from '@/api/client';
import { useAuth } from '@/context/AuthContext';
import { useIsMobile } from '@/hooks/useMediaQuery';
import type { CreateStaticRouteInput } from '@/api/types';
import { showRouteSuccessToast } from './RouteToast';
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
  interfaces: string[];
}

export function AddRouteModal({
  open,
  onOpenChange,
  tableId,
  interfaces,
}: AddRouteModalProps) {
  const { t } = useTranslation();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isMobile = useIsMobile();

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
    mutationFn: (input: CreateStaticRouteInput) => vyosApi.createStaticRoute(input),
    onSuccess: (_data, input) => {
      showRouteSuccessToast(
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

  const fieldsContent = (
    <div className={isMobile ? 'flex flex-col gap-4' : 'mt-7 flex flex-col gap-5'}>
      {/* Address */}
      <div className="flex flex-col">
        <label
          htmlFor="route-address"
          className="mb-1 font-sans text-[14px] font-medium leading-[16px] tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]"
        >
          {t('routing.addRouteModal.addressLabel')}
        </label>
        <div
          className={`flex h-10 items-center rounded-[4px] border transition-colors ${
            addressValidationError
              ? 'border-2 border-[#F65555] bg-[#F65555]/[0.06]'
              : 'border-[#D5E0E7] bg-white dark:border-[#676D7C]/50 focus-within:border-[#FF9101] dark:focus-within:border-[#FF9101] focus-within:ring-1 focus-within:ring-inset focus-within:ring-[#FF9101] dark:bg-[#303237]'
          }`}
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
        {addressValidationError && (
          <p className="mt-1 font-sans text-[12px] font-normal tracking-[-0.04em] text-[#F65555]">
            {addressValidationError}
          </p>
        )}
      </div>

      {/* Gateway with autocomplete */}
      <div className="relative flex flex-col">
        <label
          htmlFor="route-gateway"
          className="mb-1 font-sans text-[14px] font-medium leading-[16px] tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]"
        >
          {t('routing.addRouteModal.gatewayLabel')}
        </label>
        <div
          className={`flex h-10 items-center rounded-[4px] border transition-colors ${
            gatewayValidationError
              ? 'border-2 border-[#F65555] bg-[#F65555]/[0.06]'
              : 'border-[#D5E0E7] bg-white dark:border-[#676D7C]/50 focus-within:border-[#FF9101] dark:focus-within:border-[#FF9101] focus-within:ring-1 focus-within:ring-inset focus-within:ring-[#FF9101] dark:bg-[#303237]'
          }`}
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
          <div className="absolute top-[63px] left-0 z-40 max-h-[208px] w-full overflow-y-auto rounded-[4px] border border-[#D5E0E7] bg-white py-2 shadow-[0_4px_16px_rgba(0,0,0,0.08)] dark:border-[#454852] dark:bg-[#303237]">
            {interfaceSuggestions.map((iface) => (
              <button
                key={iface}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setGateway(iface);
                  setShowSuggestions(false);
                }}
                className="flex h-[34px] w-full cursor-pointer items-center gap-2 px-[18px] text-left transition-colors hover:bg-[#F3F5F8] dark:hover:bg-[#202027]/60"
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
                className="flex h-[34px] w-full cursor-pointer items-center px-[18px] text-left font-sans text-[14px] font-medium tracking-[-0.04em] text-[#676D7C] transition-colors hover:bg-[#F3F5F8] dark:text-[#D5E0E7] dark:hover:bg-[#202027]/60"
              >
                {t('routing.blackhole')}
              </button>
            )}
          </div>
        )}

        {gatewayValidationError && (
          <p className="mt-1 font-sans text-[12px] font-normal tracking-[-0.04em] text-[#F65555]">
            {gatewayValidationError}
          </p>
        )}
      </div>

      {/* Metric */}
      <div className="flex flex-col">
        <label
          htmlFor="route-metric"
          className="mb-1 font-sans text-[14px] font-medium leading-[16px] tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]"
        >
          {t('routing.addRouteModal.metricLabel')}
        </label>
        <input
          id="route-metric"
          type="number"
          min={1}
          max={255}
          value={metric}
          onChange={(e) => setMetric(e.target.value)}
          placeholder={t('routing.addRouteModal.metricPlaceholder')}
          className={`h-10 w-[99px] rounded-[4px] border px-[18px] font-sans text-[14px] font-medium tracking-[-0.04em] text-[#303237] placeholder:text-[#A3AEB3] focus:outline-none dark:text-[#F3F5F8] dark:placeholder:text-[#676D7C] ${
            metricValidationError
              ? 'border-2 border-[#F65555] bg-[#F65555]/[0.06]'
              : 'border-[#D5E0E7] bg-white dark:border-[#676D7C]/50 focus:border-[#FF9101] dark:focus:border-[#FF9101] focus:ring-1 focus:ring-inset focus:ring-[#FF9101] dark:bg-[#303237]'
          }`}
        />
        {metricValidationError && (
          <p className="mt-1 font-sans text-[12px] font-normal tracking-[-0.04em] text-[#F65555]">
            {metricValidationError}
          </p>
        )}
      </div>

      {/* Submit error / CLI fallback */}
      {submitError && (
        <div
          role="alert"
          className="flex flex-col gap-2 rounded-[4px] border border-[#F65555]/30 bg-[#F65555]/10 p-3 text-[13px] text-[#F65555]"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <span>{submitError}</span>
          </div>
          {cliFallback && (
            <pre className="overflow-x-auto rounded-[4px] bg-[#202027] p-2.5 font-mono text-[12px] text-[#FFBF12]">
              {cliFallback}
            </pre>
          )}
        </div>
      )}
    </div>
  );

  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="bottom"
          showCloseButton={false}
          className="flex max-h-[90vh] flex-col gap-0 overflow-visible rounded-t-[8px] border-t border-[#D5E0E7] bg-white p-0 dark:border-[#676D7C]/30 dark:bg-[#202027]"
        >
          <form onSubmit={handleSubmit} className="flex flex-col">
            <div className="flex items-center justify-between border-b border-[#D5E0E7] px-5 py-3.5 dark:border-[#676D7C]/30">
              <SheetTitle className="font-heading text-[18px] font-semibold tracking-[-0.04em] text-[#303237] dark:text-white">
                {t('routing.addRouteModal.title')}
              </SheetTitle>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                aria-label={t('common.close')}
                className="flex size-6 cursor-pointer items-center justify-center rounded-full bg-[#F3F5F8] text-[#676D7C] dark:bg-[#303237] dark:text-[#A3AEB3]"
              >
                <X className="size-3.5" strokeWidth={2.5} />
              </button>
            </div>

            <div className="px-5 py-4">{fieldsContent}</div>

            <div className="grid grid-cols-2 gap-2.5 border-t border-[#D5E0E7] px-5 pt-3.5 pb-5 dark:border-[#303237]">
              <Button
                type="submit"
                disabled={mutation.isPending || !isFormReady}
                className="h-10 rounded-[4px] bg-[#FF9101] font-sans text-[16px] font-semibold tracking-[-0.02em] text-white hover:bg-[#E68200] disabled:bg-[#FF9101]/35 disabled:opacity-100"
              >
                {t('routing.addRouteModal.submit')}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="h-10 rounded-[4px] border-2 border-[#A3AEB3] bg-white font-sans text-[16px] font-semibold tracking-[-0.02em] text-[#303237] shadow-none hover:bg-[#F6F8FA] dark:border-[#676D7C] dark:bg-[#202027] dark:text-white dark:hover:bg-[#303237]"
              >
                {t('routing.addRouteModal.cancel')}
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="overflow-visible rounded-[4px] border-0 bg-white p-0 shadow-[0_8px_32px_rgba(0,0,0,0.16)] ring-0 sm:max-w-[584px] dark:bg-[#202027] [&>div]:gap-0 [&>div]:p-0"
      >
        <form onSubmit={handleSubmit} className="relative flex flex-col">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label={t('common.close')}
            className="absolute top-7 right-6 flex size-8 cursor-pointer items-center justify-center rounded-full bg-[#F3F5F8] text-[#676D7C] transition-colors hover:bg-[#E7ECF1] hover:text-[#202027] sm:top-8 sm:right-10 dark:bg-[#303237] dark:text-[#A3AEB3] dark:hover:bg-[#3C3F47] dark:hover:text-white"
          >
            <X className="size-4" strokeWidth={2.25} />
          </button>

          <div className="px-6 pt-8 pb-8 sm:px-16 sm:pt-10 sm:pb-10">
            <DialogTitle className="font-heading text-[28px] font-semibold leading-[1.2] tracking-[-0.5px] text-[#303237] dark:text-white">
              {t('routing.addRouteModal.title')}
            </DialogTitle>

            {fieldsContent}
          </div>

          <div className="flex h-[96px] items-center justify-between border-t border-[#D5E0E7] px-6 sm:px-16 dark:border-[#303237]">
            <div className="flex items-center gap-5">
              <Button
                type="submit"
                disabled={mutation.isPending || !isFormReady}
                className="h-10 rounded-[4px] bg-[#FF9101] px-4 font-sans text-[16px] font-semibold tracking-[-0.02em] text-white hover:bg-[#E68200] disabled:bg-[#FF9101]/35 disabled:opacity-100"
              >
                {t('routing.addRouteModal.submit')}
              </Button>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="cursor-pointer bg-transparent p-0 font-sans text-[14px] font-semibold tracking-[-0.04em] text-[#303237] transition-colors hover:text-[#FF9101] dark:text-[#D5E0E7] dark:hover:text-white"
              >
                {t('routing.addRouteModal.cancel')}
              </button>
            </div>

            <Tooltip>
              <TooltipTrigger
                render={
                  <button
                    type="button"
                    aria-label="Route format help"
                    className="flex size-5 cursor-help items-center justify-center text-[#A3AEB3] dark:text-[#676D7C]"
                  />
                }
              >
                <HelpCircle className="size-4" />
              </TooltipTrigger>
              <TooltipContent side="left" className="max-w-[260px]">
                {t('routing.addRouteModal.helpTooltip')}
              </TooltipContent>
            </Tooltip>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
