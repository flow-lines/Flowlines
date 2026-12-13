import React, { useMemo, useState } from 'react';
import {
  CompanySettings,
  InvoiceRecord,
  OfficialLetterRecord,
  PurchaseOrderRecord,
  QuotationRecord,
} from '../../types';
import {
  buildCorrespondenceRegistry,
  buildDocumentVerificationUrl,
  buildOfficialLetterTemplate,
  OutboxRegistryEntry,
} from '../../utils/operationsLogic';
import { formatCurrency } from '../../utils/procurementLogic';
import { copyTextWithFallback } from '../../utils/shareUtils';
import { PrintableOfficialLetter } from './PrintableOfficialLetter';
import {
  FileText,
  Plus,
  Printer,
  Copy,
  Check,
  Search,
  Trash2,
  ScrollText,
  Archive,
  X,
} from 'lucide-react';

interface DocumentsCenterPanelProps {
  letters: OfficialLetterRecord[];
  quotations: QuotationRecord[];
  purchaseOrders: PurchaseOrderRecord[];
  invoices: InvoiceRecord[];
  settings: CompanySettings | null;
  getAuthHeaders: () => Record<string, string>;
  onRefresh: () => Promise<void>;
  onPrintQuotation: (q: QuotationRecord) => void;
  onPrintPurchaseOrder: (po: PurchaseOrderRecord) => void;
  onPrintInvoice: (inv: InvoiceRecord) => void;
  notify: (msg: string) => void;
  lang: 'ar' | 'en';
}

const TEMPLATE_LABELS: Record<OfficialLetterRecord['templateType'], { ar: string; en: string }> = {
  intro: { ar: 'خطاب تعريف واعتماد مورد', en: 'Company Introduction Letter' },
  authorization: { ar: 'تفويض تخليص جمركي واستلام', en: 'Customs Clearance Authorization' },
  award: { ar: 'إشعار ترسية وتعميد توريد', en: 'Purchase Award Notice' },
  handover: { ar: 'محضر استلام وتسليم نهائي', en: 'Delivery Handover Certificate' },
  payment_demand: { ar: 'مطالبة وإشعار سداد مالي', en: 'Payment Demand Notice' },
  custom: { ar: 'خطاب مخصص حر', en: 'Custom Letter' },
};

