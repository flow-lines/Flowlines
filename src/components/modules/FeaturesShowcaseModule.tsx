import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { OFFICIAL_SECTORS, SupportedLanguage } from '../../utils/i18nData';
import { BrandImages } from '../../assets/images';
import { FlowRingsBackdrop } from '../FlowLinesMotif';
import { Globe2, HeartHandshake, Landmark, Building2, Store, ArrowRight, ArrowLeft } from 'lucide-react';

interface FeaturesShowcaseModuleProps {
  onNavigate: (page: string, extra?: any) => void;
}

const SECTOR_ICONS: Record<string, React.ElementType> = {
  intl_humanitarian: Globe2,
  ngo: HeartHandshake,
  government: Landmark,
  commercial: Building2,
  smb_individual: Store,
};

const HEADER_COPY: Record<SupportedLanguage, { kicker: string; heading: string; sub: string; cta: string }> = {
  en: {
    kicker: '09 · Sectors We Support',
    heading: 'Structured Delivery Across Five Institutional & Commercial Sectors',
    sub: 'FLOW LINES works across diverse institutional, humanitarian, governmental, and private commercial environments.',
    cta: 'Request Institutional Quote',
  },
  ar: {
    kicker: '09 · القطاعات التي نخدمها',
    heading: 'توريد منظم عبر خمسة قطاعات مؤسسية وتجارية رئيسية',
    sub: 'نخدم طيفاً واسعاً من المنظمات الدولية والجهات الحكومية والشركات التجارية والمشاريع الناشئة.',
    cta: 'تقديم طلب توريد مؤسسي',
  },
  fr: {
    kicker: '09 · Secteurs servis',
    heading: 'Accompagnement structuré sur cinq secteurs institutionnels et privés',
    sub: 'FLOW LINES intervient auprès des organisations internationales, ONG, entités publiques et entreprises.',
    cta: 'Demander un devis institutionnel',
  },
  de: {
    kicker: '09 · Unsere Branchen',
    heading: 'Strukturierte Versorgung für fünf institutionelle & gewerbliche Sektoren',
    sub: 'FLOW LINES unterstützt internationale Organisationen, NGOs, Behörden sowie Handels- und Privatkunden.',
    cta: 'Institutionelles Angebot anfordern',
  },
  zh: {
    kicker: '09 · 服务行业板块',
    heading: '面向五大机构与商业部门的结构化交付体系',
    sub: 'FLOW LINES 服务覆盖国际组织、非政府组织、政府机构、商业企业与中小企业客户。',
    cta: '申请机构专项报价',
  },
};

export const FeaturesShowcaseModule: React.FC<FeaturesShowcaseModuleProps> = ({ onNavigate }) => {
  const { language, isRtl } = useLanguage();
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;
  const copy = HEADER_COPY[language] || HEADER_COPY.en;
  const sectors = OFFICIAL_SECTORS[language] || OFFICIAL_SECTORS.en;

  return (
    <section className="relative w-full fl-dot-grid text-[#08183A] dark:text-slate-100 py-16 sm:py-24 overflow-hidden border-t border-slate-200 dark:border-white/10">
      <FlowRingsBackdrop className="absolute -top-28 -end-28 w-[420px] h-[420px]" opacity={0.09} />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Visual Framing Column (PDF Page 9 Left Visual) */}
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

            <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-white/10 shadow-md bg-white dark:bg-[#17283D]">
              <div className="h-1 w-full fl-spectrum-bar" aria-hidden="true" />
              <img
                src={BrandImages.electricalDigital}
                alt={copy.heading}
                className="w-full h-52 object-cover object-center"
              />
            </div>

            <button
              type="button"
              onClick={() => onNavigate('quote')}
              className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-md text-xs sm:text-sm font-bold bg-[#1351B4] hover:bg-[#0E3F91] text-white transition-colors cursor-pointer"
            >
              <span>{copy.cta}</span>
              <ArrowIcon className="w-4 h-4" />
            </button>
          </div>

          {/* 5 Official Sectors List */}
          <div className="lg:col-span-7 space-y-3.5">
            {sectors.map((sector) => {
              const Icon = SECTOR_ICONS[sector.id] || Building2;
              return (
                <div
                  key={sector.id}
                  className="bg-white dark:bg-[#17283D] rounded-xl border border-slate-200 dark:border-white/10 hover:border-[#1351B4]/40 dark:hover:border-[#00A4E4]/50 p-5 flex items-start gap-4 shadow-xs transition-colors"
                >
                  <div
                    className="w-11 h-11 rounded-lg flex items-center justify-center text-white shrink-0"
                    style={{ backgroundColor: sector.color }}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm sm:text-base font-extrabold text-[#08183A] dark:text-white">
                        {sector.title}
                      </h3>
                      <span className="font-mono text-xs font-bold text-slate-400 shrink-0">
                        {sector.num}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {sector.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
