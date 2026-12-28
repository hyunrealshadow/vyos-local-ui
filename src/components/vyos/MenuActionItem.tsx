import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type MenuActionTone = 'default' | 'danger' | 'success';
export type MenuActionDensity = 'menu' | 'sheet' | 'drawer';

const DENSITY_CLASS: Record<MenuActionDensity, string> = {
  menu: 'h-[34px] gap-2 whitespace-nowrap px-[18px] text-[14px] tracking-[-0.04em] text-[#676D7C] dark:text-[#D5E0E7] [&_svg]:size-4 [&_svg]:shrink-0',
  sheet:
    'h-12 gap-2 px-5 text-[16px] tracking-[-0.03em] text-[#676D7C] dark:text-[#A3AEB3] [&_svg]:size-5 [&_svg]:shrink-0',
  drawer:
    'h-[48px] gap-2.5 px-6 text-[16px] tracking-[-0.03em] text-[#676D7C] md:px-8 dark:text-[#D5E0E7] [&_svg]:size-5 [&_svg]:shrink-0',
};

const TONE_CLASS: Record<MenuActionTone, string> = {
  default:
    'hover:bg-[#F3F5F8] hover:text-[#303237] focus-visible:bg-[#F3F5F8] focus-visible:text-[#303237] dark:hover:bg-[#F3F5F8]/10 dark:hover:text-white dark:focus-visible:bg-[#F3F5F8]/10 dark:focus-visible:text-white',
  danger:
    'hover:bg-[#F65555]/10 hover:text-[#F65555] focus-visible:bg-[#F65555]/10 focus-visible:text-[#F65555] dark:hover:bg-[#F65555]/15 dark:hover:text-[#F65555] dark:focus-visible:bg-[#F65555]/15 dark:focus-visible:text-[#F65555]',
  success:
    'hover:bg-[#47D682]/10 hover:text-[#47D682] focus-visible:bg-[#47D682]/10 focus-visible:text-[#47D682] dark:hover:bg-[#47D682]/15 dark:hover:text-[#47D682] dark:focus-visible:bg-[#47D682]/15 dark:focus-visible:text-[#47D682]',
};

export interface MenuActionItemProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: MenuActionTone;
  density?: MenuActionDensity;
  icon?: ReactNode;
}

export function MenuActionItem({
  tone = 'default',
  density = 'menu',
  icon,
  type = 'button',
  className,
  children,
  ...props
}: MenuActionItemProps) {
  return (
    <button
      type={type}
      className={[
        'flex w-full cursor-pointer items-center text-left font-sans font-medium transition-colors focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50',
        DENSITY_CLASS[density],
        TONE_CLASS[tone],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {icon}
      {children}
    </button>
  );
}
