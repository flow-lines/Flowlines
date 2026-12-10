import React from 'react';
import { BlogFeedSettings } from '../../types/modules';
import { INITIAL_MODULES_CONFIG } from '../../data/initialModules';
import { useLanguage } from '../../context/LanguageContext';
import { BrandImages } from '../../assets/images';
import { SupportedLanguage } from '../../utils/i18nData';
import { ArrowRight, ArrowLeft, Clock } from 'lucide-react';

interface BlogFeedModuleProps {
  settings: BlogFeedSettings;
  onNavigate: (page: string, extra?: any) => void;
}

const BLOG_IMG_MAP: Record<string, string> = {
  '/src/assets/images/solar_clean_energy_1793843608190.jpg': BrandImages.solar,
  '/src/assets/images/cold_chain_pharma_1793843609191.jpg': BrandImages.coldChain,
  '/src/assets/images/electrical_digital_systems_1795908993520.jpg': BrandImages.electricalDigital,
  '/src/assets/images/hero_global_logistics_1793843606919.jpg': BrandImages.hero,
};

const HEADER_TRANSLATIONS: Record<SupportedLanguage, { heading: string; sub: string; minRead: string; cta: string }> = {
  en: {
    heading: 'Operational Briefings & Technical Guides',
    sub: 'Industry standards, equipment sizing benchmarks, and freight documentation insights.',
    minRead: 'min read',
    cta: 'Request Technical Consultation',
  },
  ar: {
    heading: 'نشرات العمليات والأدلة الفنية للتوريد',
    sub: 'أدلة المواصفات الهندسية ومعايير سلاسل التبريد وإجراءات الشحن الدولية.',
    minRead: 'دقائق قراءة',
    cta: 'طلب استشارة فنية',
  },
  fr: {
    heading: 'Notes techniques & Veille logistique',
    sub: 'Référentiels d’équipement, normes chaîne du froid et bonnes pratiques documentaires.',
    minRead: 'min de lecture',
    cta: 'Consulter notre bureau',
  },
  de: {
    heading: 'Technische Leitfäden & Logistik-Briefings',
    sub: 'Auslegungsstandards für Solartechnik, Kühlketten und internationale Frachtabwicklung.',
    minRead: 'Min. Lesezeit',
    cta: 'Beratung anfragen',
  },
  zh: {
    heading: '运营简报与技术采购指南',
    sub: '涵盖离网光伏选型、冷链温控规范及国际贸易运输单证标准。',
    minRead: '分钟阅读',
    cta: '申请技术咨询',
  },
};

const CATEGORY_LABELS: Record<SupportedLanguage, Record<string, string>> = {
  en: { energy: 'Solar Energy', cold_chain: 'Cold Chain & HVAC', supply: 'Electrical & Supply', logistics: 'Multimodal Freight' },
  ar: { energy: 'الطاقة الشمسية', cold_chain: 'التبريد وسلاسل الإمداد', supply: 'الكهرباء والتوريد', logistics: 'الشحن الدولي' },
  fr: { energy: 'Énergie Solaire', cold_chain: 'Chaîne du Froid', supply: 'Fournitures & Réseaux', logistics: 'Fret Multimodal' },
  de: { energy: 'Solarenergie', cold_chain: 'Kühlkette & HVAC', supply: 'Elektro & Versorgung', logistics: 'Frachtlogistik' },
  zh: { energy: '光伏能源', cold_chain: '冷链与暖通', supply: '电气与物资供应', logistics: '多式联运物流' },
};

export const BlogFeedModule: React.FC<BlogFeedModuleProps> = ({ settings, onNavigate }) => {
  const { language, isRtl } = useLanguage();
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;
  const posts = (settings.posts || []).slice(0, settings.displayLimit || 3);
  const copy = HEADER_TRANSLATIONS[language] || HEADER_TRANSLATIONS.en;
  const DEF_BLOG = INITIAL_MODULES_CONFIG.blog_feed;
  const headingEdited =
    settings.headingEn !== DEF_BLOG.headingEn || settings.headingAr !== DEF_BLOG.headingAr;
  const displayHeading = headingEdited
    ? language === 'ar'
      ? settings.headingAr
      : settings.headingEn
    : copy.heading;

  if (posts.length === 0) return null;

  return (
    <section className="w-full fl-dot-grid text-[#08183A] dark:text-slate-100 py-14 sm:py-20 border-t border-slate-200 dark:border-white/10 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 dark:border-white/10 pb-6">
          <div className="space-y-2 max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#08183A] dark:text-white">
              {displayHeading}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">{copy.sub}</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('quote')}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#1351B4] dark:text-sky-300 hover:text-[#08183A] dark:hover:text-white cursor-pointer"
          >
            <span>{copy.cta}</span>
            <ArrowIcon className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {posts.map((post) => {
            const title = language === 'ar' ? post.titleAr : post.titleEn;
            const summary = language === 'ar' ? post.summaryAr : post.summaryEn;
            const imgSrc = BLOG_IMG_MAP[post.imageUrl] || post.imageUrl || BrandImages.electricalDigital;
            const categoryLabel =
              CATEGORY_LABELS[language]?.[post.category] ||
              post.category.replace(/_/g, ' ');

            return (
              <article
                key={post.id}
                className="bg-white dark:bg-[#17283D] rounded-xl border border-slate-200 dark:border-white/10 overflow-hidden shadow-xs flex flex-col justify-between"
              >
                <div>
                  <div className="h-44 bg-[#06132E] overflow-hidden">
                    <img
                      src={imgSrc}
                      alt={title}
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = BrandImages.hero;
                      }}
                      className="w-full h-full object-cover object-center"
                    />
                  </div>
                  <div className="p-6 space-y-2.5">
                    <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      <span className="uppercase font-bold text-[#1351B4] dark:text-sky-300">{categoryLabel}</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {post.readTimeMinutes} {copy.minRead}
                      </span>
                    </div>
                    <h3 className="text-base sm:text-lg font-extrabold text-[#08183A] dark:text-white leading-snug">
                      {title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                      {summary}
                    </p>
                  </div>
                </div>
                <div className="px-6 pb-5 pt-2 text-[11px] font-mono text-slate-400">
                  {post.author} · {post.publishDate}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
