import React, { useState, useEffect } from 'react';
import {
  InvoiceRecord,
  PaymentReceiptRecord,
  CompanySettings,
} from '../../types';
import { formatCurrency } from '../../utils/procurementLogic';
import { summarizeInvoicePayments } from '../../utils/operationsLogic';
import { PrintableReceiptVoucher } from './PrintableReceiptVoucher';
import {
  Receipt,
  Plus,
  Printer,
  Truck,
  XCircle,
  CheckCircle2,
} from 'lucide-react';

interface InvoicePaymentsModalProps {
  invoice: InvoiceRecord;
  settings?: CompanySettings | null;
  isAr: boolean;
  getAuthHeaders: () => Record<string, string>;
  onClose: () => void;
  onUpdated: () => Promise<void> | void;
  onNotification: (msg: string) => void;
}

const INVOICE_STATUS_LABELS: Record<string, { ar: string; en: string }> = {
  Draft: { ar: 'مسودة', en: 'Draft' },
  Issued: { ar: 'صادرة', en: 'Issued' },
  'Partially Paid': { ar: 'مدفوعة جزئياً', en: 'Partially Paid' },
  Paid: { ar: 'مدفوعة بالكامل', en: 'Paid' },
  Overdue: { ar: 'متأخرة السداد', en: 'Overdue' },
  Cancelled: { ar: 'ملغاة', en: 'Cancelled' },
};

