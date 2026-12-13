import React from 'react';
import { createPortal } from 'react-dom';
import { InvoiceRecord, PaymentReceiptRecord, CompanySettings } from '../../types';
import { formatCurrency } from '../../utils/procurementLogic';
import { Printer, X, ShieldCheck, CheckCircle2, Truck } from 'lucide-react';
import { DocumentQrBadge } from '../DocumentQrBadge';

interface PrintableReceiptVoucherProps {
  mode: 'receipt' | 'delivery';
  invoice: InvoiceRecord;
  receipt?: PaymentReceiptRecord | null;
  settings?: CompanySettings | null;
  onClose: () => void;
  lang?: 'ar' | 'en';
}

export const PrintableReceiptVoucher: React.FC<PrintableReceiptVoucherProps> = ({
  mode,
  invoice,
  receipt,
  settings,
  onClose,
  lang = 'ar',
}) => {
  const isAr = lang === 'ar';
  const isReceipt = mode === 'receipt';
  const docCode = isReceipt
    ? receipt?.receiptNumber || `RCP-${invoice.invoiceNumber}`
    : `DN-${invoice.invoiceNumber.replace(/^FL-INV-/, '')}`;

  const modalContent = (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="printable-overlay fixed inset-0 z-[70] bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-hidden"
    >
      <div className="relative w-full max-w-3xl max-h-[90vh] bg-white text-[#17212B] rounded-lg shadow-2xl border border-gray-200 overflow-hidden flex flex-col printable-document">
        <div className="no-print bg-[#17283D] text-white px-6 py-4 flex items-center justify-between border-b border-[#243A56] shrink-0">
          <div className="flex items-center gap-2.5">
            {isReceipt ? <CheckCircle2 className="w-4 h-4 text-[#1EB25A]" /> : <Truck className="w-4 h-4 text-[#00A4E4]" />}
            <span className="font-mono text-sm font-semibold text-[#90CDF4]">{docCode}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 bg-[#2877B8] hover:bg-[#1F649E] text-white text-xs font-semibold rounded flex items-center gap-2 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>{isAr ? 'طباعة / حفظ كـ PDF' : 'Print / Save PDF'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-gray-300 hover:text-white rounded hover:bg-white/10 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-8 sm:p-10 text-[#17212B] bg-white font-sans overflow-y-auto flex-1 space-y-6">
          <div className="flex flex-col sm:flex-row items-start justify-between gap-4 pb-6 border-b-2 border-[#101C2C]">
            <div>
              <img
                src="/assets/aistudio/20261210_100622______6a343978.png"
                alt="FLOW LINES"
                className="h-14 w-auto object-contain mb-2"
              />
              <p className="text-xs font-bold text-gray-800">
                {settings?.companyName || 'FLOW LINES Supply Solutions & Logistics Services'}
              </p>
              <p className="text-[11px] text-gray-500">
                {settings?.address || 'Khormaksar, Aden, Yemen'} · {settings?.phone || '+967-773995695'}
              </p>
            </div>
            <div className={isAr ? 'sm:text-left' : 'sm:text-right'}>
              <h1 className="text-xl font-extrabold text-[#101C2C]">
                {isReceipt
                  ? isAr
                    ? 'سند قبض مالي رسمي'
                    : 'OFFICIAL PAYMENT RECEIPT VOUCHER'
                  : isAr
                  ? 'إذن تسليم بضاعة / بوليصة تسليم'
                  : 'DELIVERY NOTE / WAYBILL'}
              </h1>
              <p className="font-mono text-sm font-bold text-[#2877B8] mt-1">{docCode}</p>
              <p className="text-xs text-gray-600 mt-1 font-mono">
                {isAr ? 'مرجع الفاتورة:' : 'Invoice Ref:'} {invoice.invoiceNumber}
              </p>
            </div>
          </div>

          {isReceipt && receipt ? (
            <div className="space-y-4 text-xs">
              <div className="p-5 rounded-xl bg-[#F6F8FA] border border-[#E3E8ED] space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <span className="text-gray-500 block">{isAr ? 'استلمنا من السادة / العميل:' : 'Received From:'}</span>
                    <span className="font-bold text-sm text-[#101C2C]">
                      {invoice.recipientName} {invoice.recipientCompany && `— ${invoice.recipientCompany}`}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500 block">{isAr ? 'تاريخ السداد:' : 'Payment Date:'}</span>
                    <span className="font-mono font-bold text-sm">{receipt.paidAt}</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-gray-200 grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <span className="text-gray-500 block">{isAr ? 'المبلغ المستلم:' : 'Amount Received:'}</span>
                    <span className="font-mono text-lg font-extrabold text-[#1EB25A]">
                      {formatCurrency(receipt.amount, invoice.currency)}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500 block">{isAr ? 'طريقة الدفع:' : 'Payment Method:'}</span>
                    <span className="font-bold">{receipt.method}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block">{isAr ? 'المرجع البنكي / رقم الحوالة:' : 'Reference:'}</span>
                    <span className="font-mono font-semibold">{receipt.reference || '—'}</span>
                  </div>
                </div>

                {receipt.notes && (
                  <div className="pt-2 text-gray-700">
                    <span className="font-semibold">{isAr ? 'البيان:' : 'Particulars:'}</span> {receipt.notes}
                  </div>
                )}
              </div>

              <div className="p-3 rounded-lg border border-gray-200 flex flex-wrap justify-between gap-3 text-xs bg-white">
                <span>
                  {isAr ? 'إجمالي الفاتورة:' : 'Invoice Total:'}{' '}
                  <strong className="font-mono">{formatCurrency(invoice.grandTotal, invoice.currency)}</strong>
                </span>
                <span>
                  {isAr ? 'إجمالي المدفوع حتى الآن:' : 'Total Paid To Date:'}{' '}
                  <strong className="font-mono text-emerald-700">{formatCurrency(invoice.amountPaid, invoice.currency)}</strong>
                </span>
                <span>
                  {isAr ? 'المتبقي:' : 'Balance Due:'}{' '}
                  <strong className="font-mono text-[#E52521]">
                    {formatCurrency(Math.max(0, invoice.grandTotal - invoice.amountPaid), invoice.currency)}
                  </strong>
                </span>
              </div>
            </div>
          ) : (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#F6F8FA] p-4 rounded border border-[#E3E8ED]">
                <div>
                  <span className="text-gray-500 block mb-1">{isAr ? 'الجهة المستلمة:' : 'Delivered To:'}</span>
                  <p className="font-bold text-sm">{invoice.recipientName}</p>
                  {invoice.recipientCompany && <p className="text-gray-700">{invoice.recipientCompany}</p>}
                  <p className="font-mono text-gray-600">{invoice.recipientEmail}</p>
                </div>
                <div>
                  <span className="text-gray-500 block mb-1">{isAr ? 'بيانات الشحنة والتسليم:' : 'Dispatch Info:'}</span>
                  <p>{isAr ? 'تاريخ التسليم:' : 'Delivery Date:'} <span className="font-mono">{new Date().toISOString().split('T')[0]}</span></p>
                  <p>{isAr ? 'مرجع الفاتورة:' : 'Invoice:'} <span className="font-mono">{invoice.invoiceNumber}</span></p>
                </div>
              </div>

              <table className={`w-full ${isAr ? 'text-right' : 'text-left'} text-xs border-collapse`}>
                <thead>
                  <tr className="bg-[#17283D] text-white">
                    <th className="py-2 px-3">#</th>
                    <th className="py-2 px-3">{isAr ? 'وصف البضاعة / الأصناف المسلمة' : 'Item Description'}</th>
                    <th className="py-2 px-3 text-center">{isAr ? 'الكمية' : 'Qty'}</th>
                    <th className="py-2 px-3 text-center">{isAr ? 'الوحدة' : 'Unit'}</th>
                    <th className="py-2 px-3 text-center">{isAr ? 'الحالة عند الاستلام' : 'Condition'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {(invoice.items || []).map((it, idx) => (
                    <tr key={idx}>
                      <td className="py-2.5 px-3 font-mono text-gray-500">{idx + 1}</td>
                      <td className="py-2.5 px-3 font-medium">{it.description}</td>
                      <td className="py-2.5 px-3 text-center font-mono font-bold">{it.quantity}</td>
                      <td className="py-2.5 px-3 text-center">{it.unit || 'Units'}</td>
                      <td className="py-2.5 px-3 text-center text-gray-500">{isAr ? 'سليم ومطابق ✓' : 'Intact ✓'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
            <div className="flex items-center gap-2 text-[11px] text-gray-500">
              <ShieldCheck className="w-4 h-4 text-[#149D96]" />
              <span>{settings?.officialSealText || 'FLOW LINES Supply Solutions & Logistics — Official Document'}</span>
            </div>
            <DocumentQrBadge docCode={isReceipt && receipt?.receiptNumber ? receipt.receiptNumber : invoice.invoiceNumber} lang={lang} size={64} />
          </div>

          <div className="grid grid-cols-2 gap-12 pt-8 border-t border-gray-300 text-xs text-gray-600">
            <div>
              <p className="font-semibold text-gray-800 mb-8">
                {isAr ? 'اعتماد الإدارة — فلو لاينز:' : 'FLOW LINES Authorized Officer:'}
              </p>
              <div className="border-b border-gray-400 w-48 mb-1"></div>
              <p className="font-bold text-[11px] text-gray-800">
                {isAr ? 'سليم العبسي — المدير التنفيذي (CEO)' : 'Saleem Alabsi — CEO'}
              </p>
            </div>
            <div className={isAr ? 'text-left' : 'text-right'}>
              <p className="font-semibold text-gray-800 mb-8">
                {isReceipt
                  ? isAr
                    ? 'توقيع أمين الصندوق / المحاسب:'
                    : 'Cashier / Accounts Signature:'
                  : isAr
                  ? 'اسم وتوقيع المستلم النهائي:'
                  : 'Receiver Name & Signature:'}
              </p>
              <div className="border-b border-gray-400 w-48 ms-auto mb-1"></div>
              <p className="text-[11px]">{isAr ? 'التاريخ والتوقيع' : 'Date & Signature'}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
