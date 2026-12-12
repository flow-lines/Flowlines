import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import { OFFICIAL_ABOUT_COPY, OFFICIAL_CONTACT, OFFICIAL_COOPERATION_PRINCIPLES, SupportedLanguage } from '../utils/i18nData';
import { BrandImages } from '../assets/images';
import { FlowRingsBackdrop, SpectrumHairline } from '../components/FlowLinesMotif';
import { Compass, Target, ArrowRight, ArrowLeft, FileDown } from 'lucide-react';

const PROFILE_PDF_BY_LANG: Record<SupportedLanguage, string> = {
  en: '/assets/aistudio/FLOWLINES_EN_PROFILE_b793f112.pdf',
  ar: '/assets/aistudio/flowlines_profile_-_ar_6b1b74cf.pdf',
  fr: '/assets/aistudio/flow_Lines_fr_0207534e.pdf',
  de: '/assets/aistudio/flowlines_-________cf8ebd02.pdf',
  zh: '/assets/aistudio/flowlines_china_73fdd94f.pdf',
};

const DOWNLOAD_LABEL_BY_LANG: Record<SupportedLanguage, string> = {
  en: 'Official Corporate Profile 2027 (PDF)',
  ar: 'تحميل الملف التعريفي للشركة 2027 (PDF)',
  fr: 'Profil officiel de l’entreprise 2027 (PDF)',
  de: 'Offizielles Unternehmensprofil 2027 (PDF)',
  zh: '下载公司官方简介 2027 (PDF)',
};

interface AboutPageProps {
  onNavigate: (page: string) => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({ onNavigate }) => {
  const { language, isRtl, t } = useLanguage();
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;
  const copy = OFFICIAL_ABOUT_COPY[language] || OFFICIAL_ABOUT_COPY.en;
  const ceoCopy = OFFICIAL_CONTACT.ceo[language] || OFFICIAL_CONTACT.ceo.en;
  const cooperation = OFFICIAL_COOPERATION_PRINCIPLES[language] || OFFICIAL_COOPERATION_PRINCIPLES.en;
  const profilePdf = PROFILE_PDF_BY_LANG[language] || PROFILE_PDF_BY_LANG.en;

  return (
    <div className="min-h-screen fl-dot-grid text-[#08183A] dark:text-slate-100 pb-24">
      <section className="relative bg-[#08183A] text-white py-14 sm:py-20 overflow-hidden">
        <FlowRingsBackdrop className="absolute -end-24 -top-24 w-[420px] h-[420px]" opacity={0.22} />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.16em] text-sky-300 font-bold">
            <span className="w-6 h-[2px] fl-spectrum-bar inline-block" aria-hidden="true" />
            <span>{t('nav.about')}</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white max-w-3xl">
            {copy.whoWeAreHeading}
          </h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
            {copy.bodyCopy}
          </p>
        </div>
        <SpectrumHairline className="absolute bottom-0 inset-x-0" />
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <blockquote className="p-6 sm:p-8 bg-white dark:bg-[#17283D] rounded-xl border border-slate-200 dark:border-white/10 shadow-xs space-y-4">
              <p className="text-lg sm:text-xl font-bold text-[#08183A] dark:text-white leading-relaxed">
                “{copy.quoteStatement}”
              </p>
              <footer className="pt-3 border-t border-slate-100 dark:border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                <span className="font-bold text-[#1351B4] dark:text-sky-300">{ceoCopy.name}</span>
                <span className="text-slate-500 dark:text-slate-400">{ceoCopy.title}</span>
              </footer>
            </blockquote>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('services')}
                className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-md text-xs sm:text-sm font-bold bg-[#1351B4] hover:bg-[#0E3F91] text-white transition-colors cursor-pointer"
              >
                <span>{t('cta.exploreServices')}</span>
                <ArrowIcon className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('workflow')}
                className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-md text-xs sm:text-sm font-semibold bg-white dark:bg-[#17283D] border border-slate-300 dark:border-white/15 hover:border-[#08183A] dark:hover:border-white/40 text-[#08183A] dark:text-white transition-colors cursor-pointer"
              >
                <span>{t('cta.learnWorkflow')}</span>
              </button>
              <a
                href={profilePdf}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-3 min-h-[44px] rounded-md text-xs sm:text-sm font-semibold bg-white dark:bg-[#17283D] border border-slate-300 dark:border-white/15 hover:border-[#1351B4] text-[#08183A] dark:text-white transition-colors"
              >
                <FileDown className="w-4 h-4 text-[#1351B4] dark:text-sky-300" />
                <span>{DOWNLOAD_LABEL_BY_LANG[language]}</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-white/10 shadow-md bg-white dark:bg-[#17283D]">
              <img
                src={BrandImages.solar}
                alt="FLOW LINES Supply & Infrastructure"
                className="w-full h-72 object-cover object-center"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-[#17283D] rounded-xl border border-slate-200 dark:border-white/10 p-6 sm:p-8 space-y-3">
            <div className="flex items-center gap-2.5 text-[#1351B4] dark:text-[#00A4E4] font-bold">
              <Compass className="w-5 h-5" />
              <h2 className="text-lg font-extrabold text-[#08183A] dark:text-white">{copy.visionLabel}</h2>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{copy.visionText}</p>
          </div>
          <div className="bg-white dark:bg-[#17283D] rounded-xl border border-slate-200 dark:border-white/10 p-6 sm:p-8 space-y-3">
            <div className="flex items-center gap-2.5 text-[#1EB25A] font-bold">
              <Target className="w-5 h-5" />
              <h2 className="text-lg font-extrabold text-[#08183A] dark:text-white">{copy.missionLabel}</h2>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{copy.missionText}</p>
          </div>
        </div>

        <div className="space-y-6">
          <h2 className="text-2xl font-extrabold text-[#08183A] dark:text-white">{copy.pillarsHeading}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {copy.pillars.map((p) => (
              <div key={p.num} className="bg-white dark:bg-[#17283D] rounded-xl border border-slate-200 dark:border-white/10 p-5 space-y-2.5">
                <span
                  className="inline-flex items-center justify-center w-8 h-8 rounded-md text-xs font-mono font-bold text-white"
                  style={{ backgroundColor: p.color }}
                >
                  {p.num}
                </span>
                <h3 className="text-base font-extrabold text-[#08183A] dark:text-white">{p.title}</h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{p.desc}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <h2 className="text-2xl font-extrabold text-[#08183A] dark:text-white">01 — 05</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {cooperation.map((c) => (
              <div key={c.num} className="bg-white dark:bg-[#17283D] rounded-xl border border-slate-200 dark:border-white/10 p-5 space-y-2">
                <span className="font-mono text-xs font-bold text-[#1351B4] dark:text-[#00A4E4]">{c.num}</span>
                <h3 className="text-sm font-extrabold text-[#08183A] dark:text-white">{c.title}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{c.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
