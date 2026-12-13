import React from 'react';
import { createPortal } from 'react-dom';
import { QuotationRecord, CompanySettings } from '../types';
import { formatCurrency } from '../utils/procurementLogic';
import { Printer, X, ShieldCheck } from 'lucide-react';
import { DocumentQrBadge } from './DocumentQrBadge';

interface PrintableQuotationProps {
  quotation: QuotationRecord;
  settings?: CompanySettings | null;
  onClose: () => void;
  lang?: 'ar' | 'en';
}

export const PrintableQuotation: React.FC<PrintableQuotationProps> = ({
  quotation,
  settings,
  onClose,
  lang = 'ar',
}) => {
  const isAr = lang === 'ar';

  const handlePrint = () => {
    window.print();
  };

  const modalContent = (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="printable-overlay fixed inset-0 z-[60] bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-hidden"
    >
      {/* Container */}
      <div className="relative w-full max-w-4xl max-h-[90vh] bg-white text-[#17212B] rounded-lg shadow-2xl border border-gray-200 overflow-hidden flex flex-col printable-document">
        {/* Top Control Bar (Hidden when printing) */}
        <div className="no-print bg-[#17283D] text-white px-6 py-4 flex items-center justify-between border-b border-[#243A56] shrink-0">
          <div className="flex items-center gap-3">
            <span className="font-mono text-sm font-semibold tracking-wider text-[#90CDF4]">
              {quotation.quoteNumber}
            </span>
            <span className="text-xs bg-[#2877B8]/40 px-2 py-0.5 rounded text-white font-medium">
              {isAr ? 'الحالة:' : 'STATUS:'} {quotation.status}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-4 py-2 bg-[#2877B8] hover:bg-[#1F649E] text-white text-xs font-semibold rounded flex items-center gap-2 cursor-pointer transition-colors shadow-xs"
            >
              <Printer className="w-4 h-4" />
              <span>{isAr ? 'طباعة / حفظ بصيغة PDF' : 'Print / Save as PDF'}</span>
            </button>
            <button
              onClick={onClose}
              aria-label={isAr ? 'إغلاق معاينة العرض' : 'Close Quotation View'}
              className="p-2 text-gray-300 hover:text-white rounded hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Formal Quotation Paper Body */}
        <div className="p-8 sm:p-12 text-[#17212B] bg-white font-sans overflow-y-auto flex-1">
          {/* Header */}
          <div className="flex flex-col sm:flex-row items-start justify-between gap-6 pb-8 border-b-2 border-[#101C2C]">
            <div>
              <img
                src="/assets/aistudio/20261210_100622______6a343978.png"
                alt="FLOW LINES"
                className="h-16 w-auto object-contain mb-3"
              />
              <p className="text-xs text-gray-700 font-bold tracking-wide">
                {isAr
                  ? 'شركة فلو لاينز لحلول التوريد والخدمات اللوجستية (FLOW LINES)'
                  : 'FLOW LINES Supply Solutions & Logistics Services'}
              </p>
              <p className="text-xs text-gray-500">
                {isAr
                  ? 'خور مكسر، عدن، الجمهورية اليمنية · هاتف: 967773995695+'
                  : 'Khormaksar, Aden, Republic of Yemen · Tel: +967-773995695'}
              </p>
              <p className="text-xs text-gray-500 font-mono">
                crm@flowlines.pro · info@flowlines.pro · www.flowlines.pro
              </p>
            </div>
            <div className={isAr ? 'sm:text-left' : 'sm:text-right'}>
              <h1 className="text-2xl font-bold tracking-tight text-[#101C2C] uppercase mb-1">
                {isAr ? 'عرض سعر تجاري رسمي' : 'COMMERCIAL QUOTATION'}
              </h1>
              <p className="font-mono text-sm font-bold text-[#2877B8]">{quotation.quoteNumber}</p>
              <div className="mt-3 text-xs space-y-1 text-gray-600">
                <p>
                  <span className="font-medium text-gray-800">{isAr ? 'تاريخ الإصدار:' : 'Issue Date:'}</span>{' '}
                  <span className="font-mono">{new Date(quotation.createdAt).toLocaleDateString()}</span>
                </p>
                <p>
                  <span className="font-medium text-gray-800">{isAr ? 'صالح حتى تاريخ:' : 'Validity Date:'}</span>{' '}
                  <span className="font-mono">{quotation.validUntil}</span>
                </p>
                <p>
                  <span className="font-medium text-gray-800">{isAr ? 'العملة:' : 'Currency:'}</span>{' '}
                  <span className="font-mono">{quotation.currency}</span>
                </p>
              </div>
            </div>
          </div>

          {/* Client & Requisition Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 my-8 text-xs">
            <div className="bg-[#F6F8FA] p-4 rounded border border-[#E3E8ED]">
              <h3 className="font-bold text-gray-800 uppercase tracking-wider mb-2 text-[11px]">
                {isAr ? 'بيانات الجهة المستفيدة' : 'QUOTATION RECIPIENT / BILL TO'}
              </h3>
              <p className="font-semibold text-sm text-[#101C2C]">{quotation.recipientName}</p>
              {quotation.recipientCompany && (
                <p className="text-gray-700 font-medium">{quotation.recipientCompany}</p>
              )}
              <p className="text-gray-600 mt-1 font-mono">{quotation.recipientEmail}</p>
            </div>
            <div className="bg-[#F6F8FA] p-4 rounded border border-[#E3E8ED]">
              <h3 className="font-bold text-gray-800 uppercase tracking-wider mb-2 text-[11px]">
                {isAr ? 'مرجع الطلب وشروط الدفع' : 'REQUISITION REFERENCE'}
              </h3>
              <p className="text-gray-700">
                <span className="font-medium">{isAr ? 'رقم الطلب المرتبط:' : 'Linked Request:'}</span>{' '}
                <span className="font-mono">
                  {quotation.requestId || (isAr ? 'طلب توريد مؤسسي مباشر' : 'Direct Institutional Requisition')}
                </span>
              </p>
              <p className="text-gray-700 mt-1">
                <span className="font-medium">{isAr ? 'شروط السداد:' : 'Payment Protocol:'}</span>{' '}
                {quotation.paymentTerms}
              </p>
            </div>
          </div>

          {/* Line Items Table */}
          <div className="mb-8 overflow-x-auto">
            <table className={`w-full ${isAr ? 'text-right' : 'text-left'} text-xs border-collapse`}>
              <thead>
                <tr className="bg-[#17283D] text-white">
                  <th className="py-2.5 px-3 font-semibold">#</th>
                  <th className="py-2.5 px-3 font-semibold">{isAr ? 'الوصف والمواصفات الفنية' : 'Description & Specifications'}</th>
                  <th className="py-2.5 px-3 font-semibold text-center">{isAr ? 'الكمية' : 'Qty'}</th>
                  <th className="py-2.5 px-3 font-semibold text-center">{isAr ? 'الوحدة' : 'Unit'}</th>
                  <th className="py-2.5 px-3 font-semibold text-end">{isAr ? 'سعر الوحدة' : 'Unit Price'}</th>
                  <th className="py-2.5 px-3 font-semibold text-end">{isAr ? 'الخصم %' : 'Disc. %'}</th>
                  <th className="py-2.5 px-3 font-semibold text-end">{isAr ? 'الإجمالي' : 'Total'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {quotation.items.map((item, idx) => (
                  <tr key={item.id || idx} className="hover:bg-gray-50">
                    <td className="py-3 px-3 text-gray-500 font-mono">{idx + 1}</td>
                    <td className="py-3 px-3 font-medium text-gray-900">{item.description}</td>
                    <td className="py-3 px-3 text-center font-mono">{item.quantity}</td>
                    <td className="py-3 px-3 text-center text-gray-600">{item.unit || (isAr ? 'وحدة' : 'Units')}</td>
                    <td className="py-3 px-3 text-end font-mono">
                      {formatCurrency(item.unitPrice, quotation.currency)}
                    </td>
                    <td className="py-3 px-3 text-end text-gray-500 font-mono">
                      {item.discountPercent ? `${item.discountPercent}%` : '-'}
                    </td>
                    <td className="py-3 px-3 text-end font-semibold font-mono text-gray-900">
                      {formatCurrency(item.lineTotal, quotation.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Summary Breakdown */}
          <div className="flex flex-col sm:flex-row justify-between items-start gap-8 pt-4 border-t border-gray-200">
            <div className="max-w-md text-xs space-y-3">
              <h4 className="font-bold text-gray-800 uppercase tracking-wider text-[11px]">
                {isAr ? 'الشروط والأحكام العامة' : 'TERMS & CONDITIONS'}
              </h4>
              <p className="text-gray-600 whitespace-pre-line leading-relaxed bg-[#F6F8FA] p-3 rounded border border-gray-200">
                {quotation.termsAndConditions}
              </p>
              <div className="flex items-center gap-2 text-[11px] text-gray-500">
                <ShieldCheck className="w-4 h-4 text-[#149D96]" />
                <span>
                  {isAr
                    ? 'عرض أسعار معتمد ومعد وفق بروتوكول المشتريات المؤسسي لدى فلو لاينز.'
                    : 'Authorized quotation prepared according to institutional procurement protocol.'}
                </span>
              </div>
            </div>

            <div className="w-full sm:w-72 bg-[#F6F8FA] p-4 rounded border border-gray-200 text-xs space-y-2">
              <div className="flex justify-between text-gray-600">
                <span>{isAr ? 'المجموع الفرعي:' : 'Gross Subtotal:'}</span>
                <span className="font-mono">{formatCurrency(quotation.subtotal, quotation.currency)}</span>
              </div>
              {quotation.discountAmount > 0 && (
                <div className="flex justify-between text-red-600">
                  <span>{isAr ? 'إجمالي الخصم:' : 'Total Discount:'}</span>
                  <span className="font-mono">
                    -{formatCurrency(quotation.discountAmount, quotation.currency)}
                  </span>
                </div>
              )}
              {quotation.taxAmount > 0 && (
                <div className="flex justify-between text-gray-600">
                  <span>
                    {isAr ? `الضريبة (${quotation.taxRatePercent}%):` : `Tax (${quotation.taxRatePercent}%):`}
                  </span>
                  <span className="font-mono">{formatCurrency(quotation.taxAmount, quotation.currency)}</span>
                </div>
              )}
              {quotation.shippingCost > 0 && (
                <div className="flex justify-between text-gray-600">
                  <span>{isAr ? 'الشحن والخدمات اللوجستية:' : 'Freight & Logistics:'}</span>
                  <span className="font-mono">{formatCurrency(quotation.shippingCost, quotation.currency)}</span>
                </div>
              )}
              <div className="pt-2 border-t border-gray-300 flex justify-between font-bold text-sm text-[#101C2C]">
                <span>{isAr ? 'الإجمالي النهائي:' : 'Grand Total:'}</span>
                <span className="font-mono text-[#2877B8]">
                  {formatCurrency(quotation.grandTotal, quotation.currency)}
                </span>
              </div>
            </div>
          </div>

          {/* Digital Verification QR */}
          <div className="mt-8 flex justify-end">
            <DocumentQrBadge docCode={quotation.quoteNumber} lang={lang} size={68} />
          </div>

          {/* Signatures & Official Seal */}
          <div className="grid grid-cols-2 gap-12 mt-8 pt-8 border-t border-gray-300 text-xs text-gray-600 items-end">
            <div>
              <p className="font-semibold text-gray-800 mb-5">
                {isAr ? 'عن عمليات شركة فلو لاينز:' : 'For FLOW LINES Operations:'}
              </p>
              <div className="inline-block border-2 border-dashed border-[#2877B8]/50 rounded-lg px-3 py-1.5 mb-4 text-[10px] font-bold text-[#101C2C]">
                {settings?.officialSealText || 'FLOW LINES — ADEN HQ OFFICIAL SEAL'}
              </div>
              <div className="border-b border-gray-400 w-52 mb-1"></div>
              <p className="text-[11px] font-bold text-gray-800">
                {isAr ? 'سليم العبسي — المدير التنفيذي (CEO)' : 'Saleem Alabsi — Chief Executive Officer (CEO)'}
              </p>
              <p className="text-[10px] text-gray-500">{isAr ? 'التوقيع والاعتماد الإداري الرسمي' : 'Authorized Executive Signatory'}</p>
            </div>
            <div className={isAr ? 'text-left' : 'text-right'}>
              <p className="font-semibold text-gray-800 mb-8">
                {isAr ? 'موافقة العميل وتأكيد أمر الشراء:' : 'Client Acceptance & LPO Confirmation:'}
              </p>
              <div className="border-b border-gray-400 w-48 ms-auto mb-1"></div>
              <p className="text-[11px]">
                {isAr ? 'التوقيع المعتمد والختم الرسمي' : 'Authorized Signatory & Official Stamp'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
