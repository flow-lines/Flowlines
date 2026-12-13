import React, { useState, useEffect } from 'react';
import { PurchaseOrderRecord, SupplierRecord, CompanySettings } from '../../types';
import { formatCurrency } from '../../utils/procurementLogic';
import { PrintablePurchaseOrder } from './PrintablePurchaseOrder';
import {
  ShoppingCart,
  Plus,
  Printer,
  Trash2,
  XCircle,
  FileSpreadsheet,
} from 'lucide-react';

export interface PurchaseOrderPrefill {
  requestId: string;
  requestRef: string;
  supplierId?: string | null;
  supplierName: string;
  supplierEmail?: string;
  supplierPhone?: string;
  currency: string;
  description: string;
  unitPrice: number;
}

interface PurchaseOrdersPanelProps {
  isAr: boolean;
  purchaseOrders: PurchaseOrderRecord[];
  suppliers: SupplierRecord[];
  settings?: CompanySettings | null;
  prefill?: PurchaseOrderPrefill | null;
  onClearPrefill?: () => void;
  getAuthHeaders: () => Record<string, string>;
  onRefresh: () => Promise<void> | void;
  onNotification: (msg: string) => void;
  onExportCsv: (
    filename: string,
    headers: string[],
    rows: (string | number | null | undefined)[][]
  ) => void;
}

const PO_STATUS_LABELS: Record<string, { ar: string; en: string }> = {
  Draft: { ar: 'مسودة', en: 'Draft' },
  Issued: { ar: 'صادر للمورد', en: 'Issued' },
  Confirmed: { ar: 'مؤكد من المورد', en: 'Confirmed' },
  Delivered: { ar: 'تم التسليم', en: 'Delivered' },
  Cancelled: { ar: 'ملغى', en: 'Cancelled' },
};

