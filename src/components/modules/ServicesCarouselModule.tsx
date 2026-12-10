import React, { useState } from 'react';
import { ServicesCarouselSettings } from '../../types/modules';
import { INITIAL_MODULES_CONFIG } from '../../data/initialModules';
import { ServiceItem } from '../../types';
import { useLanguage } from '../../context/LanguageContext';
import { getServiceTitle, getServiceShortDesc, SupportedLanguage } from '../../utils/i18nData';
import { BrandImages } from '../../assets/images';
import {
  Sun,
  Wind,
  Zap,
  Wrench,
  Monitor,
  Cpu,
  Printer,
  Package,
  ShieldCheck,
  Plane,
  Ship,
  Truck,
  ArrowRight,
  ArrowLeft,
  FilePlus2,
} from 'lucide-react';

interface ServicesCarouselModuleProps {
  settings: ServicesCarouselSettings;
  services: ServiceItem[];
  onNavigate: (page: string, extra?: any) => void;
  onOpenServiceModal: (srv: ServiceItem) => void;
}

const SERVICE_ICONS: Record<string, React.ElementType> = {
  solar_energy: Sun,
  air_conditioning_refrigeration: Wind,
  electrical_supplies: Zap,
  maintenance_installation: Wrench,
  electronic_devices: Monitor,
  digital_systems: Cpu,
  stationery_printing: Printer,
  food_supplies: Package,
  cleaning_disinfection: ShieldCheck,
  air_freight: Plane,
  sea_freight: Ship,
  land_transportation: Truck,
};

const CLUSTER_COLORS: Record<string, string> = {
  energy: '#F57C00',
  technical: '#00A4E4',
  supplies: '#1EB25A',
  logistics: '#1351B4',
};

const SPECIAL_BOQ_COPY: Record<SupportedLanguage, { tag: string; title: string; desc: string; cta: string }> = {
  en: {
    tag: '13 · Custom Desk',
    title: 'Special Sourcing & Custom Requirements',
    desc: 'Have a multi-category Bill of Quantities (BOQ) or institutional tender specification? Submit directly to our sourcing engineers.',
    cta: 'Submit Custom BOQ',
  },
  ar: {
    tag: '13 · مكتب التخصيص',
    title: 'طلب توريد خاص ومواصفات مخصصة (BOQ)',
    desc: 'هل لديك جدول كميات متعدد الفئات أو مواصفات مناقصة خاصة؟ أرسل متطلباتك مباشرة إلى فريق التسعير الفني.',
    cta: 'إرسال طلب مخصص',
  },
  fr: {
    tag: '13 · Bureau dédié',
    title: 'Sourcing spécial & Cahier des charges (BOQ)',
    desc: 'Un bordereau de quantités spécifique ou multi-catégories ? Transmettez votre dossier directement à notre bureau technique.',
    cta: 'Soumettre un BOQ',
  },
  de: {
    tag: '13 · Sonderbeschaffung',
    title: 'Sonderbeschaffung & Leistungsverzeichnis (BOQ)',
    desc: 'Sie haben komplexe Stücklisten oder Ausschreibungsunterlagen? Senden Sie Ihr BOQ direkt an unser Beschaffungsteam.',
    cta: 'BOQ einreichen',
  },
  zh: {
    tag: '13 · 定制采购专席',
    title: '非标采购与工程量清单 (BOQ) 定制服务',
    desc: '如有跨品类工程量清单或招标技术文件，可直接提交至我们的采购工程师专席获取专项方案。',
    cta: '提交定制清单',
  },
};

