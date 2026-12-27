import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { AlertCircle } from 'lucide-react';
import { AuthExpiredError, WriteApiUnavailableError, vyosApi } from '@/api/client';
import { ResponsiveModal, showSuccessToast } from '@/components/vyos';
import { useAuth } from '@/context/AuthContext';
import type { CreateRoutingTableInput } from '@/api/types';
import { RESERVED_TABLE_IDS } from './utils';

interface AddTableModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  existingTableIds: number[];
  onCreated?: (tableId: number) => void;
}

export function AddTableModal({
  open,
  onOpenChange,
  existingTableIds,
  onCreated,
}: AddTableModalProps) {
  const { t } = useTranslation();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [name, setName] = useState('');
  const [number, setNumber] = useState('');
  const [touched, setTouched] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [cliFallback, setCliFallback] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setName('');
      setNumber('');
      setTouched(false);
      setSubmitError(null);
      setCliFallback(null);
    }
  }, [open]);

  const parsedNum = number.trim() ? Number(number) : NaN;
  const numberError = (() => {
    if (!touched && !number.trim()) return null;
    if (!Number.isInteger(parsedNum) || parsedNum < 1 || parsedNum > 200) {
      return t('routing.addTableModal.invalidNumber');
    }
    if (RESERVED_TABLE_IDS.has(parsedNum) || existingTableIds.includes(parsedNum)) {
      return t('routing.addTableModal.reservedOrExists');
    }
    return null;
  })();

  const nameError =
    touched && !name.trim() ? t('routing.addTableModal.invalidName') : null;

  const isFormReady =
    Boolean(name.trim()) &&
    Number.isInteger(parsedNum) &&
    parsedNum >= 1 &&
    parsedNum <= 200 &&
    !RESERVED_TABLE_IDS.has(parsedNum) &&
    !existingTableIds.includes(parsedNum);

  const mutation = useMutation({
    mutationFn: (input: CreateRoutingTableInput) => vyosApi.createRoutingTable(input),
    onSuccess: (_data, input) => {
      showSuccessToast(
        t('routing.addTableModal.successTitle'),
        t('routing.addTableModal.successDesc', {
          number: input.tableId,
          name: input.name,
        }),
      );
      void queryClient.invalidateQueries({ queryKey: ['routingTables'] });
      void queryClient.invalidateQueries({ queryKey: ['vrfOverview'] });
      onCreated?.(input.tableId);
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

    if (
      !Number.isInteger(parsedNum) ||
      parsedNum < 1 ||
      parsedNum > 200 ||
      RESERVED_TABLE_IDS.has(parsedNum) ||
      existingTableIds.includes(parsedNum)
    ) {
      return;
    }
    if (!name.trim()) return;

    mutation.mutate({ tableId: parsedNum, name: name.trim() });
  };

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      title={t('routing.addTableModal.title')}
      submitLabel={t('routing.addTableModal.submit')}
      cancelLabel={t('routing.addTableModal.cancel')}
      closeLabel={t('common.close')}
      submitDisabled={mutation.isPending || !isFormReady}
      onSubmit={handleSubmit}
    >
      {/* Name FIRST (matches Penpot d0570498) */}
      <div className="flex flex-col">
        <label
          htmlFor="table-name"
          className="mb-1 font-sans text-[14px] font-medium leading-[16px] tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]"
        >
          {t('routing.addTableModal.nameLabel')}
        </label>
        <input
          id="table-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t('routing.addTableModal.namePlaceholder')}
          className={`h-10 w-full rounded-[4px] border px-[18px] font-sans text-[14px] font-medium tracking-[-0.04em] text-[#303237] placeholder:text-[#A3AEB3] focus:outline-none dark:text-[#F3F5F8] dark:placeholder:text-[#676D7C] ${
            nameError
              ? 'border-2 border-[#F65555] bg-[#F65555]/[0.06]'
              : 'border-[#D5E0E7] bg-white dark:border-[#676D7C]/50 focus:border-[#FF9101] dark:focus:border-[#FF9101] focus:ring-1 focus:ring-inset focus:ring-[#FF9101] dark:bg-[#303237]'
          }`}
        />
        {nameError && (
          <p className="mt-1 font-sans text-[12px] font-normal tracking-[-0.04em] text-[#F65555]">
            {nameError}
          </p>
        )}
      </div>

      {/* Number SECOND */}
      <div className="flex flex-col">
        <label
          htmlFor="table-number"
          className="mb-1 font-sans text-[14px] font-medium leading-[16px] tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]"
        >
          {t('routing.addTableModal.numberLabel')}
        </label>
        <input
          id="table-number"
          type="number"
          min={1}
          max={200}
          value={number}
          onChange={(e) => setNumber(e.target.value)}
          placeholder={t('routing.addTableModal.numberPlaceholder')}
          className={`h-10 w-full rounded-[4px] border px-[18px] font-sans text-[14px] font-medium tracking-[-0.04em] text-[#303237] placeholder:text-[#A3AEB3] focus:outline-none dark:text-[#F3F5F8] dark:placeholder:text-[#676D7C] ${
            numberError
              ? 'border-2 border-[#F65555] bg-[#F65555]/[0.06]'
              : 'border-[#D5E0E7] bg-white dark:border-[#676D7C]/50 focus:border-[#FF9101] dark:focus:border-[#FF9101] focus:ring-1 focus:ring-inset focus:ring-[#FF9101] dark:bg-[#303237]'
          }`}
        />
        {numberError && (
          <p className="mt-1 font-sans text-[12px] font-normal tracking-[-0.04em] text-[#F65555]">
            {numberError}
          </p>
        )}
      </div>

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
    </ResponsiveModal>
  );
}
