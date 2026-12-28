import { Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { SearchField, VyosButton } from '@/components/vyos';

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
        <VyosButton size="sm" onClick={onOpenAddVrf} className="hidden lg:inline-flex">
          <Plus strokeWidth={2.5} />
          {t('vrf.addVrf')}
        </VyosButton>
      )}
    </div>
  );
}
