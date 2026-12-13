import React from 'react';
import { createPortal } from 'react-dom';
import { PurchaseOrderRecord, CompanySettings } from '../../types';
import { formatCurrency } from '../../utils/procurementLogic';
import { Printer, X, ShieldCheck } from 'lucide-react';
import { DocumentQrBadge } from '../DocumentQrBadge';

interface PrintablePurchaseOrderProps {
  purchaseOrder: PurchaseOrderRecord;
  settings?: CompanySettings | null;
  onClose: () => void;
  lang?: 'ar' | 'en';
}

export const PrintablePurchaseOrder: React.FC<PrintablePurchaseOrderProps> = ({
  purchaseOrder,
  settings,
  onClose,
  lang = 'ar',
}) => {
  const isAr = lang === 'ar';

  const modalContent = (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="printable-overlay fixed inset-0 z-[60] bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-hidden"
    >
      <div className="relative w-full max-w-4xl max-h-[90vh] bg-white text-[#17212B] rounded-lg shadow-2xl border border-gray-200 overflow-hidden flex flex-col printable-document">
        {/* Top Action Bar */}
        <div className="no-print bg-[#17283D] text-white px-6 py-4 flex items-center justify-between border-b border-[#243A56] shrink-0">
          <div className="flex items-center gap-3">
            <span className="font-mono text-sm font-semibold tracking-wider text-[#90CDF4]">
              {purchaseOrder.poNumber}
            </span>
            <span className="text-xs bg-[#149D96]/40 px-2 py-0.5 rounded text-white font-medium">
              {purchaseOrder.status}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 bg-[#2877B8] hover:bg-[#1F649E] text-white text-xs font-semibold rounded flex items-center gap-2 cursor-pointer transition-colors"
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

        {/* Formal Purchase Order Paper */}
        <div className="p-8 sm:p-12 text-[#17212B] bg-white font-sans overflow-y-auto flex-1">
          <div className="flex flex-col sm:flex-row items-start justify-between gap-6 pb-8 border-b-2 border-[#101C2C]">
            <div>
              <img
                src="/assets/aistudio/20261210_100622______6a343978.png"
                alt="FLOW LINES"
                className="h-16 w-auto object-contain mb-3"
              />
              <p className="text-xs text-gray-800 font-bold tracking-wide">
                {settings?.companyName || 'FLOW LINES Supply Solutions & Logistics Services'}
              </p>
              <p className="text-xs text-gray-500">
                {settings?.address || (isAr ? 'خور مكسر، عدن، الجمهورية اليمنية' : 'Khormaksar, Aden, Republic of Yemen')} ·{' '}
                {settings?.phone || '+967-773995695'}
              </p>
              <p className="text-xs text-gray-500 font-mono">
                {settings?.procurementEmail || 'crm@flowlines.pro'} · www.flowlines.pro
              </p>
            </div>

            <div className={isAr ? 'sm:text-left' : 'sm:text-right'}>
              <h1 className="text-2xl font-bold tracking-tight text-[#101C2C] uppercase mb-1">
                {isAr ? 'أمر شراء رسمي للمورد' : 'PURCHASE ORDER (PO)'}
              </h1>
              <p className="font-mono text-sm font-bold text-[#2877B8]">{purchaseOrder.poNumber}</p>
              <div className="mt-3 text-xs space-y-1 text-gray-600">
                <p>
                  <span className="font-medium text-gray-800">{isAr ? 'تاريخ الإصدار:' : 'Issue Date:'}</span>{' '}
                  <span className="font-mono">{new Date(purchaseOrder.createdAt).toLocaleDateString()}</span>
                </p>
                {purchaseOrder.expectedDeliveryDate && (
                  <p>
                    <span className="font-medium text-gray-800">{isAr ? 'موعد التسليم المتوقع:' : 'Expected Delivery:'}</span>{' '}
                    <span className="font-mono">{purchaseOrder.expectedDeliveryDate}</span>
                  </p>
                )}
                {purchaseOrder.requestRef && (
                  <p>
                    <span className="font-medium text-gray-800">{isAr ? 'مرجع الطلب الداخلي:' : 'Internal Ref:'}</span>{' '}
                    <span className="font-mono">{purchaseOrder.requestRef}</span>
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 my-8 text-xs">
            <div className="bg-[#F6F8FA] p-4 rounded border border-[#E3E8ED]">
              <h3 className="font-bold text-gray-800 uppercase tracking-wider mb-2 text-[11px]">
                {isAr ? 'بيانات المورد (VENDOR / SUPPLIER)' : 'SUPPLIER / VENDOR'}
              </h3>
              <p className="font-bold text-sm text-[#101C2C]">{purchaseOrder.supplierName}</p>
              {purchaseOrder.supplierPhone && (
                <p className="text-gray-600 mt-1 font-mono" dir="ltr">{purchaseOrder.supplierPhone}</p>
              )}
              {purchaseOrder.supplierEmail && (
                <p className="text-gray-600 font-mono">{purchaseOrder.supplierEmail}</p>
              )}
            </div>

            <div className="bg-[#F6F8FA] p-4 rounded border border-[#E3E8ED]">
              <h3 className="font-bold text-gray-800 uppercase tracking-wider mb-2 text-[11px]">
                {isAr ? 'عنوان التسليم وشروط السداد' : 'DELIVERY & SETTLEMENT TERMS'}
              </h3>
              <p className="text-gray-700">
                <span className="font-semibold">{isAr ? 'موقع التسليم:' : 'Ship To:'}</span>{' '}
                {purchaseOrder.deliveryAddress || (isAr ? 'خور مكسر، عدن، اليمن' : 'Khormaksar, Aden, Yemen')}
              </p>
              <p className="text-gray-700 mt-1">
                <span className="font-semibold">{isAr ? 'شروط الدفع:' : 'Payment Terms:'}</span>{' '}
                {purchaseOrder.paymentTerms || '50% Advance / 50% Upon Delivery'}
              </p>
            </div>
          </div>

          <div className="mb-8 overflow-x-auto">
            <table className={`w-full ${isAr ? 'text-right' : 'text-left'} text-xs border-collapse`}>
              <thead>
                <tr className="bg-[#17283D] text-white">
                  <th className="py-2.5 px-3 font-semibold">#</th>
                  <th className="py-2.5 px-3 font-semibold">{isAr ? 'البند والمواصفات المطلوبة' : 'Description & Specs'}</th>
                  <th className="py-2.5 px-3 font-semibold text-center">{isAr ? 'الكمية' : 'Qty'}</th>
                  <th className="py-2.5 px-3 font-semibold text-center">{isAr ? 'الوحدة' : 'Unit'}</th>
                  <th className="py-2.5 px-3 font-semibold text-end">{isAr ? 'تكلفة الوحدة' : 'Unit Cost'}</th>
                  <th className="py-2.5 px-3 font-semibold text-end">{isAr ? 'الإجمالي' : 'Total'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {(purchaseOrder.items || []).map((it, idx) => (
                  <tr key={idx}>
                    <td className="py-3 px-3 text-gray-500 font-mono">{idx + 1}</td>
                    <td className="py-3 px-3 font-medium text-gray-900">{it.description}</td>
                    <td className="py-3 px-3 text-center font-mono">{it.quantity}</td>
                    <td className="py-3 px-3 text-center text-gray-600">{it.unit}</td>
                    <td className="py-3 px-3 text-end font-mono">{formatCurrency(it.unitPrice, purchaseOrder.currency)}</td>
                    <td className="py-3 px-3 text-end font-bold font-mono">{formatCurrency(it.lineTotal, purchaseOrder.currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col sm:flex-row justify-between items-start gap-8 pt-4 border-t border-gray-200">
            <div className="max-w-md text-xs space-y-2">
              <h4 className="font-bold text-gray-800 uppercase tracking-wider text-[11px]">
                {isAr ? 'تعليمات التوريد للمورد' : 'VENDOR COMPLIANCE & NOTES'}
              </h4>
              <p className="text-gray-600 whitespace-pre-line leading-relaxed bg-[#F6F8FA] p-3 rounded border border-gray-200">
                {purchaseOrder.notes ||
                  (isAr
                    ? 'يرجى مطابقة المواصفات الفنية والكميات المذكورة أعلاه وإرفاق فاتورة المورد وشهادة المنشأ عند التسليم.'
                    : 'Please comply strictly with technical specifications and include delivery note & vendor invoice upon dispatch.')}
              </p>
              <div className="flex items-center gap-2 text-[11px] text-gray-500">
                <ShieldCheck className="w-4 h-4 text-[#149D96]" />
                <span>{isAr ? 'وثيقة أمر شراء رسمية صادرة من إدارة المشتريات — فلو لاينز.' : 'Official Procurement Document — FLOW LINES.'}</span>
              </div>
            </div>

            <div className="w-full sm:w-72 bg-[#F6F8FA] p-4 rounded border border-gray-200 text-xs space-y-2">
              <div className="flex justify-between font-bold text-sm text-[#101C2C]">
                <span>{isAr ? 'إجمالي قيمة أمر الشراء:' : 'Total PO Value:'}</span>
                <span className="font-mono text-[#2877B8]">
                  {formatCurrency(purchaseOrder.totalAmount, purchaseOrder.currency)}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-8 flex justify-end">
            <DocumentQrBadge docCode={purchaseOrder.poNumber} lang={lang} size={68} />
          </div>

          {/* Official Seal & Signatures */}
          <div className="grid grid-cols-2 gap-12 mt-8 pt-8 border-t border-gray-300 text-xs text-gray-600 items-end">
            <div>
              <p className="font-semibold text-gray-800 mb-6">
                {isAr ? 'اعتماد إدارة المشتريات والعمليات:' : 'FLOW LINES Procurement Authorization:'}
              </p>
              <div className="inline-block border-2 border-dashed border-[#2877B8]/50 rounded-lg px-4 py-2 mb-4 text-[11px] font-bold text-[#101C2C]">
                {settings?.officialSealText || 'FLOW LINES — ADEN HQ OFFICIAL SEAL'}
              </div>
              <div className="border-b border-gray-400 w-52 mb-1"></div>
              <p className="text-[11px] font-bold text-gray-800">
                {isAr ? 'سليم العبسي — المدير التنفيذي (CEO)' : 'Saleem Alabsi — Chief Executive Officer (CEO)'}
              </p>
            </div>
            <div className={isAr ? 'text-left' : 'text-right'}>
              <p className="font-semibold text-gray-800 mb-8">
                {isAr ? 'قبول المورد وتأكيد جدول التسليم:' : 'Supplier Acceptance & Confirmation:'}
              </p>
              <div className="border-b border-gray-400 w-48 ms-auto mb-1"></div>
              <p className="text-[11px]">{isAr ? 'توقيع وختم المورد' : 'Vendor Authorized Stamp & Signature'}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
