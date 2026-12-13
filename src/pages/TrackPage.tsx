import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { getServiceTitle, OFFICIAL_CONTACT } from '../utils/i18nData';
import { FlowRingsBackdrop, SpectrumHairline } from '../components/FlowLinesMotif';
import { ProcurementRequest, RequestActivity } from '../types';
import { buildShareUrl, copyTextWithFallback } from '../utils/shareUtils';
import { formatCurrency } from '../utils/procurementLogic';
import {
  Search,
  CheckCircle2,
  Clock,
  AlertCircle,
  FileText,
  Share2,
  Check,
  MessageCircle,
  FileCheck2,
  ThumbsUp,
  Edit3,
  Upload,
  Ship,
  Plane,
  Truck,
} from 'lucide-react';

interface TrackPageProps {
  initialReference?: string;
  onNavigate: (page: string, extra?: any) => void;
}

interface PublicQuoteSummary {
  id: string;
  quoteNumber: string;
  status: string;
  validUntil: string;
  currency: string;
  subtotal?: number;
  discountAmount?: number;
  taxAmount?: number;
  shippingCost?: number;
  grandTotal: number;
  paymentTerms?: string;
  termsAndConditions?: string;
  items?: {
    id?: string;
    description: string;
    quantity: number;
    unit: string;
    unitPrice: number;
    discountPercent?: number;
    lineTotal: number;
  }[];
}

interface PublicShipmentItem {
  id: string;
  shipmentNumber: string;
  carrierName: string;
  mode: 'sea' | 'air' | 'land';
  trackingCode: string;
  origin: string;
  destination: string;
  stage: string;
  etaDate?: string;
  updatedAt?: string;
}

