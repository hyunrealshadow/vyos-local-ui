import { useTranslation } from 'react-i18next';
import type { IpsecTunnelState } from '@/api/types';

interface IpsecStatusBadgeProps {
  state: IpsecTunnelState;
}

export function IpsecStatusBadge({ state }: IpsecStatusBadgeProps) {
  const { t } = useTranslation();
  const isUp = state === 'up';

  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em]">
      <span
        aria-hidden="true"
        className={`size-2 shrink-0 rounded-full ${
          isUp ? 'bg-[#47D682]' : 'bg-[#D5E0E7] dark:bg-[#676D7C]'
        }`}
      />
      <span
        className={
          isUp
            ? 'text-[#303237] dark:text-[#F3F5F8]'
            : 'text-[#A3AEB3] dark:text-[#676D7C]'
        }
      >
        {t(`ipsec.states.${state}`)}
      </span>
    </span>
  );
}
