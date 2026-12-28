import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { AuthExpiredError } from '@/api/errors';
import { bgpOverviewQueryOptions } from '@/api/modules/bgp';
import { BgpNeighborsTab } from '@/components/bgp/BgpNeighborsTab';
import { BgpRoutesTab } from '@/components/bgp/BgpRoutesTab';
import { BgpSummaryBar } from '@/components/bgp/BgpSummaryBar';
import { AlertBanner, EmptyState, VyosButton } from '@/components/vyos';
import { useAuth } from '@/context/AuthContext';

type BgpTab = 'neighbors' | 'routes';

export function BgpPage() {
  const { t } = useTranslation();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<BgpTab>('neighbors');

  const bgpQuery = useQuery(bgpOverviewQueryOptions());

  useEffect(() => {
    if (bgpQuery.error instanceof AuthExpiredError) {
      logout();
      void navigate({ to: '/login', replace: true });
    }
  }, [bgpQuery.error, logout, navigate]);

  const loadError =
    bgpQuery.error && !(bgpQuery.error instanceof AuthExpiredError)
      ? bgpQuery.error instanceof Error
        ? bgpQuery.error.message
        : 'Unknown error'
      : null;

  if (loadError && !bgpQuery.data) {
    return (
      <AlertBanner
        variant="error"
        action={
          <VyosButton size="sm" onClick={() => void bgpQuery.refetch()}>
            {t('dashboard.retry')}
          </VyosButton>
        }
      >
        {t('bgp.errorLoad')} ({loadError})
      </AlertBanner>
    );
  }

  const isLoading = bgpQuery.isPending && !bgpQuery.data;
  const data = bgpQuery.data;

  if (!isLoading && data && !data.configured) {
    return (
      <EmptyState
        isFiltered={false}
        filteredMessage=""
        clearLabel=""
        onClear={() => {}}
        emptyTitle={t('bgp.emptyTitle')}
        emptyDescription={t('bgp.emptyDescription')}
      />
    );
  }

  return (
    <div
      className={`flex flex-col gap-5 ${
        activeTab === 'routes' ? 'md:h-full md:min-h-0 md:flex-1' : ''
      }`}
    >
      <div className="shrink-0">
        <BgpSummaryBar data={data} loading={isLoading} />
      </div>

      {/* Underline tabs */}
      <div
        role="tablist"
        aria-label={t('bgp.tabsAria')}
        className="flex shrink-0 items-center gap-6 border-b border-[#D5E0E7] dark:border-[#303237]"
      >
        {(['neighbors', 'routes'] as const).map((tab) => {
          const active = activeTab === tab;
          return (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab)}
              className={`-mb-px cursor-pointer border-b-2 pb-2.5 font-sans text-[15px] font-medium leading-[20px] tracking-[-0.03em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] ${
                active
                  ? 'border-[#FF9101] font-semibold text-[#202027] dark:text-white'
                  : 'border-transparent text-[#676D7C] hover:text-[#202027] dark:text-[#A3AEB3] dark:hover:text-white'
              }`}
            >
              {t(`bgp.tabs.${tab}`)}
            </button>
          );
        })}
      </div>

      {activeTab === 'neighbors' ? (
        <BgpNeighborsTab neighbors={data?.neighbors ?? []} loading={isLoading} />
      ) : (
        <BgpRoutesTab
          ipv4RibCount={data?.ipv4RibCount ?? 0}
          ipv6RibCount={data?.ipv6RibCount ?? 0}
          summaryLoading={isLoading}
          onAuthExpired={() => {
            logout();
            void navigate({ to: '/login', replace: true });
          }}
        />
      )}
    </div>
  );
}
