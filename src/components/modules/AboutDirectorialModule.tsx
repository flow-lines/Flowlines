import React, { useState } from 'react';
import { AboutDirectorialSettings } from '../../types/modules';
import { INITIAL_MODULES_CONFIG } from '../../data/initialModules';
import { useLanguage } from '../../context/LanguageContext';
import { OFFICIAL_ABOUT_COPY, OFFICIAL_CONTACT, SupportedLanguage } from '../../utils/i18nData';
import { FlowRingsBackdrop } from '../FlowLinesMotif';
import { FileDown, ArrowRight, ArrowLeft, Compass, Target } from 'lucide-react';

interface AboutDirectorialModuleProps {
  settings: AboutDirectorialSettings;
  onNavigate: (page: string, extra?: any) => void;
}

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

const DEFAULT_ABOUT = INITIAL_MODULES_CONFIG.about_directorial;

export const AboutDirectorialModule: React.FC<AboutDirectorialModuleProps> = ({
  settings,
  onNavigate,
}) => {
  const { language, isRtl, t } = useLanguage();
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;
  const copy = OFFICIAL_ABOUT_COPY[language] || OFFICIAL_ABOUT_COPY.en;
  const [activeTab, setActiveTab] = useState<'vision' | 'mission'>('vision');

  const isHeadingEdited =
    settings.headingEn !== DEFAULT_ABOUT.headingEn || settings.headingAr !== DEFAULT_ABOUT.headingAr;
  const displayHeading =
    language === 'ar'
      ? (isHeadingEdited ? settings.headingAr : copy.whoWeAreHeading)
      : language === 'en'
      ? (isHeadingEdited ? settings.headingEn : copy.whoWeAreHeading)
      : isHeadingEdited
      ? settings.headingEn || settings.headingAr
      : copy.whoWeAreHeading;

  const isQuoteEdited =
    settings.directorStatementEn !== DEFAULT_ABOUT.directorStatementEn ||
    settings.directorStatementAr !== DEFAULT_ABOUT.directorStatementAr;
  const displayQuote =
    language === 'ar'
      ? (isQuoteEdited ? settings.directorStatementAr : copy.quoteStatement)
      : language === 'en'
      ? (isQuoteEdited ? settings.directorStatementEn : copy.quoteStatement)
      : isQuoteEdited
      ? settings.directorStatementEn || settings.directorStatementAr
      : copy.quoteStatement;

  const ceoCopy = OFFICIAL_CONTACT.ceo[language] || OFFICIAL_CONTACT.ceo.en;
  const isDirectorNameEdited =
    settings.directorNameEn !== DEFAULT_ABOUT.directorNameEn ||
    settings.directorNameAr !== DEFAULT_ABOUT.directorNameAr;
  const isDirectorTitleEdited =
    settings.directorTitleEn !== DEFAULT_ABOUT.directorTitleEn ||
    settings.directorTitleAr !== DEFAULT_ABOUT.directorTitleAr;

  const directorName =
    language === 'ar'
      ? (isDirectorNameEdited ? settings.directorNameAr : ceoCopy.name)
      : language === 'en'
      ? (isDirectorNameEdited ? settings.directorNameEn : ceoCopy.name)
      : isDirectorNameEdited
      ? settings.directorNameEn || settings.directorNameAr
      : ceoCopy.name;
  const directorTitle =
    language === 'ar'
      ? (isDirectorTitleEdited ? settings.directorTitleAr : ceoCopy.title)
      : language === 'en'
      ? (isDirectorTitleEdited ? settings.directorTitleEn : ceoCopy.title)
      : isDirectorTitleEdited
      ? settings.directorTitleEn || settings.directorTitleAr
      : ceoCopy.title;

  const profilePdf =
    (settings.profilePdfUrl && settings.profilePdfUrl !== DEFAULT_ABOUT.profilePdfUrl
      ? settings.profilePdfUrl
      : PROFILE_PDF_BY_LANG[language]) || PROFILE_PDF_BY_LANG.en;

  const customAcc = settings.accordionItems || DEFAULT_ABOUT.accordionItems;
  const visionAcc = customAcc.find((a) => a.id === 'vision');
  const missionAcc = customAcc.find((a) => a.id === 'mission');
  const visionDef = DEFAULT_ABOUT.accordionItems.find((a) => a.id === 'vision');
  const missionDef = DEFAULT_ABOUT.accordionItems.find((a) => a.id === 'mission');

  const visionEdited =
    visionAcc &&
    visionDef &&
    (visionAcc.contentEn !== visionDef.contentEn || visionAcc.contentAr !== visionDef.contentAr);
  const missionEdited =
    missionAcc &&
    missionDef &&
    (missionAcc.contentEn !== missionDef.contentEn || missionAcc.contentAr !== missionDef.contentAr);

  const visionText = visionEdited
    ? language === 'ar'
      ? visionAcc!.contentAr
      : visionAcc!.contentEn
    : copy.visionText;

  const missionText = missionEdited
    ? language === 'ar'
      ? missionAcc!.contentAr
      : missionAcc!.contentEn
    : copy.missionText;

  const pillars = copy.pillars.map((pillar, idx) => {
    const acc = customAcc[idx];
    const def = DEFAULT_ABOUT.accordionItems[idx];
    const accEdited =
      acc &&
      def &&
      (acc.titleEn !== def.titleEn ||
        acc.titleAr !== def.titleAr ||
        acc.contentEn !== def.contentEn ||
        acc.contentAr !== def.contentAr);
    if (!accEdited || !acc) return pillar;
    return {
      ...pillar,
      title: language === 'ar' ? acc.titleAr : acc.titleEn,
      desc: language === 'ar' ? acc.contentAr : acc.contentEn,
    };
  });

  return (
    <section className="relative w-full fl-dot-grid text-[#08183A] dark:text-slate-100 py-14 sm:py-24 overflow-hidden transition-colors">
      {/* Subtle Flow Rings Watermark */}
      <FlowRingsBackdrop
        className="absolute -bottom-32 -start-32 w-[460px] h-[460px]"
        opacity={0.08}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14 sm:space-y-16">
        {/* Part 1: Who We Are (PDF Page 2 Editorial Split) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-14 items-start">
          <div className="lg:col-span-5 space-y-5">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.16em] text-[#1351B4] dark:text-sky-300 font-bold">
              <span className="w-6 h-[2px] fl-spectrum-bar inline-block" aria-hidden="true" />
              <span>{copy.sectionKicker}</span>
            </div>

            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#08183A] dark:text-white leading-tight">
              {displayHeading}
            </h2>

            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              {copy.bodyCopy}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('about')}
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-md text-xs sm:text-sm font-semibold bg-[#08183A] dark:bg-[#1351B4] hover:bg-[#1351B4] dark:hover:bg-[#2877B8] text-white transition-colors cursor-pointer"
              >
                <span>{t('nav.about')}</span>
                <ArrowIcon className="w-4 h-4" />
              </button>

              <a
                href={profilePdf}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-md text-xs sm:text-sm font-semibold bg-white dark:bg-[#17283D] border border-slate-300 dark:border-white/15 hover:border-[#1351B4] text-[#08183A] dark:text-white transition-colors"
              >
                <FileDown className="w-4 h-4 text-[#1351B4] dark:text-sky-300" />
                <span>{DOWNLOAD_LABEL_BY_LANG[language]}</span>
              </a>
            </div>
          </div>

          {/* Editorial Quote Block + Director Card + Vision/Mission Tabs */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white dark:bg-[#17283D] rounded-xl border border-slate-200 dark:border-white/10 shadow-sm overflow-hidden">
              <div className="h-1 w-full fl-spectrum-bar" aria-hidden="true" />
              <div className="p-6 sm:p-8 space-y-4">
                <blockquote className="text-lg sm:text-2xl font-bold text-[#08183A] dark:text-white leading-snug">
                  “{displayQuote}”
                </blockquote>
                <div className="pt-3 border-t border-slate-100 dark:border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400 font-mono">
                  <div className="flex items-center gap-2.5">
                    {settings.directorPhotoUrl && (
                      <img
                        src={settings.directorPhotoUrl}
                        alt={directorName}
                        className="w-9 h-9 rounded-full object-cover border border-[#1351B4]/40 shrink-0"
                      />
                    )}
                    <span className="font-bold text-[#1351B4] dark:text-sky-300">{directorName}</span>
                  </div>
                  <span>{directorTitle}</span>
                </div>
              </div>
            </div>

            {/* Vision & Mission Interactive Selector (PDF Page 3) */}
            <div className="bg-white dark:bg-[#17283D] rounded-xl border border-slate-200 dark:border-white/10 shadow-sm p-6 sm:p-8 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 dark:border-white/10 pb-4">
                <h3 className="text-base sm:text-lg font-extrabold text-[#08183A] dark:text-white">
                  {copy.guidesHeading}
                </h3>

                <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-[#101C2C] p-1 rounded-md">
                  <button
                    type="button"
                    onClick={() => setActiveTab('vision')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-bold transition-colors cursor-pointer ${
                      activeTab === 'vision'
                        ? 'bg-[#1351B4] text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:text-[#08183A] dark:hover:text-white'
                    }`}
                  >
                    <Compass className="w-3.5 h-3.5" />
                    <span>{copy.visionLabel}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('mission')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-bold transition-colors cursor-pointer ${
                      activeTab === 'mission'
                        ? 'bg-[#1351B4] text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:text-[#08183A] dark:hover:text-white'
                    }`}
                  >
                    <Target className="w-3.5 h-3.5" />
                    <span>{copy.missionLabel}</span>
                  </button>
                </div>
              </div>

              <p className="text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed min-h-[56px]">
                {activeTab === 'vision' ? visionText : missionText}
              </p>
            </div>
          </div>
        </div>

        {/* Part 2: Four Core Principles (PDF Page 3 Structured Row) */}
        <div className="space-y-6">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-3">
            <h3 className="text-lg sm:text-xl font-extrabold text-[#08183A] dark:text-white">
              {copy.pillarsHeading}
            </h3>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400">01 — 04</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {pillars.map((pillar) => (
              <div
                key={pillar.num}
                className="bg-white dark:bg-[#17283D] rounded-xl border border-slate-200 dark:border-white/10 p-5 sm:p-6 shadow-xs flex flex-col justify-between gap-4 hover:border-[#1351B4]/50 dark:hover:border-sky-400/40 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span
                      className="inline-flex items-center justify-center w-8 h-8 rounded-md text-xs font-mono font-bold text-white"
                      style={{ backgroundColor: pillar.color }}
                    >
                      {pillar.num}
                    </span>
                    <span
                      className="h-1 w-10 rounded-full"
                      style={{ backgroundColor: pillar.color }}
                      aria-hidden="true"
                    />
                  </div>
                  <h4 className="text-base font-extrabold text-[#08183A] dark:text-white">
                    {pillar.title}
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {pillar.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

