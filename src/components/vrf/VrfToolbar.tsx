import { Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@unrealshadow/ui-kit/components/button';
import { SearchField } from '@/components/vyos';

interface VrfToolbarProps {
  search: string;
  onSearchChange: (val: string) => void;
  onOpenAddVrf: () => void;
  showAddButton: boolean;
}

export function VrfToolbar({
  search,
  onSearchChange,
  onOpenAddVrf,
  showAddButton,
}: VrfToolbarProps) {
  const { t } = useTranslation();

  return (
    <div className="flex items-end justify-between gap-4">
      <SearchField
        id="vrf-search"
        label={t('vrf.searchLabel')}
        value={search}
        onChange={onSearchChange}
        placeholder={t('vrf.searchPlaceholder')}
        clearLabel={t('vrf.clearSearch')}
      />

      {showAddButton && (
        <Button
          type="button"
          onClick={onOpenAddVrf}
          className="hidden h-8 shrink-0 items-center gap-1.5 rounded-[4px] bg-[#FF9101] px-2.5 font-sans text-[14px] font-semibold leading-[20px] tracking-[-0.02em] text-white hover:bg-[#E68200] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] lg:inline-flex"
        >
          <Plus className="size-[18px]" strokeWidth={2.5} />
          {t('vrf.addVrf')}
        </Button>
      )}
    </div>
  );
}
