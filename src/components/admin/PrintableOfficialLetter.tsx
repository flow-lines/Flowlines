import React from 'react';
import { createPortal } from 'react-dom';
import { OfficialLetterRecord, CompanySettings } from '../../types';
import { Printer, X, ShieldCheck } from 'lucide-react';
import { DocumentQrBadge } from '../DocumentQrBadge';

interface PrintableOfficialLetterProps {
  letter: OfficialLetterRecord;
  settings?: CompanySettings | null;
  onClose: () => void;
  lang?: 'ar' | 'en';
}

export const PrintableOfficialLetter: React.FC<PrintableOfficialLetterProps> = ({
  letter,
  settings,
  onClose,
  lang = 'ar',
}) => {
  const isAr = lang === 'ar';

  const modalContent = (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="printable-overlay fixed inset-0 z-[70] bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-hidden"
    >
      <div className="relative w-full max-w-4xl max-h-[92vh] bg-white text-[#17212B] rounded-lg shadow-2xl border border-gray-200 overflow-hidden flex flex-col printable-document">
        {/* Top Action Bar */}
        <div className="no-print bg-[#17283D] text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 border-b border-[#243A56] shrink-0">
          <div className="flex items-center gap-3">
            <span className="font-mono text-sm font-semibold tracking-wider text-[#90CDF4]">
              {letter.letterNumber}
            </span>
            <span className="text-xs bg-[#149D96]/40 px-2 py-0.5 rounded text-white font-medium">
              {letter.status}
            </span>
            <span className="hidden sm:inline text-[11px] text-gray-300">
              {isAr
                ? 'من نافذة الطباعة اختر (حفظ كـ PDF / Save as PDF)'
                : 'Choose "Save as PDF" in your browser print dialog'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 bg-[#2877B8] hover:bg-[#1F649E] text-white text-xs font-bold rounded flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Printer className="w-4 h-4" />
              <span>{isAr ? 'طباعة / تحميل كـ PDF' : 'Print / Download PDF'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={isAr ? 'إغلاق معاينة الخطاب' : 'Close Letter Preview'}
              className="p-2 text-gray-300 hover:text-white rounded hover:bg-white/10 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Official A4 Letterhead Paper */}
        <div className="text-[#17212B] bg-white font-sans overflow-y-auto flex-1 flex flex-col justify-between min-h-[820px]">
          <div>
            {/* Top Corporate Spectrum Bar */}
            <div className="h-1.5 w-full fl-spectrum-bar" />

            <div className="px-8 sm:px-12 pt-8 pb-6">
              {/* Letterhead Header (الترويسة) */}
              <div className="flex flex-col sm:flex-row items-start justify-between gap-6 pb-6 border-b-2 border-[#101C2C]">
                <div className="flex items-start gap-4">
                  <img
                    src="/assets/aistudio/20261210_100622______6a343978.png"
                    alt="FLOW LINES"
                    className="h-16 w-auto object-contain shrink-0"
                  />
                  <div>
                    <p className="text-sm text-[#101C2C] font-extrabold">
                      {isAr
                        ? 'شركة فلو لاينز لحلول التوريد والخدمات اللوجستية'
                        : settings?.companyName || 'FLOW LINES Supply Solutions & Logistics Services'}
                    </p>
                    <p className="text-[11px] font-bold tracking-wide text-[#2877B8] uppercase">
                      FLOW LINES · Supply Solutions & Logistics Services
                    </p>
                    <p className="text-[11px] text-gray-500 mt-1">
                      {settings?.address || (isAr ? 'خور مكسر، عدن، الجمهورية اليمنية' : 'Khormaksar, Aden, Republic of Yemen')} ·{' '}
                      <span dir="ltr" className="font-mono">
                        {settings?.phone || '+967-773995695'}
                      </span>
                    </p>
                  </div>
                </div>

                <div className={isAr ? 'sm:text-left' : 'sm:text-right'}>
                  <span className="inline-block px-3 py-1 rounded bg-[#101C2C] text-white text-[11px] font-bold tracking-wider uppercase mb-2">
                    {isAr ? 'خطاب رسمي صادر' : 'OFFICIAL CORRESPONDENCE'}
                  </span>
                  <p className="font-mono text-sm font-bold text-[#2877B8]">{letter.letterNumber}</p>
                  <div className="mt-1.5 text-xs text-gray-600 space-y-0.5">
                    <p>
                      <span className="font-semibold text-gray-800">{isAr ? 'التاريخ:' : 'Date:'}</span>{' '}
                      <span className="font-mono">{letter.issueDate}</span>
                    </p>
                    {letter.linkedRequestRef && (
                      <p>
                        <span className="font-semibold text-gray-800">{isAr ? 'المرجع المرتبط:' : 'Linked Ref:'}</span>{' '}
                        <span className="font-mono">{letter.linkedRequestRef}</span>
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Recipient Block */}
              <div className="my-6 bg-[#F6F8FA] p-4 rounded border border-[#E3E8ED] text-xs flex flex-col sm:flex-row justify-between gap-4">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-gray-500 font-bold mb-1">
                    {isAr ? 'موجه إلى السادة / الجهة المستلمة:' : 'ADDRESSED TO:'}
                  </p>
                  <p className="text-sm font-bold text-[#101C2C]">
                    {letter.recipientOrganization || letter.recipientName}
                  </p>
                  {letter.recipientOrganization && (
                    <p className="text-gray-700 font-medium mt-0.5">
                      {isAr ? 'عناية:' : 'Attn:'} {letter.recipientName}
                    </p>
                  )}
                  {letter.recipientEmail && (
                    <p className="text-gray-500 font-mono mt-0.5">{letter.recipientEmail}</p>
                  )}
                </div>
              </div>

              {/* Subject Banner */}
              <div className="mb-6 pb-3 border-b border-gray-300">
                <p className="text-xs font-bold text-gray-500 uppercase mb-1">
                  {isAr ? 'الموضوع:' : 'SUBJECT:'}
                </p>
                <h2 className="text-base sm:text-lg font-extrabold text-[#101C2C] leading-snug">
                  {letter.subject}
                </h2>
              </div>

              {/* Letter Body */}
              <div className="text-sm text-[#17212B] leading-[1.95] whitespace-pre-line font-normal py-2">
                {letter.body}
              </div>
            </div>
          </div>

          {/* Signature, Seal, QR + Official Corporate Footer */}
          <div className="mt-8">
            <div className="px-8 sm:px-12 pb-6 pt-6 border-t border-gray-200 flex flex-col sm:flex-row items-start sm:items-end justify-between gap-8 text-xs text-gray-600">
              <div>
                <div className="inline-block border-2 border-dashed border-[#2877B8]/60 rounded-lg px-4 py-2 mb-4 text-[11px] font-bold text-[#101C2C]">
                  {settings?.officialSealText || 'FLOW LINES — ADEN HQ · OFFICIAL SEAL'}
                </div>
                <div className="border-b border-gray-400 w-56 mb-1.5"></div>
                <p className="text-xs font-bold text-[#101C2C]">
                  {isAr ? 'سليم العبسي — المدير التنفيذي (CEO)' : 'Saleem Alabsi — Chief Executive Officer (CEO)'}
                </p>
                <div className="flex items-center gap-1.5 text-[11px] text-gray-500 mt-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#149D96]" />
                  <span>
                    {isAr
                      ? 'وثيقة رسمية صادرة من مكتب العمليات والإدارة التنفيذية'
                      : 'Issued & Sealed by FLOW LINES Executive Operations'}
                  </span>
                </div>
              </div>

              <DocumentQrBadge docCode={letter.letterNumber} lang={lang} />
            </div>

            {/* Official Bottom Corporate Paper Footer (الفوتر الرسمي) */}
            <div className="bg-[#F6F8FA] border-t-2 border-[#101C2C] px-8 sm:px-12 py-3 text-[10px] text-gray-600 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-bold text-[#101C2C]">
                  {isAr ? 'المقر الرئيسي: خور مكسر، عدن، اليمن' : settings?.address || 'Khormaksar, Aden, Yemen'}
                </span>
                <span>·</span>
                <span dir="ltr" className="font-mono">
                  {settings?.phone || '+967-773995695'}
                </span>
                <span>·</span>
                <span className="font-mono">{settings?.contactEmail || 'info@flowlines.pro'}</span>
                <span>·</span>
                <span className="font-mono text-[#2877B8]">{settings?.websiteUrl || 'https://flowlines.pro'}</span>
              </div>
              {(settings?.commercialRegistration || settings?.taxId) && (
                <div className="font-mono text-gray-500">
                  {settings?.commercialRegistration ? `CR: ${settings.commercialRegistration}` : ''}
                  {settings?.commercialRegistration && settings?.taxId ? ' · ' : ''}
                  {settings?.taxId ? `Tax: ${settings.taxId}` : ''}
                </div>
              )}
            </div>
            <div className="h-1 w-full fl-spectrum-bar" />
          </div>
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modalContent, document.body);
  }
  return modalContent;
};
