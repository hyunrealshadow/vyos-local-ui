import type { InputHTMLAttributes, ReactNode, Ref } from 'react';
import { Input } from '@unrealshadow/ui-kit/components/input';

export interface VyosFieldShellOptions {
  error?: boolean;
  size?: 'sm' | 'md';
  focusWithin?: boolean;
  className?: string;
}

export function vyosFieldShellClass({
  error = false,
  size = 'md',
  focusWithin = false,
  className,
}: VyosFieldShellOptions = {}): string {
  const heightClass = size === 'sm' ? 'h-8' : 'h-10';
  const focusClass = focusWithin
    ? 'focus-within:border-[#FF9101] focus-within:ring-1 focus-within:ring-inset focus-within:ring-[#FF9101] dark:focus-within:border-[#FF9101]'
    : 'focus:border-[#FF9101] focus:ring-1 focus:ring-inset focus:ring-[#FF9101] focus-visible:border-[#FF9101] focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[#FF9101] dark:focus:border-[#FF9101] dark:focus-visible:border-[#FF9101]';

  const stateClass = error
    ? 'rounded-[4px] border border-[#F65555] bg-[#F65555]/[0.06] ring-1 ring-inset ring-[#F65555] focus:outline-none focus-visible:border-[#F65555] focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[#F65555] dark:border-[#F65555] dark:bg-[#F65555]/[0.06]'
    : `rounded-[4px] border border-[#D5E0E7] bg-white transition-colors not-disabled:hover:border-[#FFBF12] not-disabled:hover:ring-1 not-disabled:hover:ring-inset not-disabled:hover:ring-[#FFBF12] focus:outline-none disabled:cursor-not-allowed disabled:bg-[#F3F5F8] disabled:text-[#A3AEB3] dark:border-[#676D7C]/50 dark:bg-[#303237] dark:not-disabled:hover:border-[#FFBF12] dark:disabled:bg-[#303237]/60 dark:disabled:text-[#676D7C] ${focusClass}`;

  return [heightClass, stateClass, className].filter(Boolean).join(' ');
}

export function vyosSelectTriggerClass(
  className?: string,
  size: 'sm' | 'md' = 'sm',
): string {
  const sizeClass =
    size === 'md'
      ? 'h-10 data-[size=default]:h-10 px-3.5'
      : 'h-8 data-[size=default]:h-8 px-3';
  return [
    sizeClass,
    'cursor-pointer rounded-[4px] border border-[#D5E0E7] bg-white font-sans text-[14px] font-medium tracking-[-0.04em] text-[#303237] shadow-none transition-colors not-disabled:hover:border-[#FFBF12] not-disabled:hover:ring-1 not-disabled:hover:ring-inset not-disabled:hover:ring-[#FFBF12] not-disabled:hover:bg-white focus-visible:border-[#FF9101] focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[#FF9101] data-popup-open:border-[#FF9101] data-popup-open:ring-1 data-popup-open:ring-inset data-popup-open:ring-[#FF9101] disabled:cursor-not-allowed disabled:border-[#D5E0E7] disabled:bg-[#F6F8FA] disabled:text-[#A3AEB3] disabled:opacity-100 disabled:hover:bg-[#F6F8FA] disabled:[&_svg]:text-[#A3AEB3] dark:border-[#676D7C]/50 dark:bg-[#303237] dark:text-[#F3F5F8] dark:not-disabled:hover:border-[#FFBF12] dark:not-disabled:hover:bg-[#303237] dark:focus-visible:border-[#FF9101] dark:data-popup-open:border-[#FF9101] dark:disabled:border-[#454852] dark:disabled:bg-[#2B2D33] dark:disabled:text-[#676D7C] dark:disabled:hover:bg-[#2B2D33] dark:disabled:[&_svg]:text-[#676D7C] [&_svg]:size-3.5 [&_svg]:text-[#FF9101] [&>svg:last-child]:transition-transform data-popup-open:[&>svg:last-child]:rotate-180',
    className,
  ]
    .filter(Boolean)
    .join(' ');
}

export function vyosDropdownContentClass(className?: string): string {
  return [
    'rounded-[4px] border border-[#D5E0E7] bg-white shadow-[var(--vyos-shadow-dropdown)] ring-0 dark:border-[#454852] dark:bg-[#303237]',
    className,
  ]
    .filter(Boolean)
    .join(' ');
}

export interface FormFieldProps {
  id: string;
  label: ReactNode;
  labelExtra?: ReactNode;
  error?: string;
  className?: string;
  children: ReactNode;
}

export function FormField({
  id,
  label,
  labelExtra,
  error,
  className,
  children,
}: FormFieldProps) {
  return (
    <div className={['flex flex-col', className].filter(Boolean).join(' ')}>
      {labelExtra ? (
        <div className="mb-1 flex items-center gap-1.5">
          <label
            htmlFor={id}
            className="font-sans text-[14px] font-medium leading-[16px] tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]"
          >
            {label}
          </label>
          {labelExtra}
        </div>
      ) : (
        <label
          htmlFor={id}
          className="mb-1 font-sans text-[14px] font-medium leading-[16px] tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]"
        >
          {label}
        </label>
      )}
      {children}
      {error && (
        <p className="mt-1 font-sans text-[12px] font-normal leading-[14px] tracking-[-0.02em] text-[#F65555]">
          {error}
        </p>
      )}
    </div>
  );
}

export interface VyosInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  size?: 'sm' | 'md';
  error?: boolean;
  ref?: Ref<HTMLInputElement>;
}

export function VyosInput({
  size = 'md',
  error = false,
  className,
  ref,
  ...props
}: VyosInputProps) {
  const paddingClass = size === 'sm' ? 'px-2.5' : 'px-4';
  const invalidClass = error
    ? 'aria-invalid:border-[#F65555] aria-invalid:ring-1 aria-invalid:ring-inset aria-invalid:ring-[#F65555] dark:aria-invalid:border-[#F65555] dark:aria-invalid:ring-[#F65555]'
    : '';
  return (
    <Input
      ref={ref}
      size={size === 'sm' ? 'sm' : 'default'}
      aria-invalid={error || props['aria-invalid']}
      className={[
        vyosFieldShellClass({ error, size }),
        'py-0 shadow-none disabled:opacity-100 font-sans text-[14px] md:text-[14px] font-medium tracking-[-0.04em] text-[#303237] placeholder:text-[#A3AEB3] dark:text-[#F3F5F8] dark:placeholder:text-[#676D7C]',
        paddingClass,
        invalidClass,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    />
  );
}
