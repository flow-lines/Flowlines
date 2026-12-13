import React from 'react';
import { createPortal } from 'react-dom';
import { CustomerRecord, InvoiceRecord, CompanySettings } from '../../types';
import { formatCurrency } from '../../utils/procurementLogic';
import { Printer, X, ShieldCheck } from 'lucide-react';
import { DocumentQrBadge } from '../DocumentQrBadge';

interface PrintableCustomerStatementProps {
  customer: CustomerRecord;
  invoices: InvoiceRecord[];
  totalBilled: number;
  totalPaid: number;
  outstandingBalance: number;
  settings?: CompanySettings | null;
  onClose: () => void;
  lang?: 'ar' | 'en';
}

export const PrintableCustomerStatement: React.FC<PrintableCustomerStatementProps> = ({
  customer,
  invoices,
  totalBilled,
  totalPaid,
  outstandingBalance,
  settings,
  onClose,
  lang = 'ar',
}) => {
  const isAr = lang === 'ar';
  const currency = invoices[0]?.currency || 'USD';
  const statementRef = `SOA-${customer.id.toUpperCase()}`;

  const modalContent = (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="printable-overlay fixed inset-0 z-[75] bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-hidden"
    >
      <div className="relative w-full max-w-4xl max-h-[90vh] bg-white text-[#17212B] rounded-lg shadow-2xl border border-gray-200 overflow-hidden flex flex-col printable-document">
        <div className="no-print bg-[#17283D] text-white px-6 py-4 flex items-center justify-between border-b border-[#243A56] shrink-0">
          <div className="flex items-center gap-3">
            <span className="font-mono text-sm font-semibold text-[#90CDF4]">{statementRef}</span>
            <span className="text-xs text-gray-300">
              {customer.companyName || customer.contactName}
            </span>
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

        <div className="p-8 sm:p-12 text-[#17212B] bg-white font-sans overflow-y-auto flex-1 space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row items-start justify-between gap-6 pb-6 border-b-2 border-[#101C2C]">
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
                {isAr ? 'كشف حساب عميل تفصيلي' : 'CUSTOMER STATEMENT OF ACCOUNT'}
              </h1>
              <p className="font-mono text-xs font-bold text-[#2877B8] mt-1">{statementRef}</p>
              <p className="text-xs text-gray-500 mt-1 font-mono">
                {isAr ? 'تاريخ الكشف:' : 'Statement Date:'} {new Date().toISOString().split('T')[0]}
              </p>
            </div>
          </div>

          {/* Client Card */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 bg-[#F6F8FA] p-4 rounded border border-[#E3E8ED] text-xs">
            <div>
              <p className="text-[11px] font-bold text-gray-500 uppercase mb-1">
                {isAr ? 'بيانات العميل:' : 'ACCOUNT HOLDER:'}
              </p>
              <p className="font-bold text-sm text-[#101C2C]">
                {customer.companyName || customer.contactName}
              </p>
              <p className="text-gray-700 mt-0.5">{customer.contactName}</p>
              <p className="text-gray-500 font-mono mt-0.5" dir="ltr">
                {customer.phone} {customer.email ? `· ${customer.email}` : ''}
              </p>
              {customer.commercialRegistration && (
                <p className="text-gray-600 font-mono mt-0.5">CR: {customer.commercialRegistration}</p>
              )}
            </div>
            <div className="grid grid-cols-3 gap-3 items-center text-center">
              <div className="p-2.5 rounded bg-white border border-gray-200">
                <p className="text-[10px] text-gray-500">{isAr ? 'إجمالي المفوتر' : 'Total Billed'}</p>
                <p className="font-mono font-bold text-xs text-[#101C2C] mt-1">
                  {formatCurrency(totalBilled, currency)}
                </p>
              </div>
              <div className="p-2.5 rounded bg-white border border-gray-200">
                <p className="text-[10px] text-gray-500">{isAr ? 'إجمالي المسدد' : 'Total Paid'}</p>
                <p className="font-mono font-bold text-xs text-[#1EB25A] mt-1">
                  {formatCurrency(totalPaid, currency)}
                </p>
              </div>
              <div className="p-2.5 rounded bg-white border border-gray-200">
                <p className="text-[10px] text-gray-500">{isAr ? 'الرصيد المتبقي' : 'Balance Due'}</p>
                <p className={`font-mono font-extrabold text-xs mt-1 ${outstandingBalance > 0 ? 'text-[#E52521]' : 'text-[#1EB25A]'}`}>
                  {formatCurrency(outstandingBalance, currency)}
                </p>
              </div>
            </div>
          </div>

          {/* Statement Table */}
          <div className="overflow-x-auto">
            <table className={`w-full ${isAr ? 'text-right' : 'text-left'} text-xs border-collapse`}>
              <thead>
                <tr className="bg-[#17283D] text-white">
                  <th className="py-2.5 px-3">{isAr ? 'رقم الفاتورة' : 'Invoice #'}</th>
                  <th className="py-2.5 px-3">{isAr ? 'التاريخ' : 'Issue Date'}</th>
                  <th className="py-2.5 px-3">{isAr ? 'الحالة' : 'Status'}</th>
                  <th className="py-2.5 px-3 text-end">{isAr ? 'قيمة الفاتورة' : 'Billed'}</th>
                  <th className="py-2.5 px-3 text-end">{isAr ? 'المدفوع' : 'Paid'}</th>
                  <th className="py-2.5 px-3 text-end">{isAr ? 'المتبقي' : 'Balance'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {invoices.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-gray-500">
                      {isAr ? 'لا توجد فواتير صادرة لهذا العميل حتى الآن.' : 'No invoices issued for this customer yet.'}
                    </td>
                  </tr>
                ) : (
                  invoices.map((inv) => {
                    const paid = Number(inv.amountPaid) || 0;
                    const rem = Math.max(0, Number(inv.grandTotal || 0) - paid);
                    return (
                      <tr key={inv.id}>
                        <td className="py-2.5 px-3 font-mono font-bold text-[#2877B8]">{inv.invoiceNumber}</td>
                        <td className="py-2.5 px-3 font-mono text-gray-600">{inv.issueDate}</td>
                        <td className="py-2.5 px-3">{inv.status}</td>
                        <td className="py-2.5 px-3 text-end font-mono">{formatCurrency(inv.grandTotal, inv.currency)}</td>
                        <td className="py-2.5 px-3 text-end font-mono text-[#1EB25A]">{formatCurrency(paid, inv.currency)}</td>
                        <td className="py-2.5 px-3 text-end font-mono font-bold">{formatCurrency(rem, inv.currency)}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Footer Seal + QR */}
          <div className="mt-10 pt-6 border-t border-gray-300 flex flex-col sm:flex-row justify-between items-start sm:items-end gap-6 text-xs text-gray-600">
            <div>
              <div className="inline-block border-2 border-dashed border-[#2877B8]/50 rounded-lg px-3 py-1.5 mb-3 text-[10px] font-bold text-[#101C2C]">
                {settings?.officialSealText || 'FLOW LINES — ADEN HQ · OFFICIAL SEAL'}
              </div>
              <p className="font-bold text-[#101C2C]">
                {isAr ? 'سليم العبسي — المدير التنفيذي (CEO)' : 'Saleem Alabsi — Chief Executive Officer (CEO)'}
              </p>
              <div className="flex items-center gap-1.5 text-[11px] text-gray-500 mt-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#149D96]" />
                <span>{isAr ? 'معتمد من الإدارة المالية — شركة فلو لاينز' : 'Verified by FLOW LINES Finance Control'}</span>
              </div>
            </div>
            {invoices[0]?.invoiceNumber && (
              <DocumentQrBadge docCode={invoices[0].invoiceNumber} lang={lang} size={68} />
            )}
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
