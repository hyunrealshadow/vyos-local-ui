import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@unrealshadow/ui-kit/components/select';
import { AuthExpiredError, WriteApiUnavailableError } from '@/api/errors';
import { saveClientIpPool } from '@/api/modules/l2tp';
import type { L2tpIpPoolItem, L2tpProtocol } from '@/api/types';
import {
  AlertBanner,
  FormField,
  ResponsiveModal,
  VyosCheckbox,
  VyosInput,
  showSuccessToast,
  vyosDropdownContentClass,
  vyosSelectTriggerClass,
} from '@/components/vyos';
import { useAuth } from '@/context/AuthContext';

interface L2tpPoolModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pool: L2tpIpPoolItem | null;
  defaultProtocol: L2tpProtocol;
  l2tpConfigured: boolean;
  pptpConfigured: boolean;
  allPools: L2tpIpPoolItem[];
}

const NAME_REGEX = /^[A-Za-z0-9._-]+$/;

const IPV4_CIDR_REGEX =
  /^(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\/(?:3[0-2]|[12]?\d)$/;

const POOL_RANGE_REGEX =
  /^(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)-(?:(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3})?(?:25[0-5]|2[0-4]\d|1?\d?\d)$/;

function splitRanges(raw: string): string[] {
  return Array.from(
    new Set(
      raw
        .split(/[\r\n,;]+/)
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  );
}

function isValidRange(spec: string): boolean {
  return POOL_RANGE_REGEX.test(spec) || IPV4_CIDR_REGEX.test(spec);
}

function wouldCreateCycle(
  candidateNextName: string,
  currentPoolName: string,
  protocolPools: L2tpIpPoolItem[],
): boolean {
  if (!currentPoolName) return false;
  const visited = new Set<string>([currentPoolName]);
  let cursor = candidateNextName;
  while (cursor) {
    if (visited.has(cursor)) return true;
    visited.add(cursor);
    const entry = protocolPools.find((p) => p.name === cursor);
    cursor = entry?.nextPool ?? '';
  }
  return false;
}

const NONE_VALUE = '__none__';

export function L2tpPoolModal({
  open,
  onOpenChange,
  pool,
  defaultProtocol,
  l2tpConfigured,
  pptpConfigured,
  allPools,
}: L2tpPoolModalProps) {
  const { t } = useTranslation();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const isEdit = Boolean(pool);
  const canChooseProtocol = !isEdit && l2tpConfigured && pptpConfigured;

  const [protocol, setProtocol] = useState<L2tpProtocol>(defaultProtocol);
  const [name, setName] = useState('');
  const [rangesRaw, setRangesRaw] = useState('');
  const [nextPool, setNextPool] = useState('');
  const [setAsDefault, setSetAsDefault] = useState(false);
  const [touched, setTouched] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [cliFallback, setCliFallback] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      if (pool) {
        setProtocol(pool.protocol);
        setName(pool.name);
        setRangesRaw(pool.ranges.join('\n'));
        setNextPool(pool.nextPool);
        setSetAsDefault(pool.isDefault);
      } else {
        const initialProto: L2tpProtocol =
          defaultProtocol === 'pptp' && pptpConfigured
            ? 'pptp'
            : l2tpConfigured
              ? 'l2tp'
              : 'pptp';
        setProtocol(initialProto);
        setName('');
        setRangesRaw('');
        setNextPool('');
        const protoCount = allPools.filter((p) => p.protocol === initialProto).length;
        setSetAsDefault(protoCount === 0);
      }
      setTouched(false);
      setSubmitError(null);
      setCliFallback(null);
    }
  }, [open, pool, defaultProtocol, l2tpConfigured, pptpConfigured, allPools]);

  const protocolPools = useMemo(
    () => allPools.filter((p) => p.protocol === protocol),
    [allPools, protocol],
  );

  const nextPoolCandidates = useMemo(() => {
    const trimmedName = name.trim();
    return protocolPools.filter((p) => {
      if (p.name === trimmedName) return false;
      if (isEdit && wouldCreateCycle(p.name, pool?.name ?? '', protocolPools)) {
        return false;
      }
      return true;
    });
  }, [protocolPools, name, isEdit, pool]);

  const trimmedName = name.trim();
  const nameError = !NAME_REGEX.test(trimmedName)
    ? t('l2tp.poolModal.errors.invalidName')
    : !isEdit && protocolPools.some((p) => p.name === trimmedName)
      ? t('l2tp.poolModal.errors.nameExists')
      : undefined;

  const ranges = splitRanges(rangesRaw);
  const invalidRange = ranges.find((r) => !isValidRange(r));
  const rangesError =
    ranges.length === 0
      ? t('l2tp.poolModal.errors.emptyRanges')
      : invalidRange
        ? t('l2tp.poolModal.errors.invalidRange', { value: invalidRange })
        : undefined;

  const hasValidationError = Boolean(nameError || rangesError);

  const mutation = useMutation({
    mutationFn: () =>
      saveClientIpPool(
        {
          protocol,
          name: trimmedName,
          ranges,
          nextPool: nextPool && nextPool !== NONE_VALUE ? nextPool : '',
          setAsDefault,
        },
        pool ?? undefined,
      ),
    onSuccess: () => {
      showSuccessToast(
        t(isEdit ? 'l2tp.toasts.poolUpdatedTitle' : 'l2tp.toasts.poolAddedTitle'),
        t(isEdit ? 'l2tp.toasts.poolUpdatedDesc' : 'l2tp.toasts.poolAddedDesc', {
          name: trimmedName,
        }),
      );
      void queryClient.invalidateQueries({ queryKey: ['l2tpOverview'] });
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
            : t('l2tp.poolModal.errors.saveFailed'),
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
      title={t(isEdit ? 'l2tp.poolModal.editTitle' : 'l2tp.poolModal.addTitle')}
      submitLabel={t(isEdit ? 'l2tp.poolModal.save' : 'l2tp.poolModal.add')}
      cancelLabel={t('l2tp.config.cancel')}
      closeLabel={t('common.close')}
      submitDisabled={mutation.isPending}
      onSubmit={handleSubmit}
    >
      {submitError && (
        <AlertBanner variant="error" codeBlock={cliFallback ?? undefined}>
          {submitError}
        </AlertBanner>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[140px_1fr]">
        <FormField
          id="pool-protocol"
          label={t('l2tp.poolModal.protocolLabel')}
        >
          <Select
            disabled={!canChooseProtocol}
            value={protocol}
            onValueChange={(v) => {
              if (v === 'l2tp' || v === 'pptp') {
                setProtocol(v);
                setNextPool('');
                const count = allPools.filter((p) => p.protocol === v).length;
                setSetAsDefault(count === 0);
              }
            }}
          >
            <SelectTrigger
              id="pool-protocol"
              className={vyosSelectTriggerClass('w-full', 'md')}
            >
              <SelectValue>{protocol.toUpperCase()}</SelectValue>
            </SelectTrigger>
            <SelectContent className={vyosDropdownContentClass('min-w-[140px]')}>
              <SelectItem value="l2tp">L2TP</SelectItem>
              <SelectItem value="pptp">PPTP</SelectItem>
            </SelectContent>
          </Select>
        </FormField>

        <FormField
          id="pool-name"
          label={t('l2tp.poolModal.nameLabel')}
          error={touched ? nameError : undefined}
        >
          <VyosInput
            id="pool-name"
            value={name}
            disabled={isEdit}
            onChange={(e) => setName(e.target.value)}
            placeholder={`${protocol}-pool-2`}
            error={Boolean(touched && nameError)}
          />
        </FormField>
      </div>

      <FormField
        id="pool-ranges"
        label={t('l2tp.poolModal.rangesLabel')}
        error={touched ? rangesError : undefined}
      >
        <textarea
          id="pool-ranges"
          rows={3}
          value={rangesRaw}
          onChange={(e) => setRangesRaw(e.target.value)}
          placeholder={'10.100.11.10-10.100.11.50\n10.100.12.0/24'}
          className={`w-full rounded-[4px] border bg-white px-3.5 py-2 font-mono text-[13px] leading-[20px] text-[#303237] placeholder:text-[#A3AEB3] focus-visible:outline-none dark:bg-[#303237] dark:text-white dark:placeholder:text-[#676D7C] ${
            touched && rangesError
              ? 'border-[#F65555] ring-1 ring-inset ring-[#F65555]'
              : 'border-[#D5E0E7] focus-visible:border-[#FF9101] focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[#FF9101] dark:border-[#676D7C]/50'
          }`}
        />
        <p className="mt-1 font-sans text-[12px] text-[#A3AEB3] dark:text-[#676D7C]">
          {t('l2tp.poolModal.rangesHint')}
        </p>
      </FormField>

      <FormField
        id="pool-next"
        label={t('l2tp.poolModal.nextPoolLabel')}
      >
        <Select
          value={nextPool || NONE_VALUE}
          onValueChange={(v) => setNextPool(!v || v === NONE_VALUE ? '' : v)}
        >
          <SelectTrigger
            id="pool-next"
            className={vyosSelectTriggerClass('w-full', 'md')}
          >
            <SelectValue>
              {nextPool ? nextPool : t('l2tp.poolModal.nextPoolNone')}
            </SelectValue>
          </SelectTrigger>
          <SelectContent className={vyosDropdownContentClass('min-w-[200px]')}>
            <SelectItem value={NONE_VALUE}>
              {t('l2tp.poolModal.nextPoolNone')}
            </SelectItem>
            {nextPoolCandidates.map((p) => (
              <SelectItem key={p.name} value={p.name}>
                {p.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FormField>

      <label
        className={`flex items-center gap-2 pt-1 font-sans text-[14px] font-medium text-[#303237] dark:text-white ${
          pool?.isDefault ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'
        }`}
      >
        <VyosCheckbox
          checked={setAsDefault}
          disabled={Boolean(pool?.isDefault)}
          onChange={setSetAsDefault}
          ariaLabel={t('l2tp.poolModal.setAsDefaultLabel')}
        />
        <span>{t('l2tp.poolModal.setAsDefaultLabel')}</span>
      </label>
    </ResponsiveModal>
  );
}
