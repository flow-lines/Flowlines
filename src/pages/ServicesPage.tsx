import React, { useState } from 'react';
import { ServiceItem } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { getServiceTitle, getServiceShortDesc } from '../utils/i18nData';
import { FlowRingsBackdrop, SpectrumHairline } from '../components/FlowLinesMotif';
import {
  Layers,
  FileText,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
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
} from 'lucide-react';

interface ServicesPageProps {
  services: ServiceItem[];
  onNavigate: (page: string, extra?: any) => void;
  onOpenServiceModal: (service: ServiceItem) => void;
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

export const ServicesPage: React.FC<ServicesPageProps> = ({
  services,
  onNavigate,
  onOpenServiceModal,
}) => {
  const { language, isRtl, t } = useLanguage();
  const [selectedGroup, setSelectedGroup] = useState<string>('all');
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  const filteredServices =
    selectedGroup === 'all'
      ? services
      : services.filter((s) => s.categoryGroup === selectedGroup);

  return (
    <div className="min-h-screen fl-dot-grid text-[#08183A] dark:text-slate-100 pb-24">
      <section className="relative bg-[#08183A] text-white py-14 sm:py-20 overflow-hidden">
        <FlowRingsBackdrop className="absolute -end-24 -top-24 w-[420px] h-[420px]" opacity={0.22} />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.16em] text-sky-300 font-bold">
            <span className="w-6 h-[2px] fl-spectrum-bar inline-block" aria-hidden="true" />
            <span>{t('services.badge')}</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white max-w-3xl">
            {t('services.heading')}
          </h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
            {t('services.subheading')}
          </p>
        </div>
        <SpectrumHairline className="absolute bottom-0 inset-x-0" />
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-white/10">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'all', label: t('services.all'), count: services.length },
              { id: 'energy', label: t('services.energy'), count: services.filter((s) => s.categoryGroup === 'energy').length },
              { id: 'technical', label: t('services.technical'), count: services.filter((s) => s.categoryGroup === 'technical').length },
              { id: 'supplies', label: t('services.supplies'), count: services.filter((s) => s.categoryGroup === 'supplies').length },
              { id: 'logistics', label: t('services.logistics'), count: services.filter((s) => s.categoryGroup === 'logistics').length },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedGroup(tab.id)}
                className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer flex items-center gap-2 ${
                  selectedGroup === tab.id
                    ? 'bg-[#1351B4] text-white'
                    : 'bg-white dark:bg-[#17283D] border border-slate-300 dark:border-white/15 text-slate-700 dark:text-slate-200 hover:border-[#08183A] dark:hover:border-white/40'
                }`}
              >
                <span>{tab.label}</span>
                <span className="font-mono text-[11px] opacity-80">{tab.count}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onNavigate('quote')}
            className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-md text-xs font-bold bg-[#08183A] dark:bg-[#1351B4] hover:bg-[#1351B4] dark:hover:bg-[#0E3F91] text-white border border-white/10 transition-colors cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            <span>{t('cta.requestQuote')}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredServices.map((service) => {
            const Icon = SERVICE_ICONS[service.id] || Layers;
            const title = getServiceTitle(service.id, language, service.titleEn, service.titleAr);
            const overview =
              language === 'ar'
                ? service.overviewAr
                : language === 'en'
                ? service.overviewEn
                : getServiceShortDesc(service.id, language, service.overviewEn, service.overviewAr);
            const examples = language === 'ar' ? service.examplesAr : service.examplesEn;

            return (
              <div
                key={service.id}
                className="bg-white dark:bg-[#17283D] rounded-xl border border-slate-200 dark:border-white/10 p-6 shadow-xs flex flex-col justify-between gap-5"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="w-11 h-11 rounded-lg bg-[#08183A] dark:bg-[#101C2C] text-white border border-white/10 flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="font-mono text-xs font-bold text-[#1351B4] dark:text-[#00A4E4]">
                      {String(service.displayOrder).padStart(2, '0')}
                    </span>
                  </div>

                  <h3 className="text-lg font-extrabold text-[#08183A] dark:text-white">{title}</h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{overview}</p>

                  <div className="space-y-1.5 pt-2">
                    {examples.slice(0, 3).map((item, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#1EB25A] shrink-0 mt-0.5" />
                        <span className="line-clamp-1">{item}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-white/10 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onOpenServiceModal(service)}
                    className="text-xs font-bold text-[#1351B4] dark:text-[#00A4E4] hover:text-[#08183A] dark:hover:text-white flex items-center gap-1 cursor-pointer"
                  >
                    <span>{t('cta.viewDetails')}</span>
                    <ArrowIcon className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('quote', service.id)}
                    className="px-3.5 py-2 rounded-md text-xs font-bold bg-[#1351B4] hover:bg-[#0E3F91] text-white transition-colors cursor-pointer"
                  >
                    {t('dock.quote')}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
