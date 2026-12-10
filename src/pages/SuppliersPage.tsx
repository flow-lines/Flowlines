import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { APPROVED_SERVICE_CATEGORIES } from '../utils/procurementLogic';
import { getServiceTitle, OFFICIAL_COOPERATION_PRINCIPLES } from '../utils/i18nData';
import { BrandImages } from '../assets/images';
import { FlowRingsBackdrop, SpectrumHairline } from '../components/FlowLinesMotif';
import { copyTextWithFallback } from '../utils/shareUtils';
import {
  Building2,
  FileText,
  Upload,
  ShieldAlert,
  CheckCircle2,
  Copy,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react';

interface SuppliersPageProps {
  onNavigate: (page: string) => void;
}

export const SuppliersPage: React.FC<SuppliersPageProps> = ({ onNavigate }) => {
  const { language, isRtl, t } = useLanguage();
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;
  const principles = OFFICIAL_COOPERATION_PRINCIPLES[language] || OFFICIAL_COOPERATION_PRINCIPLES.en;

  const [companyName, setCompanyName] = useState('');
  const [contactName, setContactName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('');
  const [city, setCity] = useState('');
  const [website, setWebsite] = useState('');
  const [capabilitiesSummary, setCapabilitiesSummary] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [documents, setDocuments] = useState<
    { id: string; name: string; size: number; downloadUrl?: string }[]
  >([]);
  const [uploadingDocs, setUploadingDocs] = useState(false);
  const [hpField, setHpField] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [emailNoticeMsg, setEmailNoticeMsg] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const toggleCategory = (cat: string) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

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
    setUploadingDocs(true);
    setErrorMsg('');

    try {
      const uploadedDocs: { id: string; name: string; size: number; downloadUrl?: string }[] = [];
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
        uploadedDocs.push({
          id: data.id,
          name: data.fileName,
          size: data.fileSize,
          downloadUrl: data.downloadUrl,
        });
      }
      setDocuments((prev) => [...prev, ...uploadedDocs]);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Document upload failed');
    } finally {
      setUploadingDocs(false);
    }
  };

  const capabilitiesMinError: Record<string, string> = {
    ar: 'يرجى توضيح ملخص القدرات والتجهيزات (15 حرفاً على الأقل).',
    en: 'Please summarize operational capabilities (minimum 15 characters).',
    fr: 'Veuillez résumer vos capacités opérationnelles (15 caractères minimum).',
    de: 'Bitte beschreiben Sie Ihre Leistungsfähigkeit (mindestens 15 Zeichen).',
    zh: '请简要说明您的供应与履约能力（至少15个字符）。',
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!companyName.trim()) {
      setErrorMsg(t('errors.required'));
      return;
    }
    if (!contactName.trim() || !email.trim() || !phone.trim()) {
      setErrorMsg(t('errors.required'));
      return;
    }
    if (capabilitiesSummary.trim().length < 15) {
      setErrorMsg(capabilitiesMinError[language] || capabilitiesMinError.en);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/suppliers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName,
          contactName,
          email,
          phone,
          country,
          city,
          website,
          businessCategories: selectedCategories,
          capabilitiesSummary,
          documents,
          language,
          _hp_field: hpField,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit supplier registration');
      }

      setSubmittedRef(data.referenceNumber);
      if (data.emailNotice?.message) {
        setEmailNoticeMsg(`${data.emailNotice.message}${data.emailNotice.routedTo ? ` (${data.emailNotice.routedTo})` : ''}`);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  const copyReference = async () => {
    if (submittedRef) {
      const ok = await copyTextWithFallback(submittedRef);
      if (ok) {
        setCopied(true);
        setTimeout(() => setCopied(false), 3000);
      }
    }
  };

  return (
    <div className="min-h-screen fl-dot-grid text-[#08183A] dark:text-slate-100 pb-24">
      <section className="relative bg-[#08183A] text-white py-14 sm:py-20 overflow-hidden">
        <FlowRingsBackdrop className="absolute -end-24 -top-24 w-[420px] h-[420px]" opacity={0.22} />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.16em] text-sky-300 font-bold">
              <span className="w-6 h-[2px] fl-spectrum-bar inline-block" aria-hidden="true" />
              <span>{t('suppliers.badge')}</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
              {t('suppliers.heading')}
            </h1>
            <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
              {t('suppliers.subheading')}
            </p>
          </div>
          <div className="lg:col-span-5">
            <div className="rounded-xl overflow-hidden border border-white/15 shadow-xl">
              <img
                src={BrandImages.partnership}
                alt="FLOW LINES Supplier Cooperation"
                className="w-full h-48 object-cover object-center"
              />
            </div>
          </div>
        </div>
        <SpectrumHairline className="absolute bottom-0 inset-x-0" />
      </section>

      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {principles.map((p) => (
            <div key={p.num} className="bg-white dark:bg-[#17283D] rounded-xl border border-slate-200 dark:border-white/10 p-4 space-y-1">
              <span className="font-mono text-xs font-bold text-[#1351B4] dark:text-[#00A4E4]">{p.num}</span>
              <div className="text-xs font-extrabold text-[#08183A] dark:text-white">{p.title}</div>
            </div>
          ))}
        </div>

        <div className="p-4 sm:p-5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-700/40 text-amber-950 dark:text-amber-200 text-xs sm:text-sm flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-[#F57C00] shrink-0 mt-0.5" />
          <p className="leading-relaxed">{t('suppliers.reviewNotice')}</p>
        </div>

        {submittedRef ? (
          <div className="p-8 sm:p-12 rounded-xl bg-white dark:bg-[#17283D] border border-slate-200 dark:border-white/10 text-center shadow-sm space-y-6">
            <CheckCircle2 className="w-12 h-12 text-[#1EB25A] mx-auto" />
            <h2 className="text-2xl font-extrabold text-[#08183A] dark:text-white">
              {t('suppliers.sentHeading')}
            </h2>

            <div className="p-4 rounded-xl bg-[#F7F9FC] dark:bg-[#101C2C] border border-slate-200 dark:border-white/10 max-w-md mx-auto">
              <div className="flex items-center justify-center gap-3">
                <span className="font-mono text-xl font-extrabold text-[#1351B4] dark:text-[#00A4E4]">
                  {submittedRef}
                </span>
                <button
                  type="button"
                  onClick={copyReference}
                  className="p-1.5 text-slate-500 dark:text-slate-300 hover:text-[#08183A] dark:hover:text-white rounded hover:bg-slate-200 dark:hover:bg-white/10 cursor-pointer"
                  title={t('quote.copyRef')}
                >
                  <Copy className="w-4 h-4" />
                </button>
              </div>
              {copied && (
                <span className="text-xs text-[#1EB25A] font-semibold block mt-1">
                  {t('quote.copied')}
                </span>
              )}
            </div>

            {emailNoticeMsg && (
              <p className="text-xs text-slate-600 dark:text-slate-300 max-w-md mx-auto">{emailNoticeMsg}</p>
            )}

            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('home')}
                className="px-6 py-2.5 min-h-[44px] rounded-md text-xs font-bold bg-[#1351B4] text-white hover:bg-[#0E3F91] cursor-pointer"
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
            <div className="sr-only" aria-hidden="true">
              <label htmlFor="fl-sup-hp">Verification Field</label>
              <input
                id="fl-sup-hp"
                name="_hp_field"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={hpField}
                onChange={(e) => setHpField(e.target.value)}
              />
            </div>
            {errorMsg && (
              <div className="p-4 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-700/40 text-red-700 dark:text-red-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div>
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[#1351B4] dark:text-[#00A4E4] mb-4 flex items-center gap-2">
                <Building2 className="w-4 h-4" />
                <span>{t('suppliers.companyInfo')}</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">{t('suppliers.companyName')} *</label>
                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white focus:outline-none focus:border-[#1351B4] dark:focus:border-[#00A4E4]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">{t('suppliers.contactName')} *</label>
                  <input
                    type="text"
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white focus:outline-none focus:border-[#1351B4] dark:focus:border-[#00A4E4]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">{t('suppliers.email')} *</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white focus:outline-none focus:border-[#1351B4] dark:focus:border-[#00A4E4]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">{t('suppliers.phone')} *</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+967-..."
                    className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white focus:outline-none focus:border-[#1351B4] dark:focus:border-[#00A4E4]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">{t('suppliers.country')}</label>
                  <input
                    type="text"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white focus:outline-none focus:border-[#1351B4] dark:focus:border-[#00A4E4]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">{t('suppliers.city')}</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white focus:outline-none focus:border-[#1351B4] dark:focus:border-[#00A4E4]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">{t('suppliers.website')}</label>
                  <input
                    type="url"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    placeholder="https://"
                    className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white focus:outline-none focus:border-[#1351B4] dark:focus:border-[#00A4E4]"
                  />
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[#1351B4] dark:text-[#00A4E4] mb-3">
                {t('suppliers.categories')}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 text-xs">
                {APPROVED_SERVICE_CATEGORIES.map((catId) => {
                  const isChecked = selectedCategories.includes(catId);
                  return (
                    <button
                      type="button"
                      key={catId}
                      onClick={() => toggleCategory(catId)}
                      className={`p-2.5 rounded-md text-start border transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                        isChecked
                          ? 'border-[#1351B4] bg-[#1351B4] text-white font-bold'
                          : 'border-slate-200 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-slate-700 dark:text-slate-200 hover:border-slate-400 dark:hover:border-white/35'
                      }`}
                    >
                      <span className="truncate">{getServiceTitle(catId, language)}</span>
                      {isChecked && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[#1351B4] dark:text-[#00A4E4] mb-2">
                {t('suppliers.capabilities')} *
              </h3>
              <textarea
                required
                rows={4}
                value={capabilitiesSummary}
                onChange={(e) => setCapabilitiesSummary(e.target.value)}
                placeholder={t('suppliers.capabilitiesPlaceholder')}
                className="w-full p-3.5 rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-xs text-[#08183A] dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#1351B4] dark:focus:border-[#00A4E4]"
              />
            </div>

            <div>
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[#1351B4] dark:text-[#00A4E4] mb-2 flex items-center gap-2">
                <FileText className="w-4 h-4" />
                <span>{t('suppliers.documents')}</span>
              </h3>
              <div className="p-4 border-2 border-dashed border-slate-300 dark:border-white/20 rounded-xl text-center bg-[#F7F9FC] dark:bg-[#101C2C]">
                <Upload className="w-7 h-7 text-slate-400 mx-auto mb-1.5" />
                <label className="cursor-pointer">
                  <span className="text-xs font-bold text-[#1351B4] dark:text-[#00A4E4] hover:underline">
                    {uploadingDocs ? t('cta.submitting') : t('quote.uploadFile')}
                  </span>
                  <input type="file" multiple disabled={uploadingDocs} onChange={handleFileUpload} className="hidden" />
                </label>
              </div>
              {documents.length > 0 && (
                <div className="mt-2.5 space-y-1.5 text-xs">
                  {documents.map((doc, idx) => (
                    <div key={doc.id || idx} className="flex items-center justify-between p-2 rounded bg-[#F7F9FC] dark:bg-[#101C2C] border border-slate-200 dark:border-white/10">
                      <span className="truncate">{doc.name}</span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-slate-500 dark:text-slate-400 font-mono text-[11px]">{Math.max(1, Math.round(doc.size / 1024))} KB</span>
                        <button
                          type="button"
                          onClick={() => setDocuments((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-red-500 font-bold cursor-pointer"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-white/10 flex justify-end">
              <button
                type="submit"
                disabled={submitting || uploadingDocs}
                className="px-6 py-3 min-h-[44px] rounded-md text-xs sm:text-sm font-bold bg-[#1351B4] hover:bg-[#0E3F91] text-white flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <span>{submitting ? t('cta.submitting') : t('suppliers.submit')}</span>
                <ArrowIcon className="w-4 h-4" />
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
};
