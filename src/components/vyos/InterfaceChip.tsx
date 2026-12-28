import type { NetworkInterfaceCategory } from '@/api/types';
import { InterfaceTypeIcon } from '@/components/common/InterfaceTypeIcon';
import { VrfIcon } from '@/components/common/VrfIcon';

export interface InterfaceChipProps {
  name: string;
  configType?: string;
  category?: NetworkInterfaceCategory;
  isVrf?: boolean;
  size?: 'sm' | 'md';
  onClick?: () => void;
  className?: string;
}

export function InterfaceChip({
  name,
  configType,
  category,
  isVrf = false,
  size = 'sm',
  onClick,
  className,
}: InterfaceChipProps) {
  const sizeClass =
    size === 'md'
      ? 'h-8 min-w-[76px] justify-center gap-1.5 px-3'
      : 'h-6 gap-1 px-2 leading-none';

  const baseClass = [
    'inline-flex items-center rounded-[4px] border border-[#D5E0E7] bg-white font-sans text-[12px] font-medium tracking-[-0.02em] text-[#303237] dark:border-[#454852] dark:bg-[#202027] dark:text-white',
    sizeClass,
    onClick
      ? 'cursor-pointer transition-colors hover:border-[#FF9101] hover:text-[#FF9101] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] dark:hover:border-[#FF9101] dark:hover:text-[#FF9101]'
      : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const icon = isVrf ? (
    <VrfIcon className="size-4 shrink-0 text-[#676D7C] dark:text-[#A3AEB3]" />
  ) : (
    <InterfaceTypeIcon
      name={name}
      configType={configType}
      category={category}
      className="size-4 shrink-0"
    />
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={baseClass}>
        {icon}
        <span>{name}</span>
      </button>
    );
  }

  return (
    <span className={baseClass}>
      {icon}
      <span>{name}</span>
    </span>
  );
}
