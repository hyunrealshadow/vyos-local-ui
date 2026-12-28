import {
  ArrowRightToLine,
  Check,
  CheckCircle2,
  CircleArrowUp,
  Loader,
  Undo2,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { BgpPeerState } from '@/api/types';

export const BGP_PEER_STATES: BgpPeerState[] = [
  'Established',
  'Active',
  'Connect',
  'Idle',
  'OpenSent',
  'OpenConfirm',
  'Down',
  'Disabled',
];

const STATE_ICON: Record<BgpPeerState, typeof Check> = {
  Established: Check,
  Active: ArrowRightToLine,
  Connect: Undo2,
  Idle: Loader,
  OpenSent: CircleArrowUp,
  OpenConfirm: CheckCircle2,
  Down: X,
  Disabled: X,
};

const STATE_ICON_CLASS: Record<BgpPeerState, string> = {
  Established: 'text-[#47D682]',
  Active: 'text-[#A3AEB3] dark:text-[#676D7C]',
  Connect: 'text-[#A3AEB3] dark:text-[#676D7C]',
  Idle: 'text-[#A3AEB3] dark:text-[#676D7C]',
  OpenSent: 'text-[#A3AEB3] dark:text-[#676D7C]',
  OpenConfirm: 'text-[#A3AEB3] dark:text-[#676D7C]',
  Down: 'text-[#A3AEB3] dark:text-[#676D7C]',
  Disabled: 'text-[#A3AEB3] dark:text-[#676D7C]',
};

interface BgpStateBadgeProps {
  state: BgpPeerState;
  tone?: 'status' | 'neutral';
  className?: string;
}

export function BgpStateBadge({
  state,
  tone = 'status',
  className,
}: BgpStateBadgeProps) {
  const { t } = useTranslation();
  const Icon = STATE_ICON[state];
  const iconClass =
    tone === 'neutral'
      ? 'text-[#676D7C]! dark:text-[#A3AEB3]!'
      : STATE_ICON_CLASS[state];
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
        {t(`bgp.states.${state}`)}
      </span>
    </span>
  );
}
