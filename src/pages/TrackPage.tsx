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
} from 'lucide-react';

interface TrackPageProps {
  initialReference?: string;
  onNavigate: (page: string, extra?: any) => void;
}

interface PublicQuoteSummary {
  quoteNumber: string;
  status: string;
  validUntil: string;
  currency: string;
  grandTotal: number;
}

export const TrackPage: React.FC<TrackPageProps> = ({ initialReference, onNavigate }) => {
  const { language, t } = useLanguage();
  const isAr = language === 'ar';
  const [referenceQuery, setReferenceQuery] = useState(initialReference || '');
  const [loading, setLoading] = useState(false);
  const [request, setRequest] = useState<ProcurementRequest | null>(null);
  const [activity, setActivity] = useState<RequestActivity[]>([]);
  const [quoteSummary, setQuoteSummary] = useState<PublicQuoteSummary | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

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
      } else {
        setRequest(null);
        setActivity([]);
        setQuoteSummary(null);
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

            {quoteSummary && (
              <div className="p-4 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-700/40 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2.5">
                  <FileCheck2 className="w-5 h-5 text-[#1EB25A] shrink-0" />
                  <div>
                    <span className="font-bold text-[#08183A] dark:text-white block">
                      {isAr ? 'عرض السعر المرتبط:' : 'Commercial Quotation Issued:'}{' '}
                      <span className="font-mono text-[#1351B4] dark:text-[#00A4E4]">{quoteSummary.quoteNumber}</span>
                    </span>
                    <span className="text-slate-600 dark:text-slate-300 font-mono text-[11px]">
                      {isAr ? 'الصلاحية حتى' : 'Valid until'} {quoteSummary.validUntil} · {quoteSummary.status}
                    </span>
                  </div>
                </div>
                <span className="font-mono font-extrabold text-sm text-[#08183A] dark:text-white">
                  {formatCurrency(quoteSummary.grandTotal, quoteSummary.currency)}
                </span>
              </div>
            )}

            <div className="p-4 rounded-lg bg-[#F7F9FC] dark:bg-[#101C2C] border border-slate-200 dark:border-white/10 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              {request.requirements}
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
