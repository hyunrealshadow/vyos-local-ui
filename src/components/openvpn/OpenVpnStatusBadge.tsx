import { Check, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { OpenVpnStatus } from '@/api/types';

interface OpenVpnStatusBadgeProps {
  status: OpenVpnStatus;
  tone?: 'status' | 'neutral';
  className?: string;
}

export function OpenVpnStatusBadge({
  status,
  tone = 'status',
  className,
}: OpenVpnStatusBadgeProps) {
  const { t } = useTranslation();
  const isOn = status === 'on';
  const Icon = isOn ? Check : X;

  const iconClass =
    tone === 'neutral'
      ? 'text-[#676D7C]! dark:text-[#A3AEB3]!'
      : isOn
        ? 'text-[#47D682]'
        : 'text-[#A3AEB3] dark:text-[#676D7C]';

  const labelClass =
    tone === 'neutral'
      ? 'text-[#676D7C] dark:text-[#D5E0E7]'
      : 'text-[#303237] dark:text-[#F3F5F8]';

  return (
    <span
      className={['inline-flex items-center gap-1.5', className]
        .filter(Boolean)
        .join(' ')}
    >
      <Icon
        aria-hidden="true"
        className={`size-4 shrink-0 ${iconClass}`}
        strokeWidth={2}
      />
      <span
        className={`font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em] ${labelClass}`}
      >
        {isOn ? t('openvpn.status.on') : t('openvpn.status.off')}
      </span>
    </span>
  );
}
