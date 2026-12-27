import { X } from 'lucide-react';

export interface SearchFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (val: string) => void;
  placeholder: string;
  clearLabel: string;
  className?: string;
}

export function SearchField({
  id,
  label,
  value,
  onChange,
  placeholder,
  clearLabel,
  className = 'w-full min-w-0 md:max-w-[333px] lg:w-[321px] lg:shrink-0',
}: SearchFieldProps) {
  return (
    <div className={className}>
      <label
        htmlFor={id}
        className="mb-1 block font-sans text-[14px] font-medium leading-[16px] tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]"
      >
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="h-8 w-full rounded-[4px] border border-[#D5E0E7] bg-white px-2.5 pr-7 font-sans text-[14px] font-medium tracking-[-0.04em] text-[#303237] placeholder:text-[#A3AEB3] focus:border-[#FF9101] focus:outline-none focus:ring-1 focus:ring-inset focus:ring-[#FF9101] dark:border-[#676D7C] dark:bg-[#303237] dark:text-[#F3F5F8] dark:placeholder:text-[#A3AEB3] dark:focus:border-[#FF9101]"
        />
        {value && (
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
    </div>
  );
}
