import React from 'react';
import { ServiceItem } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { FlowRingsBackdrop, SpectrumHairline } from '../components/FlowLinesMotif';
import { SmartQuoteForm } from '../components/SmartQuoteForm';

interface QuotePageProps {
  services: ServiceItem[];
  preselectedServiceId?: string;
  onNavigate: (page: string, extra?: any) => void;
}

export const QuotePage: React.FC<QuotePageProps> = ({
  services,
  preselectedServiceId,
  onNavigate,
}) => {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen fl-dot-grid text-[#08183A] dark:text-slate-100 pb-24">
      <section className="relative bg-[#08183A] text-white py-14 sm:py-20 overflow-hidden">
        <FlowRingsBackdrop className="absolute -end-24 -top-24 w-[420px] h-[420px]" opacity={0.22} />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.16em] text-sky-300 font-bold">
            <span className="w-6 h-[2px] fl-spectrum-bar inline-block" aria-hidden="true" />
            <span>{t('quote.badge')}</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white max-w-3xl">
            {t('quote.heading')}
          </h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
            {t('quote.subheading')}
          </p>
        </div>
        <SpectrumHairline className="absolute bottom-0 inset-x-0" />
      </section>

      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        <SmartQuoteForm
          services={services}
          preselectedServiceId={preselectedServiceId}
          onNavigate={onNavigate}
        />
      </section>
    </div>
  );
};
