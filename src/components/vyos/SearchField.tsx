import { X } from 'lucide-react';
import { FormField, VyosInput } from './FormField';

export interface SearchFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (val: string) => void;
  placeholder: string;
  clearLabel: string;
  error?: string;
  size?: 'sm' | 'md';
  disabled?: boolean;
  className?: string;
}

export function SearchField({
  id,
  label,
  value,
  onChange,
  placeholder,
  clearLabel,
  error,
  size = 'sm',
  disabled = false,
  className = 'w-full min-w-0 md:max-w-[333px] lg:w-[321px] lg:shrink-0',
}: SearchFieldProps) {
  return (
    <FormField id={id} label={label} error={error} className={className}>
      <div className="relative">
        <VyosInput
          id={id}
          type="text"
          size={size}
          error={Boolean(error)}
          disabled={disabled}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="pr-7 dark:placeholder:text-[#A3AEB3]"
        />
        {value && !disabled && (
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label={clearLabel}
            className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer rounded-[2px] text-[#A3AEB3] hover:text-[#303237] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] dark:hover:text-white"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>
    </FormField>
  );
}
