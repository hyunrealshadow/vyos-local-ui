import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { FormField, ResponsiveModal, VyosCheckbox, VyosInput } from '@/components/vyos';

interface AddNtpModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  existingServers: string[];
  onAdd: (entry: { server: string; pool: boolean }) => void;
}

const HOST_PATTERN = /^[a-zA-Z0-9._:-]+$/;

export function AddNtpModal({
  open,
  onOpenChange,
  existingServers,
  onAdd,
}: AddNtpModalProps) {
  const { t } = useTranslation();
  const [server, setServer] = useState('');
  const [pool, setPool] = useState(true);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (open) {
      setServer('');
      setPool(true);
      setTouched(false);
    }
  }, [open]);

  const trimmed = server.trim();
  const isDuplicate = existingServers.some(
    (s) => s.toLowerCase() === trimmed.toLowerCase(),
  );
  const isInvalidFormat = Boolean(trimmed) && !HOST_PATTERN.test(trimmed);

  const error = (() => {
    if (!touched && !trimmed) return undefined;
    if (!trimmed) return t('system.ntpModal.invalidServer');
    if (isInvalidFormat) return t('system.ntpModal.invalidServer');
    if (isDuplicate) return t('system.ntpModal.duplicateServer');
    return undefined;
  })();

  const isReady = Boolean(trimmed) && !isInvalidFormat && !isDuplicate;

  const handleSubmit = (e?: FormEvent) => {
    e?.preventDefault();
    setTouched(true);
    if (!isReady) return;
    onAdd({ server: trimmed, pool });
    onOpenChange(false);
  };

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      title={t('system.ntpModal.title')}
      closeLabel={t('common.close')}
      cancelLabel={t('vrf.actions.cancel')}
      submitLabel={t('system.ntpModal.submit')}
      submitDisabled={!isReady}
      onSubmit={() => handleSubmit()}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
        <FormField id="ntp-server-input" label={t('system.ntpModal.serverLabel')} error={error}>
          <VyosInput
            id="ntp-server-input"
            type="text"
            placeholder={t('system.ntpModal.serverPlaceholder')}
            value={server}
            error={Boolean(error)}
            onChange={(e) => {
              setServer(e.target.value);
              if (!touched) setTouched(true);
            }}
          />
        </FormField>

        <div className="flex items-center gap-2.5">
          <VyosCheckbox
            id="ntp-pool-checkbox"
            checked={pool}
            onChange={setPool}
            ariaLabel={t('system.ntpModal.poolLabel')}
          />
          <label
            htmlFor="ntp-pool-checkbox"
            className="cursor-pointer font-sans text-[14px] font-medium tracking-[-0.04em] text-[#303237] dark:text-white"
          >
            {t('system.ntpModal.poolLabel')}
          </label>
        </div>
      </form>
    </ResponsiveModal>
  );
}
