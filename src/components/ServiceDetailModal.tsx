import React from 'react';
import { ServiceItem } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { getServiceTitle, getServiceShortDesc } from '../utils/i18nData';
import { SpectrumHairline } from './FlowLinesMotif';
import { X, CheckCircle2, ArrowRight, ArrowLeft, Layers, ShieldCheck, HelpCircle } from 'lucide-react';

interface ServiceDetailModalProps {
  service: ServiceItem;
  onClose: () => void;
  onInquire: (serviceId: string) => void;
  onOpenLanding?: (serviceId: string) => void;
}

export const ServiceDetailModal: React.FC<ServiceDetailModalProps> = ({
  service,
  onClose,
  onInquire,
  onOpenLanding,
}) => {
  const { language, isRtl, t } = useLanguage();
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  const title = getServiceTitle(service.id, language, service.titleEn, service.titleAr);
  const overview =
    language === 'ar'
      ? service.overviewAr
      : language === 'en'
      ? service.overviewEn
      : getServiceShortDesc(service.id, language, service.overviewEn, service.overviewAr);
  const scope = language === 'ar' ? service.scopeAr : service.scopeEn;
  const examples = language === 'ar' ? service.examplesAr : service.examplesEn;
  const useCases = language === 'ar' ? service.useCasesAr : service.useCasesEn;

  return (
    <div className="fixed inset-0 z-50 bg-[#06132E]/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="relative w-full max-w-3xl bg-white dark:bg-[#17283D] text-[#08183A] dark:text-white rounded-xl shadow-2xl border border-slate-200 dark:border-white/15 overflow-hidden my-8">
        <div className="bg-[#08183A] text-white p-6 sm:p-8 relative">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-5 end-5 p-2 rounded-md bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            aria-label={t('cta.close')}
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-sky-300 mb-2">
            <Layers className="w-4 h-4" />
            <span>{String(service.displayOrder).padStart(2, '0')}</span>
            <span className="text-white/30">/</span>
            <span>{service.categoryGroup.toUpperCase()}</span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white mb-3">
            {title}
          </h2>

          <p className="text-sm text-slate-300 leading-relaxed max-w-2xl">
            {overview}
          </p>
        </div>

        <SpectrumHairline className="h-[2px]" />

        <div className="p-6 sm:p-8 space-y-6 text-sm max-h-[65vh] overflow-y-auto">
          <div>
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[#1351B4] dark:text-[#00A4E4] mb-2 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4" />
              <span>{t('services.scope')}</span>
            </h3>
            <p className="p-4 rounded-lg bg-[#F7F9FC] dark:bg-[#101C2C] border border-slate-200 dark:border-white/10 leading-relaxed text-slate-700 dark:text-slate-300">
              {scope}
            </p>
          </div>

          <div>
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[#1351B4] dark:text-[#00A4E4] mb-3">
              {t('services.examples')}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {examples.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2.5 p-3 rounded-md bg-[#F7F9FC] dark:bg-[#101C2C] border border-slate-200 dark:border-white/10 text-xs font-medium text-[#08183A] dark:text-slate-200"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#1EB25A] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[#1351B4] dark:text-[#00A4E4] mb-3">
              {t('services.useCases')}
            </h3>
            <ul className="space-y-2">
              {useCases.map((uc, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#F57C00] shrink-0 mt-1.5" />
                  <span>{uc}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="p-3.5 rounded-lg bg-slate-100 dark:bg-[#101C2C] border border-slate-200 dark:border-white/10 text-xs text-slate-700 dark:text-slate-300 flex items-start gap-2">
            <HelpCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#1351B4] dark:text-[#00A4E4]" />
            <span>{t('brand.officialNotice')}</span>
          </div>
        </div>

        <div className="bg-[#F7F9FC] dark:bg-[#101C2C] px-6 py-4 border-t border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#08183A] dark:hover:text-white cursor-pointer"
            >
              {t('cta.close')}
            </button>
            {onOpenLanding && (
              <button
                type="button"
                onClick={() => onOpenLanding(service.id)}
                className="px-4 py-2 min-h-[40px] rounded-md text-xs font-bold border border-slate-300 dark:border-white/15 bg-white dark:bg-[#17283D] text-[#1351B4] dark:text-sky-300 cursor-pointer"
              >
                {language === 'ar' ? 'استعراض صفحة الخدمة والباقات' : 'Full Service Page'}
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onInquire(service.id);
            }}
            className="px-5 py-2.5 min-h-[44px] rounded-md text-xs font-bold bg-[#1351B4] hover:bg-[#0E3F91] text-white shadow-xs flex items-center gap-2 cursor-pointer transition-colors"
          >
            <span>{t('cta.inquireNow')}</span>
            <ArrowIcon className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
