import React, { useState } from 'react';
import { FaqSettings } from '../../types/modules';
import { INITIAL_MODULES_CONFIG } from '../../data/initialModules';
import { useLanguage } from '../../context/LanguageContext';
import { SupportedLanguage } from '../../utils/i18nData';
import { ChevronDown } from 'lucide-react';

interface FaqAccordionModuleProps {
  settings: FaqSettings;
}

const FAQ_TITLE_MAP: Record<SupportedLanguage, { heading: string; sub: string }> = {
  en: {
    heading: 'Frequently Asked Questions',
    sub: 'Essential information on requisition intake, verification timelines, and multimodal cargo protocols.',
  },
  ar: {
    heading: 'الأسئلة الشائعة وإرشادات التوريد',
    sub: 'إجابات واضحة حول استقبال الطلبات، التحقق من المواصفات، وشروط الشحن والتسليم.',
  },
  fr: {
    heading: 'Questions fréquentes',
    sub: 'Informations essentielles sur les devis, délais de vérification et protocoles de fret.',
  },
  de: {
    heading: 'Häufig gestellte Fragen',
    sub: 'Wichtige Antworten zu Angebotsanfragen, technischer Prüfung und Frachtabwicklung.',
  },
  zh: {
    heading: '常见问题解答',
    sub: '关于采购询盘受理、技术审核周期及多式联运履约规范的实用说明。',
  },
};

export const FaqAccordionModule: React.FC<FaqAccordionModuleProps> = ({ settings }) => {
  const { language } = useLanguage();
  const items = settings.items || [];
  const [openId, setOpenId] = useState<string | null>(items[0]?.id || null);

  if (items.length === 0) return null;
  const copy = FAQ_TITLE_MAP[language] || FAQ_TITLE_MAP.en;
  const DEF_FAQ = INITIAL_MODULES_CONFIG.faq_accordion;
  const headingEdited =
    settings.headingEn !== DEF_FAQ.headingEn || settings.headingAr !== DEF_FAQ.headingAr;
  const displayHeading = headingEdited
    ? language === 'ar'
      ? settings.headingAr
      : settings.headingEn
    : copy.heading;

  return (
    <section className="w-full bg-white dark:bg-[#17283D] text-[#08183A] dark:text-slate-100 py-14 sm:py-20 border-t border-slate-200 dark:border-white/10 transition-colors">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center space-y-2">
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#08183A] dark:text-white">
            {displayHeading}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">{copy.sub}</p>
        </div>

        <div className="space-y-3">
          {items.map((item, idx) => {
            const isOpen = openId === item.id;
            const q = language === 'ar' ? item.questionAr : item.questionEn;
            const a = language === 'ar' ? item.answerAr : item.answerEn;

            return (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200 dark:border-white/10 bg-[#F7F9FC] dark:bg-[#101C2C] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? null : item.id)}
                  aria-expanded={isOpen}
                  className="w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-4 text-start cursor-pointer hover:bg-slate-100/70 dark:hover:bg-white/5 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono text-xs font-bold text-[#1351B4] dark:text-sky-300 shrink-0">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="text-sm sm:text-base font-bold text-[#08183A] dark:text-white">
                      {q}
                    </span>
                  </div>
                  <ChevronDown
                    className={`w-5 h-5 text-slate-500 dark:text-slate-400 shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-[#1351B4] dark:text-sky-300' : ''
                    }`}
                  />
                </button>

                {isOpen && (
                  <div className="px-5 sm:px-6 pb-5 pt-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed border-t border-slate-200/70 dark:border-white/10 bg-white dark:bg-[#17283D]">
                    {a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
