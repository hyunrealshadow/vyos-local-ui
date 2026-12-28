import { Checkbox } from '@unrealshadow/ui-kit/components/checkbox';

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
  return (
    <Checkbox
      id={id}
      checked={checked}
      indeterminate={indeterminate}
      disabled={disabled}
      aria-label={ariaLabel}
      onCheckedChange={(next) => onChange(Boolean(next))}
      className={[
        'size-[18px] cursor-pointer rounded-[4px] border border-[#D5E0E7] bg-white shadow-none transition-colors focus-visible:border-[#FF9101] focus-visible:ring-2 focus-visible:ring-[#FF9101] focus-visible:ring-offset-1 dark:border-[#676D7C] dark:bg-[#202027] dark:focus-visible:ring-offset-[#202027]',
        'not-data-disabled:hover:border-[#FFBF12] dark:not-data-disabled:hover:border-[#FFBF12]',
        'data-checked:border-[#FF9101] data-checked:bg-[#FF9101] data-checked:text-white not-data-disabled:data-checked:hover:border-[#FFBF12] not-data-disabled:data-checked:hover:bg-[#FFBF12] dark:data-checked:border-[#FF9101] dark:data-checked:bg-[#FF9101]',
        'data-indeterminate:border-[#FF9101] data-indeterminate:bg-[#FF9101] data-indeterminate:text-white data-indeterminate:[&_svg]:hidden data-indeterminate:before:block data-indeterminate:before:size-[10px] data-indeterminate:before:rounded-[2px] data-indeterminate:before:bg-current',
        'data-disabled:cursor-not-allowed data-disabled:opacity-100 data-disabled:border-[#D5E0E7] data-disabled:bg-[#F3F5F8] data-disabled:data-checked:border-[#D5E0E7] data-disabled:data-checked:bg-[#D5E0E7] data-disabled:data-checked:text-white data-disabled:data-indeterminate:border-[#D5E0E7] data-disabled:data-indeterminate:bg-[#D5E0E7] dark:data-disabled:border-[#676D7C] dark:data-disabled:bg-[#303237] dark:data-disabled:data-checked:border-[#676D7C] dark:data-disabled:data-checked:bg-[#676D7C] dark:data-disabled:data-checked:text-[#D5E0E7]',
        '[&_svg]:size-3.5 [&_svg]:stroke-[2.5]',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    />
  );
}