export const DocumentsCenterPanel: React.FC<DocumentsCenterPanelProps> = ({
  letters,
  quotations,
  purchaseOrders,
  invoices,
  settings,
  getAuthHeaders,
  onRefresh,
  onPrintQuotation,
  onPrintPurchaseOrder,
  onPrintInvoice,
  notify,
  lang,
}) => {
  const isAr = lang === 'ar';
  const [subTab, setSubTab] = useState<'letters' | 'outbox'>('letters');
  const [printableLetter, setPrintableLetter] = useState<OfficialLetterRecord | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Composer Modal State
  const [showComposer, setShowComposer] = useState(false);
  const [tplType, setTplType] = useState<OfficialLetterRecord['templateType']>('intro');
  const [recipientName, setRecipientName] = useState('');
  const [recipientOrg, setRecipientOrg] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [linkedRef, setLinkedRef] = useState('');
  const [issueDate, setIssueDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [saving, setSaving] = useState(false);

  // Outbox Search & Filter
  const [outboxQuery, setOutboxQuery] = useState('');
  const [outboxTypeFilter, setOutboxTypeFilter] = useState('all');

  const applyTemplate = (
    nextTpl: OfficialLetterRecord['templateType'],
    recName = recipientName,
    recOrg = recipientOrg,
    ref = linkedRef
  ) => {
    setTplType(nextTpl);
    const built = buildOfficialLetterTemplate({
      templateType: nextTpl,
      recipientName: recName,
      recipientOrganization: recOrg,
      linkedRequestRef: ref,
      companyName: settings?.companyName,
      isAr,
    });
    if (built.subject) setSubject(built.subject);
    if (built.body) setBody(built.body);
  };

  const openNewLetterComposer = () => {
    setRecipientName('');
    setRecipientOrg('');
    setRecipientEmail('');
    setLinkedRef('');
    setIssueDate(new Date().toISOString().split('T')[0]);
    const built = buildOfficialLetterTemplate({
      templateType: 'intro',
      companyName: settings?.companyName,
      isAr,
    });
    setTplType('intro');
    setSubject(built.subject);
    setBody(built.body);
    setShowComposer(true);
  };

  const handleIssueLetter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipientName.trim() || !subject.trim() || !body.trim()) return;
    setSaving(true);
    try {
      const resp = await fetch('/api/letters', {
        method: 'POST',
        headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({
          templateType: tplType,
          direction: 'outgoing',
          recipientName: recipientName.trim(),
          recipientOrganization: recipientOrg.trim(),
          recipientEmail: recipientEmail.trim(),
          linkedRequestRef: linkedRef.trim(),
          issueDate,
          subject: subject.trim(),
          body: body.trim(),
          status: 'Issued',
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Failed to issue letter');
      setShowComposer(false);
      await onRefresh();
      setPrintableLetter(data.letter);
      notify(isAr ? `تم إصدار الخطاب الرسمي ${data.letter.letterNumber}.` : `Issued ${data.letter.letterNumber}`);
    } catch (err: any) {
      notify(err?.message || 'Error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteLetter = async (id: string) => {
    await fetch(`/api/letters/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    await onRefresh();
    notify(isAr ? 'تم حذف الخطاب.' : 'Letter deleted.');
  };

  const handleCopyVerifyLink = async (docNumber: string) => {
    const origin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'https://flowlines.pro';
    const url = buildDocumentVerificationUrl(docNumber, origin);
    const ok = await copyTextWithFallback(url);
    if (ok) {
      setCopiedCode(docNumber);
      setTimeout(() => setCopiedCode(null), 2200);
    }
  };

  const outboxEntries = useMemo(
    () =>
      buildCorrespondenceRegistry({
        quotations,
        purchaseOrders,
        invoices,
        letters,
      }),
    [quotations, purchaseOrders, invoices, letters]
  );

  const filteredOutbox = useMemo(() => {
    const q = outboxQuery.trim().toLowerCase();
    return outboxEntries.filter((entry) => {
      if (outboxTypeFilter !== 'all' && entry.docType !== outboxTypeFilter) return false;
      if (!q) return true;
      return [entry.docNumber, entry.partyName, entry.subjectOrTitle, entry.status]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [outboxEntries, outboxQuery, outboxTypeFilter]);

  const handlePrintRegistryEntry = (entry: OutboxRegistryEntry) => {
    if (entry.docType === 'letter') setPrintableLetter(entry.sourceRecord as OfficialLetterRecord);
    if (entry.docType === 'quotation') onPrintQuotation(entry.sourceRecord as QuotationRecord);
    if (entry.docType === 'purchase_order') onPrintPurchaseOrder(entry.sourceRecord as PurchaseOrderRecord);
    if (entry.docType === 'invoice') onPrintInvoice(entry.sourceRecord as InvoiceRecord);
  };

  const docTypeBadgeLabel = (t: OutboxRegistryEntry['docType']) => {
    if (t === 'quotation') return isAr ? 'عرض سعر' : 'Quotation';
    if (t === 'purchase_order') return isAr ? 'أمر شراء' : 'PO';
    if (t === 'invoice') return isAr ? 'فاتورة' : 'Invoice';
    return isAr ? 'خطاب رسمي' : 'Letter';
  };

  return (
    <div className="space-y-6">
      {/* Header & Sub-Tabs */}
      <div className="bg-white dark:bg-[#142236] border border-[#E3E8ED] dark:border-[#243A56] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#2877B8]/10 text-[#2877B8] dark:text-[#63B3ED] flex items-center justify-center shrink-0">
            <ScrollText className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-[#101C2C] dark:text-white">
              {isAr ? 'مركز الخطابات الرسمية وسجل الصادر' : 'Official Correspondence & Outbox Archive'}
            </h2>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              {isAr
                ? 'إصدار خطابات رسمية مختومة بورق فلو لاينز + أرشيف موحد لكل المستندات الصادرة ورموز التحقق QR.'
                : 'Issue sealed official letterhead correspondence + unified archive of all outbound records.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab('letters')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
              subTab === 'letters'
                ? 'bg-[#101C2C] dark:bg-[#2877B8] text-white'
                : 'bg-[#F6F8FA] dark:bg-[#0D1827] text-[#4A5568] dark:text-[#94A3B8]'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{isAr ? `الخطابات (${letters.length})` : `Letters (${letters.length})`}</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('outbox')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
              subTab === 'outbox'
                ? 'bg-[#101C2C] dark:bg-[#2877B8] text-white'
                : 'bg-[#F6F8FA] dark:bg-[#0D1827] text-[#4A5568] dark:text-[#94A3B8]'
            }`}
          >
            <Archive className="w-3.5 h-3.5" />
            <span>{isAr ? `سجل الصادر (${outboxEntries.length})` : `Outbox (${outboxEntries.length})`}</span>
          </button>
          <button
            type="button"
            onClick={openNewLetterComposer}
            className="px-4 py-2 rounded-lg bg-[#2877B8] hover:bg-[#1F649E] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{isAr ? 'إصدار خطاب جديد' : 'Issue Letter'}</span>
          </button>
        </div>
      </div>

      {subTab === 'letters' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {letters.length === 0 ? (
            <div className="md:col-span-2 bg-white dark:bg-[#142236] border border-[#E3E8ED] dark:border-[#243A56] rounded-xl p-10 text-center text-xs text-[#64748B]">
              {isAr ? 'لم يتم إصدار أي خطاب رسمي بعد.' : 'No official letters issued yet.'}
            </div>
          ) : (
            letters.map((ltr) => (
              <div
                key={ltr.id}
                className="bg-white dark:bg-[#142236] border border-[#E3E8ED] dark:border-[#243A56] rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[#2877B8] dark:text-[#63B3ED]">
                      {ltr.letterNumber}
                    </span>
                    <span className="font-mono text-[11px] text-[#64748B]">{ltr.issueDate}</span>
                  </div>
                  <h3 className="text-sm font-extrabold text-[#101C2C] dark:text-white leading-snug">
                    {ltr.subject}
                  </h3>
                  <p className="text-xs text-[#4A5568] dark:text-[#94A3B8]">
                    {isAr ? 'إلى:' : 'To:'}{' '}
                    <strong>{ltr.recipientOrganization || ltr.recipientName}</strong>
                    {ltr.recipientOrganization ? ` (${ltr.recipientName})` : ''}
                  </p>
                  <p className="text-xs text-[#64748B] line-clamp-2 whitespace-pre-line">{ltr.body}</p>
                </div>

                <div className="pt-3 border-t border-[#E3E8ED] dark:border-[#243A56] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPrintableLetter(ltr)}
                      className="px-3 py-1.5 rounded-lg bg-[#2877B8] hover:bg-[#1F649E] text-white font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>{isAr ? 'ورقة رسمية / PDF' : 'Letterhead / PDF'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyVerifyLink(ltr.letterNumber)}
                      className="px-3 py-1.5 rounded-lg border border-[#E3E8ED] dark:border-[#243A56] text-[#4A5568] dark:text-[#94A3B8] hover:text-[#2877B8] flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedCode === ltr.letterNumber ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#1EB25A]" />
                          <span className="text-[#1EB25A]">{isAr ? 'نُسخ رابط التحقق' : 'Verify Link Copied'}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>{isAr ? 'رابط التحقق' : 'Verify URL'}</span>
                        </>
                      )}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDeleteLetter(ltr.id)}
                    className="p-1.5 rounded text-gray-400 hover:text-red-500 cursor-pointer"
                    title={isAr ? 'حذف' : 'Delete'}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="bg-white dark:bg-[#142236] border border-[#E3E8ED] dark:border-[#243A56] rounded-xl overflow-hidden">
          <div className="p-4 border-b border-[#E3E8ED] dark:border-[#243A56] flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-gray-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={outboxQuery}
                onChange={(e) => setOutboxQuery(e.target.value)}
                placeholder={isAr ? 'ابحث في سجل الصادر برقم المرجع أو اسم الجهة...' : 'Search outbox registry...'}
                className="w-full ps-9 pe-4 py-2 text-xs bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] rounded-lg text-[#101C2C] dark:text-white"
              />
            </div>
            <select
              value={outboxTypeFilter}
              onChange={(e) => setOutboxTypeFilter(e.target.value)}
              className="px-3 py-2 text-xs bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] rounded-lg text-[#101C2C] dark:text-white"
            >
              <option value="all">{isAr ? 'كافة الوثائق الصادرة' : 'All Outbound Docs'}</option>
              <option value="letter">{isAr ? 'الخطابات الرسمية' : 'Official Letters'}</option>
              <option value="quotation">{isAr ? 'عروض الأسعار' : 'Quotations'}</option>
              <option value="purchase_order">{isAr ? 'أوامر الشراء' : 'Purchase Orders'}</option>
              <option value="invoice">{isAr ? 'الفواتير التجارية' : 'Invoices'}</option>
            </select>
          </div>

          {/* Mobile Portrait Card List */}
          <div className="md:hidden divide-y divide-[#E3E8ED] dark:divide-[#243A56]">
            {filteredOutbox.map((row) => (
              <div key={`mob-${row.id}`} className="p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-bold text-[#2877B8] dark:text-[#63B3ED]">
                    {row.docNumber}
                  </span>
                  <span className="text-[11px] font-semibold text-[#64748B]">
                    {docTypeBadgeLabel(row.docType)} · {String(row.date || '').split('T')[0]}
                  </span>
                </div>
                <div className="font-bold text-[#101C2C] dark:text-white">{row.partyName}</div>
                <p className="text-[#4A5568] dark:text-[#94A3B8] line-clamp-2">{row.subjectOrTitle}</p>
                <div className="pt-1 flex items-center justify-between gap-2">
                  <span className="font-mono tabular-nums font-bold">
                    {typeof row.amount === 'number' && row.currency
                      ? formatCurrency(row.amount, row.currency)
                      : '—'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handlePrintRegistryEntry(row)}
                      className="px-3 min-h-[38px] rounded-lg bg-[#2877B8]/10 text-[#2877B8] font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>{isAr ? 'طباعة' : 'Print'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyVerifyLink(row.docNumber)}
                      className="p-2 min-h-[38px] min-w-[38px] rounded-lg border border-[#E3E8ED] dark:border-[#243A56] text-[#64748B] flex items-center justify-center cursor-pointer"
                    >
                      {copiedCode === row.docNumber ? (
                        <Check className="w-3.5 h-3.5 text-[#1EB25A]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className={`w-full ${isAr ? 'text-right' : 'text-left'} text-xs border-collapse`}>
              <thead>
                <tr className="bg-[#F6F8FA] dark:bg-[#0D1827] text-[#64748B] border-b border-[#E3E8ED] dark:border-[#243A56]">
                  <th className="py-3 px-4">{isAr ? 'المرجع' : 'Ref #'}</th>
                  <th className="py-3 px-4">{isAr ? 'نوع الوثيقة' : 'Type'}</th>
                  <th className="py-3 px-4">{isAr ? 'الجهة / الطرف' : 'Recipient / Party'}</th>
                  <th className="py-3 px-4">{isAr ? 'الموضوع / البيان' : 'Subject'}</th>
                  <th className="py-3 px-4 text-end">{isAr ? 'القيمة' : 'Value'}</th>
                  <th className="py-3 px-4">{isAr ? 'التاريخ' : 'Date'}</th>
                  <th className="py-3 px-4 text-end">{isAr ? 'إجراء' : 'Action'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3E8ED] dark:divide-[#243A56]">
                {filteredOutbox.map((row) => (
                  <tr key={row.id} className="hover:bg-[#F6F8FA] dark:hover:bg-[#1A2D46]">
                    <td className="py-3 px-4 font-mono font-bold text-[#2877B8] dark:text-[#63B3ED]">
                      {row.docNumber}
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded bg-[#2877B8]/10 text-[#2877B8] dark:text-[#63B3ED] font-semibold">
                        {docTypeBadgeLabel(row.docType)}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-semibold text-[#101C2C] dark:text-white">{row.partyName}</td>
                    <td className="py-3 px-4 text-[#4A5568] dark:text-[#94A3B8] max-w-xs truncate">
                      {row.subjectOrTitle}
                    </td>
                    <td className="py-3 px-4 text-end font-mono tabular-nums font-semibold">
                      {typeof row.amount === 'number' && row.currency
                        ? formatCurrency(row.amount, row.currency)
                        : '—'}
                    </td>
                    <td className="py-3 px-4 font-mono text-[#64748B]">
                      {String(row.date || '').split('T')[0]}
                    </td>
                    <td className="py-3 px-4 text-end">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handlePrintRegistryEntry(row)}
                          className="p-1.5 rounded bg-[#2877B8]/10 text-[#2877B8] hover:bg-[#2877B8]/20 cursor-pointer"
                          title={isAr ? 'طباعة' : 'Print'}
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopyVerifyLink(row.docNumber)}
                          className="p-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] text-[#64748B] hover:text-[#2877B8] cursor-pointer"
                          title={isAr ? 'نسخ رابط التحقق' : 'Copy Verify URL'}
                        >
                          {copiedCode === row.docNumber ? (
                            <Check className="w-3.5 h-3.5 text-[#1EB25A]" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Official Letter Composer Modal */}
      {showComposer && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[90vh] bg-white dark:bg-[#142236] border border-[#E3E8ED] dark:border-[#243A56] rounded-xl flex flex-col overflow-hidden shadow-2xl">
            <div className="px-5 py-4 bg-[#17283D] text-white flex items-center justify-between shrink-0">
              <h3 className="text-sm font-bold">
                {isAr ? 'إصدار خطاب رسمي مختوم (ترويسة فلو لاينز)' : 'Issue Official FLOW LINES Letterhead'}
              </h3>
              <button type="button" onClick={() => setShowComposer(false)} className="text-gray-300 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleIssueLetter} className="p-5 overflow-y-auto space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                  {isAr ? 'اختر قالب الخطاب الجاهز' : 'Select Official Letter Template'}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {(Object.keys(TEMPLATE_LABELS) as OfficialLetterRecord['templateType'][]).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => applyTemplate(k)}
                      className={`p-2 rounded-lg border text-start font-semibold cursor-pointer transition-colors ${
                        tplType === k
                          ? 'border-[#2877B8] bg-[#2877B8]/10 text-[#2877B8] dark:text-[#63B3ED]'
                          : 'border-[#E3E8ED] dark:border-[#243A56] text-[#4A5568] dark:text-[#94A3B8]'
                      }`}
                    >
                      {isAr ? TEMPLATE_LABELS[k].ar : TEMPLATE_LABELS[k].en}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                    {isAr ? 'الجهة / الشركة الموجه إليها' : 'Recipient Organization'}
                  </label>
                  <input
                    value={recipientOrg}
                    onChange={(e) => {
                      setRecipientOrg(e.target.value);
                      if (tplType !== 'custom') applyTemplate(tplType, recipientName, e.target.value, linkedRef);
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                    {isAr ? 'اسم الشخص / المسؤول المستلم *' : 'Recipient Name *'}
                  </label>
                  <input
                    required
                    value={recipientName}
                    onChange={(e) => {
                      setRecipientName(e.target.value);
                      if (tplType !== 'custom') applyTemplate(tplType, e.target.value, recipientOrg, linkedRef);
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                    {isAr ? 'البريد (اختياري)' : 'Email (Optional)'}
                  </label>
                  <input
                    dir="ltr"
                    value={recipientEmail}
                    onChange={(e) => setRecipientEmail(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg font-mono bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                    {isAr ? 'المرجع المرتبط (اختياري)' : 'Linked Ref'}
                  </label>
                  <input
                    dir="ltr"
                    value={linkedRef}
                    onChange={(e) => {
                      setLinkedRef(e.target.value);
                      if (tplType !== 'custom') applyTemplate(tplType, recipientName, recipientOrg, e.target.value);
                    }}
                    placeholder="FL-REQ-..."
                    className="w-full px-3 py-2 rounded-lg font-mono bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                    {isAr ? 'تاريخ الخطاب' : 'Issue Date'}
                  </label>
                  <input
                    type="date"
                    dir="ltr"
                    value={issueDate}
                    onChange={(e) => setIssueDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg font-mono bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                  {isAr ? 'عنوان / موضوع الخطاب *' : 'Subject *'}
                </label>
                <input
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white font-semibold"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                  {isAr ? 'نص الخطاب الرسمي *' : 'Letter Body *'}
                </label>
                <textarea
                  required
                  rows={8}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white leading-relaxed"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowComposer(false)}
                  className="px-4 py-2 rounded-lg border border-[#E3E8ED] dark:border-[#243A56] cursor-pointer"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-lg bg-[#2877B8] hover:bg-[#1F649E] text-white font-bold cursor-pointer"
                >
                  {saving ? '...' : isAr ? 'حفظ وفتح الورقة الرسمية للطباعة / PDF' : 'Save & Open Letterhead (PDF)'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {printableLetter && (
        <PrintableOfficialLetter
          letter={printableLetter}
          settings={settings}
          onClose={() => setPrintableLetter(null)}
          lang={lang}
        />
      )}
    </div>
  );
};