export const PurchaseOrdersPanel: React.FC<PurchaseOrdersPanelProps> = ({
  isAr,
  purchaseOrders,
  suppliers,
  settings,
  prefill,
  onClearPrefill,
  getAuthHeaders,
  onRefresh,
  onNotification,
  onExportCsv,
}) => {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [printablePo, setPrintablePo] = useState<PurchaseOrderRecord | null>(null);

  const [requestId, setRequestId] = useState('');
  const [requestRef, setRequestRef] = useState('');
  const [supplierId, setSupplierId] = useState('');
  const [supplierName, setSupplierName] = useState('');
  const [supplierEmail, setSupplierEmail] = useState('');
  const [supplierPhone, setSupplierPhone] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('Khormaksar, Aden, Yemen');
  const [paymentTerms, setPaymentTerms] = useState('50% Advance / 50% Upon Delivery');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<
    { description: string; quantity: number; unit: string; unitPrice: number }[]
  >([{ description: '', quantity: 1, unit: 'Units', unitPrice: 0 }]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!prefill) return;
    setRequestId(prefill.requestId || '');
    setRequestRef(prefill.requestRef || '');
    setSupplierId(prefill.supplierId || '');
    setSupplierName(prefill.supplierName || '');
    setSupplierEmail(prefill.supplierEmail || '');
    setSupplierPhone(prefill.supplierPhone || '');
    setCurrency(prefill.currency || 'USD');
    setItems([
      {
        description: prefill.description || '',
        quantity: 1,
        unit: 'Lot',
        unitPrice: prefill.unitPrice || 0,
      },
    ]);
    setShowCreateModal(true);
    onClearPrefill?.();
  }, [prefill, onClearPrefill]);

  const handlePickSupplier = (supId: string) => {
    setSupplierId(supId);
    const match = suppliers.find((s) => s.id === supId);
    if (match) {
      setSupplierName(match.companyName);
      setSupplierEmail(match.email);
      setSupplierPhone(match.phone);
      if (match.paymentTerms) setPaymentTerms(match.paymentTerms);
    }
  };

  const handleCreatePo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierName.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/purchase-orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          requestId: requestId || null,
          requestRef: requestRef || null,
          supplierId: supplierId || null,
          supplierName: supplierName.trim(),
          supplierEmail: supplierEmail.trim(),
          supplierPhone: supplierPhone.trim(),
          currency,
          expectedDeliveryDate,
          deliveryAddress,
          paymentTerms,
          notes,
          status: 'Issued',
          items,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'PO creation failed');
      setShowCreateModal(false);
      setRequestId('');
      setRequestRef('');
      setSupplierId('');
      setSupplierName('');
      setSupplierEmail('');
      setSupplierPhone('');
      setNotes('');
      setItems([{ description: '', quantity: 1, unit: 'Units', unitPrice: 0 }]);
      onNotification(
        isAr
          ? `تم إصدار أمر الشراء ${data.purchaseOrder.poNumber} للمورد وحفظ تكلفته في الصفقة.`
          : `Purchase Order ${data.purchaseOrder.poNumber} issued.`
      );
      await onRefresh();
      setPrintablePo(data.purchaseOrder);
    } catch (err: any) {
      onNotification(`${isAr ? 'خطأ:' : 'Error:'} ${err?.message || 'PO failed'}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (poId: string, status: string) => {
    try {
      const res = await fetch(`/api/purchase-orders/${poId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error('Update failed');
      onNotification(isAr ? 'تم تحديث حالة أمر الشراء.' : 'PO status updated.');
      await onRefresh();
    } catch (err: any) {
      onNotification(`${isAr ? 'خطأ:' : 'Error:'} ${err?.message || 'Update failed'}`);
    }
  };

  const handleDeletePo = async (poId: string) => {
    try {
      await fetch(`/api/purchase-orders/${poId}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      onNotification(isAr ? 'تم حذف أمر الشراء.' : 'Purchase order deleted.');
      await onRefresh();
    } catch (err: any) {
      onNotification(`${isAr ? 'خطأ:' : 'Error:'} ${err?.message || 'Delete failed'}`);
    }
  };

  return (
    <div className="space-y-6 text-xs">
      {printablePo && (
        <PrintablePurchaseOrder
          purchaseOrder={printablePo}
          settings={settings}
          lang={isAr ? 'ar' : 'en'}
          onClose={() => setPrintablePo(null)}
        />
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-[#101C2C] dark:text-white flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-[#149D96]" />
            <span>{isAr ? 'أوامر الشراء الصادرة للموردين (PO)' : 'Supplier Purchase Orders (PO)'}</span>
          </h3>
          <p className="text-gray-500">
            {isAr
              ? 'إصدار أوامر شراء رسمية للموردين مع ربط تلقائي بتكلفة الشراء في حاسبة أرباح الصفقات.'
              : 'Issue official vendor purchase orders with automatic Deal Cost synchronization.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              onExportCsv(
                `flowlines-purchase-orders-${new Date().toISOString().split('T')[0]}.csv`,
                ['PO Number', 'Supplier', 'Linked Request', 'Currency', 'Total Amount', 'Expected Delivery', 'Status'],
                purchaseOrders.map((p) => [
                  p.poNumber,
                  p.supplierName,
                  p.requestRef || '',
                  p.currency,
                  p.totalAmount,
                  p.expectedDeliveryDate || '',
                  p.status,
                ])
              )
            }
            className="px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D] text-gray-700 dark:text-gray-200 hover:border-[#2877B8] flex items-center gap-1.5 font-semibold cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-[#149D96]" />
            <span>{isAr ? 'تصدير CSV' : 'Export CSV'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2 bg-[#2877B8] hover:bg-[#1F649E] text-white rounded font-semibold flex items-center gap-2 cursor-pointer shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>{isAr ? 'إصدار أمر شراء جديد' : 'Issue Purchase Order'}</span>
          </button>
        </div>
      </div>

      {/* Mobile Portrait Card Stack */}
      <div className="md:hidden space-y-3">
        {purchaseOrders.length === 0 ? (
          <div className="bg-white dark:bg-[#17283D] rounded-xl border border-[#E3E8ED] dark:border-[#243A56] p-8 text-center text-gray-500">
            {isAr
              ? 'لم يتم إصدار أوامر شراء للموردين بعد.'
              : 'No purchase orders issued yet.'}
          </div>
        ) : (
          purchaseOrders.map((po) => (
            <div
              key={`mob-${po.id}`}
              className="bg-white dark:bg-[#17283D] rounded-xl border border-[#E3E8ED] dark:border-[#243A56] p-4 space-y-3 shadow-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono font-bold text-[#2877B8] dark:text-[#63B3ED] block">
                    {po.poNumber}
                  </span>
                  <span className="font-bold text-sm text-gray-900 dark:text-white block mt-0.5">
                    {po.supplierName}
                  </span>
                </div>
                <span className="font-mono font-bold text-sm tabular-nums text-gray-900 dark:text-white">
                  {formatCurrency(po.totalAmount, po.currency)}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-gray-500 font-mono">
                <span>{po.requestRef || (isAr ? 'مباشر' : 'Direct')}</span>
                {po.expectedDeliveryDate && <span>· {po.expectedDeliveryDate}</span>}
              </div>

              <div className="pt-2 border-t border-[#E3E8ED] dark:border-[#243A56] flex items-center justify-between gap-2">
                <select
                  value={po.status}
                  onChange={(e) => handleStatusChange(po.id, e.target.value)}
                  className="px-2.5 py-2 min-h-[40px] rounded border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C] text-xs font-semibold"
                >
                  {Object.keys(PO_STATUS_LABELS).map((k) => (
                    <option key={k} value={k}>
                      {isAr ? PO_STATUS_LABELS[k].ar : PO_STATUS_LABELS[k].en}
                    </option>
                  ))}
                </select>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPrintablePo(po)}
                    className="px-3 min-h-[40px] bg-gray-100 dark:bg-[#101C2C] rounded border border-gray-300 dark:border-gray-700 font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5 text-[#2877B8]" />
                    <span>{isAr ? 'طباعة' : 'Print'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeletePo(po.id)}
                    className="p-2 min-h-[40px] min-w-[40px] flex items-center justify-center text-gray-400 hover:text-red-500 cursor-pointer"
                    title={isAr ? 'حذف' : 'Delete'}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block bg-white dark:bg-[#17283D] rounded-xl border border-[#E3E8ED] dark:border-[#243A56] overflow-x-auto shadow-xs">
        <table className={`w-full ${isAr ? 'text-right' : 'text-left'} text-xs`}>
          <thead className="bg-[#101C2C] text-white">
            <tr>
              <th className="py-3 px-4 font-semibold">{isAr ? 'رقم أمر الشراء' : 'PO #'}</th>
              <th className="py-3 px-4 font-semibold">{isAr ? 'المورد' : 'Supplier'}</th>
              <th className="py-3 px-4 font-semibold">{isAr ? 'الطلب المرتبط' : 'Linked Request'}</th>
              <th className="py-3 px-4 font-semibold">{isAr ? 'موعد التسليم' : 'Expected Date'}</th>
              <th className="py-3 px-4 font-semibold text-end">{isAr ? 'إجمالي التكلفة' : 'Total Cost'}</th>
              <th className="py-3 px-4 font-semibold">{isAr ? 'الحالة' : 'Status'}</th>
              <th className="py-3 px-4 font-semibold text-end">{isAr ? 'إجراءات' : 'Actions'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E3E8ED] dark:divide-[#243A56]">
            {purchaseOrders.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-gray-500">
                  {isAr
                    ? 'لم يتم إصدار أوامر شراء للموردين بعد. يمكنك إصدار أمر شراء من هنا أو مباشرة من داخل صندوق الطلبات.'
                    : 'No purchase orders issued yet.'}
                </td>
              </tr>
            ) : (
              purchaseOrders.map((po) => (
                <tr key={po.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/40">
                  <td className="py-3 px-4 font-mono font-bold text-[#2877B8] dark:text-[#63B3ED]">
                    {po.poNumber}
                  </td>
                  <td className="py-3 px-4">
                    <span className="font-bold text-gray-900 dark:text-white block">{po.supplierName}</span>
                    {po.supplierPhone && <span className="text-[11px] text-gray-500 font-mono">{po.supplierPhone}</span>}
                  </td>
                  <td className="py-3 px-4 font-mono text-gray-500">
                    {po.requestRef || (isAr ? 'مباشر' : 'Direct')}
                  </td>
                  <td className="py-3 px-4 font-mono text-gray-500">{po.expectedDeliveryDate || '—'}</td>
                  <td className="py-3 px-4 text-end font-mono font-bold tabular-nums">
                    {formatCurrency(po.totalAmount, po.currency)}
                  </td>
                  <td className="py-3 px-4">
                    <select
                      value={po.status}
                      onChange={(e) => handleStatusChange(po.id, e.target.value)}
                      className="px-2 py-1 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C] text-[11px] font-semibold"
                    >
                      {Object.keys(PO_STATUS_LABELS).map((k) => (
                        <option key={k} value={k}>
                          {isAr ? PO_STATUS_LABELS[k].ar : PO_STATUS_LABELS[k].en}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3 px-4 text-end">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPrintablePo(po)}
                        className="px-2.5 py-1 bg-gray-100 hover:bg-gray-200 dark:bg-[#101C2C] dark:hover:bg-gray-800 rounded border border-gray-300 dark:border-gray-700 font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5 text-[#2877B8]" />
                        <span>{isAr ? 'طباعة' : 'Print'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePo(po.id)}
                        className="p-1.5 text-gray-400 hover:text-red-500 cursor-pointer"
                        title={isAr ? 'حذف' : 'Delete'}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Create PO Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-2xl bg-white dark:bg-[#17283D] rounded-xl shadow-2xl border border-[#E3E8ED] dark:border-[#243A56] p-6 space-y-4 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#E3E8ED] dark:border-[#243A56]">
              <div>
                <h3 className="text-base font-bold">
                  {isAr ? 'إصدار أمر شراء رسمي للمورد (PO)' : 'Issue Supplier Purchase Order'}
                </h3>
                {requestRef && (
                  <span className="text-[11px] font-mono text-[#149D96]">
                    {isAr ? 'مرتبط بالطلب:' : 'Linked Request:'} {requestRef}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreatePo} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1 font-medium">
                    {isAr ? 'اختيار سريع من سجل الموردين' : 'Pick Approved Supplier'}
                  </label>
                  <select
                    value={supplierId}
                    onChange={(e) => handlePickSupplier(e.target.value)}
                    className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#101C2C]"
                  >
                    <option value="">{isAr ? '-- إدخال يدوي أو اختر مورداً --' : '-- Manual or pick supplier --'}</option>
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.companyName} ({s.city})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block mb-1 font-medium">{isAr ? 'اسم شركة المورد *' : 'Supplier Name *'}</label>
                  <input
                    type="text"
                    required
                    value={supplierName}
                    onChange={(e) => setSupplierName(e.target.value)}
                    className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#101C2C]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block mb-1 font-medium">{isAr ? 'هاتف المورد' : 'Supplier Phone'}</label>
                  <input
                    type="text"
                    value={supplierPhone}
                    onChange={(e) => setSupplierPhone(e.target.value)}
                    className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#101C2C]"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-medium">{isAr ? 'العملة' : 'Currency'}</label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#101C2C]"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="SAR">SAR</option>
                    <option value="AED">AED</option>
                    <option value="EUR">EUR (€)</option>
                  </select>
                </div>
                <div>
                  <label className="block mb-1 font-medium">{isAr ? 'تاريخ التسليم المتوقع' : 'Expected Delivery'}</label>
                  <input
                    type="date"
                    value={expectedDeliveryDate}
                    onChange={(e) => setExpectedDeliveryDate(e.target.value)}
                    className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#101C2C] font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1 font-medium">{isAr ? 'عنوان التسليم' : 'Delivery Address'}</label>
                  <input
                    type="text"
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#101C2C]"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-medium">{isAr ? 'شروط الدفع للمورد' : 'Payment Terms'}</label>
                  <input
                    type="text"
                    value={paymentTerms}
                    onChange={(e) => setPaymentTerms(e.target.value)}
                    className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#101C2C]"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold">{isAr ? 'أصناف وبنود الشراء' : 'Purchase Order Items'}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setItems([...items, { description: '', quantity: 1, unit: 'Units', unitPrice: 0 }])
                    }
                    className="text-[#2877B8] dark:text-[#63B3ED] font-semibold hover:underline cursor-pointer"
                  >
                    {isAr ? '+ إضافة صنف' : '+ Add Item'}
                  </button>
                </div>

                {items.map((it, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 p-2 rounded bg-[#F6F8FA] dark:bg-[#101C2C] items-center">
                    <div className="col-span-6">
                      <input
                        type="text"
                        required
                        placeholder={isAr ? 'وصف البند والمواصفة' : 'Item description'}
                        value={it.description}
                        onChange={(e) => {
                          const next = [...items];
                          next[idx].description = e.target.value;
                          setItems(next);
                        }}
                        className="w-full px-2 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                      />
                    </div>
                    <div className="col-span-2">
                      <input
                        type="number"
                        min="1"
                        placeholder={isAr ? 'الكمية' : 'Qty'}
                        value={it.quantity}
                        onChange={(e) => {
                          const next = [...items];
                          next[idx].quantity = Number(e.target.value);
                          setItems(next);
                        }}
                        className="w-full px-2 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D] font-mono"
                      />
                    </div>
                    <div className="col-span-3">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder={isAr ? 'سعر التكلفة' : 'Cost'}
                        value={it.unitPrice}
                        onChange={(e) => {
                          const next = [...items];
                          next[idx].unitPrice = Number(e.target.value);
                          setItems(next);
                        }}
                        className="w-full px-2 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D] font-mono"
                      />
                    </div>
                    <div className="col-span-1 text-center">
                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setItems(items.filter((_, i) => i !== idx))}
                          className="text-red-500 cursor-pointer"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div>
                <label className="block mb-1 font-medium">{isAr ? 'تعليمات التوريد' : 'PO Notes'}</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full p-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#101C2C]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#E3E8ED] dark:border-[#243A56]">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-gray-500 cursor-pointer"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-[#149D96] hover:bg-[#0F7F7A] text-white rounded font-bold cursor-pointer disabled:opacity-50"
                >
                  {submitting ? '...' : isAr ? 'حفظ وإصدار أمر الشراء للطباعة' : 'Issue Purchase Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
