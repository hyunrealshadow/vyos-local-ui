import type { HTMLAttributes, ReactNode } from 'react';

export type CounterBadgeTone = 'danger' | 'warning';

export interface CounterBadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: CounterBadgeTone;
  children: ReactNode;
}

const TONE_CLASS: Record<CounterBadgeTone, string> = {
  danger: 'bg-[#EB5757] text-white',
  warning: 'bg-[#FFBF12] text-[#202027]',
};

export function CounterBadge({
  tone = 'danger',
  children,
  className,
  ...props
}: CounterBadgeProps) {
  return (
    <span
      className={[
        'inline-flex h-[18px] min-w-[21px] shrink-0 items-center justify-center rounded-full px-1.5 font-heading text-[12px] font-semibold leading-none',
        TONE_CLASS[tone],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {children}
    </span>
  );
}
