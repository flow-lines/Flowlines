import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import { FlowRingsBackdrop, SpectrumHairline } from '../components/FlowLinesMotif';
import { ShieldCheck, Lock, FileText } from 'lucide-react';

export const PrivacyPage: React.FC = () => {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen fl-dot-grid text-[#08183A] dark:text-slate-100 pb-24">
      <section className="relative bg-[#08183A] text-white py-14 sm:py-20 overflow-hidden">
        <FlowRingsBackdrop className="absolute -end-24 -top-24 w-[420px] h-[420px]" opacity={0.22} />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.16em] text-sky-300 font-bold">
            <span className="w-6 h-[2px] fl-spectrum-bar inline-block" aria-hidden="true" />
            <span>{t('nav.privacy')}</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white max-w-3xl">
            {t('privacy.heading')}
          </h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
            {t('brand.officialNotice')}
          </p>
        </div>
        <SpectrumHairline className="absolute bottom-0 inset-x-0" />
      </section>

      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="p-6 sm:p-10 rounded-xl bg-white dark:bg-[#17283D] border border-slate-200 dark:border-white/10 shadow-xs space-y-8 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          <div>
            <h2 className="text-lg font-extrabold text-[#08183A] dark:text-white mb-2 flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#1351B4] dark:text-[#00A4E4]" />
              <span>{t('privacy.s1Title')}</span>
            </h2>
            <p>{t('privacy.s1Body')}</p>
          </div>

          <div>
            <h2 className="text-lg font-extrabold text-[#08183A] dark:text-white mb-2 flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#1EB25A]" />
              <span>{t('privacy.s2Title')}</span>
            </h2>
            <p>{t('privacy.s2Body')}</p>
          </div>

          <div>
            <h2 className="text-lg font-extrabold text-[#08183A] dark:text-white mb-2 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#F57C00]" />
              <span>{t('privacy.s3Title')}</span>
            </h2>
            <p>{t('privacy.s3Body')}</p>
          </div>
        </div>
      </section>
    </div>
  );
};
