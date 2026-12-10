import React from 'react';
import { FeaturedPromotionsSettings } from '../../types/modules';
import { INITIAL_MODULES_CONFIG } from '../../data/initialModules';
import { useLanguage } from '../../context/LanguageContext';
import { BrandImages } from '../../assets/images';
import { OFFICIAL_HERO_COPY } from '../../utils/i18nData';
import { ArrowRight, ArrowLeft } from 'lucide-react';

interface FeaturedPromotionsModuleProps {
  settings: FeaturedPromotionsSettings;
  onNavigate: (page: string, extra?: any) => void;
}

const LOCAL_IMG_MAP: Record<string, string> = {
  '/src/assets/images/solar_clean_energy_1793843608190.jpg': BrandImages.solar,
  '/src/assets/images/cold_chain_pharma_1793843609191.jpg': BrandImages.coldChain,
  '/src/assets/images/hvac_tech_engineer_1795908993507.jpg': BrandImages.hvacTech,
  '/src/assets/images/multimodal_freight_1793843609104.jpg': BrandImages.freight,
  '/src/assets/images/hero_global_logistics_1793843606919.jpg': BrandImages.hero,
};

export const FeaturedPromotionsModule: React.FC<FeaturedPromotionsModuleProps> = ({
  settings,
  onNavigate,
}) => {
  const { language, isRtl } = useLanguage();
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;
  const items = settings.items || [];

  const handleCta = (link: string) => {
    if (!link) return;
    if (link.includes(':')) {
      const [page, param] = link.split(':');
      onNavigate(page, param);
    } else {
      onNavigate(link);
    }
  };

  if (items.length === 0) return null;

  const DEF_PROMO = INITIAL_MODULES_CONFIG.featured_promotions;
  const headingEdited =
    settings.headingEn !== DEF_PROMO.headingEn || settings.headingAr !== DEF_PROMO.headingAr;

  const heading =
    language === 'ar'
      ? settings.headingAr
      : headingEdited
      ? settings.headingEn || settings.headingAr
      : language === 'fr'
      ? 'Solutions sectorielles et offres clés en main'
      : language === 'de'
      ? 'Schlüsselfertige Beschaffungspakete & Transportlösungen'
      : language === 'zh'
      ? '重点成套采购方案与专线货运服务'
      : settings.headingEn;

  const gridClass =
    settings.layoutMode === 'carousel'
      ? 'flex gap-5 overflow-x-auto pb-2 snap-x snap-mandatory scroll-smooth'
      : settings.layoutMode === 'quad_grid'
      ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5'
      : settings.layoutMode === 'double_horizontal' || settings.layoutMode === 'double_vertical'
      ? 'grid grid-cols-1 md:grid-cols-2 gap-6'
      : 'grid grid-cols-1 md:grid-cols-3 gap-6';

  return (
    <section className="w-full fl-dot-grid text-[#08183A] dark:text-slate-100 py-14 sm:py-20 border-t border-slate-200 dark:border-white/10 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 dark:border-white/10 pb-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.16em] text-[#1351B4] dark:text-sky-300 font-bold">
              <span className="w-6 h-[2px] fl-spectrum-bar inline-block" aria-hidden="true" />
              <span>{OFFICIAL_HERO_COPY[language]?.badge || '2027 Solutions'}</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#08183A] dark:text-white">
              {heading}
            </h2>
          </div>
        </div>

        <div className={gridClass}>
          {items.map((item, idx) => {
            const imgSrc = LOCAL_IMG_MAP[item.bgImageUrl] || item.bgImageUrl || BrandImages.freight;
            const title = language === 'ar' ? item.titleAr : item.titleEn;
            const subtitle = language === 'ar' ? item.subtitleAr : item.subtitleEn;
            const badge = language === 'ar' ? item.badgeAr : item.badgeEn;
            const ctaText =
              language === 'ar'
                ? item.ctaTextAr
                : language === 'en'
                ? item.ctaTextEn
                : OFFICIAL_HERO_COPY[language]?.ctaPrimary || item.ctaTextEn;
            const stripeColors = ['#F57C00', '#00A4E4', '#1351B4'];

            return (
              <article
                key={item.id}
                className="bg-white dark:bg-[#17283D] rounded-xl border border-slate-200 dark:border-white/10 overflow-hidden shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between"
              >
                <div>
                  <div
                    className="h-1 w-full"
                    style={{ backgroundColor: stripeColors[idx % stripeColors.length] }}
                    aria-hidden="true"
                  />
                  <div className="relative h-48 bg-[#06132E] overflow-hidden">
                    <img
                      src={imgSrc}
                      alt={title}
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = BrandImages.hero;
                      }}
                      className="w-full h-full object-cover object-center"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#06132E]/75 to-transparent" />
                    {badge && (
                      <span className="absolute bottom-3 start-4 px-2.5 py-1 rounded text-[10px] font-mono font-bold uppercase tracking-wider bg-white dark:bg-[#08183A] text-[#08183A] dark:text-white shadow-xs border border-slate-200 dark:border-white/15">
                        {badge}
                      </span>
                    )}
                  </div>

                  <div className="p-6 space-y-2.5">
                    <h3 className="text-lg font-extrabold text-[#08183A] dark:text-white leading-snug">
                      {title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {subtitle}
                    </p>
                  </div>
                </div>

                <div className="px-6 pb-6">
                  <button
                    type="button"
                    onClick={() => handleCta(item.ctaLink)}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-md text-xs sm:text-sm font-bold bg-[#08183A] dark:bg-[#2877B8] hover:bg-[#1351B4] text-white transition-colors cursor-pointer"
                  >
                    <span>{ctaText}</span>
                    <ArrowIcon className="w-4 h-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
