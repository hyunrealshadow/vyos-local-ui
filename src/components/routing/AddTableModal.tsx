import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { AuthExpiredError, WriteApiUnavailableError } from '@/api/errors';
import { createRoutingTable } from '@/api/modules/routing';
import {
  AlertBanner,
  FormField,
  ResponsiveModal,
  VyosInput,
  showSuccessToast,
} from '@/components/vyos';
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
    mutationFn: (input: CreateRoutingTableInput) => createRoutingTable(input),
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
      <FormField
        id="table-name"
        label={t('routing.addTableModal.nameLabel')}
        error={nameError ?? undefined}
      >
        <VyosInput
          id="table-name"
          type="text"
          error={Boolean(nameError)}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t('routing.addTableModal.namePlaceholder')}
          className="px-[18px]"
        />
      </FormField>

      {/* Number SECOND */}
      <FormField
        id="table-number"
        label={t('routing.addTableModal.numberLabel')}
        error={numberError ?? undefined}
      >
        <VyosInput
          id="table-number"
          type="number"
          min={1}
          max={200}
          error={Boolean(numberError)}
          value={number}
          onChange={(e) => setNumber(e.target.value)}
          placeholder={t('routing.addTableModal.numberPlaceholder')}
          className="px-[18px]"
        />
      </FormField>

      {submitError && (
        <AlertBanner variant="error" codeBlock={cliFallback ?? undefined}>
          {submitError}
        </AlertBanner>
      )}
    </ResponsiveModal>
  );
}
