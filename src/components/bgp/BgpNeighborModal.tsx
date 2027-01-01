import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { Eye, EyeOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AuthExpiredError, WriteApiUnavailableError } from '@/api/errors';
import { saveBgpNeighbor } from '@/api/modules/bgp';
import type { BgpNeighborItem } from '@/api/types';
import {
  AlertBanner,
  FormField,
  ResponsiveModal,
  VyosCheckbox,
  VyosInput,
  showSuccessToast,
} from '@/components/vyos';
import { useAuth } from '@/context/AuthContext';

interface BgpNeighborModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  neighbor: BgpNeighborItem | null;
  existingAddresses: string[];
}

const IPV4_REGEX =
  /^(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)$/;

function isValidIpAddress(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (IPV4_REGEX.test(trimmed)) return true;
  return trimmed.includes(':') && /^[0-9a-fA-F:]+$/.test(trimmed);
}

export function BgpNeighborModal({
  open,
  onOpenChange,
  neighbor,
  existingAddresses,
}: BgpNeighborModalProps) {
  const { t } = useTranslation();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const isEdit = Boolean(neighbor);

  const [address, setAddress] = useState('');
  const [remoteAs, setRemoteAs] = useState('');
  const [description, setDescription] = useState('');
  const [updateSource, setUpdateSource] = useState('');
  const [ebgpMultihop, setEbgpMultihop] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [ipv4Unicast, setIpv4Unicast] = useState(true);
  const [ipv6Unicast, setIpv6Unicast] = useState(false);
  const [shutdown, setShutdown] = useState(false);
  const [touched, setTouched] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [cliFallback, setCliFallback] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      if (neighbor) {
        setAddress(neighbor.address);
        setRemoteAs(neighbor.remoteAs ? String(neighbor.remoteAs) : '');
        setDescription(neighbor.description);
        setUpdateSource(neighbor.updateSource ?? '');
        setEbgpMultihop(neighbor.ebgpMultihop ? String(neighbor.ebgpMultihop) : '');
        setPassword('');
        setIpv4Unicast(neighbor.ipv4Unicast);
        setIpv6Unicast(neighbor.ipv6Unicast);
        setShutdown(neighbor.adminDisabled);
      } else {
        setAddress('');
        setRemoteAs('');
        setDescription('');
        setUpdateSource('');
        setEbgpMultihop('');
        setPassword('');
        setIpv4Unicast(true);
        setIpv6Unicast(false);
        setShutdown(false);
      }
      setShowPassword(false);
      setTouched(false);
      setSubmitError(null);
      setCliFallback(null);
    }
  }, [open, neighbor]);

  const trimmedAddress = address.trim();
  const addressError = !isValidIpAddress(trimmedAddress)
    ? t('bgp.neighborModal.errors.invalidAddress')
    : !isEdit && existingAddresses.includes(trimmedAddress)
      ? t('bgp.neighborModal.errors.addressExists')
      : undefined;

  const parsedRemoteAs = /^\d+$/.test(remoteAs.trim())
    ? Number(remoteAs.trim())
    : NaN;
  const remoteAsError =
    !Number.isInteger(parsedRemoteAs) ||
    parsedRemoteAs < 1 ||
    parsedRemoteAs > 4294967295
      ? t('bgp.neighborModal.errors.invalidRemoteAs')
      : undefined;

  const trimmedMultihop = ebgpMultihop.trim();
  const parsedMultihop = trimmedMultihop
    ? /^\d+$/.test(trimmedMultihop)
      ? Number(trimmedMultihop)
      : NaN
    : undefined;
  const multihopError =
    trimmedMultihop &&
    (parsedMultihop === undefined ||
      !Number.isInteger(parsedMultihop) ||
      parsedMultihop < 1 ||
      parsedMultihop > 255)
      ? t('bgp.neighborModal.errors.invalidMultihop')
      : undefined;

  const familyError =
    !ipv4Unicast && !ipv6Unicast
      ? t('bgp.neighborModal.errors.selectFamily')
      : undefined;

  const hasValidationError = Boolean(
    addressError || remoteAsError || multihopError || familyError,
  );

  const mutation = useMutation({
    mutationFn: () =>
      saveBgpNeighbor(
        {
          address: trimmedAddress,
          remoteAs: parsedRemoteAs,
          description,
          updateSource,
          ebgpMultihop: parsedMultihop,
          password,
          ipv4Unicast,
          ipv6Unicast,
          shutdown,
        },
        neighbor ?? undefined,
      ),
    onSuccess: () => {
      showSuccessToast(
        t(
          isEdit
            ? 'bgp.toasts.neighborUpdatedTitle'
            : 'bgp.toasts.neighborAddedTitle',
        ),
        t(
          isEdit
            ? 'bgp.toasts.neighborUpdatedDesc'
            : 'bgp.toasts.neighborAddedDesc',
          { address: trimmedAddress },
        ),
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
            : t('bgp.neighborModal.errors.saveFailed'),
        );
        setCliFallback(null);
      }
    },
  });

  const handleAddressChange = (val: string) => {
    setAddress(val);
    if (!isEdit) {
      if (val.includes(':')) {
        setIpv4Unicast(false);
        setIpv6Unicast(true);
      } else if (IPV4_REGEX.test(val.trim())) {
        setIpv4Unicast(true);
        setIpv6Unicast(false);
      }
    }
  };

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
      title={t(
        isEdit ? 'bgp.neighborModal.editTitle' : 'bgp.neighborModal.addTitle',
      )}
      submitLabel={t(
        isEdit ? 'bgp.neighborModal.save' : 'bgp.neighborModal.add',
      )}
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1.4fr_1fr]">
        <FormField
          id="bgp-neighbor-addr"
          label={t('bgp.neighborModal.addressLabel')}
          error={touched ? addressError : undefined}
        >
          <VyosInput
            id="bgp-neighbor-addr"
            value={address}
            disabled={isEdit}
            onChange={(e) => handleAddressChange(e.target.value)}
            placeholder="172.17.0.5"
            error={Boolean(touched && addressError)}
          />
        </FormField>

        <FormField
          id="bgp-neighbor-as"
          label={t('bgp.neighborModal.remoteAsLabel')}
          error={touched ? remoteAsError : undefined}
        >
          <VyosInput
            id="bgp-neighbor-as"
            inputMode="numeric"
            value={remoteAs}
            onChange={(e) => setRemoteAs(e.target.value)}
            placeholder="64518"
            error={Boolean(touched && remoteAsError)}
          />
        </FormField>
      </div>

      <FormField
        id="bgp-neighbor-desc"
        label={t('bgp.neighborModal.descriptionLabel')}
      >
        <VyosInput
          id="bgp-neighbor-desc"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={t('bgp.neighborModal.descriptionPlaceholder')}
        />
      </FormField>

      <div className="flex flex-col gap-1.5">
        <span className="font-sans text-[14px] font-medium tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
          {t('bgp.neighborModal.addressFamiliesLabel')}
        </span>
        <div className="flex flex-wrap items-center gap-5 pt-0.5">
          <label className="flex cursor-pointer items-center gap-2 font-sans text-[14px] font-medium text-[#303237] dark:text-white">
            <VyosCheckbox
              checked={ipv4Unicast}
              onChange={setIpv4Unicast}
              ariaLabel="IPv4 Unicast"
            />
            <span>IPv4 Unicast</span>
          </label>
          <label className="flex cursor-pointer items-center gap-2 font-sans text-[14px] font-medium text-[#303237] dark:text-white">
            <VyosCheckbox
              checked={ipv6Unicast}
              onChange={setIpv6Unicast}
              ariaLabel="IPv6 Unicast"
            />
            <span>IPv6 Unicast</span>
          </label>
        </div>
        {touched && familyError && (
          <p className="font-sans text-[12px] font-medium text-[#F65555]">
            {familyError}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField
          id="bgp-neighbor-source"
          label={t('bgp.neighborModal.updateSourceLabel')}
        >
          <VyosInput
            id="bgp-neighbor-source"
            value={updateSource}
            onChange={(e) => setUpdateSource(e.target.value)}
            placeholder="lo / 10.0.0.1"
          />
        </FormField>

        <FormField
          id="bgp-neighbor-multihop"
          label={t('bgp.neighborModal.multihopLabel')}
          error={touched ? multihopError : undefined}
        >
          <VyosInput
            id="bgp-neighbor-multihop"
            inputMode="numeric"
            value={ebgpMultihop}
            onChange={(e) => setEbgpMultihop(e.target.value)}
            placeholder="2"
            error={Boolean(touched && multihopError)}
          />
        </FormField>
      </div>

      <FormField
        id="bgp-neighbor-password"
        label={t('bgp.neighborModal.passwordLabel')}
      >
        <div className="relative">
          <VyosInput
            id="bgp-neighbor-password"
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={
              isEdit
                ? t('bgp.neighborModal.passwordEditPlaceholder')
                : t('bgp.neighborModal.passwordPlaceholder')
            }
            className="pr-9"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={t(
              showPassword ? 'login.hidePassword' : 'login.showPassword',
            )}
            className="absolute top-1/2 right-2.5 flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-[4px] text-[#A3AEB3] transition-colors hover:text-[#303237] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] dark:hover:text-white"
          >
            {showPassword ? (
              <EyeOff className="size-4" />
            ) : (
              <Eye className="size-4" />
            )}
          </button>
        </div>
      </FormField>

      <label className="flex cursor-pointer items-center gap-2 pt-1 font-sans text-[14px] font-medium text-[#303237] dark:text-white">
        <VyosCheckbox
          checked={shutdown}
          onChange={setShutdown}
          ariaLabel={t('bgp.neighborModal.shutdownLabel')}
        />
        <span>{t('bgp.neighborModal.shutdownLabel')}</span>
      </label>
    </ResponsiveModal>
  );
}
