import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import { OFFICIAL_WORKFLOW_STEPS } from '../utils/i18nData';
import { FlowRingsBackdrop, SpectrumHairline } from '../components/FlowLinesMotif';
import { ShieldAlert, ArrowRight, ArrowLeft, FileText } from 'lucide-react';

interface HowWeWorkPageProps {
  onNavigate: (page: string) => void;
}

export const HowWeWorkPage: React.FC<HowWeWorkPageProps> = ({ onNavigate }) => {
  const { language, isRtl, t } = useLanguage();
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;
  const steps = OFFICIAL_WORKFLOW_STEPS[language] || OFFICIAL_WORKFLOW_STEPS.en;

  return (
    <div className="min-h-screen fl-dot-grid text-[#08183A] dark:text-slate-100 pb-24">
      <section className="relative bg-[#08183A] text-white py-14 sm:py-20 overflow-hidden">
        <FlowRingsBackdrop className="absolute -end-24 -top-24 w-[420px] h-[420px]" opacity={0.22} />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.16em] text-sky-300 font-bold">
            <span className="w-6 h-[2px] fl-spectrum-bar inline-block" aria-hidden="true" />
            <span>{t('workflow.badge')}</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white max-w-3xl">
            {t('workflow.heading')}
          </h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
            {t('workflow.subheading')}
          </p>
        </div>
        <SpectrumHairline className="absolute bottom-0 inset-x-0" />
      </section>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div className="p-4 sm:p-5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-700/40 text-amber-950 dark:text-amber-200 text-xs sm:text-sm flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-[#F57C00] shrink-0 mt-0.5" />
          <p className="leading-relaxed">{t('workflow.notice')}</p>
        </div>

        <div className="space-y-4">
          {steps.map((st) => (
            <div
              key={st.step}
              className="p-6 sm:p-7 rounded-xl bg-white dark:bg-[#17283D] border border-slate-200 dark:border-white/10 shadow-xs flex items-start gap-5"
            >
              <div
                className="w-12 h-12 rounded-xl font-mono font-extrabold text-base text-white flex items-center justify-center shrink-0"
                style={{ backgroundColor: st.color }}
              >
                {st.step}
              </div>
              <div className="space-y-1.5">
                <h2 className="text-base sm:text-lg font-extrabold text-[#08183A] dark:text-white">{st.title}</h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{st.desc}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="p-8 rounded-xl bg-[#08183A] border border-white/10 text-white text-center space-y-4">
          <h3 className="text-xl font-extrabold">{t('quote.heading')}</h3>
          <p className="text-xs sm:text-sm text-slate-300 max-w-xl mx-auto">{t('quote.subheading')}</p>
          <button
            type="button"
            onClick={() => onNavigate('quote')}
            className="inline-flex items-center gap-2 px-6 py-3 min-h-[44px] rounded-md text-xs sm:text-sm font-bold bg-[#1351B4] hover:bg-[#0E3F91] text-white cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            <span>{t('cta.requestQuote')}</span>
            <ArrowIcon className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
