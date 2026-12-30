import { useEffect, useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Eye, EyeOff } from 'lucide-react';
import { Skeleton } from '@unrealshadow/ui-kit/components/skeleton';
import loginBgShape from '@/assets/figma/login-bg-shape.svg';
import vyosLogoLogin from '@/assets/figma/vyos-logo-login.svg';
import { publicInfoQueryOptions } from '@/api/modules/auth';
import { useAuth } from '@/context/AuthContext';
import { AlertBanner, FormField, VyosButton, VyosInput } from '@/components/vyos';
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher';
import { ThemeSwitcher } from '@/components/layout/ThemeSwitcher';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const { data: routerInfo, isPending } = useQuery(publicInfoQueryOptions());
  const infoLoaded = !isPending;
  const routerHostname = routerInfo?.hostname?.trim();

  useEffect(() => {
    const pageTitle = t('login.heading');
    document.title = routerHostname ? `${pageTitle} - VyOS ${routerHostname}` : `${pageTitle} - VyOS`;
  }, [routerHostname, t]);

  const subtitle = (() => {
    const version = routerInfo?.version?.trim() || '';
    const hostname = routerInfo?.hostname?.trim() || '';
    if (version && hostname) return `${version} (${hostname})`;
    if (version) return version;
    if (hostname) return hostname;
    return typeof window !== 'undefined' ? window.location.hostname : '';
  })();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorCode(null);
    setSubmitting(true);
    try {
      await login({ username, password });
      void navigate({ to: '/', replace: true });
    } catch (err) {
      setErrorCode(err instanceof Error ? err.message : 'INVALID_CREDENTIALS');
    } finally {
      setSubmitting(false);
    }
  };

  const errorMessage = errorCode
    ? errorCode === 'INVALID_CREDENTIALS'
      ? t('login.errorInvalidCredentials')
      : errorCode
    : null;

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#F6F8FA] transition-colors dark:bg-[#303237]">
      {/* Decorative Figma vector lines */}
      <img
        src={loginBgShape}
        alt=""
        aria-hidden="true"
        className="pointer-events-none fixed top-[-18%] right-[-10%] h-[155%] w-[110%] max-w-none select-none object-cover opacity-95 lg:left-[8%] lg:right-auto lg:w-[112%]"
      />

      {/* Language & Theme toggles */}
      <div className="fixed top-5 right-5 z-20 flex items-center gap-2">
        <LanguageSwitcher variant="floating" />
        <ThemeSwitcher variant="floating" />
      </div>

      {/* Main layout */}
      <div className="relative z-10 flex w-full max-w-[1140px] flex-col items-center justify-center gap-12 px-6 py-12 lg:flex-row lg:justify-between">
        {/* Left brand lockup */}
        <div className="flex items-center gap-5">
          <img
            src={vyosLogoLogin}
            alt="VyOS Logo"
            className="size-[54px] shrink-0 lg:size-[64px]"
          />
          <div>
            <div className="font-heading font-semibold leading-normal tracking-[-0.5px] text-[#303237] dark:text-white">
              <span className="text-[28px] lg:text-[32px]">VyOS </span>
              <span className="text-[22px] lg:text-[24px]">Local UI</span>
            </div>
            {!infoLoaded ? (
              <Skeleton className="mt-1 h-4 w-44 rounded-[3px]" />
            ) : (
              <p className="font-sans text-[14px] font-medium tracking-[-0.04em] text-[#676D7C]">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        {/* Right login card */}
        <div className="w-full max-w-[449px] rounded-[4px] border border-[#D5E0E7] bg-white p-8 shadow-[0_4px_24px_rgba(0,0,0,0.08)] sm:px-12 sm:py-10 dark:border-[#676D7C]/20 dark:bg-[#202027]">
          <h1 className="font-heading text-[32px] font-semibold leading-normal tracking-[-0.5px] text-[#303237] dark:text-white">
            {t('login.heading')}
          </h1>

          {errorMessage && (
            <AlertBanner variant="error" className="mt-5">
              {errorMessage}
            </AlertBanner>
          )}

          <form onSubmit={handleSubmit} className="mt-7 flex flex-col gap-6" noValidate>
            <FormField id="username" label={t('login.username')}>
              <VyosInput
                id="username"
                type="text"
                autoComplete="username"
                placeholder={t('login.usernamePlaceholder')}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </FormField>

            <FormField id="password" label={t('login.password')}>
              <div className="relative">
                <VyosInput
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder={t('login.passwordPlaceholder')}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? t('login.hidePassword') : t('login.showPassword')}
                  className="absolute top-1/2 right-2 flex size-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-[4px] text-[#676D7C] transition-colors hover:bg-[#F3F5F8] hover:text-[#202027] dark:text-[#A3AEB3] dark:hover:bg-[#202027] dark:hover:text-white"
                >
                  {showPassword ? (
                    <EyeOff className="size-[18px]" />
                  ) : (
                    <Eye className="size-[18px]" />
                  )}
                </button>
              </div>
            </FormField>

            <div className="pt-1">
              <VyosButton
                type="submit"
                loading={submitting}
                className="w-full px-6 sm:w-auto sm:min-w-[94px]"
              >
                {t('login.submit')}
              </VyosButton>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
