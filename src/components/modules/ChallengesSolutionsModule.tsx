import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { OFFICIAL_WORKFLOW_STEPS } from '../../utils/i18nData';
import { ArrowRight, ArrowLeft } from 'lucide-react';

interface ChallengesSolutionsModuleProps {
  onNavigate: (page: string, extra?: any) => void;
}

export const ChallengesSolutionsModule: React.FC<ChallengesSolutionsModuleProps> = ({
  onNavigate,
}) => {
  const { language, isRtl, t } = useLanguage();
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;
  const steps = OFFICIAL_WORKFLOW_STEPS[language] || OFFICIAL_WORKFLOW_STEPS.en;
  const [selectedStep, setSelectedStep] = useState(0);

  const active = steps[selectedStep] || steps[0];

  return (
    <section className="w-full fl-dot-grid-navy text-white py-16 sm:py-24 border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.16em] text-sky-300 font-bold">
              <span className="w-6 h-[2px] fl-spectrum-bar inline-block" aria-hidden="true" />
              <span>{t('workflow.badge')}</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white">
              {t('workflow.heading')}
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              {t('workflow.subheading')}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('workflow')}
            className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-md text-xs sm:text-sm font-bold bg-[#1351B4] hover:bg-[#0E3F91] text-white transition-colors cursor-pointer self-start lg:self-auto"
          >
            <span>{t('cta.learnWorkflow')}</span>
            <ArrowIcon className="w-4 h-4" />
          </button>
        </div>

        {/* 7-Step Horizontal / Interactive Process Diagram (PDF Page 10) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {steps.map((item, idx) => {
            const isSelected = idx === selectedStep;
            return (
              <button
                key={item.step}
                type="button"
                onClick={() => setSelectedStep(idx)}
                className={`text-start p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                  isSelected
                    ? 'bg-white text-[#08183A] border-white shadow-lg'
                    : 'bg-[#0F234B]/70 text-white border-white/10 hover:border-white/30'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-mono font-extrabold text-white"
                    style={{ backgroundColor: item.color }}
                  >
                    {item.step}
                  </span>
                  <span
                    className="h-1 flex-1 rounded-full opacity-75"
                    style={{ backgroundColor: item.color }}
                    aria-hidden="true"
                  />
                </div>
                <h3
                  className={`text-xs sm:text-sm font-bold leading-snug ${
                    isSelected ? 'text-[#08183A]' : 'text-white'
                  }`}
                >
                  {item.title}
                </h3>
              </button>
            );
          })}
        </div>

        {/* Selected Step Detail Callout */}
        <div className="bg-[#06132E] rounded-xl border border-white/15 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-start gap-4 max-w-3xl">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center font-mono text-base font-black text-white shrink-0"
              style={{ backgroundColor: active.color }}
            >
              {active.step}
            </div>
            <div className="space-y-1.5">
              <h4 className="text-lg sm:text-xl font-extrabold text-white">
                {active.title}
              </h4>
              <p className="text-sm text-slate-300 leading-relaxed">
                {active.desc}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('quote')}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-md text-xs sm:text-sm font-bold bg-[#1351B4] hover:bg-[#0E3F91] text-white transition-colors cursor-pointer shrink-0"
          >
            <span>{t('cta.requestQuote')}</span>
            <ArrowIcon className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
};