export const TrackPage: React.FC<TrackPageProps> = ({ initialReference, onNavigate }) => {
  const { language, t } = useLanguage();
  const isAr = language === 'ar';
  const [referenceQuery, setReferenceQuery] = useState(initialReference || '');
  const [loading, setLoading] = useState(false);
  const [request, setRequest] = useState<ProcurementRequest | null>(null);
  const [activity, setActivity] = useState<RequestActivity[]>([]);
  const [quoteSummary, setQuoteSummary] = useState<PublicQuoteSummary | null>(null);
  const [publicShipments, setPublicShipments] = useState<PublicShipmentItem[]>([]);
  const [notFound, setNotFound] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Interactive Client Quote Response state
  const [responseNote, setResponseNote] = useState('');
  const [submittingResponse, setSubmittingResponse] = useState(false);
  const [actionBanner, setActionBanner] = useState<{ ok: boolean; text: string } | null>(null);

  // Interactive Client Receipt / Spec Upload state
  const [docLabel, setDocLabel] = useState('إيصال تحويل بنكي');
  const [uploadingDoc, setUploadingDoc] = useState(false);

  useEffect(() => {
    if (initialReference) {
      setReferenceQuery(initialReference);
      handleLookup(initialReference);
    }
  }, [initialReference]);

  const handleLookup = async (ref: string) => {
    const cleanRef = ref.trim();
    if (!cleanRef) return;

    setLoading(true);
    setNotFound(false);
    try {
      const res = await fetch(`/api/requests/${encodeURIComponent(cleanRef)}`);
      if (res.ok) {
        const data = await res.json();
        setRequest(data.request);
        setActivity(data.activity || []);
        setQuoteSummary(data.publicQuoteSummary || null);
        setPublicShipments(Array.isArray(data.publicShipments) ? data.publicShipments : []);
      } else {
        setRequest(null);
        setActivity([]);
        setQuoteSummary(null);
        setPublicShipments([]);
        setNotFound(true);
      }
    } catch {
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  };

  const handleCopyTrackingLink = async () => {
    if (!request) return;
    const url = buildShareUrl(
      { page: 'track', ref: request.referenceNumber },
      typeof window !== 'undefined' ? window.location.href : 'https://flowlines.pro/'
    );
    const ok = await copyTextWithFallback(url);
    if (ok) {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const handleClientQuoteAction = async (action: 'Approved' | 'Revision Requested') => {
    if (!request) return;
    setSubmittingResponse(true);
    setActionBanner(null);
    try {
      const res = await fetch(`/api/requests/${encodeURIComponent(request.referenceNumber)}/client-response`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          note: responseNote.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Submission failed');
      setResponseNote('');
      setActionBanner({
        ok: true,
        text:
          action === 'Approved'
            ? isAr
              ? 'تم تسجيل اعتمادكم وتعميد عرض السعر وإبلاغ إدارة المبيعات والعمليات بنجاح.'
              : 'Quotation approval recorded and Operations notified.'
            : isAr
            ? 'تم إرسال طلب التعديل والمراجعة إلى فريق التسعير بنجاح.'
            : 'Revision request submitted to FLOW LINES pricing team.',
      });
      await handleLookup(request.referenceNumber);
    } catch (err: any) {
      setActionBanner({
        ok: false,
        text: err?.message || (isAr ? 'تعذر إرسال ردكم حالياً.' : 'Failed to submit response.'),
      });
    } finally {
      setSubmittingResponse(false);
    }
  };

  const fileToBase64 = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });

  const handleClientFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!request || !e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    e.target.value = '';
    setUploadingDoc(true);
    setActionBanner(null);

    try {
      const contentBase64 = await fileToBase64(file);
      const upRes = await fetch('/api/uploads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: file.name,
          fileType: file.type || 'application/octet-stream',
          contentBase64,
        }),
      });
      const upData = await upRes.json();
      if (!upRes.ok) throw new Error(upData.error || 'Upload failed');

      const linkRes = await fetch(
        `/api/requests/${encodeURIComponent(request.referenceNumber)}/client-attachment`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            uploadId: upData.id,
            label: docLabel,
          }),
        }
      );
      const linkData = await linkRes.json();
      if (!linkRes.ok) throw new Error(linkData.error || 'Attachment linking failed');

      setActionBanner({
        ok: true,
        text: isAr
          ? `تم رفع وإرفاق المستند (${file.name}) بصندوق الطلبات بنجاح.`
          : `Document (${file.name}) attached to your requisition.`,
      });
      await handleLookup(request.referenceNumber);
    } catch (err: any) {
      setActionBanner({
        ok: false,
        text: err?.message || (isAr ? 'تعذر رفع الملف.' : 'Upload failed.'),
      });
    } finally {
      setUploadingDoc(false);
    }
  };

  const displayEntity =
    request?.organization && request.fullName && request.organization !== request.fullName
      ? `${request.fullName} — ${request.organization}`
      : request?.organization || request?.fullName || '';

  return (
    <div className="min-h-screen fl-dot-grid text-[#08183A] dark:text-slate-100 pb-24">
      <section className="relative bg-[#08183A] text-white py-14 sm:py-20 overflow-hidden">
        <FlowRingsBackdrop className="absolute -end-24 -top-24 w-[420px] h-[420px]" opacity={0.22} />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.16em] text-sky-300 font-bold">
            <span className="w-6 h-[2px] fl-spectrum-bar inline-block" aria-hidden="true" />
            <span>{t('nav.track')}</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white max-w-3xl">
            {t('track.heading')}
          </h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
            {t('track.subheading')}
          </p>
        </div>
        <SpectrumHairline className="absolute bottom-0 inset-x-0" />
      </section>

      <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div className="p-6 rounded-xl bg-white dark:bg-[#17283D] border border-slate-200 dark:border-white/10 shadow-xs space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleLookup(referenceQuery);
            }}
            className="flex flex-col sm:flex-row gap-3"
          >
            <div className="relative flex-1">
              <Search className="w-5 h-5 text-slate-400 absolute top-3 start-3" />
              <input
                type="text"
                value={referenceQuery}
                onChange={(e) => setReferenceQuery(e.target.value)}
                placeholder={t('track.inputPlaceholder')}
                className="w-full ps-10 pe-4 py-2.5 rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-sm text-[#08183A] dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#1351B4] dark:focus:border-[#00A4E4] font-mono"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 min-h-[44px] rounded-md text-xs sm:text-sm font-bold bg-[#1351B4] hover:bg-[#0E3F91] text-white flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-50"
            >
              <Search className="w-4 h-4" />
              <span>{loading ? '...' : t('track.searchBtn')}</span>
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono">{t('track.sampleLabel')}</span>
            <button
              type="button"
              onClick={() => {
                setReferenceQuery('FL-REQ-202611-1042');
                handleLookup('FL-REQ-202611-1042');
              }}
              className="font-mono text-[#1351B4] dark:text-[#00A4E4] hover:underline cursor-pointer"
            >
              FL-REQ-202611-1042
            </button>
            <span>·</span>
            <button
              type="button"
              onClick={() => {
                setReferenceQuery('FL-REQ-202611-2089');
                handleLookup('FL-REQ-202611-2089');
              }}
              className="font-mono text-[#1351B4] dark:text-[#00A4E4] hover:underline cursor-pointer"
            >
              FL-REQ-202611-2089
            </button>
          </div>
        </div>

        {notFound && (
          <div className="p-6 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-700/40 text-center space-y-3">
            <AlertCircle className="w-8 h-8 text-[#F57C00] mx-auto" />
            <p className="text-sm text-amber-950 dark:text-amber-200 font-medium">{t('track.notFound')}</p>
            <button
              type="button"
              onClick={() => onNavigate('quote')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-bold bg-[#1351B4] text-white cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{t('cta.requestQuote')}</span>
            </button>
          </div>
        )}

        {request && (
          <div className="p-6 sm:p-8 rounded-xl bg-white dark:bg-[#17283D] border border-slate-200 dark:border-white/10 shadow-sm space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-white/10">
              <div className="shrink-0">
                <span className="text-xs text-slate-500 dark:text-slate-400 block mb-1">{t('quote.referenceCode')}</span>
                <span className="font-mono text-xl font-extrabold text-[#08183A] dark:text-white whitespace-nowrap">
                  {request.referenceNumber}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-block px-3 py-1 rounded-md text-xs font-mono font-bold bg-[#1351B4] text-white">
                  {request.status.toUpperCase()}
                </span>
                <button
                  type="button"
                  onClick={handleCopyTrackingLink}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold bg-slate-100 dark:bg-[#101C2C] border border-slate-200 dark:border-white/15 hover:border-[#1351B4] cursor-pointer"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5 text-[#1EB25A]" /> : <Share2 className="w-3.5 h-3.5 text-[#1351B4] dark:text-[#00A4E4]" />}
                  <span>{copiedLink ? (isAr ? 'تم نسخ رابط التتبع' : 'Link Copied') : (isAr ? 'نسخ رابط التتبع' : 'Share Track Link')}</span>
                </button>
                <a
                  href={`https://wa.me/${OFFICIAL_CONTACT.whatsappDigits}?text=${encodeURIComponent(
                    `FLOW LINES Follow-up: ${request.referenceNumber}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold bg-[#1EB25A] hover:bg-[#17964B] text-white transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>{isAr ? 'متابعة واتساب' : 'WhatsApp'}</span>
                </a>
              </div>
            </div>

            {actionBanner && (
              <div
                className={`p-3.5 rounded-lg border text-xs font-semibold ${
                  actionBanner.ok
                    ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-700/40 text-emerald-800 dark:text-emerald-200'
                    : 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-700/40 text-red-700 dark:text-red-300'
                }`}
              >
                {actionBanner.text}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3.5 rounded-lg bg-[#F7F9FC] dark:bg-[#101C2C] border border-slate-200 dark:border-white/10">
                <span className="text-slate-500 dark:text-slate-400 block mb-1">{t('quote.fullName')}</span>
                <span className="font-bold text-[#08183A] dark:text-white">{displayEntity}</span>
              </div>

              <div className="p-3.5 rounded-lg bg-[#F7F9FC] dark:bg-[#101C2C] border border-slate-200 dark:border-white/10">
                <span className="text-slate-500 dark:text-slate-400 block mb-1">{t('quote.serviceCategory')}</span>
                <span className="font-bold text-[#08183A] dark:text-white">
                  {getServiceTitle(request.serviceId, language)}
                </span>
              </div>
            </div>

            {/* Live Logistics & Customs Shipment Tracker */}
            {publicShipments.length > 0 && (
              <div className="space-y-3">
                {publicShipments.map((shp) => (
                  <div
                    key={shp.id}
                    className="p-4 sm:p-5 rounded-xl bg-sky-50/70 dark:bg-[#101C2C] border border-sky-200 dark:border-[#2877B8]/40 space-y-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-[#1351B4]/10 text-[#1351B4] dark:text-[#00A4E4] flex items-center justify-center shrink-0">
                          {shp.mode === 'air' ? (
                            <Plane className="w-4 h-4" />
                          ) : shp.mode === 'land' ? (
                            <Truck className="w-4 h-4" />
                          ) : (
                            <Ship className="w-4 h-4" />
                          )}
                        </div>
                        <div>
                          <span className="font-bold text-[#08183A] dark:text-white block">
                            {isAr ? 'حالة الشحنة واللوجستيات:' : 'Live Shipment Dispatch:'}{' '}
                            <span className="font-mono text-[#1351B4] dark:text-[#00A4E4]">
                              {shp.shipmentNumber}
                            </span>
                          </span>
                          <span className="text-[11px] font-mono text-slate-600 dark:text-slate-300">
                            {shp.carrierName} · BL/AWB: {shp.trackingCode}
                          </span>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded bg-[#1351B4] text-white font-bold text-[11px]">
                        {shp.stage}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-700 dark:text-slate-300">
                      <div>
                        <span className="font-semibold">{isAr ? 'مسار الشحن:' : 'Route:'}</span>{' '}
                        {shp.origin || '—'} → {shp.destination || '—'}
                      </div>
                      {shp.etaDate && (
                        <div>
                          <span className="font-semibold">{isAr ? 'تاريخ الوصول المتوقع:' : 'Expected Arrival (ETA):'}</span>{' '}
                          <span className="font-mono font-bold">{shp.etaDate}</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Interactive Quotation Card + Approval / Revision */}
            {quoteSummary && (
              <div className="p-4 sm:p-5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-700/40 space-y-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <FileCheck2 className="w-5 h-5 text-[#1EB25A] shrink-0" />
                    <div>
                      <span className="font-bold text-[#08183A] dark:text-white block">
                        {isAr ? 'عرض السعر المرتبط:' : 'Commercial Quotation Issued:'}{' '}
                        <span className="font-mono text-[#1351B4] dark:text-[#00A4E4]">{quoteSummary.quoteNumber}</span>
                      </span>
                      <span className="text-slate-600 dark:text-slate-300 font-mono text-[11px]">
                        {isAr ? 'صالح حتى' : 'Valid until'} {quoteSummary.validUntil} · {quoteSummary.status}
                      </span>
                    </div>
                  </div>
                  <span className="font-mono font-extrabold text-base text-[#08183A] dark:text-white">
                    {formatCurrency(quoteSummary.grandTotal, quoteSummary.currency)}
                  </span>
                </div>

                {Array.isArray(quoteSummary.items) && quoteSummary.items.length > 0 && (
                  <div className="overflow-x-auto bg-white dark:bg-[#101C2C] rounded-lg border border-slate-200 dark:border-white/10">
                    <table className={`w-full ${isAr ? 'text-right' : 'text-left'} text-[11px]`}>
                      <thead className="bg-slate-100 dark:bg-[#17283D] text-slate-600 dark:text-slate-300">
                        <tr>
                          <th className="py-2 px-3">{isAr ? 'البند' : 'Item'}</th>
                          <th className="py-2 px-3 text-center">{isAr ? 'الكمية' : 'Qty'}</th>
                          <th className="py-2 px-3 text-end">{isAr ? 'سعر الوحدة' : 'Unit Price'}</th>
                          <th className="py-2 px-3 text-end">{isAr ? 'الإجمالي' : 'Total'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-white/10">
                        {quoteSummary.items.map((it, idx) => (
                          <tr key={it.id || idx}>
                            <td className="py-2 px-3 font-medium">{it.description}</td>
                            <td className="py-2 px-3 text-center font-mono">
                              {it.quantity} {it.unit}
                            </td>
                            <td className="py-2 px-3 text-end font-mono">
                              {formatCurrency(it.unitPrice, quoteSummary.currency)}
                            </td>
                            <td className="py-2 px-3 text-end font-mono font-bold">
                              {formatCurrency(it.lineTotal, quoteSummary.currency)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {quoteSummary.status === 'Approved' ? (
                  <div className="p-3 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 text-emerald-900 dark:text-emerald-200 font-bold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>
                      {isAr
                        ? 'تم اعتماد وتعميد عرض السعر هذا من قِبلكم وجارٍ استكمال إجراءات التوريد.'
                        : 'You have approved this quotation. Procurement execution is underway.'}
                    </span>
                  </div>
                ) : (
                  <div className="space-y-2.5 pt-1 border-t border-emerald-200/80 dark:border-emerald-700/30">
                    <label className="block font-bold text-[#08183A] dark:text-white">
                      {isAr ? 'قراركم بشأن عرض السعر:' : 'Respond to Commercial Quotation:'}
                    </label>
                    <input
                      type="text"
                      value={responseNote}
                      onChange={(e) => setResponseNote(e.target.value)}
                      placeholder={
                        isAr
                          ? 'أضف ملاحظة اختيارية (مثلاً: رقم أمر التعميد أو التعديل المطلوب)...'
                          : 'Optional note (e.g., PO reference or requested change)...'
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#101C2C] text-xs"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={submittingResponse}
                        onClick={() => handleClientQuoteAction('Approved')}
                        className="px-4 py-2 rounded-lg bg-[#1EB25A] hover:bg-[#17964B] text-white font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <ThumbsUp className="w-3.5 h-3.5" />
                        <span>{isAr ? 'اعتماد وتعميد العرض' : 'Approve Quotation'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={submittingResponse}
                        onClick={() => handleClientQuoteAction('Revision Requested')}
                        className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>{isAr ? 'طلب تعديل / مراجعة' : 'Request Revision'}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="p-4 rounded-lg bg-[#F7F9FC] dark:bg-[#101C2C] border border-slate-200 dark:border-white/10 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              {request.requirements}
            </div>

            {/* Interactive Document Upload Card (Bank Transfer Receipt / Signed LPO / Updated Specs) */}
            <div className="p-4 rounded-xl bg-[#F7F9FC] dark:bg-[#101C2C] border border-slate-200 dark:border-white/10 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="font-bold text-[#08183A] dark:text-white flex items-center gap-1.5">
                    <Upload className="w-4 h-4 text-[#1351B4] dark:text-[#00A4E4]" />
                    <span>
                      {isAr
                        ? 'إرسال مستند إضافي أو إيصال تحويل بنكي للطلب'
                        : 'Upload Bank Receipt or Supporting Document'}
                    </span>
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {isAr
                      ? 'يصل الملف مباشرة إلى ملف الطلب في صندوق العمليات لدى فلو لاينز (PDF أو صورة).'
                      : 'Attach payment proof or updated specifications directly to your active requisition.'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={docLabel}
                  onChange={(e) => setDocLabel(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#17283D] text-xs font-semibold"
                >
                  <option value="إيصال تحويل بنكي">{isAr ? 'إيصال تحويل بنكي' : 'Bank Transfer Receipt'}</option>
                  <option value="أمر تعميد موقّع (LPO)">{isAr ? 'أمر تعميد موقّع (LPO)' : 'Signed Purchase Order (LPO)'}</option>
                  <option value="مواصفات فنية محدثة">{isAr ? 'مواصفات فنية محدثة' : 'Updated Specifications'}</option>
                </select>

                <label className="px-4 py-2 rounded-lg bg-[#1351B4] hover:bg-[#0E3F91] text-white font-bold flex items-center gap-2 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingDoc ? '...' : isAr ? 'اختيار ملف ورفعه الآن' : 'Choose & Upload File'}</span>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx,.xls,.xlsx"
                    disabled={uploadingDoc}
                    onChange={handleClientFileUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[#1351B4] dark:text-[#00A4E4] flex items-center gap-2">
                <Clock className="w-4 h-4" />
                <span>{t('workflow.badge')}</span>
              </h3>

              {activity.map((act, i) => (
                <div key={act.id || i} className="flex items-start gap-3 text-xs">
                  <div className="w-6 h-6 rounded-full bg-[#1351B4]/10 dark:bg-[#00A4E4]/15 text-[#1351B4] dark:text-[#00A4E4] flex items-center justify-center shrink-0 mt-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </div>
                  <div className="flex-1 bg-[#F7F9FC] dark:bg-[#101C2C] p-3 rounded-lg border border-slate-200 dark:border-white/10">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-bold text-[#08183A] dark:text-white">
                        {act.action} ({act.newStatus})
                      </span>
                      <span className="text-[11px] text-slate-400 font-mono">
                        {new Date(act.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300 text-[11px]">{act.notes}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
