import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { OFFICIAL_COOPERATION_PRINCIPLES, SupportedLanguage } from '../../utils/i18nData';
import { BrandImages } from '../../assets/images';
import { ArrowRight, ArrowLeft, Handshake } from 'lucide-react';

interface SavingsCalculatorModuleProps {
  onNavigate: (page: string, extra?: any) => void;
}

const SECTION_COPY: Record<SupportedLanguage, { kicker: string; heading: string; sub: string; ctaQuote: string; ctaSupplier: string }> = {
  en: {
    kicker: '11 · Principles of Cooperation',
    heading: 'How We Work with Clients & Supply Partners',
    sub: 'Every supply commitment and freight assignment is anchored in clarity, verifiable compliance, realistic scheduling, and long-term operational reliability.',
    ctaQuote: 'Request a Quote',
    ctaSupplier: 'Register as Supplier',
  },
  ar: {
    kicker: '11 · مبادئ التعاون والشراكة',
    heading: 'كيف نعمل مع عملائنا وشركاء التوريد',
    sub: 'تستند جميع عمليات التوريد والشحن لدينا إلى الانضباط التشغيلي، وضوح المواصفات، الالتزام بالجودة، والمواعيد الواقعية.',
    ctaQuote: 'طلب تسعيرة رسمية',
    ctaSupplier: 'التسجيل كمورد',
  },
  fr: {
    kicker: '11 · Principes de coopération',
    heading: 'Notre approche avec les clients et partenaires',
    sub: 'Chaque mission d’approvisionnement repose sur la clarté des spécifications, la conformité et des délais réalistes.',
    ctaQuote: 'Demander un devis',
    ctaSupplier: 'Inscription fournisseur',
  },
  de: {
    kicker: '11 · Kooperationsprinzipien',
    heading: 'Zusammenarbeit mit Kunden & Lieferpartnern',
    sub: 'Jeder Auftrag basiert auf technischer Klarheit, geprüfter Qualität und verlässlicher Termintreue.',
    ctaQuote: 'Angebot anfordern',
    ctaSupplier: 'Lieferant werden',
  },
  zh: {
    kicker: '11 · 合作准则',
    heading: '我们如何与客户及供应伙伴高效协作',
    sub: '每一项采购与货运履约均建立在严谨执行、清晰沟通、质量合规与务实交期的基础之上。',
    ctaQuote: '申请正式报价',
    ctaSupplier: '供应商入驻登记',
  },
};

export const SavingsCalculatorModule: React.FC<SavingsCalculatorModuleProps> = ({
  onNavigate,
}) => {
  const { language, isRtl } = useLanguage();
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;
  const copy = SECTION_COPY[language] || SECTION_COPY.en;
  const principles = OFFICIAL_COOPERATION_PRINCIPLES[language] || OFFICIAL_COOPERATION_PRINCIPLES.en;

  return (
    <section className="w-full bg-white dark:bg-[#0D1A31] text-[#08183A] dark:text-slate-100 py-16 sm:py-24 border-t border-slate-200 dark:border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Editorial Partnership Visual Column */}
          <div className="lg:col-span-5 space-y-6">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.16em] text-[#1351B4] dark:text-[#00A4E4] font-bold">
              <span className="w-6 h-[2px] fl-spectrum-bar inline-block" aria-hidden="true" />
              <span>{copy.kicker}</span>
            </div>

            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#08183A] dark:text-white leading-tight">
              {copy.heading}
            </h2>

            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              {copy.sub}
            </p>

            <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-white/10 shadow-sm">
              <img
                src={BrandImages.partnership}
                alt={copy.heading}
                className="w-full h-56 object-cover object-center"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('quote')}
                className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-md text-xs sm:text-sm font-bold bg-[#1351B4] hover:bg-[#0E3F91] text-white transition-colors cursor-pointer"
              >
                <span>{copy.ctaQuote}</span>
                <ArrowIcon className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('suppliers')}
                className="inline-flex items-center gap-2 px-4 py-3 min-h-[44px] rounded-md text-xs sm:text-sm font-semibold border border-slate-300 dark:border-white/15 hover:border-[#08183A] dark:hover:border-white/40 text-[#08183A] dark:text-white transition-colors cursor-pointer"
              >
                <Handshake className="w-4 h-4 text-[#1351B4] dark:text-[#00A4E4]" />
                <span>{copy.ctaSupplier}</span>
              </button>
            </div>
          </div>

          {/* 5 Official Principles of Cooperation (PDF Page 11) */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {principles.map((p, idx) => {
              const colors = ['#1351B4', '#00A4E4', '#1EB25A', '#F5B400', '#E52521'];
              const accent = colors[idx % colors.length];
              return (
                <div
                  key={p.num}
                  className={`rounded-xl border border-slate-200 dark:border-white/10 bg-[#F7F9FC] dark:bg-[#17283D] p-5 sm:p-6 space-y-2.5 ${
                    idx === 4 ? 'sm:col-span-2' : ''
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="w-8 h-8 rounded-md flex items-center justify-center font-mono text-xs font-extrabold text-white shrink-0"
                      style={{ backgroundColor: accent }}
                    >
                      {p.num}
                    </span>
                    <h3 className="text-base font-extrabold text-[#08183A] dark:text-white">
                      {p.title}
                    </h3>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {p.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
