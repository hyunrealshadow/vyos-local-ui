import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { Eye, EyeOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@unrealshadow/ui-kit/components/select';
import { AuthExpiredError, WriteApiUnavailableError } from '@/api/errors';
import { saveL2tpLocalUser } from '@/api/modules/l2tp';
import type { L2tpLocalUserItem, L2tpProtocol } from '@/api/types';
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

interface L2tpUserModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: L2tpLocalUserItem | null;
  defaultProtocol: L2tpProtocol;
  l2tpConfigured: boolean;
  pptpConfigured: boolean;
  existingUsers: L2tpLocalUserItem[];
}

const USERNAME_REGEX = /^[A-Za-z0-9._-]+$/;
const IPV4_REGEX =
  /^(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)$/;

export function L2tpUserModal({
  open,
  onOpenChange,
  user,
  defaultProtocol,
  l2tpConfigured,
  pptpConfigured,
  existingUsers,
}: L2tpUserModalProps) {
  const { t } = useTranslation();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const isEdit = Boolean(user);
  const canChooseProtocol = !isEdit && l2tpConfigured && pptpConfigured;

  const [protocol, setProtocol] = useState<L2tpProtocol>(defaultProtocol);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [staticIp, setStaticIp] = useState('');
  const [downloadLimit, setDownloadLimit] = useState('');
  const [uploadLimit, setUploadLimit] = useState('');
  const [disabled, setDisabled] = useState(false);
  const [touched, setTouched] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [cliFallback, setCliFallback] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      if (user) {
        setProtocol(user.protocol);
        setUsername(user.username);
        setPassword('');
        setStaticIp(user.staticIp);
        setDownloadLimit(
          user.rateLimitDownload ? String(user.rateLimitDownload) : '',
        );
        setUploadLimit(
          user.rateLimitUpload ? String(user.rateLimitUpload) : '',
        );
        setDisabled(user.disabled);
      } else {
        const initialProto: L2tpProtocol =
          defaultProtocol === 'pptp' && pptpConfigured
            ? 'pptp'
            : l2tpConfigured
              ? 'l2tp'
              : 'pptp';
        setProtocol(initialProto);
        setUsername('');
        setPassword('');
        setStaticIp('');
        setDownloadLimit('');
        setUploadLimit('');
        setDisabled(false);
      }
      setShowPassword(false);
      setTouched(false);
      setSubmitError(null);
      setCliFallback(null);
    }
  }, [open, user, defaultProtocol, l2tpConfigured, pptpConfigured]);

  const trimmedUsername = username.trim();
  const usernameError = !USERNAME_REGEX.test(trimmedUsername)
    ? t('l2tp.userModal.errors.invalidUsername')
    : !isEdit &&
        existingUsers.some(
          (u) => u.protocol === protocol && u.username === trimmedUsername,
        )
      ? t('l2tp.userModal.errors.usernameExists')
      : undefined;

  const passwordError =
    !isEdit && !password.trim()
      ? t('l2tp.userModal.errors.emptyPassword')
      : undefined;

  const trimmedStaticIp = staticIp.trim();
  const staticIpError =
    trimmedStaticIp && !IPV4_REGEX.test(trimmedStaticIp)
      ? t('l2tp.userModal.errors.invalidStaticIp')
      : undefined;

  const parseOptInt = (raw: string): { val?: number; err?: string } => {
    const trimmed = raw.trim();
    if (!trimmed) return {};
    if (!/^\d+$/.test(trimmed) || Number(trimmed) < 1) {
      return { err: t('l2tp.userModal.errors.invalidRateLimit') };
    }
    return { val: Number(trimmed) };
  };

  const dl = parseOptInt(downloadLimit);
  const ul = parseOptInt(uploadLimit);
  const hasDl = Boolean(downloadLimit.trim());
  const hasUl = Boolean(uploadLimit.trim());
  const dlError =
    dl.err ??
    (!hasDl && hasUl ? t('l2tp.userModal.errors.rateLimitPair') : undefined);
  const ulError =
    ul.err ??
    (hasDl && !hasUl ? t('l2tp.userModal.errors.rateLimitPair') : undefined);

  const hasValidationError = Boolean(
    usernameError || passwordError || staticIpError || dlError || ulError,
  );

  const mutation = useMutation({
    mutationFn: () =>
      saveL2tpLocalUser(
        {
          protocol,
          username: trimmedUsername,
          password,
          staticIp: trimmedStaticIp,
          rateLimitDownload: dl.val,
          rateLimitUpload: ul.val,
          disabled,
        },
        user ?? undefined,
      ),
    onSuccess: () => {
      showSuccessToast(
        t(isEdit ? 'l2tp.toasts.userUpdatedTitle' : 'l2tp.toasts.userAddedTitle'),
        t(isEdit ? 'l2tp.toasts.userUpdatedDesc' : 'l2tp.toasts.userAddedDesc', {
          username: trimmedUsername,
        }),
      );
      void queryClient.invalidateQueries({ queryKey: ['l2tpOverview'] });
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
            : t('l2tp.userModal.errors.saveFailed'),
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
      title={t(isEdit ? 'l2tp.userModal.editTitle' : 'l2tp.userModal.addTitle')}
      submitLabel={t(isEdit ? 'l2tp.userModal.save' : 'l2tp.userModal.add')}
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
          id="l2tp-user-protocol"
          label={t('l2tp.userModal.protocolLabel')}
        >
          <Select
            disabled={!canChooseProtocol}
            value={protocol}
            onValueChange={(v) => {
              if (v === 'l2tp' || v === 'pptp') {
                setProtocol(v);
              }
            }}
          >
            <SelectTrigger
              id="l2tp-user-protocol"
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
          id="l2tp-user-name"
          label={t('l2tp.userModal.usernameLabel')}
          error={touched ? usernameError : undefined}
        >
          <VyosInput
            id="l2tp-user-name"
            value={username}
            disabled={isEdit}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="alice"
            error={Boolean(touched && usernameError)}
          />
        </FormField>
      </div>

      <FormField
        id="l2tp-user-password"
        label={t('l2tp.userModal.passwordLabel')}
        error={touched ? passwordError : undefined}
      >
        <div className="relative">
          <VyosInput
            id="l2tp-user-password"
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={
              isEdit
                ? t('l2tp.userModal.passwordEditPlaceholder')
                : t('l2tp.userModal.passwordPlaceholder')
            }
            error={Boolean(touched && passwordError)}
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

      <FormField
        id="l2tp-user-static-ip"
        label={t('l2tp.userModal.staticIpLabel')}
        error={touched ? staticIpError : undefined}
      >
        <VyosInput
          id="l2tp-user-static-ip"
          value={staticIp}
          onChange={(e) => setStaticIp(e.target.value)}
          placeholder={protocol === 'pptp' ? '10.100.20.20' : '10.100.10.20'}
          error={Boolean(touched && staticIpError)}
        />
      </FormField>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField
          id="l2tp-user-dl"
          label={t('l2tp.userModal.downloadLimitLabel')}
          error={touched ? dlError : undefined}
        >
          <VyosInput
            id="l2tp-user-dl"
            inputMode="numeric"
            value={downloadLimit}
            onChange={(e) => setDownloadLimit(e.target.value)}
            placeholder="10000"
            error={Boolean(touched && dlError)}
          />
        </FormField>

        <FormField
          id="l2tp-user-ul"
          label={t('l2tp.userModal.uploadLimitLabel')}
          error={touched ? ulError : undefined}
        >
          <VyosInput
            id="l2tp-user-ul"
            inputMode="numeric"
            value={uploadLimit}
            onChange={(e) => setUploadLimit(e.target.value)}
            placeholder="10000"
            error={Boolean(touched && ulError)}
          />
        </FormField>
      </div>

      <label className="flex cursor-pointer items-center gap-2 pt-1 font-sans text-[14px] font-medium text-[#303237] dark:text-white">
        <VyosCheckbox
          checked={disabled}
          onChange={setDisabled}
          ariaLabel={t('l2tp.userModal.disabledLabel')}
        />
        <span>{t('l2tp.userModal.disabledLabel')}</span>
      </label>
    </ResponsiveModal>
  );
}
