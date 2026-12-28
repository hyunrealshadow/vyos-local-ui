import { Check } from 'lucide-react';

export interface VyosCheckboxProps {
  checked: boolean;
  indeterminate?: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
  ariaLabel?: string;
  id?: string;
  className?: string;
}

export function VyosCheckbox({
  checked,
  indeterminate = false,
  disabled = false,
  onChange,
  ariaLabel,
  id,
  className,
}: VyosCheckboxProps) {
  const active = checked || indeterminate;

  const boxClass = active
    ? disabled
      ? 'bg-[#D5E0E7] text-white dark:bg-[#676D7C] dark:text-[#D5E0E7]'
      : 'bg-[#FF9101] text-white hover:bg-[#FFBF12]'
    : disabled
      ? 'border border-[#D5E0E7] bg-[#F3F5F8] dark:border-[#676D7C] dark:bg-[#303237]'
      : 'border border-[#D5E0E7] bg-white hover:border-[#FFBF12] dark:border-[#676D7C] dark:bg-[#202027] dark:hover:border-[#FFBF12]';

  return (
    <button
      id={id}
      type="button"
      role="checkbox"
      aria-checked={indeterminate ? 'mixed' : checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={[
        'inline-flex size-[18px] shrink-0 cursor-pointer items-center justify-center rounded-[4px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] focus-visible:ring-offset-1 disabled:cursor-not-allowed dark:focus-visible:ring-offset-[#202027]',
        boxClass,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {indeterminate ? (
        <span
          aria-hidden="true"
          className="size-[10px] rounded-[2px] bg-current"
        />
      ) : checked ? (
        <Check className="size-3.5" strokeWidth={2.5} />
      ) : null}
    </button>
  );
}
