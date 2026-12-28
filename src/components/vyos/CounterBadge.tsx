import type { HTMLAttributes, ReactNode } from 'react';

export interface CounterBadgeProps extends HTMLAttributes<HTMLSpanElement> {
  children: ReactNode;
}

export function CounterBadge({ children, className, ...props }: CounterBadgeProps) {
  return (
    <span
      className={[
        'inline-flex h-[18px] min-w-[21px] shrink-0 items-center justify-center rounded-full bg-[#EB5757] px-1.5 font-heading text-[12px] font-semibold leading-none text-white',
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
