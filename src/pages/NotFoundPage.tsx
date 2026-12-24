import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import illustration404 from '@/assets/figma/404-illustration.svg';

export function NotFoundPage() {
  const { t } = useTranslation();

  return (
    <div className="flex min-h-[calc(100vh-180px)] flex-col items-center justify-center py-12 text-center">
      <img
        src={illustration404}
        alt={t('notFound.alt')}
        className="size-[160px] sm:size-[192px]"
      />
      <h2 className="mt-4 font-heading text-[24px] font-semibold tracking-[-0.5px] text-[#303237] sm:text-[28px] dark:text-white">
        {t('notFound.heading')}
      </h2>
      <p className="mt-3 max-w-[404px] font-sans text-[16px] font-medium leading-[24px] tracking-[-0.04em] text-[#A3AEB3] dark:text-[#676D7C]">
        {t('notFound.line1')}
        <br />
        {t('notFound.line2')}
      </p>
      <Link
        to="/"
        className="mt-8 inline-flex h-[40px] items-center justify-center rounded-[4px] bg-[#FF9101] px-4 font-sans text-[16px] font-semibold leading-[20px] tracking-[-0.02em] text-white transition-colors hover:bg-[#E68200]"
      >
        {t('notFound.action')}
      </Link>
    </div>
  );
}
