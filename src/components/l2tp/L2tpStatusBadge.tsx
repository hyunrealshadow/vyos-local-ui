import { useTranslation } from 'react-i18next';
import type { L2tpSessionState } from '@/api/types';

interface L2tpSessionBadgeProps {
  state: L2tpSessionState;
}

export function L2tpSessionBadge({ state }: L2tpSessionBadgeProps) {
  const { t } = useTranslation();

  const dotClass =
    state === 'active'
      ? 'bg-[#47D682]'
      : state === 'starting'
        ? 'bg-[#FF9101]'
        : 'bg-[#A3AEB3] dark:bg-[#676D7C]';

  const textClass =
    state === 'finishing'
      ? 'text-[#A3AEB3] dark:text-[#676D7C]'
      : 'text-[#303237] dark:text-[#F3F5F8]';

  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em]">
      <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${dotClass}`} />
      <span className={textClass}>{t(`l2tp.states.${state}`)}</span>
    </span>
  );
}

interface L2tpUserStatusBadgeProps {
  disabled: boolean;
}

export function L2tpUserStatusBadge({ disabled }: L2tpUserStatusBadgeProps) {
  const { t } = useTranslation();

  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em]">
      <span
        aria-hidden="true"
        className={`size-2 shrink-0 rounded-full ${
          disabled ? 'bg-[#D5E0E7] dark:bg-[#676D7C]' : 'bg-[#47D682]'
        }`}
      />
      <span
        className={
          disabled
            ? 'text-[#A3AEB3] dark:text-[#676D7C]'
            : 'text-[#303237] dark:text-[#F3F5F8]'
        }
      >
        {t(disabled ? 'l2tp.states.disabled' : 'l2tp.states.enabled')}
      </span>
    </span>
  );
}
