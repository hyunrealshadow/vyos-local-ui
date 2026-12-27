import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@unrealshadow/ui-kit/components/select';
import { Skeleton } from '@unrealshadow/ui-kit/components/skeleton';

export interface VrfSelectOption {
  name: string;
  tableId: number;
  disabled?: boolean;
}

interface VrfSelectProps {
  vrfs: VrfSelectOption[];
  value: string;
  onValueChange: (vrfName: string) => void;
  label?: string;
  defaultLabel: string;
  tablePrefix: string;
  disabledLabel: string;
  loading?: boolean;
  disabled?: boolean;
  id?: string;
  className?: string;
}

export function VrfSelect({
  vrfs,
  value,
  onValueChange,
  label,
  defaultLabel,
  tablePrefix,
  disabledLabel,
  loading = false,
  disabled = false,
  id,
  className,
}: VrfSelectProps) {
  const selectedVrf = value === 'default' ? undefined : vrfs.find((v) => v.name === value);

  return (
    <div className={className ? `flex flex-col ${className}` : 'flex flex-col'}>
      {label && (
        <label
          htmlFor={id}
          className="mb-1 font-sans text-[14px] font-medium leading-[16px] tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]"
        >
          {label}
        </label>
      )}
      {loading ? (
        <Skeleton className="h-8 w-full rounded-[4px]" />
      ) : (
        <Select
          value={value}
          disabled={disabled}
          onValueChange={(next) => {
            if (typeof next === 'string' && next) {
              onValueChange(next);
            }
          }}
        >
          <SelectTrigger
            id={id}
            size="sm"
            aria-label={label || 'VRF'}
            className="h-8 w-full cursor-pointer rounded-[4px] border border-[#D5E0E7] bg-white px-3 font-sans text-[14px] font-medium tracking-[-0.04em] text-[#303237] shadow-none hover:bg-[#F6F8FA] focus-visible:border-[#FF9101] focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[#FF9101] disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#676D7C] dark:bg-[#303237] dark:text-[#F3F5F8] dark:hover:bg-[#3C3F47] dark:focus-visible:border-[#FF9101] [&_svg]:size-3.5 [&_svg]:text-[#FF9101]"
          >
          <SelectValue>
            {selectedVrf ? (
              <span className="flex min-w-0 items-center gap-2 truncate">
                <span
                  aria-hidden="true"
                  className={`size-2 shrink-0 rounded-full ${
                    selectedVrf.disabled
                      ? 'bg-[#A3AEB3] dark:bg-[#676D7C]'
                      : 'bg-[#47D682]'
                  }`}
                />
                <span className="truncate">{selectedVrf.name}</span>
                {selectedVrf.disabled && <span className="sr-only">{disabledLabel}</span>}
              </span>
            ) : (
              <span className="truncate">{defaultLabel}</span>
            )}
          </SelectValue>
        </SelectTrigger>
        <SelectContent
          side="bottom"
          align="start"
          className="min-w-(--anchor-width) rounded-[4px] border border-[#D5E0E7] bg-white shadow-[0_4px_16px_rgba(0,0,0,0.08)] ring-0 dark:border-[#454852] dark:bg-[#303237]"
        >
          <SelectItem
            value="default"
            className="font-sans text-[14px] font-medium tracking-[-0.04em] text-[#303237] dark:text-[#F3F5F8]"
          >
            <span>{defaultLabel}</span>
          </SelectItem>
          {vrfs.map((vrf) => (
            <SelectItem
              key={vrf.name}
              value={vrf.name}
              className="font-sans text-[14px] font-medium tracking-[-0.04em] text-[#303237] dark:text-[#F3F5F8]"
            >
              <span className="flex min-w-0 items-center gap-2">
                <span
                  aria-hidden="true"
                  className={`size-2 shrink-0 rounded-full ${
                    vrf.disabled ? 'bg-[#A3AEB3] dark:bg-[#676D7C]' : 'bg-[#47D682]'
                  }`}
                />
                <span className={vrf.disabled ? 'truncate opacity-70' : 'truncate'}>
                  {vrf.name}
                </span>
                <span className="shrink-0 font-normal text-[#676D7C] dark:text-[#A3AEB3]">
                  {tablePrefix} {vrf.tableId}
                </span>
                {vrf.disabled && <span className="sr-only">{disabledLabel}</span>}
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      )}
    </div>
  );
}
