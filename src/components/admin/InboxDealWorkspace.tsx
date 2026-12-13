import React, { useState, useEffect } from 'react';
import {
  ProcurementRequest,
  QuotationRecord,
  SupplierQuoteEntry,
  SupplierRecord,
} from '../../types';
import {
  buildBlindSupplierRfqText,
  calculateDealProfitability,
  normalizeWhatsAppDigits,
} from '../../utils/operationsLogic';
import { copyTextWithFallback } from '../../utils/shareUtils';
import { formatCurrency } from '../../utils/procurementLogic';
import { getLowestSupplierBid } from '../../utils/serviceCatalogLogic';
import {
  Calculator,
  Copy,
  Check,
  MessageCircle,
  Plus,
  ShoppingCart,
  Trash2,
  TrendingUp,
} from 'lucide-react';

interface InboxDealWorkspaceProps {
  isAr: boolean;
  request: ProcurementRequest;
  serviceTitle: string;
  suppliers: SupplierRecord[];
  linkedQuote: QuotationRecord | null;
  onSaveDealData: (patch: {
    supplierQuotes?: SupplierQuoteEntry[];
    dealCosts?: {
      supplierCost: number;
      freightCost: number;
      customsCost: number;
      otherCost: number;
      currency: string;
      notes?: string;
    };
  }) => Promise<boolean>;
  onCreatePurchaseOrder: (prefill: {
    requestId: string;
    requestRef: string;
    supplierId?: string | null;
    supplierName: string;
    supplierEmail?: string;
    supplierPhone?: string;
    currency: string;
    description: string;
    unitPrice: number;
  }) => void;
}

