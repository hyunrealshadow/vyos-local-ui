import type { InputHTMLAttributes, ReactNode, Ref } from 'react';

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
    ? 'focus-within:border-[#FF9101] focus-within:ring-[3px] focus-within:ring-[#FF9101]/20 dark:focus-within:border-[#FF9101]'
    : 'focus:border-[#FF9101] focus:ring-[3px] focus:ring-[#FF9101]/20 dark:focus:border-[#FF9101]';

  const stateClass = error
    ? 'rounded-[4px] border-2 border-[#F65555] bg-[#F65555]/[0.06] ring-2 ring-[#F65555]/10 focus:outline-none dark:border-[#F65555] dark:bg-[#F65555]/[0.06]'
    : `rounded-[4px] border border-[#D5E0E7] bg-white transition-colors hover:border-[#FFBF12] focus:outline-none disabled:cursor-not-allowed disabled:bg-[#F3F5F8] disabled:text-[#A3AEB3] disabled:hover:border-[#D5E0E7] dark:border-[#676D7C]/50 dark:bg-[#303237] dark:hover:border-[#FFBF12] dark:disabled:bg-[#303237]/60 dark:disabled:text-[#676D7C] dark:disabled:hover:border-[#676D7C]/50 ${focusClass}`;

  return [heightClass, stateClass, className].filter(Boolean).join(' ');
}

export function vyosSelectTriggerClass(className?: string): string {
  return [
    'h-8 cursor-pointer rounded-[4px] border border-[#D5E0E7] bg-white px-3 font-sans text-[14px] font-medium tracking-[-0.04em] text-[#303237] shadow-none transition-colors hover:border-[#FFBF12] hover:bg-[#F6F8FA] focus-visible:border-[#FF9101] focus-visible:ring-[3px] focus-visible:ring-[#FF9101]/20 disabled:cursor-not-allowed disabled:bg-[#F3F5F8] disabled:opacity-60 disabled:hover:border-[#D5E0E7] disabled:hover:bg-[#F3F5F8] disabled:[&_svg]:text-[#A3AEB3] dark:border-[#676D7C]/50 dark:bg-[#303237] dark:text-[#F3F5F8] dark:hover:border-[#FFBF12] dark:hover:bg-[#3C3F47] dark:focus-visible:border-[#FF9101] dark:disabled:bg-[#303237]/60 dark:disabled:hover:border-[#676D7C]/50 dark:disabled:hover:bg-[#303237]/60 dark:disabled:[&_svg]:text-[#676D7C] [&_svg]:size-3.5 [&_svg]:text-[#FF9101]',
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
  return (
    <input
      ref={ref}
      aria-invalid={error || props['aria-invalid']}
      className={vyosFieldShellClass({
        error,
        size,
        className: [
          'w-full font-sans text-[14px] font-medium tracking-[-0.04em] text-[#303237] placeholder:text-[#A3AEB3] dark:text-[#F3F5F8] dark:placeholder:text-[#676D7C]',
          paddingClass,
          className,
        ]
          .filter(Boolean)
          .join(' '),
      })}
      {...props}
    />
  );
}
