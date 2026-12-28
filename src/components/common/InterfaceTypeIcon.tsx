import { BondIcon } from './BondIcon';
import { BridgeIcon } from './BridgeIcon';
import { InterfaceIcon } from './InterfaceIcon';

export type InterfaceCategory = 'interface' | 'bond' | 'bridge';

export function getInterfaceCategory(name: string, configType?: string): InterfaceCategory {
  if (configType === 'bonding' || /^bond/i.test(name)) return 'bond';
  if (configType === 'bridge' || /^br\d|^bridge/i.test(name)) return 'bridge';
  return 'interface';
}

interface InterfaceTypeIconProps {
  name?: string;
  configType?: string;
  category?: InterfaceCategory;
  muted?: boolean;
  className?: string;
}

export function InterfaceTypeIcon({
  name = '',
  configType,
  category,
  muted = false,
  className = 'size-4',
}: InterfaceTypeIconProps) {
  const resolved = category ?? getInterfaceCategory(name, configType);
  const mutedClass = 'text-[#A3AEB3] dark:text-[#676D7C]';
  if (resolved === 'bond') {
    return <BondIcon className={`${className} ${muted ? mutedClass : 'text-[#47D682]'}`} />;
  }
  if (resolved === 'bridge') {
    return <BridgeIcon className={`${className} ${muted ? mutedClass : 'text-[#FF9101]'}`} />;
  }
  return <InterfaceIcon className={`${className} ${muted ? mutedClass : 'text-[#2F80ED]'}`} />;
}