export const ServicesCarouselModule: React.FC<ServicesCarouselModuleProps> = ({
  settings,
  services,
  onNavigate,
  onOpenServiceModal,
}) => {
  const { language, isRtl, t } = useLanguage();
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;
  const [activeFilter, setActiveFilter] = useState<'all' | 'energy' | 'technical' | 'supplies' | 'logistics'>('all');

  const sortedServices = [...services].sort((a, b) => a.displayOrder - b.displayOrder);
  const filteredServices =
    activeFilter === 'all'
      ? sortedServices
      : sortedServices.filter((s) => s.categoryGroup === activeFilter);

  const boqCopy = SPECIAL_BOQ_COPY[language] || SPECIAL_BOQ_COPY.en;
  const DEF_SRV = INITIAL_MODULES_CONFIG.services_carousel;
  const headingEdited =
    settings.headingEn !== DEF_SRV.headingEn || settings.headingAr !== DEF_SRV.headingAr;
  const subEdited =
    settings.subheadingEn !== DEF_SRV.subheadingEn || settings.subheadingAr !== DEF_SRV.subheadingAr;
  const boqTitleEdited =
    settings.customServiceTitleEn !== DEF_SRV.customServiceTitleEn ||
    settings.customServiceTitleAr !== DEF_SRV.customServiceTitleAr;
  const boqDescEdited =
    settings.customServiceDescEn !== DEF_SRV.customServiceDescEn ||
    settings.customServiceDescAr !== DEF_SRV.customServiceDescAr;

  const displayHeading = headingEdited
    ? language === 'ar'
      ? settings.headingAr
      : settings.headingEn
    : t('services.heading');
  const displaySubheading = subEdited
    ? language === 'ar'
      ? settings.subheadingAr
      : settings.subheadingEn
    : t('services.subheading');
  const displayBoqTitle = boqTitleEdited
    ? language === 'ar'
      ? settings.customServiceTitleAr
      : settings.customServiceTitleEn
    : boqCopy.title;
  const displayBoqDesc = boqDescEdited
    ? language === 'ar'
      ? settings.customServiceDescAr
      : settings.customServiceDescEn
    : boqCopy.desc;

  const filterOptions: { id: 'all' | 'energy' | 'technical' | 'supplies' | 'logistics'; label: string }[] = [
    { id: 'all', label: t('services.all') },
    { id: 'energy', label: t('services.energy') },
    { id: 'technical', label: t('services.technical') },
    { id: 'supplies', label: t('services.supplies') },
    { id: 'logistics', label: t('services.logistics') },
  ];

  const visualShowcases = [
    {
      title: t('services.energy'),
      image: BrandImages.solar,
      color: '#F57C00',
      serviceId: 'solar_energy',
    },
    {
      title: t('services.technical'),
      image: BrandImages.hvacTech,
      color: '#00A4E4',
      serviceId: 'air_conditioning_refrigeration',
    },
    {
      title: t('services.supplies'),
      image: BrandImages.suppliesFlatlay,
      color: '#1EB25A',
      serviceId: 'food_supplies',
    },
    {
      title: t('services.logistics'),
      image: BrandImages.freight,
      color: '#1351B4',
      serviceId: 'sea_freight',
    },
  ];

  return (
    <section className="w-full bg-[#08183A] text-white py-16 sm:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Header & Domain Cluster Filter */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-white/10 pb-8">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.16em] text-sky-300 font-bold">
              <span className="w-6 h-[2px] fl-spectrum-bar inline-block" aria-hidden="true" />
              <span>{t('services.badge')}</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white">
              {displayHeading}
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              {displaySubheading}
            </p>
          </div>

          {/* Cluster Filter Bar */}
          <div className="flex flex-wrap items-center gap-1.5 bg-[#06132E] p-1.5 rounded-lg border border-white/10">
            {filterOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setActiveFilter(opt.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  activeFilter === opt.id
                    ? 'bg-[#1351B4] text-white'
                    : 'text-slate-300 hover:text-white hover:bg-white/10'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* 4 Domain Photography Strips (PDF Pages 5-8 Visual Anchors) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {visualShowcases.map((box) => (
            <button
              key={box.serviceId}
              type="button"
              onClick={() => {
                const target = services.find((s) => s.id === box.serviceId);
                if (target) onOpenServiceModal(target);
              }}
              className="group relative h-44 rounded-xl overflow-hidden border border-white/10 text-start cursor-pointer bg-[#06132E]"
            >
              <img
                src={box.image}
                alt={box.title}
                className="w-full h-full object-cover object-center opacity-75 group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#06132E] via-[#06132E]/40 to-transparent" />
              <div
                className="absolute top-0 inset-x-0 h-1"
                style={{ backgroundColor: box.color }}
                aria-hidden="true"
              />
              <div className="absolute inset-x-0 bottom-0 p-4 flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-white leading-tight">{box.title}</span>
                <ArrowIcon className="w-4 h-4 text-sky-300 shrink-0 group-hover:translate-x-1 rtl:group-hover:-translate-x-1 transition-transform" />
              </div>
            </button>
          ))}
        </div>

        {/* 12 Official Service Divisions + #13 Special Sourcing Card */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {filteredServices.map((srv) => {
            const Icon = SERVICE_ICONS[srv.id] || Package;
            const accentColor = CLUSTER_COLORS[srv.categoryGroup] || '#1351B4';
            const title = getServiceTitle(srv.id, language, srv.titleEn, srv.titleAr);
            const shortDesc = getServiceShortDesc(srv.id, language, srv.overviewEn, srv.overviewAr);

            return (
              <div
                key={srv.id}
                className="group bg-[#0F234B]/70 hover:bg-[#0F234B] rounded-xl border border-white/10 hover:border-white/25 p-5 sm:p-6 flex flex-col justify-between gap-5 transition-colors"
              >
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <div
                      className="w-10 h-10 rounded-lg flex items-center justify-center text-white shrink-0"
                      style={{ backgroundColor: accentColor }}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="font-mono text-xs font-bold text-slate-400 tabular-nums">
                      {String(srv.displayOrder).padStart(2, '0')}
                    </span>
                  </div>

                  <h3 className="text-base sm:text-lg font-extrabold text-white leading-snug">
                    {title}
                  </h3>

                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed line-clamp-2">
                    {shortDesc}
                  </p>
                </div>

                <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenServiceModal(srv)}
                    className="text-xs font-semibold text-sky-300 hover:text-white transition-colors cursor-pointer"
                  >
                    {t('cta.viewDetails')}
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('quote', srv.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold bg-[#1351B4] hover:bg-[#0E3F91] text-white transition-colors cursor-pointer"
                  >
                    <span>{t('dock.quote')}</span>
                    <ArrowIcon className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}

          {settings.showCustomServiceCard && activeFilter === 'all' && (
            <div className="bg-white dark:bg-[#17283D] text-[#08183A] dark:text-white border border-transparent dark:border-white/15 rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-5 shadow-lg sm:col-span-2 lg:col-span-3">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
                <div className="space-y-2 max-w-2xl">
                  <div className="inline-flex items-center gap-2 text-xs font-mono font-bold text-[#1351B4] dark:text-sky-300 uppercase tracking-wider">
                    <FilePlus2 className="w-4 h-4" />
                    <span>{boqCopy.tag}</span>
                  </div>
                  <h3 className="text-lg sm:text-xl font-extrabold text-[#08183A] dark:text-white">
                    {displayBoqTitle}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {displayBoqDesc}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate('quote')}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-md text-xs sm:text-sm font-bold bg-[#1351B4] hover:bg-[#0E3F91] text-white transition-colors cursor-pointer shrink-0"
                >
                  <span>{boqCopy.cta}</span>
                  <ArrowIcon className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