export const InboxDealWorkspace: React.FC<InboxDealWorkspaceProps> = ({
  isAr,
  request,
  serviceTitle,
  suppliers,
  linkedQuote,
  onSaveDealData,
  onCreatePurchaseOrder,
}) => {
  const [rfqCopied, setRfqCopied] = useState(false);
  const [selectedSupplierId, setSelectedSupplierId] = useState('');

  // Supplier quote quick-add inputs
  const [quoteVendorName, setQuoteVendorName] = useState('');
  const [quoteCost, setQuoteCost] = useState<number | ''>('');
  const [quoteLeadDays, setQuoteLeadDays] = useState<number | ''>('');
  const [quoteNotes, setQuoteNotes] = useState('');

  // Deal Costs (P&L) inputs
  const [costCurrency, setCostCurrency] = useState(request.dealCosts?.currency || linkedQuote?.currency || 'USD');
  const [supplierCost, setSupplierCost] = useState<number>(request.dealCosts?.supplierCost || 0);
  const [freightCost, setFreightCost] = useState<number>(request.dealCosts?.freightCost || 0);
  const [customsCost, setCustomsCost] = useState<number>(request.dealCosts?.customsCost || 0);
  const [otherCost, setOtherCost] = useState<number>(request.dealCosts?.otherCost || 0);
  const [savingCosts, setSavingCosts] = useState(false);

  useEffect(() => {
    setCostCurrency(request.dealCosts?.currency || linkedQuote?.currency || 'USD');
    setSupplierCost(request.dealCosts?.supplierCost || 0);
    setFreightCost(request.dealCosts?.freightCost || 0);
    setCustomsCost(request.dealCosts?.customsCost || 0);
    setOtherCost(request.dealCosts?.otherCost || 0);
    setSelectedSupplierId('');
    setQuoteVendorName('');
    setQuoteCost('');
    setQuoteLeadDays('');
    setQuoteNotes('');
  }, [request.id, request.dealCosts, linkedQuote?.currency]);

  const supplierQuotes = request.supplierQuotes || [];
  const chosenSupplier = suppliers.find((s) => s.id === selectedSupplierId) || null;

  const blindRfqText = buildBlindSupplierRfqText({
    referenceNumber: request.referenceNumber,
    serviceTitle,
    requirements: request.requirements,
    quantity: request.quantity,
    unitOfMeasurement: request.unitOfMeasurement,
    deliveryCity: request.city,
    deliveryCountry: request.country,
    requiredDeliveryDate: request.requiredDeliveryDate,
    additionalInstructions: request.additionalInstructions,
    isAr,
  });

  const handleCopyBlindRfq = async () => {
    const ok = await copyTextWithFallback(blindRfqText);
    if (ok) {
      setRfqCopied(true);
      setTimeout(() => setRfqCopied(false), 2000);
    }
  };

  const handleAddSupplierQuote = async () => {
    const name = quoteVendorName.trim() || chosenSupplier?.companyName || '';
    const costNum = Number(quoteCost);
    if (!name || !Number.isFinite(costNum) || costNum <= 0) return;

    const entry: SupplierQuoteEntry = {
      id: `sq-${Date.now()}`,
      supplierId: chosenSupplier?.id || null,
      supplierName: name,
      currency: costCurrency,
      quotedCost: costNum,
      leadTimeDays: quoteLeadDays ? Number(quoteLeadDays) : null,
      notes: quoteNotes.trim(),
      selected: supplierQuotes.length === 0,
      createdAt: new Date().toISOString(),
    };

    const nextQuotes = [entry, ...supplierQuotes];
    const ok = await onSaveDealData({ supplierQuotes: nextQuotes });
    if (ok) {
      setQuoteVendorName('');
      setQuoteCost('');
      setQuoteLeadDays('');
      setQuoteNotes('');
      if (supplierQuotes.length === 0) {
        setSupplierCost(costNum);
      }
    }
  };

  const handleSelectSupplierQuote = async (quoteEntry: SupplierQuoteEntry) => {
    const nextQuotes = supplierQuotes.map((q) => ({
      ...q,
      selected: q.id === quoteEntry.id,
    }));
    setSupplierCost(quoteEntry.quotedCost);
    await onSaveDealData({
      supplierQuotes: nextQuotes,
      dealCosts: {
        supplierCost: quoteEntry.quotedCost,
        freightCost,
        customsCost,
        otherCost,
        currency: costCurrency,
      },
    });
  };

  const handleDeleteSupplierQuote = async (entryId: string) => {
    const nextQuotes = supplierQuotes.filter((q) => q.id !== entryId);
    await onSaveDealData({ supplierQuotes: nextQuotes });
  };

  const handleSaveCosts = async () => {
    setSavingCosts(true);
    try {
      await onSaveDealData({
        dealCosts: {
          supplierCost: Number(supplierCost) || 0,
          freightCost: Number(freightCost) || 0,
          customsCost: Number(customsCost) || 0,
          otherCost: Number(otherCost) || 0,
          currency: costCurrency,
        },
      });
    } finally {
      setSavingCosts(false);
    }
  };

  const sellingTotal = linkedQuote?.grandTotal || 0;
  const pnl = calculateDealProfitability(sellingTotal, {
    supplierCost,
    freightCost,
    customsCost,
    otherCost,
  });

  const supplierWaDigits = normalizeWhatsAppDigits(chosenSupplier?.phone);
  const supplierWaHref = supplierWaDigits
    ? `https://wa.me/${supplierWaDigits}?text=${encodeURIComponent(blindRfqText)}`
    : '';

  return (
    <div className="p-4 rounded-xl bg-white dark:bg-[#132235] border border-[#E3E8ED] dark:border-[#243A56] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E3E8ED] dark:border-[#243A56] pb-2.5">
        <div className="flex items-center gap-2 font-bold text-[#101C2C] dark:text-white text-xs">
          <TrendingUp className="w-4 h-4 text-[#149D96]" />
          <span>{isAr ? 'تسعير الموردين وحاسبة صافي الربح (Deal & RFQ)' : 'Supplier RFQ & Deal P&L'}</span>
        </div>

        <button
          type="button"
          onClick={() => {
            const selectedEntry = supplierQuotes.find((q) => q.selected) || supplierQuotes[0];
            onCreatePurchaseOrder({
              requestId: request.id,
              requestRef: request.referenceNumber,
              supplierId: selectedEntry?.supplierId || chosenSupplier?.id || null,
              supplierName: selectedEntry?.supplierName || chosenSupplier?.companyName || '',
              supplierEmail: chosenSupplier?.email || '',
              supplierPhone: chosenSupplier?.phone || '',
              currency: costCurrency,
              description: `${serviceTitle} — ${request.requirements.slice(0, 90)}`,
              unitPrice: supplierCost || selectedEntry?.quotedCost || 0,
            });
          }}
          className="px-2.5 py-1.5 rounded-lg bg-[#101C2C] hover:bg-black dark:bg-[#2877B8] dark:hover:bg-[#1F649E] text-white font-semibold flex items-center gap-1.5 text-[11px] cursor-pointer"
        >
          <ShoppingCart className="w-3.5 h-3.5" />
          <span>{isAr ? 'إصدار أمر شراء للمورد (PO)' : 'Issue Supplier PO'}</span>
        </button>
      </div>

      {/* Blind RFQ Dispatch Strip */}
      <div className="p-3 rounded-lg bg-[#F6F8FA] dark:bg-[#101C2C] border border-[#E3E8ED] dark:border-[#243A56] space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-bold text-[11px] text-slate-700 dark:text-slate-200">
            {isAr
              ? '1. استعلام تسعير للموردين (بدون كشف بيانات العميل):'
              : '1. Blind Technical RFQ Dispatch (Client identity hidden):'}
          </span>

          <div className="flex flex-wrap items-center gap-1.5">
            <select
              value={selectedSupplierId}
              onChange={(e) => {
                setSelectedSupplierId(e.target.value);
                const s = suppliers.find((x) => x.id === e.target.value);
                if (s && !quoteVendorName) setQuoteVendorName(s.companyName);
              }}
              className="px-2.5 py-1 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D] text-[11px]"
            >
              <option value="">{isAr ? 'اختر مورداً من السجل...' : 'Pick supplier...'}</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.companyName} ({s.city})
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleCopyBlindRfq}
              className="px-2.5 py-1 rounded bg-white dark:bg-[#17283D] border border-[#E3E8ED] dark:border-[#243A56] hover:border-[#2877B8] font-semibold flex items-center gap-1 text-[11px] cursor-pointer"
            >
              {rfqCopied ? <Check className="w-3 h-3 text-[#1EB25A]" /> : <Copy className="w-3 h-3 text-[#2877B8]" />}
              <span>{rfqCopied ? (isAr ? 'تم نسخ نص RFQ' : 'RFQ Copied') : isAr ? 'نسخ نص التسعير' : 'Copy Blind RFQ'}</span>
            </button>

            {supplierWaHref && (
              <a
                href={supplierWaHref}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1 rounded bg-[#1EB25A] hover:bg-[#17964B] text-white font-semibold flex items-center gap-1 text-[11px]"
              >
                <MessageCircle className="w-3 h-3" />
                <span>{isAr ? 'إرسال واتساب للمورد' : 'WhatsApp Supplier'}</span>
              </a>
            )}
          </div>
        </div>

        {/* Supplier Quote Comparison List & Quick Add */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-1">
          <input
            type="text"
            value={quoteVendorName}
            onChange={(e) => setQuoteVendorName(e.target.value)}
            placeholder={isAr ? 'اسم المورد' : 'Supplier name'}
            className="sm:col-span-4 px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
          />
          <input
            type="number"
            min="0"
            step="0.01"
            value={quoteCost}
            onChange={(e) => setQuoteCost(e.target.value === '' ? '' : Number(e.target.value))}
            placeholder={isAr ? 'تكلفة المورد' : 'Supplier cost'}
            className="sm:col-span-2 px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D] font-mono"
          />
          <input
            type="number"
            min="0"
            value={quoteLeadDays}
            onChange={(e) => setQuoteLeadDays(e.target.value === '' ? '' : Number(e.target.value))}
            placeholder={isAr ? 'أيام التوريد' : 'Days'}
            className="sm:col-span-2 px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D] font-mono"
          />
          <input
            type="text"
            value={quoteNotes}
            onChange={(e) => setQuoteNotes(e.target.value)}
            placeholder={isAr ? 'ملاحظات المورد' : 'Notes'}
            className="sm:col-span-2 px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
          />
          <button
            type="button"
            onClick={handleAddSupplierQuote}
            className="sm:col-span-2 px-2.5 py-1.5 rounded bg-[#149D96] hover:bg-[#0F7F7A] text-white font-semibold flex items-center justify-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isAr ? 'إضافة عرض' : 'Add'}</span>
          </button>
        </div>

        {supplierQuotes.length > 0 && (() => {
          const lowestBid = getLowestSupplierBid(supplierQuotes);
          return (
          <div className="space-y-1.5 pt-1">
            {supplierQuotes.map((sq) => {
              const isLowest = supplierQuotes.length > 1 && lowestBid?.id === sq.id;
              return (
              <div
                key={sq.id}
                className={`p-2 rounded-lg border flex flex-wrap items-center justify-between gap-2 text-[11px] ${
                  sq.selected
                    ? 'bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-700/50'
                    : isLowest
                    ? 'bg-sky-50/60 dark:bg-sky-950/20 border-sky-300 dark:border-sky-700/50'
                    : 'bg-white dark:bg-[#17283D] border-[#E3E8ED] dark:border-[#243A56]'
                }`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-slate-900 dark:text-white">{sq.supplierName}</span>
                  <span className="font-mono font-bold text-[#2877B8] dark:text-[#63B3ED] tabular-nums">
                    {formatCurrency(sq.quotedCost, sq.currency)}
                  </span>
                  {isLowest && (
                    <span className="text-[10px] font-bold text-[#1EB25A]">
                      · {isAr ? 'أقل سعر' : 'Lowest Bid'}
                    </span>
                  )}
                  {sq.leadTimeDays && (
                    <span className="text-slate-500 font-mono">
                      · {sq.leadTimeDays} {isAr ? 'يوم' : 'days'}
                    </span>
                  )}
                  {sq.notes && <span className="text-slate-500">· {sq.notes}</span>}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleSelectSupplierQuote(sq)}
                    className={`px-2 py-0.5 rounded font-semibold cursor-pointer ${
                      sq.selected
                        ? 'bg-[#1EB25A] text-white'
                        : 'bg-slate-100 dark:bg-[#101C2C] text-slate-700 dark:text-slate-200 hover:bg-[#149D96] hover:text-white'
                    }`}
                  >
                    {sq.selected ? (isAr ? 'معتمد للتكلفة ✓' : 'Selected ✓') : isAr ? 'اعتماد للتكلفة' : 'Use Cost'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteSupplierQuote(sq.id)}
                    className="p-1 text-slate-400 hover:text-red-500 cursor-pointer"
                    title={isAr ? 'حذف' : 'Delete'}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              );
            })}
          </div>
          );
        })()}
      </div>

      {/* Deal Cost Breakdown & Margin Calculator (P&L) */}
      <div className="p-3 rounded-lg bg-[#F6F8FA] dark:bg-[#101C2C] border border-[#E3E8ED] dark:border-[#243A56] space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-bold text-[11px] text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
            <Calculator className="w-3.5 h-3.5 text-[#2877B8]" />
            <span>{isAr ? '2. حاسبة تكلفة الصفقة وصافي الربح:' : '2. Deal Cost Breakdown & Net Profit:'}</span>
          </span>
          <select
            value={costCurrency}
            onChange={(e) => setCostCurrency(e.target.value)}
            className="px-2 py-1 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D] font-mono text-[11px]"
          >
            <option value="USD">USD</option>
            <option value="SAR">SAR</option>
            <option value="AED">AED</option>
            <option value="EUR">EUR</option>
          </select>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
          <div>
            <label className="block text-slate-500 mb-0.5">{isAr ? 'شراء من المورد' : 'Supplier Cost'}</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={supplierCost}
              onChange={(e) => setSupplierCost(Number(e.target.value))}
              className="w-full px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D] font-mono"
            />
          </div>
          <div>
            <label className="block text-slate-500 mb-0.5">{isAr ? 'الشحن والنقل' : 'Freight'}</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={freightCost}
              onChange={(e) => setFreightCost(Number(e.target.value))}
              className="w-full px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D] font-mono"
            />
          </div>
          <div>
            <label className="block text-slate-500 mb-0.5">{isAr ? 'الجمارك والتخليص' : 'Customs'}</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={customsCost}
              onChange={(e) => setCustomsCost(Number(e.target.value))}
              className="w-full px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D] font-mono"
            />
          </div>
          <div>
            <label className="block text-slate-500 mb-0.5">{isAr ? 'مصاريف أخرى' : 'Other'}</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={otherCost}
              onChange={(e) => setOtherCost(Number(e.target.value))}
              className="w-full px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D] font-mono"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-[#E3E8ED] dark:border-[#243A56]">
          <div className="flex flex-wrap items-center gap-4 font-mono text-[11px]">
            <span>
              <span className="text-slate-500">{isAr ? 'سعر العرض للعميل:' : 'Quoted:'} </span>
              <strong className="text-[#101C2C] dark:text-white">
                {linkedQuote ? formatCurrency(sellingTotal, linkedQuote.currency) : isAr ? 'لم يصدر عرض بعد' : 'Not quoted'}
              </strong>
            </span>
            <span>
              <span className="text-slate-500">{isAr ? 'إجمالي التكلفة:' : 'Total Cost:'} </span>
              <strong className="text-amber-700 dark:text-amber-300">
                {formatCurrency(pnl.totalCost, costCurrency)}
              </strong>
            </span>
            {linkedQuote && (
              <span>
                <span className="text-slate-500">{isAr ? 'صافي الربح:' : 'Net Profit:'} </span>
                <strong className={pnl.netProfit >= 0 ? 'text-[#1EB25A]' : 'text-red-500'}>
                  {formatCurrency(pnl.netProfit, costCurrency)} ({pnl.marginPercent}%)
                </strong>
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={savingCosts}
            onClick={handleSaveCosts}
            className="px-3 py-1.5 rounded bg-[#2877B8] hover:bg-[#1F649E] text-white font-semibold text-[11px] cursor-pointer disabled:opacity-50"
          >
            {savingCosts ? '...' : isAr ? 'حفظ تكاليف الصفقة' : 'Save Costs'}
          </button>
        </div>
      </div>
    </div>
  );
};
