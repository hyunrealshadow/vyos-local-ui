import type { ButtonHTMLAttributes } from 'react';

export interface TagPillProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
}

export function TagPill({
  selected = false,
  type = 'button',
  className,
  ...props
}: TagPillProps) {
  const stateClass = selected
    ? 'border border-[#FF9101] bg-[#FFBF12]/10 text-[#303237] ring-1 ring-inset ring-[#FF9101] dark:text-white'
    : 'border border-[#D5E0E7] bg-transparent text-[#676D7C] hover:border-[#FFBF12] hover:text-[#303237] dark:border-[#676D7C] dark:text-[#D5E0E7] dark:hover:border-[#FFBF12] dark:hover:text-white';

  return (
    <button
      type={type}
      aria-pressed={selected}
      className={[
        'inline-flex h-[30px] cursor-pointer items-center rounded-full px-3 font-sans text-[14px] font-medium leading-[16px] tracking-[-0.04em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF9101]',
        stateClass,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    />
  );
}
