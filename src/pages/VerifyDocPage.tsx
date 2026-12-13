import React, { useEffect, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { formatCurrency } from '../utils/procurementLogic';
import { ShieldCheck, ShieldAlert, Search, FileCheck2, Building2, Calendar, Banknote, ArrowRight, ArrowLeft } from 'lucide-react';

interface VerifyDocPageProps {
  initialDoc?: string;
  onNavigate: (page: string) => void;
}

interface VerifiedDocResult {
  verified: boolean;
  docNumber?: string;
  docType?: string;
  titleAr?: string;
  titleEn?: string;
  subject?: string;
  partyDisplay?: string;
  issueDate?: string;
  validUntil?: string;
  dueDate?: string;
  status?: string;
  amount?: number;
  currency?: string;
  issuer?: string;
  hqLocation?: string;
  error?: string;
}

export const VerifyDocPage: React.FC<VerifyDocPageProps> = ({ initialDoc, onNavigate }) => {
  const { language } = useLanguage();
  const isAr = language === 'ar';
  const [docInput, setDocInput] = useState(initialDoc || '');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<VerifiedDocResult | null>(null);
  const [searchedCode, setSearchedCode] = useState('');

  const runLookup = async (rawCode: string) => {
    const clean = rawCode.trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setSearchedCode(clean);
    try {
      const resp = await fetch(`/api/verify/${encodeURIComponent(clean)}`);
      const data: VerifiedDocResult = await resp.json();
      setResult(data);
    } catch {
      setResult({
        verified: false,
        error: isAr ? 'تعذر الاتصال بسجل التحقق حالياً' : 'Unable to reach verification registry',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialDoc && initialDoc.trim()) {
      setDocInput(initialDoc.trim());
      runLookup(initialDoc.trim());
    }
  }, [initialDoc]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runLookup(docInput);
  };

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="min-h-screen bg-[#F6F8FA] dark:bg-[#0B1421] py-14 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="bg-white dark:bg-[#142236] border border-[#E3E8ED] dark:border-[#243A56] rounded-xl p-6 sm:p-8 shadow-xs">
          <div className="flex items-start justify-between gap-4 mb-6">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-lg bg-[#2877B8]/10 text-[#2877B8] dark:text-[#63B3ED] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-extrabold text-[#101C2C] dark:text-white">
                  {isAr ? 'بوابة التحقق من صحة المستندات الرسمية' : 'Official Document Verification Portal'}
                </h1>
                <p className="text-xs sm:text-sm text-[#4A5568] dark:text-[#94A3B8] mt-1">
                  {isAr
                    ? 'تحقق فوراً من أصالة عروض الأسعار، الفواتير، أوامر الشراء، سندات القبض، والخطابات المختومة الصادرة عن فلو لاينز.'
                    : 'Verify authenticity of FLOW LINES Quotations, Invoices, Purchase Orders, Receipts, and Official Letters.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="text-xs font-semibold text-[#2877B8] hover:underline flex items-center gap-1 shrink-0 cursor-pointer"
            >
              {isAr ? <ArrowRight className="w-3.5 h-3.5" /> : <ArrowLeft className="w-3.5 h-3.5" />}
              <span>{isAr ? 'الرئيسية' : 'Home'}</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-gray-400 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                dir="ltr"
                value={docInput}
                onChange={(e) => setDocInput(e.target.value)}
                placeholder="FL-QT-202611-7014 / FL-INV-... / FL-LTR-..."
                className="w-full ps-10 pe-4 py-3 text-sm font-mono bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] rounded-lg text-[#101C2C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2877B8]"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !docInput.trim()}
              className="px-6 py-3 rounded-lg bg-[#2877B8] hover:bg-[#1F649E] disabled:opacity-50 text-white text-sm font-bold transition-colors cursor-pointer shrink-0"
            >
              {loading ? (isAr ? 'جاري الفحص...' : 'Verifying...') : isAr ? 'تحقق الآن' : 'Verify Document'}
            </button>
          </form>

          <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] mt-3 font-mono">
            {isAr
              ? 'مثال مرجعي للتجربة: FL-QT-202611-7014 · FL-LTR-202611-8801'
              : 'Sample reference codes: FL-QT-202611-7014 · FL-LTR-202611-8801'}
          </p>
        </div>

        {/* Verification Output */}
        {result && (
          <div
            className={`rounded-xl border p-6 sm:p-8 shadow-xs ${
              result.verified
                ? 'bg-white dark:bg-[#142236] border-[#1EB25A]/40'
                : 'bg-white dark:bg-[#142236] border-red-400/50'
            }`}
          >
            {result.verified ? (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E3E8ED] dark:border-[#243A56]">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-lg bg-[#1EB25A]/15 text-[#1EB25A] flex items-center justify-center shrink-0">
                      <FileCheck2 className="w-6 h-6" />
                    </div>
                    <div>
                      <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#1EB25A]">
                        {isAr ? 'وثيقة أصلية ومعتمدة ✓' : 'AUTHENTIC RECORD VERIFIED ✓'}
                      </span>
                      <h2 className="text-lg font-extrabold text-[#101C2C] dark:text-white mt-0.5">
                        {isAr ? result.titleAr : result.titleEn}
                      </h2>
                    </div>
                  </div>
                  <div className="text-start sm:text-end">
                    <p className="text-[11px] text-[#64748B]">{isAr ? 'الرقم المرجعي:' : 'Reference:'}</p>
                    <p className="font-mono font-bold text-base text-[#2877B8] dark:text-[#63B3ED]" dir="ltr">
                      {result.docNumber}
                    </p>
                  </div>
                </div>

                {result.subject && (
                  <div className="p-3.5 rounded-lg bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56]">
                    <p className="text-[11px] text-[#64748B] font-semibold">
                      {isAr ? 'موضوع الوثيقة:' : 'Subject:'}
                    </p>
                    <p className="text-sm font-bold text-[#101C2C] dark:text-white mt-0.5">{result.subject}</p>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                  <div className="p-3.5 rounded-lg bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56]">
                    <div className="flex items-center gap-1.5 text-[#64748B] mb-1">
                      <Building2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'الطرف المستفيد / الموجه إليه' : 'Issued To'}</span>
                    </div>
                    <p className="font-bold text-sm text-[#101C2C] dark:text-white">{result.partyDisplay}</p>
                  </div>

                  <div className="p-3.5 rounded-lg bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56]">
                    <div className="flex items-center gap-1.5 text-[#64748B] mb-1">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{isAr ? 'تاريخ الإصدار والحالة' : 'Issue Date & Status'}</span>
                    </div>
                    <p className="font-mono font-bold text-sm text-[#101C2C] dark:text-white">
                      {result.issueDate}
                    </p>
                    <p className="text-[11px] text-[#2877B8] dark:text-[#63B3ED] font-semibold mt-0.5">
                      {result.status}
                    </p>
                  </div>

                  {typeof result.amount === 'number' && result.currency && (
                    <div className="p-3.5 rounded-lg bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56]">
                      <div className="flex items-center gap-1.5 text-[#64748B] mb-1">
                        <Banknote className="w-3.5 h-3.5" />
                        <span>{isAr ? 'القيمة المعتمدة' : 'Certified Value'}</span>
                      </div>
                      <p className="font-mono tabular-nums font-extrabold text-sm text-[#1EB25A]">
                        {formatCurrency(result.amount, result.currency)}
                      </p>
                    </div>
                  )}
                </div>

                <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] pt-3 border-t border-[#E3E8ED] dark:border-[#243A56] flex flex-wrap items-center justify-between gap-2">
                  <span>
                    {isAr ? 'الجهة المصدرة:' : 'Issued by:'} <strong>{result.issuer}</strong> ({result.hqLocation})
                  </span>
                  <span className="font-mono">Verified via flowlines.pro</span>
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-lg bg-red-500/10 text-red-500 flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-red-600 dark:text-red-400">
                    {isAr ? 'لم يتم العثور على هذا المستند في السجل الرسمي' : 'Document Not Found in Official Registry'}
                  </h2>
                  <p className="text-xs text-[#4A5568] dark:text-[#94A3B8] mt-1">
                    {isAr
                      ? `الرمز "${searchedCode}" غير مطابق لأي وثيقة صادرة ومسجلة لدى شركة فلو لاينز. يرجى التأكد من كتابة الرقم كاملاً (مثال: FL-QT-...) أو التواصل مع الإدارة.`
                      : `Code "${searchedCode}" does not match any verified document issued by FLOW LINES. Please check the exact code and retry.`}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
