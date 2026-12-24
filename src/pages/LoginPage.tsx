import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { AlertCircle, Eye, EyeOff, Moon, Sun } from 'lucide-react';
import { Button } from '@unrealshadow/ui-kit/components/button';
import { Input } from '@unrealshadow/ui-kit/components/input';
import { Label } from '@unrealshadow/ui-kit/components/label';
import { Skeleton } from '@unrealshadow/ui-kit/components/skeleton';
import loginBgShape from '@/assets/figma/login-bg-shape.svg';
import vyosLogoLogin from '@/assets/figma/vyos-logo-login.svg';
import { vyosApi } from '@/api/client';
import type { PublicRouterInfo } from '@/api/types';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher';

export function LoginPage() {
  const { login } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [routerInfo, setRouterInfo] = useState<PublicRouterInfo | null>(null);
  const [infoLoaded, setInfoLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    vyosApi
      .getPublicInfo()
      .then((info) => {
        if (active) setRouterInfo(info);
      })
      .catch(() => {
        // Fallback to window hostname handled below
      })
      .finally(() => {
        if (active) setInfoLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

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

  const themeLabel = theme === 'light' ? t('common.switchToDark') : t('common.switchToLight');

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
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={themeLabel}
          title={themeLabel}
          className="flex size-9 cursor-pointer items-center justify-center rounded-[4px] border border-[#D5E0E7] bg-white/80 text-[#676D7C] backdrop-blur-sm transition-colors hover:bg-white hover:text-[#202027] dark:border-[#676D7C]/40 dark:bg-[#202027]/80 dark:text-[#A3AEB3] dark:hover:bg-[#202027] dark:hover:text-white"
        >
          {theme === 'light' ? <Moon className="size-4" /> : <Sun className="size-4" />}
        </button>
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
            <div
              role="alert"
              className="mt-5 flex items-center gap-2 rounded-[4px] border border-[#EB5757]/20 bg-[#EB5757]/16 px-4 py-3 font-sans text-[14px] font-medium leading-[1.4] tracking-[-0.04em] text-[#303237] dark:text-white"
            >
              <AlertCircle className="size-4 shrink-0 text-[#EB5757]" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-7 flex flex-col gap-6" noValidate>
            <div className="flex flex-col gap-1.5">
              <Label
                htmlFor="username"
                className="font-sans text-[14px] font-medium tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]"
              >
                {t('login.username')}
              </Label>
              <Input
                id="username"
                type="text"
                autoComplete="username"
                placeholder={t('login.usernamePlaceholder')}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="h-[40px] rounded-[4px] border-[#D5E0E7] bg-white px-4 font-sans text-[14px] font-medium tracking-[-0.04em] text-[#303237] placeholder:text-[#A3AEB3] focus-visible:border-[#FF9101] focus-visible:ring-[#FF9101]/25 dark:border-[#676D7C]/50 dark:bg-[#303237] dark:text-white dark:placeholder:text-[#676D7C]"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label
                htmlFor="password"
                className="font-sans text-[14px] font-medium tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]"
              >
                {t('login.password')}
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder={t('login.passwordPlaceholder')}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-[40px] rounded-[4px] border-[#D5E0E7] bg-white pr-11 pl-4 font-sans text-[14px] font-medium tracking-[-0.04em] text-[#303237] placeholder:text-[#A3AEB3] focus-visible:border-[#FF9101] focus-visible:ring-[#FF9101]/25 dark:border-[#676D7C]/50 dark:bg-[#303237] dark:text-white dark:placeholder:text-[#676D7C]"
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
            </div>

            <div className="pt-1">
              <Button
                type="submit"
                loading={submitting}
                className="h-[40px] w-full rounded-[4px] bg-[#FF9101] px-6 font-sans text-[16px] font-semibold tracking-[-0.02em] text-white shadow-none hover:bg-[#E68200] active:bg-[#CC7400] sm:w-auto sm:min-w-[94px]"
              >
                {t('login.submit')}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
