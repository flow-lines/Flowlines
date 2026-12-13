import React, { useState, useEffect } from 'react';
import { ServiceItem } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { getServiceTitle } from '../utils/i18nData';
import { getAdaptiveFormSchema } from '../utils/serviceCatalogLogic';
import { hasCalculatorForService, QuoteFormPrefillData } from '../utils/calculatorLogic';
import { ServiceCalculators } from './ServiceCalculators';
import { buildShareUrl, copyTextWithFallback } from '../utils/shareUtils';
import {
  FileText,
  Upload,
  AlertCircle,
  CheckCircle2,
  Copy,
  Building,
  ShieldCheck,
  Layers,
  ArrowRight,
  ArrowLeft,
  Search,
  Share2,
  MessageCircle,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  Calculator,
} from 'lucide-react';

interface SmartQuoteFormProps {
  services: ServiceItem[];
  preselectedServiceId?: string;
  initialRequirements?: string;
  prefillData?: QuoteFormPrefillData;
  embedded?: boolean;
  onNavigate: (page: string, extra?: any) => void;
}

export const SmartQuoteForm: React.FC<SmartQuoteFormProps> = ({
  services,
  preselectedServiceId,
  initialRequirements,
  prefillData,
  embedded = false,
  onNavigate,
}) => {
  const { language, isRtl, t } = useLanguage();
  const isAr = language === 'ar';
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [organization, setOrganization] = useState('');
  const [organizationType, setOrganizationType] = useState('commercial');
  const [serviceId, setServiceId] = useState(
    preselectedServiceId && preselectedServiceId !== 'custom' ? preselectedServiceId : 'solar_energy'
  );
  const [allowServiceChangeInEmbed, setAllowServiceChangeInEmbed] = useState(false);

  const [requirements, setRequirements] = useState(initialRequirements || '');
  const [country, setCountry] = useState('Yemen');
  const [city, setCity] = useState('');
  const [deliveryLocation, setDeliveryLocation] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unitOfMeasurement, setUnitOfMeasurement] = useState('');
  const [requiredDeliveryDate, setRequiredDeliveryDate] = useState('');
  const [estimatedBudget, setEstimatedBudget] = useState('');
  const [additionalInstructions, setAdditionalInstructions] = useState('');
  const [showOptionalDetails, setShowOptionalDetails] = useState(false);
  const [hpWebsite, setHpWebsite] = useState('');

  // Adaptive fields per service profile
  const [energyCapacity, setEnergyCapacity] = useState('');
  const [energyType, setEnergyType] = useState('Off-Grid Hybrid');
  const [energyBackupHours, setEnergyBackupHours] = useState('');
  const [freightOrigin, setFreightOrigin] = useState('');
  const [freightContainerMode, setFreightContainerMode] = useState('40ft HC / FCL');
  const [freightWeightCbm, setFreightWeightCbm] = useState('');
  const [freightIncoterm, setFreightIncoterm] = useState('CIF Aden');
  const [supplyStandardSpec, setSupplyStandardSpec] = useState('');
  const [supplyWarrantyReq, setSupplyWarrantyReq] = useState('');
  const [engagementModel, setEngagementModel] = useState('Supply & Installation');
  const [siteCount, setSiteCount] = useState('');

  const [attachments, setAttachments] = useState<
    { id: string; name: string; size: number; type: string; downloadUrl?: string }[]
  >([]);
  const [uploadingFiles, setUploadingFiles] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submittedResult, setSubmittedResult] = useState<{
    referenceNumber: string;
    emailNotice: { sent: boolean; message: string; routedTo?: string };
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [prefillBannerVisible, setPrefillBannerVisible] = useState(false);
  const [showInlineCalculator, setShowInlineCalculator] = useState(false);

  const applyPrefill = (data: QuoteFormPrefillData) => {
    if (data.energyCapacity !== undefined) setEnergyCapacity(data.energyCapacity);
    if (data.energyType !== undefined) setEnergyType(data.energyType);
    if (data.energyBackupHours !== undefined) setEnergyBackupHours(data.energyBackupHours);
    if (data.freightContainerMode !== undefined) setFreightContainerMode(data.freightContainerMode);
    if (data.freightWeightCbm !== undefined) setFreightWeightCbm(data.freightWeightCbm);
    if (data.quantity !== undefined) setQuantity(data.quantity);
    if (data.unitOfMeasurement !== undefined) setUnitOfMeasurement(data.unitOfMeasurement);
    if (data.requirements !== undefined) setRequirements(data.requirements);
    setPrefillBannerVisible(true);
  };

  useEffect(() => {
    if (preselectedServiceId && preselectedServiceId !== 'custom') {
      setServiceId(preselectedServiceId);
    }
  }, [preselectedServiceId]);

  useEffect(() => {
    if (initialRequirements && initialRequirements.trim()) {
      setRequirements(initialRequirements);
    }
  }, [initialRequirements]);

  useEffect(() => {
    if (prefillData?.appliedTimestamp) {
      applyPrefill(prefillData);
    }
  }, [prefillData?.appliedTimestamp]);

  useEffect(() => {
    if (!prefillBannerVisible) return;
    const tId = setTimeout(() => setPrefillBannerVisible(false), 5000);
    return () => clearTimeout(tId);
  }, [prefillBannerVisible]);

  const schema = getAdaptiveFormSchema(serviceId);
  const activeService = services.find((s) => s.id === serviceId);
  const activeServiceTitle = getServiceTitle(
    serviceId,
    language,
    activeService?.titleEn,
    activeService?.titleAr
  );

  const fileToBase64 = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const files = Array.from(e.target.files);
    e.target.value = '';
    setUploadingFiles(true);
    setErrors((prev) => {
      const next = { ...prev };
      delete next.attachments;
      return next;
    });

    try {
      const uploadedItems: { id: string; name: string; size: number; type: string; downloadUrl?: string }[] = [];
      for (const file of files) {
        const contentBase64 = await fileToBase64(file);
        const res = await fetch('/api/uploads', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fileName: file.name,
            fileType: file.type || 'application/octet-stream',
            contentBase64,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || `Failed to upload ${file.name}`);
        }
        uploadedItems.push({
          id: data.id,
          name: data.fileName,
          size: data.fileSize,
          type: data.fileType,
          downloadUrl: data.downloadUrl,
        });
      }
      setAttachments((prev) => [...prev, ...uploadedItems]);
    } catch (err: any) {
      setErrors((prev) => ({
        ...prev,
        attachments: err?.message || 'File upload failed',
      }));
    } finally {
      setUploadingFiles(false);
    }
  };

  const removeAttachment = (index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  const validate = () => {
    const err: Record<string, string> = {};
    if (!fullName.trim()) err.fullName = t('errors.required');
    if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) err.email = t('errors.invalidEmail');
    if (!phone.trim()) err.phone = t('errors.required');
    if (!requirements.trim() || requirements.trim().length < 10) err.requirements = t('errors.required');
    return err;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validate();
    if (Object.keys(err).length > 0) {
      setErrors(err);
      return;
    }

    setSubmitting(true);
    setErrors({});

    try {
      const specLines: string[] = [];
      if (schema.profile === 'energy_hvac') {
        if (energyCapacity.trim()) {
          specLines.push(
            serviceId === 'solar_energy'
              ? `System Capacity: ${energyCapacity.trim()}`
              : `Cooling Capacity / Room Size: ${energyCapacity.trim()}`
          );
        }
        if (schema.showEnergyArchitecture && energyType) {
          specLines.push(`Architecture: ${energyType}`);
        }
        if (energyBackupHours.trim()) {
          specLines.push(
            serviceId === 'solar_energy'
              ? `Storage / Autonomy: ${energyBackupHours.trim()}`
              : `Target Temp / Unit Type: ${energyBackupHours.trim()}`
          );
        }
      } else if (schema.profile === 'logistics') {
        if (freightOrigin.trim()) specLines.push(`Origin Port / Hub: ${freightOrigin.trim()}`);
        if (freightContainerMode) specLines.push(`Mode / Container: ${freightContainerMode}`);
        if (freightWeightCbm.trim()) specLines.push(`Weight / Volume: ${freightWeightCbm.trim()}`);
        if (freightIncoterm) specLines.push(`Incoterm: ${freightIncoterm}`);
      } else if (schema.profile === 'technical_service') {
        if (engagementModel) specLines.push(`Engagement Model: ${engagementModel}`);
        if (siteCount.trim()) specLines.push(`Sites / Devices Count: ${siteCount.trim()}`);
        if (supplyStandardSpec.trim()) specLines.push(`Preferred Brand / Standard: ${supplyStandardSpec.trim()}`);
      } else {
        if (supplyStandardSpec.trim()) specLines.push(`Brand / Standard: ${supplyStandardSpec.trim()}`);
        if (supplyWarrantyReq.trim()) specLines.push(`Inspection / Warranty: ${supplyWarrantyReq.trim()}`);
      }

      const combinedInstructions = [
        additionalInstructions.trim(),
        specLines.length > 0 ? `[Technical Specs]\n${specLines.join(' | ')}` : '',
      ]
        .filter(Boolean)
        .join('\n\n');

      const res = await fetch('/api/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          email,
          phone,
          organization,
          organizationType,
          serviceId,
          requirements,
          country,
          city,
          deliveryLocation,
          quantity: quantity ? Number(quantity) : undefined,
          unitOfMeasurement,
          requiredDeliveryDate,
          estimatedBudget: estimatedBudget ? Number(estimatedBudget) : undefined,
          additionalInstructions: combinedInstructions,
          attachments,
          language,
          _hp_website: hpWebsite,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit requisition');
      }

      setSubmittedResult({
        referenceNumber: data.referenceNumber,
        emailNotice: data.emailNotice,
      });
    } catch (err: any) {
      setErrors({ form: err.message || 'Submission error' });
    } finally {
      setSubmitting(false);
    }
  };

  const copyRef = async () => {
    if (submittedResult?.referenceNumber) {
      const ok = await copyTextWithFallback(submittedResult.referenceNumber);
      if (ok) {
        setCopied(true);
        setTimeout(() => setCopied(false), 3000);
      }
    }
  };

  const copyTrackLink = async () => {
    if (!submittedResult?.referenceNumber) return;
    const baseHref = typeof window !== 'undefined' ? window.location.origin + '/' : 'https://flowlines.pro/';
    const shareUrl = buildShareUrl({ page: 'track', ref: submittedResult.referenceNumber }, baseHref);
    const ok = await copyTextWithFallback(shareUrl);
    if (ok) {
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 3000);
    }
  };

  const getRequirementsPlaceholder = (): string => {
    if (!isAr) {
      if (schema.profile === 'logistics') {
        return 'Describe your cargo type, packaging (pallets/cartons), special handling (hazmat/cooling), and pickup readiness...';
      }
      if (schema.profile === 'energy_hvac') {
        return 'List appliances or cooling load requirements, daily operating hours, and site electrical conditions...';
      }
      if (schema.profile === 'technical_service') {
        return 'Describe system model, number of workstations/facilities, issue symptoms or installation scope...';
      }
      return t('quote.requirementsPlaceholder');
    }
    if (schema.profile === 'logistics') {
      return 'اذكر طبيعة البضاعة، نوع التغليف (طبليات/كراتين)، متطلبات التبريد أو المناولة الخاصة، وموعد الجاهزية للشحن...';
    }
    if (schema.profile === 'energy_hvac') {
      return serviceId === 'solar_energy'
        ? 'اذكر الأحمال أو الأجهزة المراد تشغيلها، ساعات التشغيل المطلوبة ليلاً، أو مواصفة المنظومة إذا كانت جاهزة...'
        : 'اذكر مساحة المكان أو أبعاد غرفة التبريد، درجة الحرارة المطلوبة، ونوع المنتجات المخزنة...';
    }
    if (schema.profile === 'technical_service') {
      return 'اذكر تفاصيل المعدات أو الشبكة، عدد المواقع أو المستخدمين، ونوع الخدمة المطلوبة (توريد مع تركيب / صيانة / قطع غيار)...';
    }
    return t('quote.requirementsPlaceholder');
  };

  if (submittedResult) {
    return (
      <div className="p-8 sm:p-10 rounded-2xl bg-white dark:bg-[#17283D] border border-slate-200 dark:border-white/10 text-center shadow-sm space-y-6">
        <CheckCircle2 className="w-12 h-12 text-[#1EB25A] mx-auto" />
        <h2 className="text-2xl sm:text-3xl font-extrabold text-[#08183A] dark:text-white">
          {t('quote.successTitle')}
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-300 max-w-xl mx-auto leading-relaxed">
          {t('quote.successMessage')}
        </p>

        <div className="p-6 rounded-xl bg-[#F7F9FC] dark:bg-[#101C2C] border border-slate-200 dark:border-white/10 max-w-md mx-auto">
          <span className="text-xs font-mono text-[#1351B4] dark:text-[#00A4E4] font-bold block mb-1">
            {t('quote.referenceCode')}
          </span>
          <div className="flex items-center justify-center gap-3">
            <span className="font-mono text-2xl font-extrabold text-[#08183A] dark:text-white tracking-wider tabular-nums">
              {submittedResult.referenceNumber}
            </span>
            <button
              type="button"
              onClick={copyRef}
              className="p-2 text-[#1351B4] dark:text-[#00A4E4] hover:bg-slate-200 dark:hover:bg-white/10 rounded-md cursor-pointer"
              title={t('quote.copyRef')}
            >
              <Copy className="w-5 h-5" />
            </button>
          </div>
          {copied && (
            <span className="text-xs text-[#1EB25A] font-mono block mt-2">
              {t('quote.copied')}
            </span>
          )}
        </div>

        <div className="p-4 rounded-xl bg-slate-100 dark:bg-[#101C2C] border border-slate-200 dark:border-white/10 text-xs text-slate-700 dark:text-slate-300 max-w-lg mx-auto flex items-start gap-2.5 text-start">
          <ShieldCheck className="w-4 h-4 text-[#1351B4] dark:text-[#00A4E4] shrink-0 mt-0.5" />
          <span>
            {submittedResult.emailNotice.message}{' '}
            {submittedResult.emailNotice.routedTo ? `(${submittedResult.emailNotice.routedTo}) ` : ''}
            {t('quote.trackInstructions')}
          </span>
        </div>

        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('track', submittedResult.referenceNumber)}
            className="px-6 py-3 min-h-[44px] rounded-md text-xs font-bold bg-[#1351B4] hover:bg-[#0E3F91] text-white flex items-center gap-2 cursor-pointer"
          >
            <Search className="w-4 h-4" />
            <span>{t('cta.trackRequisition')}</span>
          </button>
          <button
            type="button"
            onClick={copyTrackLink}
            className="px-5 py-3 min-h-[44px] rounded-md text-xs font-bold bg-[#F7F9FC] dark:bg-[#101C2C] border border-slate-300 dark:border-white/15 text-[#08183A] dark:text-white flex items-center gap-2 cursor-pointer"
          >
            <Share2 className="w-4 h-4 text-[#1351B4] dark:text-[#00A4E4]" />
            <span>
              {linkCopied
                ? isAr
                  ? 'تم نسخ رابط التتبع'
                  : 'Tracking Link Copied'
                : isAr
                ? 'نسخ رابط المتابعة'
                : 'Copy Tracking Link'}
            </span>
          </button>
          <a
            href={`https://wa.me/967773995695?text=${encodeURIComponent(
              isAr
                ? `مرحباً فلو لاينز، أرجو متابعة طلب التوريد رقم: ${submittedResult.referenceNumber}`
                : `Hello FLOW LINES, following up on Requisition Ref: ${submittedResult.referenceNumber}`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="px-5 py-3 min-h-[44px] rounded-md text-xs font-bold bg-[#1EB25A] hover:bg-[#17964B] text-white flex items-center gap-2"
          >
            <MessageCircle className="w-4 h-4" />
            <span>{isAr ? 'متابعة عبر واتساب' : 'WhatsApp Follow-up'}</span>
          </a>
          <button
            type="button"
            onClick={() => {
              setSubmittedResult(null);
              setRequirements('');
              setQuantity('');
            }}
            className="px-6 py-3 min-h-[44px] rounded-md text-xs font-bold bg-white dark:bg-[#101C2C] border border-slate-300 dark:border-white/15 text-[#08183A] dark:text-white cursor-pointer"
          >
            {isAr ? 'إرسال طلب آخر' : 'Submit Another Request'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="p-5 sm:p-8 rounded-2xl bg-white dark:bg-[#17283D] border border-slate-200 dark:border-white/10 shadow-xs space-y-6"
    >
      {/* Anti-spam honeypot field */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor={`fl-quote-hp-${embedded ? 'emb' : 'main'}`}>Website Verification</label>
        <input
          id={`fl-quote-hp-${embedded ? 'emb' : 'main'}`}
          name="_hp_website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={hpWebsite}
          onChange={(e) => setHpWebsite(e.target.value)}
        />
      </div>

      {errors.form && (
        <div className="p-4 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-700/40 text-red-700 dark:text-red-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errors.form}</span>
        </div>
      )}

      {/* Service Selection (Compact header when embedded on dedicated landing page, full selector on QuotePage) */}
      {embedded && !allowServiceChangeInEmbed ? (
        <div className="p-4 rounded-xl bg-[#F7F9FC] dark:bg-[#101C2C] border border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#1351B4] dark:text-[#00A4E4] block">
              {isAr ? 'القسم المختار للطلب' : 'Selected Service Division'}
            </span>
            <span className="text-sm font-extrabold text-[#08183A] dark:text-white">
              {activeServiceTitle}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setAllowServiceChangeInEmbed(true)}
            className="text-xs font-semibold text-[#1351B4] dark:text-[#00A4E4] hover:underline cursor-pointer"
          >
            {isAr ? 'تغيير الخدمة' : 'Change service'}
          </button>
        </div>
      ) : (
        <div>
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[#1351B4] dark:text-[#00A4E4] flex items-center gap-2">
              <Layers className="w-4 h-4" />
              <span>{t('quote.serviceCategory')} *</span>
            </h3>
            {embedded && (
              <button
                type="button"
                onClick={() => setAllowServiceChangeInEmbed(false)}
                className="text-xs text-slate-500 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                {isAr ? 'إخفاء القائمة' : 'Collapse'}
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 text-xs">
            {services.map((s) => {
              const isSelected = serviceId === s.id;
              return (
                <button
                  type="button"
                  key={s.id}
                  onClick={() => setServiceId(s.id)}
                  className={`p-3 min-h-[44px] rounded-md border text-start transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                    isSelected
                      ? 'border-[#1351B4] bg-[#1351B4] text-white font-bold'
                      : 'border-slate-200 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-slate-700 dark:text-slate-200 hover:border-slate-400 dark:hover:border-white/35'
                  }`}
                >
                  <span className="truncate">{getServiceTitle(s.id, language, s.titleEn, s.titleAr)}</span>
                  {isSelected && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 1. Essential Contact Info */}
      <div>
        <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[#1351B4] dark:text-[#00A4E4] mb-3.5 flex items-center gap-2">
          <Building className="w-4 h-4" />
          <span>{t('quote.personalInfo')}</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">
              {t('quote.fullName')} *
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2.5 min-h-[44px] rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white focus:outline-none focus:border-[#1351B4] dark:focus:border-[#00A4E4]"
            />
            {errors.fullName && <p className="text-[11px] text-red-500 mt-1">{errors.fullName}</p>}
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">
              {t('quote.phone')} *
            </label>
            <input
              type="tel"
              required
              dir="ltr"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+967-773995695"
              className="w-full px-3.5 py-2.5 min-h-[44px] rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white focus:outline-none focus:border-[#1351B4] dark:focus:border-[#00A4E4]"
            />
            {errors.phone && <p className="text-[11px] text-red-500 mt-1">{errors.phone}</p>}
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">
              {t('quote.email')} *
            </label>
            <input
              type="email"
              required
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
              className="w-full px-3.5 py-2.5 min-h-[44px] rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white focus:outline-none focus:border-[#1351B4] dark:focus:border-[#00A4E4]"
            />
            {errors.email && <p className="text-[11px] text-red-500 mt-1">{errors.email}</p>}
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">
              {t('quote.organization')}
            </label>
            <input
              type="text"
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
              placeholder={isAr ? 'اسم الشركة أو المنظمة (إن وجد)' : 'Company or organization (optional)'}
              className="w-full px-3.5 py-2.5 min-h-[44px] rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white focus:outline-none focus:border-[#1351B4] dark:focus:border-[#00A4E4]"
            />
          </div>
        </div>
      </div>

      {/* 2. Tailored Service Technical Inputs */}
      <div className="p-4 sm:p-5 rounded-xl bg-[#F7F9FC] dark:bg-[#101C2C] border border-slate-200 dark:border-white/10 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-[#1351B4] dark:text-[#00A4E4]">
            <SlidersHorizontal className="w-4 h-4 shrink-0" />
            <span>
              {isAr
                ? schema.profile === 'energy_hvac'
                  ? serviceId === 'solar_energy'
                    ? 'مواصفات منظومة الطاقة الشمسية المطلوبة'
                    : 'مواصفات التكييف أو غرفة التبريد المطلوبة'
                  : schema.profile === 'logistics'
                  ? 'بيانات مسار الشحن والحمولة'
                  : schema.profile === 'technical_service'
                  ? 'نطاق التركيب أو الصيانة الفنية'
                  : 'بيانات الكمية والمعايير المطلوبة'
                : schema.profile === 'energy_hvac'
                ? serviceId === 'solar_energy'
                  ? 'Solar Power System Parameters'
                  : 'HVAC & Cold-Room Specifications'
                : schema.profile === 'logistics'
                ? 'Freight Route & Cargo Profile'
                : schema.profile === 'technical_service'
                ? 'Technical Scope & Facility Details'
                : 'Quantity & Technical Standard'}
            </span>
          </div>

          {!embedded && hasCalculatorForService(serviceId) && (
            <button
              type="button"
              onClick={() => setShowInlineCalculator((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-md border border-[#1351B4]/30 dark:border-[#00A4E4]/30 bg-white dark:bg-[#17283D] text-xs font-bold text-[#1351B4] dark:text-[#00A4E4] hover:border-[#1351B4] cursor-pointer"
            >
              <Calculator className="w-3.5 h-3.5 shrink-0" />
              <span>
                {showInlineCalculator
                  ? isAr
                    ? 'إخفاء الحاسبة السريعة'
                    : 'Hide Quick Calculator'
                  : isAr
                  ? 'احسب السعة أو الـ CBM الآن'
                  : 'Open Quick Calculator'}
              </span>
            </button>
          )}
        </div>

        {prefillBannerVisible && (
          <div className="p-3 rounded-lg bg-[#1EB25A]/10 border border-[#1EB25A]/30 text-xs font-semibold text-[#117A3C] dark:text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-[#1EB25A]" />
            <span>
              {isAr
                ? 'تمت تعبئة المواصفات وحساب التقدير الهندسي تلقائياً في النموذج أدناه.'
                : 'Engineering calculator estimate has been applied to your quote specifications.'}
            </span>
          </div>
        )}

        {!embedded && showInlineCalculator && hasCalculatorForService(serviceId) && (
          <ServiceCalculators
            serviceId={serviceId}
            compact
            onApplyToQuote={(data) => {
              applyPrefill(data);
              setShowInlineCalculator(false);
            }}
          />
        )}

        {/* Profile 1: Energy & HVAC */}
        {schema.profile === 'energy_hvac' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                {serviceId === 'solar_energy'
                  ? isAr
                    ? 'القدرة المطلوبة (kW / kVA)'
                    : 'Target Capacity (kW / kVA)'
                  : isAr
                  ? 'قدرة التبريد أو مساحة الغرفة'
                  : 'Cooling Tonnage / Room Dimensions'}
              </label>
              <input
                type="text"
                value={energyCapacity}
                onChange={(e) => setEnergyCapacity(e.target.value)}
                placeholder={
                  serviceId === 'solar_energy'
                    ? isAr
                      ? 'مثال: 30 كيلوواط'
                      : 'e.g. 30 kWp'
                    : isAr
                    ? 'مثال: 4×5 م أو 18 طن تبريد'
                    : 'e.g. 4x5m Room or 18 Ton'
                }
                className="w-full px-3 py-2.5 min-h-[42px] rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#17283D] text-[#08183A] dark:text-white"
              />
            </div>

            {schema.showEnergyArchitecture && (
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                  {isAr ? 'نظام التشغيل' : 'Grid Architecture'}
                </label>
                <select
                  value={energyType}
                  onChange={(e) => setEnergyType(e.target.value)}
                  className="w-full px-3 py-2.5 min-h-[42px] rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#17283D] text-[#08183A] dark:text-white"
                >
                  <option value="Off-Grid Hybrid">{isAr ? 'هجين مستقل + بطاريات' : 'Off-Grid Hybrid'}</option>
                  <option value="On-Grid Commercial">{isAr ? 'متصل بالشبكة (On-Grid)' : 'On-Grid Commercial'}</option>
                  <option value="Solar Pumping / Cold Chain">{isAr ? 'ضخ مياه / تبريد شمسي' : 'Solar Pumping / Cold Chain'}</option>
                </select>
              </div>
            )}

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                {serviceId === 'solar_energy'
                  ? isAr
                    ? 'ساعات التخزين / البطاريات'
                    : 'Backup Hours / Batteries'
                  : isAr
                  ? 'درجة الحرارة أو النوع'
                  : 'Target Temp / Unit Type'}
              </label>
              <input
                type="text"
                value={energyBackupHours}
                onChange={(e) => setEnergyBackupHours(e.target.value)}
                placeholder={
                  serviceId === 'solar_energy'
                    ? isAr
                      ? 'مثال: ليثيوم 12 ساعة ليلاً'
                      : 'e.g. 12h LiFePO4 backup'
                    : isAr
                    ? 'مثال: تبريد +4°C أو VRF'
                    : 'e.g. +4°C Chiller or VRF'
                }
                className="w-full px-3 py-2.5 min-h-[42px] rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#17283D] text-[#08183A] dark:text-white"
              />
            </div>

            {!schema.showEnergyArchitecture && (
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                  {t('quote.city')}
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder={isAr ? 'عدن / المحافظة' : 'Aden / Governorate'}
                  className="w-full px-3 py-2.5 min-h-[42px] rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#17283D] text-[#08183A] dark:text-white"
                />
              </div>
            )}
          </div>
        )}

        {/* Profile 2: Logistics */}
        {schema.profile === 'logistics' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                {isAr ? 'ميناء / مدينة الانطلاق' : 'Origin Port / City'}
              </label>
              <input
                type="text"
                value={freightOrigin}
                onChange={(e) => setFreightOrigin(e.target.value)}
                placeholder={isAr ? 'مثال: جبل علي / شنغهاي' : 'e.g. Jebel Ali / Shanghai'}
                className="w-full px-3 py-2.5 min-h-[42px] rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#17283D] text-[#08183A] dark:text-white"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                {isAr ? 'الوجهة / مدينة التسليم' : 'Destination City'}
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder={isAr ? 'مثال: عدن / المكلا' : 'e.g. Aden / Mukalla'}
                className="w-full px-3 py-2.5 min-h-[42px] rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#17283D] text-[#08183A] dark:text-white"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                {isAr ? 'نوع الحاوية / الشاحنة' : 'Container / Fleet Mode'}
              </label>
              <select
                value={freightContainerMode}
                onChange={(e) => setFreightContainerMode(e.target.value)}
                className="w-full px-3 py-2.5 min-h-[42px] rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#17283D] text-[#08183A] dark:text-white"
              >
                {serviceId === 'air_freight' ? (
                  <>
                    <option value="Air Consolidated Priority">{isAr ? 'شحن جوي مجمع سريع' : 'Air Consolidated Priority'}</option>
                    <option value="Pharma Cold Air (2-8C)">{isAr ? 'شحن جوي مبرد للأدوية' : 'Pharma Cold Air (2-8°C)'}</option>
                    <option value="Dedicated Cargo Charter">{isAr ? 'رحلة شحن عارضة (Charter)' : 'Dedicated Cargo Charter'}</option>
                  </>
                ) : serviceId === 'land_transportation' ? (
                  <>
                    <option value="Container Hauler 20ft/40ft">{isAr ? 'تريلا سحب حاوية 20/40 قدم' : 'Container Hauler (20/40ft)'}</option>
                    <option value="Closed Distribution Truck">{isAr ? 'شاحنة مغلقة لتوزيع الشحنات' : 'Closed Distribution Truck'}</option>
                    <option value="Reefer Truck">{isAr ? 'شاحنة مبردة' : 'Reefer Truck'}</option>
                    <option value="Heavy Low-Bed Trailer">{isAr ? 'مقطورة نقل ثقيل (Low-Bed)' : 'Heavy Low-Bed Trailer'}</option>
                  </>
                ) : (
                  <>
                    <option value="20ft Standard FCL">20ft FCL</option>
                    <option value="40ft HC / FCL">40ft High Cube FCL</option>
                    <option value="LCL Consolidated">LCL Consolidated (CBM)</option>
                    <option value="Reefer Container">Reefer (Cold Chain)</option>
                    <option value="Ro-Ro / Breakbulk">{isAr ? 'بضائع ثقيلة / مركبات' : 'Ro-Ro / Breakbulk'}</option>
                  </>
                )}
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                {isAr ? 'الوزن / الحجم (طن أو CBM)' : 'Gross Weight / CBM'}
              </label>
              <input
                type="text"
                value={freightWeightCbm}
                onChange={(e) => setFreightWeightCbm(e.target.value)}
                placeholder={isAr ? 'مثال: 12 طن / 28 CBM' : 'e.g. 12 Tons / 28 CBM'}
                className="w-full px-3 py-2.5 min-h-[42px] rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#17283D] text-[#08183A] dark:text-white"
              />
            </div>
          </div>
        )}

        {/* Profile 3: Technical Services (Maintenance & Digital) */}
        {schema.profile === 'technical_service' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                {isAr ? 'طبيعة الخدمة المطلوبة' : 'Engagement Model'}
              </label>
              <select
                value={engagementModel}
                onChange={(e) => setEngagementModel(e.target.value)}
                className="w-full px-3 py-2.5 min-h-[42px] rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#17283D] text-[#08183A] dark:text-white"
              >
                <option value="Supply & Installation">{isAr ? 'توريد وتركيب وتشغيل' : 'Supply & Installation'}</option>
                <option value="Spare Parts / Hardware Only">{isAr ? 'توريد قطع غيار / أجهزة فقط' : 'Hardware / Spares Supply'}</option>
                <option value="Annual Preventive SLA">{isAr ? 'عقد صيانة وقائية سنوي' : 'Annual Preventive SLA'}</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                {isAr ? 'عدد المواقع / الأجهزة' : 'Sites / Devices Count'}
              </label>
              <input
                type="text"
                value={siteCount}
                onChange={(e) => setSiteCount(e.target.value)}
                placeholder={isAr ? 'مثال: 3 مواقع / 40 نقطة' : 'e.g. 3 Sites / 40 Nodes'}
                className="w-full px-3 py-2.5 min-h-[42px] rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#17283D] text-[#08183A] dark:text-white"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                {t('quote.city')}
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder={isAr ? 'عدن / المحافظة' : 'Aden / Governorate'}
                className="w-full px-3 py-2.5 min-h-[42px] rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#17283D] text-[#08183A] dark:text-white"
              />
            </div>
          </div>
        )}

        {/* Profile 4: Supplies (Food, Stationery, Cleaning, Electrical, Electronics) */}
        {schema.profile === 'supplies' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                {t('quote.quantity')}
              </label>
              <input
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder={isAr ? 'العدد التقريبي' : 'Approx quantity'}
                className="w-full px-3 py-2.5 min-h-[42px] rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#17283D] text-[#08183A] dark:text-white font-mono"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                {t('quote.unit')}
              </label>
              <input
                type="text"
                value={unitOfMeasurement}
                onChange={(e) => setUnitOfMeasurement(e.target.value)}
                placeholder={isAr ? 'سلة / كرتون / طن / جهاز' : 'Parcels / Cartons / Units'}
                className="w-full px-3 py-2.5 min-h-[42px] rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#17283D] text-[#08183A] dark:text-white"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                {t('quote.city')}
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder={isAr ? 'مدينة التسليم (عدن..)' : 'Delivery City (Aden...)'}
                className="w-full px-3 py-2.5 min-h-[42px] rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#17283D] text-[#08183A] dark:text-white"
              />
            </div>
          </div>
        )}
      </div>

      {/* 3. Main Requirements & BOQ Upload */}
      <div className="space-y-4 text-xs">
        <div>
          <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">
            {t('quote.requirements')} *
          </label>
          <textarea
            required
            rows={4}
            value={requirements}
            onChange={(e) => setRequirements(e.target.value)}
            placeholder={getRequirementsPlaceholder()}
            className="w-full p-3.5 rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#1351B4] dark:focus:border-[#00A4E4]"
          />
          {errors.requirements && <p className="text-[11px] text-red-500 mt-1">{errors.requirements}</p>}
        </div>

        {/* File Upload Compact Dropzone */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
            <span className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
              <Upload className="w-3.5 h-3.5 text-[#1351B4] dark:text-[#00A4E4]" />
              <span>{t('quote.attachments')}</span>
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {isAr ? 'PDF / Excel / صور المواصفات (اختياري)' : 'PDF / Excel / Specs (Optional)'}
            </span>
          </div>

          <label className="p-4 border border-dashed border-slate-300 dark:border-white/20 rounded-xl flex items-center justify-center bg-[#F7F9FC] dark:bg-[#101C2C] hover:border-[#1351B4] cursor-pointer transition-colors">
            <span className="text-xs font-bold text-[#1351B4] dark:text-[#00A4E4]">
              {uploadingFiles ? t('cta.submitting') : t('quote.uploadFile')}
            </span>
            <input type="file" multiple disabled={uploadingFiles} onChange={handleFileUpload} className="hidden" />
          </label>

          {errors.attachments && (
            <p className="text-[11px] text-red-500 mt-2 flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{errors.attachments}</span>
            </p>
          )}

          {attachments.length > 0 && (
            <div className="mt-2.5 space-y-1.5">
              {attachments.map((file, i) => (
                <div
                  key={file.id || i}
                  className="flex items-center justify-between p-2.5 rounded-md bg-[#F7F9FC] dark:bg-[#101C2C] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200"
                >
                  <span className="truncate">
                    {file.name}{' '}
                    <span className="text-[10px] font-mono text-slate-400">
                      ({Math.max(1, Math.round(file.size / 1024))} KB)
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => removeAttachment(i)}
                    className="text-red-500 text-xs font-bold cursor-pointer px-1.5"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 4. Collapsed Optional Preferences (Keeps form concise) */}
      <div className="border-t border-slate-200 dark:border-white/10 pt-3">
        <button
          type="button"
          onClick={() => setShowOptionalDetails((p) => !p)}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#1351B4] dark:hover:text-[#00A4E4] cursor-pointer"
        >
          {showOptionalDetails ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          <span>
            {isAr
              ? 'إضافة تفاصيل اختيارية (تصنيف الجهة، موعد التسليم، الميزانية التقديرية)'
              : 'Optional details (Org type, delivery date, budget & compliance notes)'}
          </span>
        </button>

        {showOptionalDetails && (
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 text-xs">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">{t('quote.orgType')}</label>
              <select
                value={organizationType}
                onChange={(e) => setOrganizationType(e.target.value)}
                className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C]"
              >
                <option value="commercial">{t('quote.org.commercial')}</option>
                <option value="humanitarian">{t('quote.org.humanitarian')}</option>
                <option value="ngo">{t('quote.org.ngo')}</option>
                <option value="government">{t('quote.org.government')}</option>
                <option value="individual">{t('quote.org.individual')}</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">{t('quote.requiredDate')}</label>
              <input
                type="date"
                value={requiredDeliveryDate}
                onChange={(e) => setRequiredDeliveryDate(e.target.value)}
                className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] font-mono"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">{t('quote.budget')}</label>
              <input
                type="number"
                value={estimatedBudget}
                onChange={(e) => setEstimatedBudget(e.target.value)}
                placeholder="USD"
                className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] font-mono"
              />
            </div>
            {schema.showIncoterm && (
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Incoterm</label>
                <select
                  value={freightIncoterm}
                  onChange={(e) => setFreightIncoterm(e.target.value)}
                  className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C]"
                >
                  <option value="CIF Aden">CIF</option>
                  <option value="DDP Site Delivery">DDP (Door Delivery)</option>
                  <option value="FOB Origin Port">FOB</option>
                  <option value="EXW Factory">EXW</option>
                </select>
              </div>
            )}
            {schema.showStandardSpec && (
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                  {isAr ? 'العلامة التجارية / المعيار' : 'Brand / Compliance Standard'}
                </label>
                <input
                  type="text"
                  value={supplyStandardSpec}
                  onChange={(e) => setSupplyStandardSpec(e.target.value)}
                  placeholder="ISO / CE / OEM"
                  className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C]"
                />
              </div>
            )}
            {schema.showWarrantyReq && (
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                  {isAr ? 'شروط الضمان أو الفحص' : 'Warranty / QC Inspection'}
                </label>
                <input
                  type="text"
                  value={supplyWarrantyReq}
                  onChange={(e) => setSupplyWarrantyReq(e.target.value)}
                  className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C]"
                />
              </div>
            )}
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">{t('quote.country')}</label>
              <input
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C]"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">{t('quote.deliveryLocation')}</label>
              <input
                type="text"
                value={deliveryLocation}
                onChange={(e) => setDeliveryLocation(e.target.value)}
                className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C]"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">{t('quote.instructions')}</label>
              <input
                type="text"
                value={additionalInstructions}
                onChange={(e) => setAdditionalInstructions(e.target.value)}
                className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C]"
              />
            </div>
          </div>
        )}
      </div>

      <div className="pt-4 border-t border-slate-200 dark:border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
        <p className="text-xs text-slate-500 dark:text-slate-400">{t('quote.referenceNotice')}</p>

        <button
          type="submit"
          disabled={submitting || uploadingFiles}
          className="w-full sm:w-auto px-7 py-3 min-h-[46px] rounded-md text-xs sm:text-sm font-bold bg-[#1351B4] hover:bg-[#0E3F91] text-white flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 whitespace-nowrap"
        >
          <FileText className="w-4 h-4 shrink-0" />
          <span>{submitting ? t('cta.submitting') : t('cta.submit')}</span>
          <ArrowIcon className="w-4 h-4 shrink-0" />
        </button>
      </div>
    </form>
  );
};
