import { useEffect, useState, type FormEvent } from 'react';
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
import { WriteApiUnavailableError, vyosApi } from '@/api/client';
import type { CreateRoutingTableInput } from '@/api/types';
import { RESERVED_TABLE_IDS } from './utils';

interface AddTableModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  existingTableIds: number[];
}

export function AddTableModal({
  open,
  onOpenChange,
  existingTableIds,
}: AddTableModalProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const [number, setNumber] = useState('');
  const [name, setName] = useState('');
  const [touched, setTouched] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [cliFallback, setCliFallback] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setNumber('');
      setName('');
      setTouched(false);
      setSubmitError(null);
      setCliFallback(null);
    }
  }, [open]);

  const parsedNum = number.trim() ? Number(number) : NaN;
  const numberError = (() => {
    if (!touched && !number.trim()) return null;
    if (!Number.isInteger(parsedNum) || parsedNum < 1 || parsedNum > 255) {
      return t('routing.addTableModal.invalidNumber');
    }
    if (RESERVED_TABLE_IDS.has(parsedNum) || existingTableIds.includes(parsedNum)) {
      return t('routing.addTableModal.reservedOrExists');
    }
    return null;
  })();

  const nameError =
    touched && !name.trim() ? t('routing.addTableModal.invalidName') : null;

  const mutation = useMutation({
    mutationFn: (input: CreateRoutingTableInput) => vyosApi.createRoutingTable(input),
    onSuccess: (_data, input) => {
      toast.success(t('routing.addTableModal.successTitle'), {
        description: t('routing.addTableModal.successDesc', {
          number: input.tableId,
          name: input.name,
        }),
      });
      void queryClient.invalidateQueries({ queryKey: ['routingTables'] });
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

    if (
      !Number.isInteger(parsedNum) ||
      parsedNum < 1 ||
      parsedNum > 255 ||
      RESERVED_TABLE_IDS.has(parsedNum) ||
      existingTableIds.includes(parsedNum)
    ) {
      return;
    }
    if (!name.trim()) return;

    mutation.mutate({ tableId: parsedNum, name: name.trim() });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[4px] bg-white sm:max-w-[584px] dark:bg-[#202027]">
        <form onSubmit={handleSubmit} className="contents">
          <DialogHeader>
            <DialogTitle className="font-heading text-[24px] font-semibold tracking-[-0.02em] text-[#202027] dark:text-white">
              {t('routing.addTableModal.title')}
            </DialogTitle>
          </DialogHeader>

          <DialogBody className="gap-5">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="table-number"
                className="font-sans text-[13px] font-medium text-[#676D7C] dark:text-[#A3AEB3]"
              >
                {t('routing.addTableModal.numberLabel')}
              </label>
              <input
                id="table-number"
                type="number"
                min={1}
                max={255}
                value={number}
                onChange={(e) => setNumber(e.target.value)}
                placeholder={t('routing.addTableModal.numberPlaceholder')}
                className={`h-10 w-full rounded-[4px] border bg-white px-3 font-mono text-[13px] text-[#202027] placeholder:font-sans placeholder:text-[#A3AEB3] focus:border-[#FF9101] focus:outline-none focus:ring-2 focus:ring-[#FF9101]/25 dark:bg-[#303237] dark:text-white ${
                  numberError
                    ? 'border-[#EB5757]'
                    : 'border-[#D5E0E7] dark:border-[#676D7C]/60'
                }`}
              />
              {numberError && (
                <p className="font-sans text-[12px] font-medium text-[#EB5757]">
                  {numberError}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="table-name"
                className="font-sans text-[13px] font-medium text-[#676D7C] dark:text-[#A3AEB3]"
              >
                {t('routing.addTableModal.nameLabel')}
              </label>
              <input
                id="table-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t('routing.addTableModal.namePlaceholder')}
                className={`h-10 w-full rounded-[4px] border bg-white px-3 font-sans text-[13px] text-[#202027] placeholder:text-[#A3AEB3] focus:border-[#FF9101] focus:outline-none focus:ring-2 focus:ring-[#FF9101]/25 dark:bg-[#303237] dark:text-white ${
                  nameError
                    ? 'border-[#EB5757]'
                    : 'border-[#D5E0E7] dark:border-[#676D7C]/60'
                }`}
              />
              {nameError && (
                <p className="font-sans text-[12px] font-medium text-[#EB5757]">
                  {nameError}
                </p>
              )}
            </div>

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
              {t('routing.addTableModal.cancel')}
            </Button>
            <Button
              type="submit"
              disabled={mutation.isPending}
              className="h-9 rounded-[4px] bg-[#FF9101] px-5 font-sans text-[14px] font-semibold text-white hover:bg-[#E68200] disabled:opacity-60"
            >
              {t('routing.addTableModal.submit')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
