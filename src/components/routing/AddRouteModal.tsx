import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { AlertCircle } from 'lucide-react';
import { Button } from '@unrealshadow/ui-kit/components/button';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@unrealshadow/ui-kit/components/dialog';
import { toast } from '@unrealshadow/ui-kit/components/sonner';
import {
  WriteApiUnavailableError,
  vyosApi,
} from '@/api/client';
import type { CreateStaticRouteInput } from '@/api/types';
import {
  detectIpFamily,
  isValidIpAddress,
  isValidPrefix,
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

  const gatewayBadge = isBlackhole
    ? t('routing.blackhole')
    : isMatchedInterface
      ? t('routing.interfaceBadge')
      : gwIpCheck.valid
        ? t('routing.nextHopBadge')
        : t('routing.typeBadge');

  const addressBadge =
    addrFamily === 'inet6'
      ? 'IPv6'
      : addrFamily === 'inet'
        ? 'IPv4'
        : t('routing.typeBadge');

  const suggestions = useMemo(() => {
    const q = gwTrimmed.toLowerCase();
    const ifaceItems = interfaces
      .filter((name) => !q || name.toLowerCase().includes(q))
      .map((name) => ({ kind: 'interface' as const, value: name }));
    const bhItem =
      !q || 'blackhole'.includes(q)
        ? [{ kind: 'blackhole' as const, value: 'Blackhole' }]
        : [];
    return [...ifaceItems, ...bhItem];
  }, [interfaces, gwTrimmed]);

  const protocolMismatch =
    Boolean(addrFamily && gwFamily && addrFamily !== gwFamily);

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

  const mutation = useMutation({
    mutationFn: (input: CreateStaticRouteInput) => vyosApi.createStaticRoute(input),
    onSuccess: (_data, input) => {
      toast.success(t('routing.addRouteModal.successTitle'), {
        description: t('routing.addRouteModal.successDesc', { prefix: input.prefix }),
      });
      void queryClient.invalidateQueries({ queryKey: ['routes'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      onOpenChange(false);
    },
    onError: (err) => {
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
    if (metricNum !== undefined && (!Number.isInteger(metricNum) || metricNum < 1 || metricNum > 255)) {
      return;
    }

    mutation.mutate({
      tableId,
      prefix: address.trim(),
      family: addrCheck.family,
      gatewayType: isBlackhole ? 'blackhole' : isMatchedInterface ? 'interface' : 'next-hop',
      gateway: gwTrimmed,
      distance: metricNum,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[4px] bg-white sm:max-w-[584px] dark:bg-[#202027]">
        <form onSubmit={handleSubmit} className="contents">
          <DialogHeader>
            <DialogTitle className="font-heading text-[24px] font-semibold tracking-[-0.02em] text-[#202027] dark:text-white">
              {t('routing.addRouteModal.title')}
            </DialogTitle>
          </DialogHeader>

          <DialogBody className="gap-5">
            {/* Address field */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="route-address"
                className="font-sans text-[13px] font-medium text-[#676D7C] dark:text-[#A3AEB3]"
              >
                {t('routing.addRouteModal.addressLabel')}
              </label>
              <div
                className={`flex h-10 items-center overflow-hidden rounded-[4px] border bg-white transition-colors focus-within:border-[#FF9101] focus-within:ring-2 focus-within:ring-[#FF9101]/25 dark:bg-[#303237] ${
                  addressValidationError
                    ? 'border-[#EB5757]'
                    : 'border-[#D5E0E7] dark:border-[#676D7C]/60'
                }`}
              >
                <span className="flex h-full shrink-0 items-center border-r border-[#D5E0E7] bg-[#F6F8FA] px-3 font-sans text-[12px] font-semibold text-[#676D7C] dark:border-[#454852] dark:bg-[#202027] dark:text-[#A3AEB3]">
                  {addressBadge}
                </span>
                <input
                  id="route-address"
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder={t('routing.addRouteModal.addressPlaceholder')}
                  className="h-full min-w-0 flex-1 bg-transparent px-3 font-mono text-[13px] text-[#202027] placeholder:font-sans placeholder:text-[#A3AEB3] focus:outline-none dark:text-white"
                />
              </div>
              {addressValidationError && (
                <p className="font-sans text-[12px] font-medium text-[#EB5757]">
                  {addressValidationError}
                </p>
              )}
            </div>

            {/* Gateway field with autocomplete */}
            <div className="relative flex flex-col gap-1.5">
              <label
                htmlFor="route-gateway"
                className="font-sans text-[13px] font-medium text-[#676D7C] dark:text-[#A3AEB3]"
              >
                {t('routing.addRouteModal.gatewayLabel')}
              </label>
              <div
                className={`flex h-10 items-center overflow-hidden rounded-[4px] border bg-white transition-colors focus-within:border-[#FF9101] focus-within:ring-2 focus-within:ring-[#FF9101]/25 dark:bg-[#303237] ${
                  gatewayValidationError
                    ? 'border-[#EB5757]'
                    : 'border-[#D5E0E7] dark:border-[#676D7C]/60'
                }`}
              >
                <span className="flex h-full shrink-0 items-center border-r border-[#D5E0E7] bg-[#F6F8FA] px-3 font-sans text-[12px] font-semibold text-[#676D7C] dark:border-[#454852] dark:bg-[#202027] dark:text-[#A3AEB3]">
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
                  className="h-full min-w-0 flex-1 bg-transparent px-3 font-mono text-[13px] text-[#202027] placeholder:font-sans placeholder:text-[#A3AEB3] focus:outline-none dark:text-white"
                />
              </div>

              {showSuggestions && suggestions.length > 0 && (
                <div className="absolute top-[68px] left-0 z-20 max-h-[180px] w-full overflow-y-auto rounded-[4px] border border-[#D5E0E7] bg-white py-1 shadow-[0_4px_16px_rgba(0,0,0,0.08)] dark:border-[#454852] dark:bg-[#303237]">
                  {suggestions.map((item) => (
                    <button
                      key={item.value}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        setGateway(item.value);
                        setShowSuggestions(false);
                      }}
                      className="flex w-full cursor-pointer items-center gap-2.5 px-3 py-2 text-left text-[13px] transition-colors hover:bg-[#FFF5DB] dark:hover:bg-[#4D371F]/60"
                    >
                      <span className="rounded-[3px] bg-[#F3F5F8] px-1.5 py-0.5 font-sans text-[11px] font-semibold text-[#676D7C] dark:bg-[#202027] dark:text-[#A3AEB3]">
                        {item.kind === 'blackhole'
                          ? t('routing.blackhole')
                          : t('routing.interfaceBadge')}
                      </span>
                      <span className="font-mono text-[#202027] dark:text-white">
                        {item.value}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {gatewayValidationError && (
                <p className="font-sans text-[12px] font-medium text-[#EB5757]">
                  {gatewayValidationError}
                </p>
              )}
            </div>

            {/* Metric / Distance field */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="route-metric"
                className="font-sans text-[13px] font-medium text-[#676D7C] dark:text-[#A3AEB3]"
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
                className={`h-10 w-[110px] rounded-[4px] border bg-white px-3 font-mono text-[13px] text-[#202027] placeholder:text-[#A3AEB3] focus:border-[#FF9101] focus:outline-none focus:ring-2 focus:ring-[#FF9101]/25 dark:bg-[#303237] dark:text-white ${
                  metricValidationError
                    ? 'border-[#EB5757]'
                    : 'border-[#D5E0E7] dark:border-[#676D7C]/60'
                }`}
              />
              {metricValidationError && (
                <p className="font-sans text-[12px] font-medium text-[#EB5757]">
                  {metricValidationError}
                </p>
              )}
            </div>

            {/* Submit error / CLI fallback */}
            {submitError && (
              <div
                role="alert"
                className="flex flex-col gap-2 rounded-[4px] border border-[#EB5757]/30 bg-[#EB5757]/10 p-3 text-[13px] text-[#EB5757]"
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
          </DialogBody>

          <DialogFooter className="border-t border-[#D5E0E7] pt-4 dark:border-[#303237]">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="h-9 rounded-[4px] border-[#A3AEB3] px-4 font-sans text-[14px] font-semibold text-[#303237] dark:border-[#676D7C] dark:bg-[#202027] dark:text-white"
            >
              {t('routing.addRouteModal.cancel')}
            </Button>
            <Button
              type="submit"
              disabled={mutation.isPending}
              className="h-9 rounded-[4px] bg-[#FF9101] px-5 font-sans text-[14px] font-semibold text-white hover:bg-[#E68200] disabled:opacity-60"
            >
              {t('routing.addRouteModal.submit')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
