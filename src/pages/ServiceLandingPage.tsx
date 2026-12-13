import React, { useState } from 'react';
import { ServiceItem } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { getServiceTitle } from '../utils/i18nData';
import { getServiceMarketingData } from '../utils/serviceCatalogLogic';
import { hasCalculatorForService, QuoteFormPrefillData } from '../utils/calculatorLogic';
import { BrandImages } from '../assets/images';
import { SpectrumHairline } from '../components/FlowLinesMotif';
import { SmartQuoteForm } from '../components/SmartQuoteForm';
import { ServiceCalculators } from '../components/ServiceCalculators';
import { buildShareUrl, shareOrCopyUrl } from '../utils/shareUtils';
import {
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  ShieldCheck,
  Clock,
  Share2,
  Check,
  ChevronDown,
  ChevronUp,
  Layers,
  Building2,
  MessageCircle,
} from 'lucide-react';

interface ServiceLandingPageProps {
  service: ServiceItem;
  allServices: ServiceItem[];
  onNavigate: (page: string, extra?: any) => void;
}

export const ServiceLandingPage: React.FC<ServiceLandingPageProps> = ({
  service,
  allServices,
  onNavigate,
}) => {
  const { language, isRtl } = useLanguage();
  const isAr = language === 'ar';
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;
  const BackArrow = isRtl ? ArrowRight : ArrowLeft;

  const marketing = getServiceMarketingData(service.id);
  const heroImage = BrandImages[marketing.heroImageKey] || BrandImages.hero;
  const title = getServiceTitle(service.id, language, service.titleEn, service.titleAr);
  const scopeText = isAr ? service.scopeAr : service.scopeEn;
  const examples = isAr ? service.examplesAr : service.examplesEn;
  const sectors = isAr ? marketing.sectorsAr : marketing.sectorsEn;

  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [selectedPackagePrompt, setSelectedPackagePrompt] = useState<string>('');
  const [quotePrefill, setQuotePrefill] = useState<QuoteFormPrefillData | undefined>(undefined);
  const [linkCopied, setLinkCopied] = useState(false);

  React.useEffect(() => {
    setSelectedPackagePrompt('');
    setQuotePrefill(undefined);
  }, [service.id]);

  const handleShareCampaign = async () => {
    const origin =
      typeof window !== 'undefined' && window.location?.origin
        ? `${window.location.origin}/`
        : 'https://flowlines.pro/';
    const url = buildShareUrl({ page: 'service', service: service.id }, origin);
    const res = await shareOrCopyUrl({
      title: `${title} · FLOW LINES`,
      url,
    });
    if (res === 'copied' || res === 'shared') {
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2500);
    }
  };

  const scrollToQuoteForm = (prefillNote?: string) => {
    if (prefillNote) {
      setSelectedPackagePrompt(prefillNote);
      setQuotePrefill({
        requirements: prefillNote,
        appliedTimestamp: Date.now(),
      });
    }
    const el = document.getElementById('service-quote-form');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const otherServices = [...allServices]
    .filter((s) => s.id !== service.id)
    .sort((a, b) => a.displayOrder - b.displayOrder);

  return (
    <div className="min-h-screen fl-dot-grid text-[#08183A] dark:text-slate-100 pb-24">
      {/* 1. HERO FOCAL PROPOSITION */}
      <section className="relative bg-[#08183A] text-white overflow-hidden">
        <div className="absolute inset-0">
          <img
            src={heroImage}
            alt={title}
            className="w-full h-full object-cover object-center opacity-25"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#08183A] via-[#08183A]/85 to-[#08183A]/65" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-20 space-y-6">
          {/* Top Breadcrumb & Share Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onNavigate('services')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300 hover:text-white cursor-pointer"
            >
              <BackArrow className="w-3.5 h-3.5" />
              <span>{isAr ? 'العودة لجميع الخدمات' : 'All Services'}</span>
            </button>

            <button
              type="button"
              onClick={handleShareCampaign}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-white/15 bg-white/10 hover:bg-white/20 text-xs font-semibold text-white cursor-pointer transition-colors"
            >
              {linkCopied ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Share2 className="w-3.5 h-3.5 text-sky-300" />
              )}
              <span>
                {linkCopied
                  ? isAr
                    ? 'تم نسخ رابط الخدمة'
                    : 'Link Copied'
                  : isAr
                  ? 'مشاركة رابط الخدمة'
                  : 'Share Service Page'}
              </span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-8 space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-mono font-bold tracking-[0.14em] text-sky-300 uppercase">
                <span
                  className="w-6 h-[3px] inline-block"
                  style={{ backgroundColor: marketing.accentColor }}
                  aria-hidden="true"
                />
                <span>{isAr ? marketing.heroBadgeAr : marketing.heroBadgeEn}</span>
              </div>

              <h1
                className="font-extrabold tracking-tight text-white leading-[1.15]"
                style={{ fontSize: 'clamp(1.85rem, 3.8vw, 3.1rem)' }}
              >
                {isAr ? marketing.headlineAr : marketing.headlineEn}
              </h1>

              <p className="text-sm sm:text-base text-slate-200 max-w-2xl leading-relaxed">
                {isAr ? marketing.subheadlineAr : marketing.subheadlineEn}
              </p>

              {/* Turnaround & Compliance Metadata (clean typography, zero badge bloat) */}
              <div className="pt-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-300">
                <span className="inline-flex items-center gap-2">
                  <Clock className="w-4 h-4 text-sky-400 shrink-0" />
                  <span>{isAr ? marketing.turnaroundAr : marketing.turnaroundEn}</span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#1EB25A] shrink-0" />
                  <span>
                    {isAr ? marketing.warrantyOrComplianceAr : marketing.warrantyOrComplianceEn}
                  </span>
                </span>
              </div>

              <div className="pt-3 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => scrollToQuoteForm()}
                  className="px-6 py-3.5 min-h-[46px] rounded-md text-xs sm:text-sm font-bold bg-[#1351B4] hover:bg-[#0E3F91] text-white inline-flex items-center gap-2 cursor-pointer transition-colors shadow-md whitespace-nowrap"
                >
                  <span>{isAr ? marketing.ctaLabelAr : marketing.ctaLabelEn}</span>
                  <ArrowIcon className="w-4 h-4 shrink-0" />
                </button>

                <a
                  href={`https://wa.me/967773995695?text=${encodeURIComponent(
                    isAr
                      ? `مرحباً فلو لاينز، أود الاستفسار عن خدمة: ${title}`
                      : `Hello FLOW LINES, I would like to inquire about ${title}.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-5 py-3.5 min-h-[46px] rounded-md text-xs sm:text-sm font-bold border border-white/20 bg-white/10 hover:bg-white/20 text-white inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4 text-[#1EB25A]" />
                  <span>{isAr ? 'استشارة عبر واتساب' : 'WhatsApp Inquiry'}</span>
                </a>
              </div>
            </div>

            {/* Right Service Visual Preview Card on Desktop */}
            <div className="hidden lg:block lg:col-span-4">
              <div className="rounded-xl overflow-hidden border border-white/15 bg-[#06132E] shadow-2xl">
                <img
                  src={heroImage}
                  alt={title}
                  className="w-full aspect-[16/10] object-cover"
                />
                <div className="p-4 border-t border-white/10 flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-white truncate">{title}</span>
                  <span className="font-mono text-sky-300 shrink-0 tabular-nums">
                    #{String(service.displayOrder).padStart(2, '0')}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <SpectrumHairline className="h-[3px]" />
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-16">
        {/* 2. KEY COMPETITIVE ADVANTAGES (Numbered Editorial 4-Grid) */}
        <section className="space-y-6">
          <div className="max-w-2xl space-y-2">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#1351B4] dark:text-[#00A4E4]">
              {isAr ? 'لماذا فلو لاينز لهذا القطاع؟' : 'Why FLOW LINES'}
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#08183A] dark:text-white tracking-tight">
              {isAr
                ? `مزايا تنفيذ وتوريد ${title}`
                : `Operational Advantages for ${title}`}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {marketing.advantages.map((adv, i) => (
              <div
                key={i}
                className="p-5 rounded-xl bg-white dark:bg-[#17283D] border border-slate-200 dark:border-white/10 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span
                    className="font-mono text-xs font-bold tabular-nums"
                    style={{ color: marketing.accentColor }}
                  >
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <CheckCircle2 className="w-4 h-4 text-[#1EB25A]" />
                </div>
                <h3 className="text-sm font-extrabold text-[#08183A] dark:text-white leading-snug">
                  {isAr ? adv.titleAr : adv.titleEn}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {isAr ? adv.descAr : adv.descEn}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 3. SOLUTION PACKAGES / CONFIGURATIONS */}
        <section className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#1351B4] dark:text-[#00A4E4]">
                {isAr ? 'باقات وحلول جاهزة للطلب' : 'Ready Solution Configurations'}
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#08183A] dark:text-white tracking-tight">
                {isAr
                  ? 'اختر الباقة الأنسب أو أرسل مواصفاتك الخاصة'
                  : 'Select a Reference Scope or Specify Custom Requirements'}
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {marketing.packages.map((pkg, idx) => (
              <div
                key={pkg.code}
                className={`p-6 rounded-xl border flex flex-col justify-between gap-5 ${
                  idx === 0
                    ? 'bg-[#08183A] text-white border-[#1351B4]'
                    : 'bg-white dark:bg-[#17283D] border-slate-200 dark:border-white/10 text-[#08183A] dark:text-white'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                    <span className={idx === 0 ? 'text-sky-300' : 'text-[#1351B4] dark:text-[#00A4E4]'}>
                      {pkg.code}
                    </span>
                    <span className={idx === 0 ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'}>
                      {isAr ? pkg.targetAr : pkg.targetEn}
                    </span>
                  </div>
                  <h3 className="text-base font-extrabold leading-snug">
                    {isAr ? pkg.nameAr : pkg.nameEn}
                  </h3>
                  <p
                    className={`text-xs leading-relaxed ${
                      idx === 0 ? 'text-slate-300' : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {isAr ? pkg.specsAr : pkg.specsEn}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    scrollToQuoteForm(
                      isAr
                        ? `الباقة المختارة: ${pkg.nameAr} (${pkg.code}) — `
                        : `Selected Scope: ${pkg.nameEn} (${pkg.code}) — `
                    )
                  }
                  className={`w-full py-2.5 min-h-[44px] rounded-md text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                    idx === 0
                      ? 'bg-[#1351B4] hover:bg-[#0E3F91] text-white'
                      : 'bg-[#F7F9FC] dark:bg-[#101C2C] hover:bg-[#1351B4] hover:text-white border border-slate-200 dark:border-white/15'
                  }`}
                >
                  <span>{isAr ? 'طلب تسعير لهذه الباقة' : 'Quote This Package'}</span>
                  <ArrowIcon className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* 4. DELIVERABLES, TECHNICAL SCOPE & TARGET SECTORS */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 p-6 sm:p-8 rounded-xl bg-white dark:bg-[#17283D] border border-slate-200 dark:border-white/10 space-y-5">
            <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-[#1351B4] dark:text-[#00A4E4]">
              <Layers className="w-4 h-4" />
              <span>{isAr ? 'نطاق التوريد والأصناف المشمولة' : 'Included Equipment & Scope'}</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {scopeText}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
              {examples.map((ex, i) => (
                <div
                  key={i}
                  className="flex items-start gap-2.5 p-3 rounded-lg bg-[#F7F9FC] dark:bg-[#101C2C] border border-slate-200 dark:border-white/10 text-xs font-medium text-[#08183A] dark:text-slate-200"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#1EB25A] shrink-0 mt-0.5" />
                  <span>{ex}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 p-6 sm:p-8 rounded-xl bg-white dark:bg-[#17283D] border border-slate-200 dark:border-white/10 space-y-5">
            <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-[#1351B4] dark:text-[#00A4E4]">
              <Building2 className="w-4 h-4" />
              <span>{isAr ? 'القطاعات المستفيدة' : 'Industries & Missions Served'}</span>
            </div>
            <ul className="divide-y divide-slate-100 dark:divide-white/10">
              {sectors.map((sec, idx) => (
                <li
                  key={idx}
                  className="py-3 first:pt-0 last:pb-0 flex items-center gap-3 text-xs sm:text-sm font-semibold text-[#08183A] dark:text-slate-100"
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: marketing.accentColor }}
                  />
                  <span>{sec}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 4.5 INTERACTIVE ENGINEERING & LOGISTICS CALCULATOR (For Solar, Freight & HVAC) */}
        {hasCalculatorForService(service.id) && (
          <section id="service-calculator" className="scroll-mt-20">
            <ServiceCalculators
              key={service.id}
              serviceId={service.id}
              onApplyToQuote={(prefill) => {
                setQuotePrefill(prefill);
                scrollToQuoteForm();
              }}
            />
          </section>
        )}

        {/* 5. INTERACTIVE SMART SERVICE-SPECIFIC QUOTE FORM */}
        <section id="service-quote-form" className="scroll-mt-20 space-y-6">
          <div className="max-w-3xl space-y-2">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#1351B4] dark:text-[#00A4E4]">
              {isAr ? 'نموذج طلب تسعيرة مخصص' : 'Tailored Request Desk'}
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#08183A] dark:text-white tracking-tight">
              {isAr
                ? `اطلب عرض سعر رسمي لخدمة: ${title}`
                : `Request Official Quotation — ${title}`}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              {isAr
                ? 'النموذج مخصص لبيانات هذه الخدمة فقط دون حقول زائدة، وستحصل فوراً على رقم متابعة رسمي.'
                : 'Streamlined strictly for this service scope. Receive an instant official tracking number upon submission.'}
            </p>
          </div>

          <SmartQuoteForm
            services={allServices}
            preselectedServiceId={service.id}
            initialRequirements={selectedPackagePrompt}
            prefillData={quotePrefill}
            embedded
            onNavigate={onNavigate}
          />
        </section>

        {/* 6. FREQUENTLY ASKED QUESTIONS */}
        <section className="space-y-5">
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#08183A] dark:text-white">
            {isAr ? `أسئلة شائعة حول ${title}` : `Frequently Asked Questions`}
          </h2>

          <div className="divide-y divide-slate-200 dark:divide-white/10 rounded-xl bg-white dark:bg-[#17283D] border border-slate-200 dark:border-white/10 overflow-hidden">
            {marketing.faqs.map((faq, i) => {
              const isOpen = openFaqIdx === i;
              return (
                <div key={i}>
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(isOpen ? null : i)}
                    className="w-full px-5 py-4 min-h-[52px] text-start flex items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer"
                  >
                    <span className="text-xs sm:text-sm font-bold text-[#08183A] dark:text-white">
                      {isAr ? faq.qAr : faq.qEn}
                    </span>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {isAr ? faq.aAr : faq.aEn}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* 7. EXPLORE OTHER SERVICES */}
        <section className="space-y-4 pt-4 border-t border-slate-200 dark:border-white/10">
          <h3 className="text-sm font-extrabold text-[#08183A] dark:text-white">
            {isAr ? 'استعرض خدمات فلو لاينز الأخرى' : 'Explore Other FLOW LINES Divisions'}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
            {otherServices.map((other) => (
              <button
                key={other.id}
                type="button"
                onClick={() => onNavigate('service', other.id)}
                className="p-3 min-h-[44px] rounded-lg bg-white dark:bg-[#17283D] border border-slate-200 dark:border-white/10 hover:border-[#1351B4] text-start text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer transition-colors"
              >
                <span className="truncate">{getServiceTitle(other.id, language, other.titleEn, other.titleAr)}</span>
                <ArrowIcon className="w-3.5 h-3.5 text-[#1351B4] dark:text-[#00A4E4] shrink-0" />
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
