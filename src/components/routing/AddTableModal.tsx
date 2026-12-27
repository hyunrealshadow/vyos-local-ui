import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { AlertCircle, X } from 'lucide-react';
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
import { AuthExpiredError, WriteApiUnavailableError, vyosApi } from '@/api/client';
import { useAuth } from '@/context/AuthContext';
import { useIsMobile } from '@/hooks/useMediaQuery';
import type { CreateRoutingTableInput } from '@/api/types';
import { showRouteSuccessToast } from './RouteToast';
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
  const isMobile = useIsMobile();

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
      showRouteSuccessToast(
        t('routing.addTableModal.successTitle'),
        t('routing.addTableModal.successDesc', {
          number: input.tableId,
          name: input.name,
        }),
      );
      void queryClient.invalidateQueries({ queryKey: ['routingTables'] });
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

  const fieldsContent = (
    <div className={isMobile ? 'flex flex-col gap-4' : 'mt-7 flex flex-col gap-5'}>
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
                {t('routing.addTableModal.title')}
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
                {t('routing.addTableModal.submit')}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="h-10 rounded-[4px] border-2 border-[#A3AEB3] bg-white font-sans text-[16px] font-semibold tracking-[-0.02em] text-[#303237] shadow-none hover:bg-[#F6F8FA] dark:border-[#676D7C] dark:bg-[#202027] dark:text-white dark:hover:bg-[#303237]"
              >
                {t('routing.addTableModal.cancel')}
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
              {t('routing.addTableModal.title')}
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
                {t('routing.addTableModal.submit')}
              </Button>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="cursor-pointer bg-transparent p-0 font-sans text-[14px] font-semibold tracking-[-0.04em] text-[#303237] transition-colors hover:text-[#FF9101] dark:text-[#D5E0E7] dark:hover:text-white"
              >
                {t('routing.addTableModal.cancel')}
              </button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