export const InvoicePaymentsModal: React.FC<InvoicePaymentsModalProps> = ({
  invoice,
  settings,
  isAr,
  getAuthHeaders,
  onClose,
  onUpdated,
  onNotification,
}) => {
  const [liveInvoice, setLiveInvoice] = useState<InvoiceRecord>(invoice);
  const [payAmount, setPayAmount] = useState<number>(0);
  const [payMethod, setPayMethod] = useState('Bank Transfer');
  const [payReference, setPayReference] = useState('');
  const [payDate, setPayDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [payNotes, setPayNotes] = useState('');
  const [submittingPayment, setSubmittingPayment] = useState(false);

  // Manual status / note override
  const [statusOverride, setStatusOverride] = useState(invoice.status);
  const [notesOverride, setNotesOverride] = useState(invoice.notes || '');
  const [savingMeta, setSavingMeta] = useState(false);

  // Print voucher state
  const [voucherModal, setVoucherModal] = useState<{
    mode: 'receipt' | 'delivery';
    receipt?: PaymentReceiptRecord | null;
  } | null>(null);

  useEffect(() => {
    setLiveInvoice(invoice);
    setStatusOverride(invoice.status);
    setNotesOverride(invoice.notes || '');
    const remaining = Math.max(0, (invoice.grandTotal || 0) - (invoice.amountPaid || 0));
    setPayAmount(remaining);
  }, [invoice]);

  const paymentSummary = summarizeInvoicePayments(
    liveInvoice.payments,
    liveInvoice.grandTotal,
    liveInvoice.status
  );
  const remainingDue = Math.max(0, (liveInvoice.grandTotal || 0) - (liveInvoice.amountPaid || 0));

  const handleAddPaymentReceipt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!Number.isFinite(payAmount) || payAmount <= 0) return;

    setSubmittingPayment(true);
    try {
      const res = await fetch(`/api/invoices/${liveInvoice.id}/payments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          amount: payAmount,
          method: payMethod,
          reference: payReference,
          paidAt: payDate,
          notes: payNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to record payment');
      setLiveInvoice(data.invoice);
      setStatusOverride(data.invoice.status);
      setPayReference('');
      setPayNotes('');
      const newRem = Math.max(0, (data.invoice.grandTotal || 0) - (data.invoice.amountPaid || 0));
      setPayAmount(newRem);
      onNotification(
        isAr
          ? `تم تسجيل الدفعة وإصدار سند القبض ${data.receipt.receiptNumber} بنجاح.`
          : `Payment recorded & Receipt ${data.receipt.receiptNumber} issued.`
      );
      await onUpdated();
    } catch (err: any) {
      onNotification(`${isAr ? 'خطأ:' : 'Error:'} ${err?.message || 'Payment failed'}`);
    } finally {
      setSubmittingPayment(false);
    }
  };

  const handleSaveStatusUpdate = async () => {
    setSavingMeta(true);
    try {
      const res = await fetch(`/api/invoices/${liveInvoice.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          status: statusOverride,
          notes: notesOverride,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Update failed');
      setLiveInvoice(data.invoice);
      onNotification(isAr ? 'تم تحديث حالة الفاتورة بنجاح.' : 'Invoice status updated.');
      await onUpdated();
    } catch (err: any) {
      onNotification(`${isAr ? 'خطأ:' : 'Error:'} ${err?.message || 'Update failed'}`);
    } finally {
      setSavingMeta(false);
    }
  };

  return (
    <>
      {voucherModal && (
        <PrintableReceiptVoucher
          mode={voucherModal.mode}
          invoice={liveInvoice}
          receipt={voucherModal.receipt}
          settings={settings}
          lang={isAr ? 'ar' : 'en'}
          onClose={() => setVoucherModal(null)}
        />
      )}

      <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
        <div className="w-full max-w-2xl bg-white dark:bg-[#17283D] text-[#17212B] dark:text-white rounded-xl shadow-2xl border border-[#E3E8ED] dark:border-[#243A56] p-6 space-y-5 my-8 max-h-[90vh] overflow-y-auto text-xs">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E3E8ED] dark:border-[#243A56]">
            <div>
              <span className="font-mono font-bold text-[#2877B8] dark:text-[#63B3ED] text-sm">
                {liveInvoice.invoiceNumber}
              </span>
              <h3 className="font-bold text-base">
                {isAr ? 'إدارة الدفعات وسندات القبض وإذن التسليم' : 'Installment Ledger, Receipts & Delivery Note'}
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setVoucherModal({ mode: 'delivery' })}
                className="px-3 py-1.5 rounded-lg bg-[#101C2C] hover:bg-black text-white font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Truck className="w-3.5 h-3.5 text-[#00A4E4]" />
                <span>{isAr ? 'طباعة إذن تسليم' : 'Delivery Note'}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded hover:bg-gray-200 dark:hover:bg-gray-700 cursor-pointer"
              >
                <XCircle className="w-5 h-5 text-gray-500" />
              </button>
            </div>
          </div>

          {/* Summary Strip */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 rounded-lg bg-[#F6F8FA] dark:bg-[#101C2C] border border-[#E3E8ED] dark:border-[#243A56]">
              <span className="text-slate-500 block">{isAr ? 'قيمة الفاتورة' : 'Grand Total'}</span>
              <span className="font-mono font-extrabold text-sm text-[#101C2C] dark:text-white">
                {formatCurrency(liveInvoice.grandTotal, liveInvoice.currency)}
              </span>
            </div>
            <div className="p-3 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-700/40">
              <span className="text-emerald-700 dark:text-emerald-300 block">{isAr ? 'إجمالي المحصل' : 'Collected'}</span>
              <span className="font-mono font-extrabold text-sm text-emerald-700 dark:text-emerald-300">
                {formatCurrency(liveInvoice.amountPaid || paymentSummary.amountPaid, liveInvoice.currency)}
              </span>
            </div>
            <div className="p-3 rounded-lg bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-700/40">
              <span className="text-amber-800 dark:text-amber-300 block">{isAr ? 'المتبقي للتحصيل' : 'Remaining'}</span>
              <span className="font-mono font-extrabold text-sm text-[#E52521] dark:text-amber-300">
                {formatCurrency(remainingDue, liveInvoice.currency)}
              </span>
            </div>
          </div>

          {/* Installment Payments History */}
          <div className="space-y-2">
            <h4 className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
              <Receipt className="w-4 h-4 text-[#149D96]" />
              <span>{isAr ? 'سجل الدفعات وسندات القبض الصادرة:' : 'Recorded Receipts Ledger:'}</span>
            </h4>

            {(liveInvoice.payments || []).length === 0 ? (
              <div className="p-4 rounded-lg bg-[#F6F8FA] dark:bg-[#101C2C] text-center text-slate-500">
                {isAr ? 'لا توجد سندات قبض مسجلة لهذه الفاتورة بعد.' : 'No payment receipts recorded yet.'}
              </div>
            ) : (
              <div className="space-y-2">
                {(liveInvoice.payments || []).map((rcp) => (
                  <div
                    key={rcp.id}
                    className="p-3 rounded-lg bg-[#F6F8FA] dark:bg-[#101C2C] border border-[#E3E8ED] dark:border-[#243A56] flex flex-wrap items-center justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-[#2877B8] dark:text-[#63B3ED]">
                          {rcp.receiptNumber}
                        </span>
                        <span className="font-mono font-extrabold text-emerald-600 dark:text-emerald-400">
                          {formatCurrency(rcp.amount, liveInvoice.currency)}
                        </span>
                        <span className="text-slate-500">· {rcp.method}</span>
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                        {rcp.paidAt} {rcp.reference ? `· Ref: ${rcp.reference}` : ''}{' '}
                        {rcp.notes ? `· ${rcp.notes}` : ''}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setVoucherModal({ mode: 'receipt', receipt: rcp })}
                      className="px-2.5 py-1.5 rounded bg-white dark:bg-[#17283D] border border-[#E3E8ED] dark:border-[#243A56] hover:border-[#2877B8] font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5 text-[#2877B8]" />
                      <span>{isAr ? 'طباعة سند قبض' : 'Print Receipt'}</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Add New Installment Receipt */}
          <form
            onSubmit={handleAddPaymentReceipt}
            className="p-4 rounded-xl bg-[#F6F8FA] dark:bg-[#101C2C] border border-[#E3E8ED] dark:border-[#243A56] space-y-3"
          >
            <h4 className="font-bold text-[#101C2C] dark:text-white flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-[#149D96]" />
              <span>{isAr ? 'تسجيل دفعة جديدة وإصدار سند قبض (FL-RCP)' : 'Record New Installment Payment'}</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <div>
                <label className="block mb-1 text-slate-600 dark:text-slate-300 font-medium">
                  {isAr ? 'المبلغ المحصل *' : 'Amount *'}
                </label>
                <input
                  type="number"
                  required
                  min="0.01"
                  step="0.01"
                  value={payAmount}
                  onChange={(e) => setPayAmount(Number(e.target.value))}
                  className="w-full px-2.5 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D] font-mono"
                />
              </div>

              <div>
                <label className="block mb-1 text-slate-600 dark:text-slate-300 font-medium">
                  {isAr ? 'طريقة الدفع' : 'Method'}
                </label>
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value)}
                  className="w-full px-2.5 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                >
                  <option value="Bank Transfer">{isAr ? 'تحويل بنكي' : 'Bank Transfer'}</option>
                  <option value="Cash">{isAr ? 'نقدي (صندوق الشركة)' : 'Cash'}</option>
                  <option value="Kuraimi / Exchange">{isAr ? 'الكريمي / شركة صرافة' : 'Exchange / Kuraimi'}</option>
                  <option value="Check">{isAr ? 'شيك مصدق' : 'Certified Check'}</option>
                </select>
              </div>

              <div>
                <label className="block mb-1 text-slate-600 dark:text-slate-300 font-medium">
                  {isAr ? 'مرجع الحوالة / السند' : 'Transfer Ref'}
                </label>
                <input
                  type="text"
                  value={payReference}
                  onChange={(e) => setPayReference(e.target.value)}
                  placeholder="SWIFT / TRX-..."
                  className="w-full px-2.5 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D] font-mono"
                />
              </div>

              <div>
                <label className="block mb-1 text-slate-600 dark:text-slate-300 font-medium">
                  {isAr ? 'التاريخ' : 'Date'}
                </label>
                <input
                  type="date"
                  value={payDate}
                  onChange={(e) => setPayDate(e.target.value)}
                  className="w-full px-2.5 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D] font-mono"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={payNotes}
                onChange={(e) => setPayNotes(e.target.value)}
                placeholder={isAr ? 'ملاحظات الدفعة (مثلاً: دفعة أولى 50% تعميد توريد)' : 'Installment notes...'}
                className="flex-1 px-2.5 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
              />
              <button
                type="submit"
                disabled={submittingPayment || payAmount <= 0}
                className="px-4 py-2 rounded bg-[#149D96] hover:bg-[#0F7F7A] text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{submittingPayment ? '...' : isAr ? 'حفظ الدفعة وإصدار السند' : 'Record Receipt'}</span>
              </button>
            </div>
          </form>

          {/* Status & Notes Override */}
          <div className="pt-3 border-t border-[#E3E8ED] dark:border-[#243A56] grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-4">
              <label className="block mb-1 font-medium">{isAr ? 'حالة الفاتورة' : 'Invoice Status'}</label>
              <select
                value={statusOverride}
                onChange={(e) => setStatusOverride(e.target.value as any)}
                className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#101C2C]"
              >
                {Object.keys(INVOICE_STATUS_LABELS).map((k) => (
                  <option key={k} value={k}>
                    {isAr ? INVOICE_STATUS_LABELS[k].ar : INVOICE_STATUS_LABELS[k].en}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-5">
              <label className="block mb-1 font-medium">{isAr ? 'ملاحظات التحصيل' : 'Billing Notes'}</label>
              <input
                type="text"
                value={notesOverride}
                onChange={(e) => setNotesOverride(e.target.value)}
                className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#101C2C]"
              />
            </div>
            <div className="sm:col-span-3">
              <button
                type="button"
                disabled={savingMeta}
                onClick={handleSaveStatusUpdate}
                className="w-full py-2 px-3 rounded bg-[#2877B8] hover:bg-[#1F649E] text-white font-semibold cursor-pointer disabled:opacity-50"
              >
                {savingMeta ? '...' : isAr ? 'حفظ الحالة' : 'Save Status'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
