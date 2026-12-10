import React, { useState, useEffect } from 'react';
import { ServiceItem } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { getServiceTitle } from '../utils/i18nData';
import { FlowRingsBackdrop, SpectrumHairline } from '../components/FlowLinesMotif';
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
} from 'lucide-react';

interface QuotePageProps {
  services: ServiceItem[];
  preselectedServiceId?: string;
  onNavigate: (page: string, extra?: any) => void;
}

export const QuotePage: React.FC<QuotePageProps> = ({
  services,
  preselectedServiceId,
  onNavigate,
}) => {
  const { language, isRtl, t } = useLanguage();
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [organization, setOrganization] = useState('');
  const [organizationType, setOrganizationType] = useState('commercial');
  const [serviceId, setServiceId] = useState(
    preselectedServiceId && preselectedServiceId !== 'custom' ? preselectedServiceId : 'solar_energy'
  );
  const [requirements, setRequirements] = useState('');
  const [country, setCountry] = useState('');
  const [city, setCity] = useState('');
  const [deliveryLocation, setDeliveryLocation] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unitOfMeasurement, setUnitOfMeasurement] = useState('');
  const [requiredDeliveryDate, setRequiredDeliveryDate] = useState('');
  const [estimatedBudget, setEstimatedBudget] = useState('');
  const [additionalInstructions, setAdditionalInstructions] = useState('');
  const [hpWebsite, setHpWebsite] = useState('');
  // Dynamic category-specific technical specifications
  const [energyCapacity, setEnergyCapacity] = useState('');
  const [energyType, setEnergyType] = useState('Off-Grid Hybrid');
  const [energyBackupHours, setEnergyBackupHours] = useState('');
  const [freightOrigin, setFreightOrigin] = useState('');
  const [freightContainerMode, setFreightContainerMode] = useState('40ft HC / FCL');
  const [freightWeightCbm, setFreightWeightCbm] = useState('');
  const [freightIncoterm, setFreightIncoterm] = useState('CIF Aden');
  const [supplyStandardSpec, setSupplyStandardSpec] = useState('');
  const [supplyWarrantyReq, setSupplyWarrantyReq] = useState('');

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

  useEffect(() => {
    if (preselectedServiceId && preselectedServiceId !== 'custom') {
      setServiceId(preselectedServiceId);
    }
  }, [preselectedServiceId]);

  const isEnergyCat = serviceId === 'solar_energy' || serviceId === 'alternative_energy';
  const isLogisticsCat =
    serviceId === 'sea_freight' || serviceId === 'air_freight' || serviceId === 'land_freight';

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
      if (isEnergyCat) {
        if (energyCapacity.trim()) specLines.push(`System Capacity: ${energyCapacity.trim()}`);
        if (energyType) specLines.push(`Architecture: ${energyType}`);
        if (energyBackupHours.trim()) specLines.push(`Storage / Autonomy: ${energyBackupHours.trim()}`);
      } else if (isLogisticsCat) {
        if (freightOrigin.trim()) specLines.push(`Origin Port / Hub: ${freightOrigin.trim()}`);
        if (freightContainerMode) specLines.push(`Container / Cargo Mode: ${freightContainerMode}`);
        if (freightWeightCbm.trim()) specLines.push(`Gross Weight / Volume: ${freightWeightCbm.trim()}`);
        if (freightIncoterm) specLines.push(`Incoterm: ${freightIncoterm}`);
      } else {
        if (supplyStandardSpec.trim()) specLines.push(`Brand / Compliance Standard: ${supplyStandardSpec.trim()}`);
        if (supplyWarrantyReq.trim()) specLines.push(`Warranty / Inspection: ${supplyWarrantyReq.trim()}`);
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
      window.scrollTo({ top: 150, behavior: 'smooth' });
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

  return (
    <div className="min-h-screen fl-dot-grid text-[#08183A] dark:text-slate-100 pb-24">
      <section className="relative bg-[#08183A] text-white py-14 sm:py-20 overflow-hidden">
        <FlowRingsBackdrop className="absolute -end-24 -top-24 w-[420px] h-[420px]" opacity={0.22} />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.16em] text-sky-300 font-bold">
            <span className="w-6 h-[2px] fl-spectrum-bar inline-block" aria-hidden="true" />
            <span>{t('quote.badge')}</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white max-w-3xl">
            {t('quote.heading')}
          </h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
            {t('quote.subheading')}
          </p>
        </div>
        <SpectrumHairline className="absolute bottom-0 inset-x-0" />
      </section>

      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {submittedResult ? (
          <div className="p-8 sm:p-12 rounded-xl bg-white dark:bg-[#17283D] border border-slate-200 dark:border-white/10 text-center shadow-sm space-y-6">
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
                <span className="font-mono text-2xl font-extrabold text-[#08183A] dark:text-white tracking-wider">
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
                    ? language === 'ar'
                      ? 'تم نسخ رابط التتبع'
                      : 'Tracking Link Copied'
                    : language === 'ar'
                    ? 'نسخ رابط المتابعة'
                    : 'Copy Tracking Link'}
                </span>
              </button>
              <a
                href={`https://wa.me/967773995695?text=${encodeURIComponent(
                  language === 'ar'
                    ? `مرحباً فلو لاينز، أرجو متابعة طلب التوريد رقم: ${submittedResult.referenceNumber}`
                    : `Hello FLOW LINES, following up on Requisition Ref: ${submittedResult.referenceNumber}`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-3 min-h-[44px] rounded-md text-xs font-bold bg-[#1EB25A] hover:bg-[#17964B] text-white flex items-center gap-2"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{language === 'ar' ? 'متابعة عبر واتساب' : 'WhatsApp Follow-up'}</span>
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
                {t('cta.backToHome')}
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="p-6 sm:p-10 rounded-xl bg-white dark:bg-[#17283D] border border-slate-200 dark:border-white/10 shadow-xs space-y-8"
          >
            {/* Anti-spam honeypot field (hidden from genuine users) */}
            <div className="sr-only" aria-hidden="true">
              <label htmlFor="fl-quote-hp">Website Verification</label>
              <input
                id="fl-quote-hp"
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

            <div>
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[#1351B4] dark:text-[#00A4E4] mb-4 flex items-center gap-2">
                <Building className="w-4 h-4" />
                <span>{t('quote.personalInfo')}</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">{t('quote.fullName')} *</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white focus:outline-none focus:border-[#1351B4] dark:focus:border-[#00A4E4]"
                  />
                  {errors.fullName && <p className="text-[11px] text-red-500 mt-1">{errors.fullName}</p>}
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">{t('quote.email')} *</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="crm@flowlines.pro"
                    className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white focus:outline-none focus:border-[#1351B4] dark:focus:border-[#00A4E4]"
                  />
                  {errors.email && <p className="text-[11px] text-red-500 mt-1">{errors.email}</p>}
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">{t('quote.phone')} *</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+967-773995695"
                    className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white focus:outline-none focus:border-[#1351B4] dark:focus:border-[#00A4E4]"
                  />
                  {errors.phone && <p className="text-[11px] text-red-500 mt-1">{errors.phone}</p>}
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">{t('quote.organization')}</label>
                  <input
                    type="text"
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white focus:outline-none focus:border-[#1351B4] dark:focus:border-[#00A4E4]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">{t('quote.orgType')}</label>
                  <select
                    value={organizationType}
                    onChange={(e) => setOrganizationType(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white focus:outline-none focus:border-[#1351B4] dark:focus:border-[#00A4E4]"
                  >
                    <option value="humanitarian">{t('quote.org.humanitarian')}</option>
                    <option value="ngo">{t('quote.org.ngo')}</option>
                    <option value="government">{t('quote.org.government')}</option>
                    <option value="commercial">{t('quote.org.commercial')}</option>
                    <option value="individual">{t('quote.org.individual')}</option>
                  </select>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[#1351B4] dark:text-[#00A4E4] mb-3 flex items-center gap-2">
                <Layers className="w-4 h-4" />
                <span>{t('quote.serviceCategory')} *</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 text-xs">
                {services.map((s) => {
                  const isSelected = serviceId === s.id;
                  return (
                    <button
                      type="button"
                      key={s.id}
                      onClick={() => setServiceId(s.id)}
                      className={`p-3 rounded-md border text-start transition-colors cursor-pointer flex items-center justify-between gap-2 ${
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

              {/* Dynamic Technical Specification Strip Based on Selected Category */}
              <div className="mt-5 p-4 rounded-xl bg-[#F7F9FC] dark:bg-[#101C2C] border border-slate-200 dark:border-white/10 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-[#1351B4] dark:text-[#00A4E4]">
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>
                    {language === 'ar'
                      ? isEnergyCat
                        ? 'مواصفات هندسة الطاقة والقدرة المطلوبة'
                        : isLogisticsCat
                        ? 'بيانات الشحن اللوجستي ومسار النقل'
                        : 'المواصفات الفنية ومعايير التوريد والضمان'
                      : isEnergyCat
                      ? 'Technical Energy System Specifications'
                      : isLogisticsCat
                      ? 'Freight Routing & Cargo Specifications'
                      : 'Technical Standards & Warranty Requirements'}
                  </span>
                </div>

                {isEnergyCat ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                        {language === 'ar' ? 'القدرة الإجمالية (kW / kVA)' : 'System Capacity (kW / kVA)'}
                      </label>
                      <input
                        type="text"
                        value={energyCapacity}
                        onChange={(e) => setEnergyCapacity(e.target.value)}
                        placeholder={language === 'ar' ? 'مثال: 50 كيلوواط' : 'e.g. 50 kWp / 120 kWh'}
                        className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#17283D] text-[#08183A] dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                        {language === 'ar' ? 'نظام التشغيل' : 'Grid Architecture'}
                      </label>
                      <select
                        value={energyType}
                        onChange={(e) => setEnergyType(e.target.value)}
                        className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#17283D] text-[#08183A] dark:text-white"
                      >
                        <option value="Off-Grid Hybrid">{language === 'ar' ? 'هجين مستقل (Hybrid Off-Grid)' : 'Off-Grid Hybrid'}</option>
                        <option value="On-Grid Commercial">{language === 'ar' ? 'متصل بالشبكة (On-Grid)' : 'On-Grid Commercial'}</option>
                        <option value="Solar Pumping / Cold Chain">{language === 'ar' ? 'ضخ مياه / تبريد شمسي' : 'Solar Pumping / Cold Chain'}</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                        {language === 'ar' ? 'ساعات التخزين / البطاريات' : 'Backup Duration (Hours)'}
                      </label>
                      <input
                        type="text"
                        value={energyBackupHours}
                        onChange={(e) => setEnergyBackupHours(e.target.value)}
                        placeholder={language === 'ar' ? 'مثال: ليثيوم LiFePO4 12 ساعة' : 'e.g. 12h Lithium LiFePO4'}
                        className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#17283D] text-[#08183A] dark:text-white"
                      />
                    </div>
                  </div>
                ) : isLogisticsCat ? (
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                        {language === 'ar' ? 'ميناء / بلد المنشأ' : 'Origin Port / Hub'}
                      </label>
                      <input
                        type="text"
                        value={freightOrigin}
                        onChange={(e) => setFreightOrigin(e.target.value)}
                        placeholder={language === 'ar' ? 'مثال: جبل علي / شنغهاي' : 'e.g. Jebel Ali / Shanghai'}
                        className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#17283D] text-[#08183A] dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                        {language === 'ar' ? 'نوع الحاوية / الشحن' : 'Container / Mode'}
                      </label>
                      <select
                        value={freightContainerMode}
                        onChange={(e) => setFreightContainerMode(e.target.value)}
                        className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#17283D] text-[#08183A] dark:text-white"
                      >
                        <option value="20ft Standard FCL">20ft FCL</option>
                        <option value="40ft HC / FCL">40ft High Cube FCL</option>
                        <option value="LCL Consolidated">LCL Consolidated</option>
                        <option value="Reefer Temperature-Controlled">Reefer (Cold Chain)</option>
                        <option value="Air Charter / Express">Air Freight / Express</option>
                        <option value="Cross-Border Flatbed Truck">Land Flatbed Truck</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                        {language === 'ar' ? 'الوزن / الحجم (طن / CBM)' : 'Gross Weight / CBM'}
                      </label>
                      <input
                        type="text"
                        value={freightWeightCbm}
                        onChange={(e) => setFreightWeightCbm(e.target.value)}
                        placeholder={language === 'ar' ? 'مثال: 18 طن / 42 CBM' : 'e.g. 18 Tons / 42 CBM'}
                        className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#17283D] text-[#08183A] dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                        {language === 'ar' ? 'شرط التسليم (Incoterm)' : 'Incoterm'}
                      </label>
                      <select
                        value={freightIncoterm}
                        onChange={(e) => setFreightIncoterm(e.target.value)}
                        className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#17283D] text-[#08183A] dark:text-white"
                      >
                        <option value="CIF Aden">CIF</option>
                        <option value="DDP Site Delivery">DDP (Door Delivery)</option>
                        <option value="FOB Origin Port">FOB</option>
                        <option value="EXW Factory">EXW</option>
                      </select>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                        {language === 'ar' ? 'المواصفة القياسية أو العلامة المطلوبة' : 'Brand / Compliance Standard'}
                      </label>
                      <input
                        type="text"
                        value={supplyStandardSpec}
                        onChange={(e) => setSupplyStandardSpec(e.target.value)}
                        placeholder={language === 'ar' ? 'مثال: ISO / CE / علامة تجارية محددة أو مكافئ' : 'e.g. ISO / CE / OEM or approved equivalent'}
                        className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#17283D] text-[#08183A] dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                        {language === 'ar' ? 'متطلبات الضمان أو الفحص المخبري' : 'Warranty & Inspection'}
                      </label>
                      <input
                        type="text"
                        value={supplyWarrantyReq}
                        onChange={(e) => setSupplyWarrantyReq(e.target.value)}
                        placeholder={language === 'ar' ? 'مثال: ضمان سنة + فحص قبل الشحن' : 'e.g. 12-month warranty + pre-shipment QC'}
                        className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#17283D] text-[#08183A] dark:text-white"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[#1351B4] dark:text-[#00A4E4] mb-4 flex items-center gap-2">
                <FileText className="w-4 h-4" />
                <span>{t('quote.details')}</span>
              </h3>

              <div className="space-y-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">{t('quote.requirements')} *</label>
                  <textarea
                    required
                    rows={4}
                    value={requirements}
                    onChange={(e) => setRequirements(e.target.value)}
                    placeholder={t('quote.requirementsPlaceholder')}
                    className="w-full p-3.5 rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#1351B4] dark:focus:border-[#00A4E4]"
                  />
                  {errors.requirements && <p className="text-[11px] text-red-500 mt-1">{errors.requirements}</p>}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">{t('quote.quantity')}</label>
                    <input
                      type="number"
                      min="1"
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white focus:outline-none focus:border-[#1351B4] dark:focus:border-[#00A4E4]"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">{t('quote.unit')}</label>
                    <input
                      type="text"
                      value={unitOfMeasurement}
                      onChange={(e) => setUnitOfMeasurement(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white focus:outline-none focus:border-[#1351B4] dark:focus:border-[#00A4E4]"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">{t('quote.requiredDate')}</label>
                    <input
                      type="date"
                      value={requiredDeliveryDate}
                      onChange={(e) => setRequiredDeliveryDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white focus:outline-none focus:border-[#1351B4] dark:focus:border-[#00A4E4]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">{t('quote.country')}</label>
                    <input
                      type="text"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      placeholder="Yemen"
                      className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white focus:outline-none focus:border-[#1351B4] dark:focus:border-[#00A4E4]"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">{t('quote.city')}</label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Aden"
                      className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white focus:outline-none focus:border-[#1351B4] dark:focus:border-[#00A4E4]"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">{t('quote.budget')}</label>
                    <input
                      type="number"
                      value={estimatedBudget}
                      onChange={(e) => setEstimatedBudget(e.target.value)}
                      placeholder="USD"
                      className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white focus:outline-none focus:border-[#1351B4] dark:focus:border-[#00A4E4]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">{t('quote.deliveryLocation')}</label>
                  <input
                    type="text"
                    value={deliveryLocation}
                    onChange={(e) => setDeliveryLocation(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white focus:outline-none focus:border-[#1351B4] dark:focus:border-[#00A4E4]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">{t('quote.instructions')}</label>
                  <input
                    type="text"
                    value={additionalInstructions}
                    onChange={(e) => setAdditionalInstructions(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white focus:outline-none focus:border-[#1351B4] dark:focus:border-[#00A4E4]"
                  />
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[#1351B4] dark:text-[#00A4E4] mb-2 flex items-center gap-2">
                <Upload className="w-4 h-4" />
                <span>{t('quote.attachments')}</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">{t('quote.attachmentsHint')}</p>

              <div className="p-5 border-2 border-dashed border-slate-300 dark:border-white/20 rounded-xl text-center bg-[#F7F9FC] dark:bg-[#101C2C]">
                <label className="cursor-pointer block">
                  <span className="text-xs font-bold text-[#1351B4] dark:text-[#00A4E4] hover:underline">
                    {uploadingFiles ? t('cta.submitting') : t('quote.uploadFile')}
                  </span>
                  <input type="file" multiple disabled={uploadingFiles} onChange={handleFileUpload} className="hidden" />
                </label>
              </div>
              {errors.attachments && (
                <p className="text-[11px] text-red-500 mt-2 flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{errors.attachments}</span>
                </p>
              )}

              {attachments.length > 0 && (
                <div className="mt-3 space-y-2 text-xs">
                  {attachments.map((file, i) => (
                    <div
                      key={file.id || i}
                      className="flex items-center justify-between p-3 rounded-md bg-[#F7F9FC] dark:bg-[#101C2C] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200"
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
                        className="text-red-500 text-xs font-bold cursor-pointer"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">{t('quote.referenceNotice')}</p>

              <button
                type="submit"
                disabled={submitting || uploadingFiles}
                className="w-full sm:w-auto px-7 py-3 min-h-[44px] rounded-md text-xs sm:text-sm font-bold bg-[#1351B4] hover:bg-[#0E3F91] text-white flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <FileText className="w-4 h-4" />
                <span>{submitting ? t('cta.submitting') : t('cta.submit')}</span>
                <ArrowIcon className="w-4 h-4" />
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
};
