import { Switch } from '@unrealshadow/ui-kit/components/switch';

export interface ToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  ariaLabel?: string;
  id?: string;
  className?: string;
}

export function ToggleSwitch({
  checked,
  onChange,
  disabled = false,
  ariaLabel,
  id,
  className,
}: ToggleSwitchProps) {
  return (
    <Switch
      id={id}
      checked={checked}
      disabled={disabled}
      aria-label={ariaLabel}
      onCheckedChange={(next) => onChange(Boolean(next))}
      className={[
        'data-[size=default]:h-[22px] data-[size=default]:w-[36px] cursor-pointer border-0 p-[2px] shadow-none focus-visible:ring-2 focus-visible:ring-[#FF9101] focus-visible:ring-offset-1 dark:focus-visible:ring-offset-[#202027] data-checked:bg-[#FF9101] data-unchecked:bg-[#A3AEB3] dark:data-unchecked:bg-[#676D7C]',
        '[&_[data-slot=switch-thumb]]:size-[18px] [&_[data-slot=switch-thumb]]:bg-white dark:[&_[data-slot=switch-thumb]]:bg-white [&_[data-slot=switch-thumb]]:data-checked:translate-x-[14px] [&_[data-slot=switch-thumb]]:data-unchecked:translate-x-0',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    />
  );
}
