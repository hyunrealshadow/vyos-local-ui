export type StatusDotState = 'active' | 'error' | 'warning' | 'disabled';

export interface StatusDotProps {
  status: StatusDotState;
  size?: 'sm' | 'md';
  bordered?: boolean;
  className?: string;
}

const COLOR_CLASS: Record<StatusDotState, string> = {
  active: 'bg-[#47D682]',
  error: 'bg-[#F65555]',
  warning: 'bg-[#FFBF12]',
  disabled: 'bg-[#A3AEB3]',
};

export function StatusDot({
  status,
  size = 'sm',
  bordered = true,
  className,
}: StatusDotProps) {
  const sizeClass = size === 'md' ? 'size-2' : 'size-1.5';
  const borderClass = bordered ? 'border border-[#F3F5F8] dark:border-[#303237]' : '';
  return (
    <span
      aria-hidden="true"
      className={['shrink-0 rounded-full', sizeClass, COLOR_CLASS[status], borderClass, className]
        .filter(Boolean)
        .join(' ')}
    />
  );
}
