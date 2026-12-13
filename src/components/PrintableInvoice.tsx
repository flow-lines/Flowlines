import React from 'react';
import { createPortal } from 'react-dom';
import { InvoiceRecord, CompanySettings } from '../types';
import { formatCurrency } from '../utils/procurementLogic';
import { Printer, X, ShieldCheck } from 'lucide-react';
import { DocumentQrBadge } from './DocumentQrBadge';

interface PrintableInvoiceProps {
  invoice: InvoiceRecord;
  settings?: CompanySettings | null;
  onClose: () => void;
  lang?: 'ar' | 'en';
}

export const PrintableInvoice: React.FC<PrintableInvoiceProps> = ({
  invoice,
  settings,
  onClose,
  lang = 'ar',
}) => {
  const isAr = lang === 'ar';
  const amountPaid = Number(invoice.amountPaid) || 0;
  const balanceDue = Math.max(0, Number(invoice.grandTotal || 0) - amountPaid);

  const handlePrint = () => {
    window.print();
  };

  const modalContent = (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="printable-overlay fixed inset-0 z-[60] bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-hidden"
    >
      <div className="relative w-full max-w-4xl max-h-[90vh] bg-white text-[#17212B] rounded-lg shadow-2xl border border-gray-200 overflow-hidden flex flex-col printable-document">
        {/* Top Action Bar (Hidden when printing) */}
        <div className="no-print bg-[#17283D] text-white px-6 py-4 flex items-center justify-between border-b border-[#243A56] shrink-0">
          <div className="flex items-center gap-3">
            <span className="font-mono text-sm font-semibold tracking-wider text-[#90CDF4]">
              {invoice.invoiceNumber}
            </span>
            <span className="text-xs bg-[#149D96]/40 px-2 py-0.5 rounded text-white font-medium">
              {isAr ? 'الحالة:' : 'STATUS:'} {invoice.status}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2 bg-[#2877B8] hover:bg-[#1F649E] text-white text-xs font-semibold rounded flex items-center gap-2 cursor-pointer transition-colors shadow-xs"
            >
              <Printer className="w-4 h-4" />
              <span>{isAr ? 'طباعة / حفظ بصيغة PDF' : 'Print / Save as PDF'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={isAr ? 'إغلاق معاينة الفاتورة' : 'Close Invoice View'}
              className="p-2 text-gray-300 hover:text-white rounded hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Invoice Document */}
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
                {isAr ? 'فاتورة تجارية رسمية' : 'COMMERCIAL INVOICE'}
              </h1>
              <p className="font-mono text-sm font-bold text-[#2877B8]">{invoice.invoiceNumber}</p>
              <div className="mt-3 text-xs space-y-1 text-gray-600">
                <p>
                  <span className="font-medium text-gray-800">{isAr ? 'تاريخ الإصدار:' : 'Issue Date:'}</span>{' '}
                  <span className="font-mono">{invoice.issueDate}</span>
                </p>
                <p>
                  <span className="font-medium text-gray-800">{isAr ? 'تاريخ الاستحقاق:' : 'Due Date:'}</span>{' '}
                  <span className="font-mono">{invoice.dueDate}</span>
                </p>
                <p>
                  <span className="font-medium text-gray-800">{isAr ? 'العملة:' : 'Currency:'}</span>{' '}
                  <span className="font-mono">{invoice.currency}</span>
                </p>
              </div>
            </div>
          </div>

          {/* Billing Parties */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 my-8 text-xs">
            <div className="bg-[#F6F8FA] p-4 rounded border border-[#E3E8ED]">
              <h3 className="font-bold text-gray-800 uppercase tracking-wider mb-2 text-[11px]">
                {isAr ? 'بيانات العميل / الجهة المحاسبية' : 'BILL TO / CLIENT'}
              </h3>
              <p className="font-semibold text-sm text-[#101C2C]">{invoice.recipientName}</p>
              {invoice.recipientCompany && (
                <p className="text-gray-700 font-medium">{invoice.recipientCompany}</p>
              )}
              <p className="text-gray-600 mt-1 font-mono">{invoice.recipientEmail}</p>
            </div>

            <div className="bg-[#F6F8FA] p-4 rounded border border-[#E3E8ED]">
              <h3 className="font-bold text-gray-800 uppercase tracking-wider mb-2 text-[11px]">
                {isAr ? 'المرجع المالي والتحصيل' : 'BILLING & PAYMENT REFERENCE'}
              </h3>
              <p className="text-gray-700">
                <span className="font-medium">{isAr ? 'مرجع عرض السعر:' : 'Quotation Ref:'}</span>{' '}
                <span className="font-mono">
                  {invoice.quotationId || (isAr ? 'إصدار فاتورة مباشرة' : 'Direct Commercial Invoice')}
                </span>
              </p>
              <p className="text-gray-700 mt-1">
                <span className="font-medium">{isAr ? 'حالة التحصيل:' : 'Payment Status:'}</span>{' '}
                <span className="font-semibold">{invoice.status}</span>
              </p>
              {invoice.paymentReference && (
                <p className="text-gray-700 mt-1">
                  <span className="font-medium">{isAr ? 'مرجع التحويل البنكي:' : 'Bank / Transfer Ref:'}</span>{' '}
                  <span className="font-mono">{invoice.paymentReference}</span>
                </p>
              )}
            </div>
          </div>

          {/* Items Table */}
          <div className="mb-8 overflow-x-auto">
            <table className={`w-full ${isAr ? 'text-right' : 'text-left'} text-xs border-collapse`}>
              <thead>
                <tr className="bg-[#17283D] text-white">
                  <th className="py-2.5 px-3 font-semibold">#</th>
                  <th className="py-2.5 px-3 font-semibold">{isAr ? 'وصف التوريد والخدمة' : 'Supply / Service Description'}</th>
                  <th className="py-2.5 px-3 font-semibold text-center">{isAr ? 'الكمية' : 'Qty'}</th>
                  <th className="py-2.5 px-3 font-semibold text-center">{isAr ? 'الوحدة' : 'Unit'}</th>
                  <th className="py-2.5 px-3 font-semibold text-end">{isAr ? 'سعر الوحدة' : 'Unit Price'}</th>
                  <th className="py-2.5 px-3 font-semibold text-end">{isAr ? 'الإجمالي' : 'Line Total'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {(invoice.items || []).map((item, idx) => (
                  <tr key={idx} className="hover:bg-gray-50">
                    <td className="py-3 px-3 text-gray-500 font-mono">{idx + 1}</td>
                    <td className="py-3 px-3 font-medium text-gray-900">{item.description}</td>
                    <td className="py-3 px-3 text-center font-mono">{item.quantity}</td>
                    <td className="py-3 px-3 text-center text-gray-600">{item.unit || (isAr ? 'وحدة' : 'Units')}</td>
                    <td className="py-3 px-3 text-end font-mono">
                      {formatCurrency(item.unitPrice, invoice.currency)}
                    </td>
                    <td className="py-3 px-3 text-end font-semibold font-mono text-gray-900">
                      {formatCurrency(item.lineTotal, invoice.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Summary & Totals */}
          <div className="flex flex-col sm:flex-row justify-between items-start gap-8 pt-4 border-t border-gray-200">
            <div className="max-w-md text-xs space-y-3">
              <h4 className="font-bold text-gray-800 uppercase tracking-wider text-[11px]">
                {isAr ? 'ملاحظات التحصيل والحوالات' : 'BILLING NOTES & SETTLEMENT'}
              </h4>
              <p className="text-gray-600 whitespace-pre-line leading-relaxed bg-[#F6F8FA] p-3 rounded border border-gray-200">
                {invoice.notes ||
                  (isAr
                    ? 'يرجى سداد المستحقات قبل تاريخ الاستحقاق وتزويد مكتب المالية بمرجع التحويل الرسمي.'
                    : 'Please remit payment by the stated due date and share the bank transfer reference with FLOW LINES finance.')}
              </p>
              {settings?.bankDetails && (
                <div className="bg-[#F6F8FA] p-3 rounded border border-[#2877B8]/30 text-[11px]">
                  <span className="font-bold text-[#101C2C] block mb-1">
                    {isAr ? 'بيانات الحساب البنكي للتحويل:' : 'Official Bank Settlement Details:'}
                  </span>
                  <p className="text-gray-700 whitespace-pre-line font-mono">{settings.bankDetails}</p>
                </div>
              )}
              <div className="flex items-center gap-2 text-[11px] text-gray-500">
                <ShieldCheck className="w-4 h-4 text-[#149D96]" />
                <span>
                  {isAr
                    ? 'فاتورة رسمية صادرة من نظام المشتريات والتحصيل المعتمد في شركة فلو لاينز.'
                    : 'Authorized invoice issued by FLOW LINES Operations & Finance Control.'}
                </span>
              </div>
            </div>

            <div className="w-full sm:w-80 bg-[#F6F8FA] p-4 rounded border border-gray-200 text-xs space-y-2">
              <div className="flex justify-between text-gray-600">
                <span>{isAr ? 'المجموع الفرعي:' : 'Subtotal:'}</span>
                <span className="font-mono">{formatCurrency(invoice.subtotal, invoice.currency)}</span>
              </div>
              {invoice.taxAmount > 0 && (
                <div className="flex justify-between text-gray-600">
                  <span>{isAr ? 'الضرائب:' : 'Tax:'}</span>
                  <span className="font-mono">{formatCurrency(invoice.taxAmount, invoice.currency)}</span>
                </div>
              )}
              {invoice.shippingCost > 0 && (
                <div className="flex justify-between text-gray-600">
                  <span>{isAr ? 'الشحن والخدمات اللوجستية:' : 'Freight & Logistics:'}</span>
                  <span className="font-mono">{formatCurrency(invoice.shippingCost, invoice.currency)}</span>
                </div>
              )}
              <div className="pt-2 border-t border-gray-300 flex justify-between font-bold text-sm text-[#101C2C]">
                <span>{isAr ? 'إجمالي قيمة الفاتورة:' : 'Total Amount:'}</span>
                <span className="font-mono text-[#2877B8]">
                  {formatCurrency(invoice.grandTotal, invoice.currency)}
                </span>
              </div>
              <div className="flex justify-between text-emerald-700 font-semibold">
                <span>{isAr ? 'المبلغ المدفوع / المحصل:' : 'Amount Paid:'}</span>
                <span className="font-mono">-{formatCurrency(amountPaid, invoice.currency)}</span>
              </div>
              <div className="pt-2 border-t border-gray-300 flex justify-between font-extrabold text-sm text-[#101C2C]">
                <span>{isAr ? 'الرصيد المستحق للدفع:' : 'Balance Due:'}</span>
                <span className={`font-mono ${balanceDue > 0 ? 'text-[#E52521]' : 'text-emerald-700'}`}>
                  {formatCurrency(balanceDue, invoice.currency)}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-8 flex justify-end">
            <DocumentQrBadge docCode={invoice.invoiceNumber} lang={lang} size={68} />
          </div>

          {/* Signatures & Official Seal */}
          <div className="grid grid-cols-2 gap-12 mt-8 pt-8 border-t border-gray-300 text-xs text-gray-600 items-end">
            <div>
              <p className="font-semibold text-gray-800 mb-5">
                {isAr ? 'اعتماد الإدارة المالية والتنفيذية — فلو لاينز:' : 'FLOW LINES Executive & Finance Authorization:'}
              </p>
              <div className="inline-block border-2 border-dashed border-[#2877B8]/50 rounded-lg px-3 py-1.5 mb-4 text-[10px] font-bold text-[#101C2C]">
                {settings?.officialSealText || 'FLOW LINES — ADEN HQ OFFICIAL SEAL'}
              </div>
              <div className="border-b border-gray-400 w-52 mb-1"></div>
              <p className="text-[11px] font-bold text-gray-800">
                {isAr ? 'سليم العبسي — المدير التنفيذي (CEO)' : 'Saleem Alabsi — Chief Executive Officer (CEO)'}
              </p>
              <p className="text-[10px] text-gray-500">{isAr ? 'التوقيع والختم المالي الرسمي' : 'Authorized Executive & Finance Officer'}</p>
            </div>
            <div className={isAr ? 'text-left' : 'text-right'}>
              <p className="font-semibold text-gray-800 mb-8">
                {isAr ? 'استلام العميل وتأكيد الاستحقاق:' : 'Client Acknowledgment:'}
              </p>
              <div className="border-b border-gray-400 w-48 ms-auto mb-1"></div>
              <p className="text-[11px]">{isAr ? 'الاسم والتوقيع' : 'Recipient Signature'}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
