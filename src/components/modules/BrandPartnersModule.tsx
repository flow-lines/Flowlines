import React from 'react';
import { BrandPartnersSettings } from '../../types/modules';
import { INITIAL_MODULES_CONFIG } from '../../data/initialModules';
import { useLanguage } from '../../context/LanguageContext';
import { SupportedLanguage } from '../../utils/i18nData';

interface BrandPartnersModuleProps {
  settings: BrandPartnersSettings;
}

const HEADING_MAP: Record<SupportedLanguage, string> = {
  en: 'Approved Supply Channels & Freight Alliances',
  ar: 'شبكة قنوات التوريد المعتمدة وشركاء الشحن',
  fr: 'Réseaux d’approvisionnement & Alliances fret',
  de: 'Zertifizierte Lieferkanäle & Frachtnetzwerke',
  zh: '认证供应链渠道与国际货运联盟',
};

const DEFAULT_BP = INITIAL_MODULES_CONFIG.brand_partners;

export const BrandPartnersModule: React.FC<BrandPartnersModuleProps> = ({ settings }) => {
  const { language } = useLanguage();
  const partners = settings.partners || [];
  if (partners.length === 0) return null;

  const headingEdited =
    settings.headingEn !== DEFAULT_BP.headingEn || settings.headingAr !== DEFAULT_BP.headingAr;
  const displayHeading = headingEdited
    ? language === 'ar'
      ? settings.headingAr
      : settings.headingEn
    : HEADING_MAP[language] || settings.headingEn;

  const palette = ['#1351B4', '#00A4E4', '#1EB25A', '#F5B400', '#F57C00', '#E52521'];

  return (
    <section className="w-full bg-white dark:bg-[#17283D] text-[#08183A] dark:text-slate-100 py-12 sm:py-16 border-t border-slate-200 dark:border-white/10 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-sm sm:text-base font-mono uppercase tracking-[0.14em] font-bold text-slate-500 dark:text-sky-300">
            {displayHeading}
          </h2>
          <div className="hidden sm:block flex-1 h-px bg-slate-200 dark:bg-white/10" aria-hidden="true" />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {partners.map((p, idx) => {
            const accent = palette[idx % palette.length];
            const initials = p.name
              .split(/\s+/)
              .slice(0, 2)
              .map((w) => w[0] || '')
              .join('')
              .toUpperCase();

            return (
              <div
                key={p.id}
                className="rounded-xl border border-slate-200 dark:border-white/10 bg-[#F7F9FC] dark:bg-[#101C2C] p-4 flex flex-col items-start justify-between gap-3"
              >
                {p.logoUrl ? (
                  <img
                    src={p.logoUrl}
                    alt={p.name}
                    className={`h-9 w-auto object-contain ${
                      settings.colorMode === 'grayscale' ? 'grayscale' : ''
                    }`}
                  />
                ) : (
                  <span
                    className="w-9 h-9 rounded-md font-mono text-xs font-extrabold text-white flex items-center justify-center"
                    style={{ backgroundColor: accent }}
                  >
                    {initials}
                  </span>
                )}
                <div>
                  <div className="text-xs font-extrabold text-[#08183A] dark:text-white leading-snug">
                    {p.name}
                  </div>
                  {p.subtitle && (
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{p.subtitle}</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
