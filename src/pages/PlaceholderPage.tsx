import { Link, useLocation } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Construction } from 'lucide-react';

interface PlaceholderPageProps {
  titleKey: string;
  descriptionKey: string;
}

export function PlaceholderPage({ titleKey, descriptionKey }: PlaceholderPageProps) {
  const location = useLocation();
  const { t } = useTranslation();

  return (
    <div className="mt-4 rounded-[6px] border border-[#D5E0E7] bg-[#F6F8FA] p-8 sm:p-10 dark:border-[#303237] dark:bg-[#303237]/30">
      <div className="flex size-11 items-center justify-center rounded-[6px] bg-[#FF9101]/12 text-[#FF9101]">
        <Construction className="size-5" />
      </div>
      <h2 className="mt-4 font-heading text-[22px] font-semibold tracking-[-0.03em] text-[#303237] dark:text-white">
        {t(titleKey)}
      </h2>
      <p className="mt-2 max-w-[540px] font-sans text-[15px] leading-relaxed text-[#676D7C] dark:text-[#A3AEB3]">
        {t(descriptionKey)}
      </p>
      <p className="mt-3 font-mono text-[12px] text-[#A3AEB3] dark:text-[#676D7C]">
        {t('common.routePrefix', { path: location.pathname })}
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex h-[38px] items-center justify-center rounded-[4px] border-2 border-[#A3AEB3] bg-white px-4 font-sans text-[14px] font-semibold text-[#303237] transition-colors hover:border-[#676D7C] hover:bg-[#F6F8FA] dark:border-[#676D7C] dark:bg-[#202027] dark:text-white dark:hover:bg-[#303237]"
      >
        {t('common.backToDashboard')}
      </Link>
    </div>
  );
}
