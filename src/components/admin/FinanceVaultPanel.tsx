import React, { useMemo, useState } from 'react';
import {
  Attachment,
  CompanyExpenseRecord,
  CompanySettings,
  CompanyVaultDocument,
} from '../../types';
import { calculateNetCashflow } from '../../utils/operationsLogic';
import { formatCurrency } from '../../utils/procurementLogic';
import { copyTextWithFallback } from '../../utils/shareUtils';
import {
  Wallet,
  Shield,
  Plus,
  Trash2,
  Upload,
  Download,
  Copy,
  Check,
  FileText,
  X,
} from 'lucide-react';

interface FinanceVaultPanelProps {
  expenses: CompanyExpenseRecord[];
  companyVault: CompanyVaultDocument[];
  totalCollected: number;
  totalDealCosts: number;
  settings: CompanySettings | null;
  getAuthHeaders: () => Record<string, string>;
  onRefresh: () => Promise<void>;
  notify: (msg: string) => void;
  lang: 'ar' | 'en';
}

const EXPENSE_CAT_LABELS: Record<string, { ar: string; en: string }> = {
  logistics_freight: { ar: 'شحن ونقل وتوصيل', en: 'Freight & Transport' },
  customs_clearance: { ar: 'تخليص جمركي وموانئ', en: 'Customs & Port Fees' },
  bank_fees: { ar: 'عمولات بنكية وتحويل', en: 'Bank & Transfer Fees' },
  office_hosting: { ar: 'إدارة وتشغيل واستضافة', en: 'Office & Hosting' },
  marketing: { ar: 'تسويق وعلاقات عملاء', en: 'Marketing' },
  travel_field: { ar: 'تنقلات وميدان', en: 'Field Travel' },
  other: { ar: 'مصروفات أخرى', en: 'Other' },
};

const VAULT_CAT_LABELS: Record<string, { ar: string; en: string }> = {
  registration: { ar: 'سجل تجاري وترخيص', en: 'Commercial Registration' },
  tax_compliance: { ar: 'بطاقة ضريبية وزكاة', en: 'Tax & Compliance' },
  profile_kit: { ar: 'ملف الشركة (Company Profile)', en: 'Company Profile Kit' },
  banking: { ar: 'شهادة الحساب البنكي', en: 'Bank IBAN Letter' },
  certificate: { ar: 'شهادة جودة / اعتماد', en: 'Accreditation Certificate' },
  contract_template: { ar: 'نموذج عقد موحد', en: 'Contract Template' },
};

export const FinanceVaultPanel: React.FC<FinanceVaultPanelProps> = ({
  expenses,
  companyVault,
  totalCollected,
  totalDealCosts,
  settings,
  getAuthHeaders,
  onRefresh,
  notify,
  lang,
}) => {
  const isAr = lang === 'ar';
  const [copiedKit, setCopiedKit] = useState(false);

  // Add Expense Modal
  const [showExpModal, setShowExpModal] = useState(false);
  const [expTitle, setExpTitle] = useState('');
  const [expCat, setExpCat] = useState<CompanyExpenseRecord['category']>('office_hosting');
  const [expAmount, setExpAmount] = useState('');
  const [expCurrency, setExpCurrency] = useState('USD');
  const [expDate, setExpDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [expRef, setExpRef] = useState('');
  const [expPayee, setExpPayee] = useState('');
  const [expReceipt, setExpReceipt] = useState<Attachment | null>(null);
  const [uploadingExpFile, setUploadingExpFile] = useState(false);
  const [savingExp, setSavingExp] = useState(false);

  // Add Vault Document Modal
  const [showVaultModal, setShowVaultModal] = useState(false);
  const [vaultTitle, setVaultTitle] = useState('');
  const [vaultCat, setVaultCat] = useState<CompanyVaultDocument['docCategory']>('registration');
  const [vaultCode, setVaultCode] = useState('');
  const [vaultExpiry, setVaultExpiry] = useState('');
  const [vaultNotes, setVaultNotes] = useState('');
  const [vaultAttachment, setVaultAttachment] = useState<Attachment | null>(null);
  const [uploadingVaultFile, setUploadingVaultFile] = useState(false);
  const [savingVault, setSavingVault] = useState(false);

  const cashflow = useMemo(
    () =>
      calculateNetCashflow({
        totalCollected,
        totalDealCosts,
        expenses,
      }),
    [totalCollected, totalDealCosts, expenses]
  );

  const uploadSingleFile = async (file: File): Promise<Attachment> => {
    const base64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
      reader.onerror = () => reject(new Error('Read error'));
      reader.readAsDataURL(file);
    });
    const res = await fetch('/api/uploads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fileName: file.name,
        fileType: file.type || 'application/octet-stream',
        contentBase64: base64,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Upload failed');
    return {
      id: data.id,
      fileName: data.fileName,
      fileSize: data.fileSize,
      fileType: data.fileType,
      downloadUrl: data.downloadUrl,
      uploadedAt: data.uploadedAt,
    };
  };

  const handleSaveExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(expAmount);
    if (!expTitle.trim() || !Number.isFinite(num) || num <= 0) return;
    setSavingExp(true);
    try {
      const resp = await fetch('/api/expenses', {
        method: 'POST',
        headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: expTitle.trim(),
          category: expCat,
          amount: num,
          currency: expCurrency,
          expenseDate: expDate,
          linkedRequestRef: expRef.trim(),
          vendorOrPayee: expPayee.trim(),
          receiptAttachment: expReceipt,
        }),
      });
      if (!resp.ok) throw new Error('Failed');
      setShowExpModal(false);
      setExpTitle('');
      setExpAmount('');
      setExpRef('');
      setExpPayee('');
      setExpReceipt(null);
      await onRefresh();
      notify(isAr ? 'تم قيد المصروف في دفتر الخزينة.' : 'Expense recorded.');
    } catch {
      notify(isAr ? 'تعذر حفظ المصروف' : 'Failed to record expense');
    } finally {
      setSavingExp(false);
    }
  };

  const handleDeleteExpense = async (id: string) => {
    await fetch(`/api/expenses/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    await onRefresh();
  };

  const handleSaveVaultDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vaultTitle.trim()) return;
    setSavingVault(true);
    try {
      const resp = await fetch('/api/company-vault', {
        method: 'POST',
        headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: vaultTitle.trim(),
          docCategory: vaultCat,
          referenceCode: vaultCode.trim(),
          expiryDate: vaultExpiry,
          notes: vaultNotes.trim(),
          attachment: vaultAttachment,
        }),
      });
      if (!resp.ok) throw new Error('Failed');
      setShowVaultModal(false);
      setVaultTitle('');
      setVaultCode('');
      setVaultExpiry('');
      setVaultNotes('');
      setVaultAttachment(null);
      await onRefresh();
      notify(isAr ? 'تم حفظ الوثيقة في حقيبة الشركة الرسمية.' : 'Saved to Company Legal Vault.');
    } catch {
      notify(isAr ? 'تعذر حفظ الوثيقة' : 'Failed to save document');
    } finally {
      setSavingVault(false);
    }
  };

  const handleDeleteVaultDoc = async (id: string) => {
    await fetch(`/api/company-vault/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    await onRefresh();
  };

  const handleCopyVendorKit = async () => {
    const lines = [
      `FLOW LINES — Supply Solutions & Logistics Services`,
      `الاسم القانوني: ${settings?.companyName || 'FLOW LINES'}`,
      `المقر الرئيسي: ${settings?.address || 'Khormaksar, Aden, Yemen'}`,
      `السجل التجاري (CR): ${settings?.commercialRegistration || 'قيد التحديث — راجع قسم الإعدادات'}`,
      `الرقم الضريبي (Tax ID): ${settings?.taxId || 'قيد التحديث'}`,
      `الهاتف / واتساب: ${settings?.phone || '+967-773995695'}`,
      `البريد المؤسسي: ${settings?.procurementEmail || 'crm@flowlines.pro'} | ${settings?.contactEmail || 'info@flowlines.pro'}`,
      `الموقع الإلكتروني: ${settings?.websiteUrl || 'https://flowlines.pro'}`,
      `بيانات التحويل البنكي: ${settings?.bankDetails || ''}`,
      `المدير التنفيذي: سليم العبسي (CEO)`,
    ];
    const ok = await copyTextWithFallback(lines.filter(Boolean).join('\n'));
    if (ok) {
      setCopiedKit(true);
      setTimeout(() => setCopiedKit(false), 2500);
      notify(isAr ? 'تم نسخ بطاقة التعريف القانونية الكاملة (Vendor Kit).' : 'Vendor Registration Kit copied.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Cashflow Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#142236] border border-[#E3E8ED] dark:border-[#243A56] rounded-xl p-4">
          <p className="text-[11px] font-semibold text-[#64748B]">
            {isAr ? 'إجمالي المحصل من العملاء' : 'Collected Revenue'}
          </p>
          <p className="font-mono tabular-nums text-xl font-extrabold text-[#1EB25A] mt-1">
            {formatCurrency(cashflow.totalCollected, 'USD')}
          </p>
        </div>
        <div className="bg-white dark:bg-[#142236] border border-[#E3E8ED] dark:border-[#243A56] rounded-xl p-4">
          <p className="text-[11px] font-semibold text-[#64748B]">
            {isAr ? 'تكاليف الصفقات والموردين' : 'Direct Deal Costs'}
          </p>
          <p className="font-mono tabular-nums text-xl font-extrabold text-[#101C2C] dark:text-white mt-1">
            {formatCurrency(cashflow.totalDealCosts, 'USD')}
          </p>
        </div>
        <div className="bg-white dark:bg-[#142236] border border-[#E3E8ED] dark:border-[#243A56] rounded-xl p-4">
          <p className="text-[11px] font-semibold text-[#64748B]">
            {isAr ? 'المصروفات التشغيلية والإدارية' : 'Operating Expenses'}
          </p>
          <p className="font-mono tabular-nums text-xl font-extrabold text-amber-600 dark:text-amber-400 mt-1">
            {formatCurrency(cashflow.totalOperatingExpenses, 'USD')}
          </p>
        </div>
        <div className="bg-white dark:bg-[#142236] border border-[#E3E8ED] dark:border-[#243A56] rounded-xl p-4">
          <p className="text-[11px] font-semibold text-[#64748B]">
            {isAr ? 'صافي التدفق النقدي التشغيلي' : 'Net Operating Cashflow'}
          </p>
          <p
            className={`font-mono tabular-nums text-xl font-extrabold mt-1 ${
              cashflow.netCashflow >= 0 ? 'text-[#2877B8] dark:text-[#63B3ED]' : 'text-[#E52521]'
            }`}
          >
            {formatCurrency(cashflow.netCashflow, 'USD')}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT (7 cols): EXPENSES LEDGER */}
        <div className="xl:col-span-7 bg-white dark:bg-[#142236] border border-[#E3E8ED] dark:border-[#243A56] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-[#2877B8]/10 text-[#2877B8] dark:text-[#63B3ED] flex items-center justify-center">
                <Wallet className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-[#101C2C] dark:text-white">
                  {isAr ? 'دفتر المصروفات والنفقات التشغيلية' : 'Operating Expenses Cashbook'}
                </h2>
                <p className="text-[11px] text-[#64748B]">
                  {isAr ? 'توثيق مصروفات الشحن، الموانئ، الحوالات، والإدارة مع الإيصالات.' : 'Log freight, port, banking, and office costs with receipts.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowExpModal(true)}
              className="px-3.5 py-2 rounded-lg bg-[#2877B8] hover:bg-[#1F649E] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{isAr ? 'تسجيل مصروف' : 'Add Expense'}</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className={`w-full ${isAr ? 'text-right' : 'text-left'} text-xs border-collapse`}>
              <thead>
                <tr className="bg-[#F6F8FA] dark:bg-[#0D1827] text-[#64748B] border-b border-[#E3E8ED] dark:border-[#243A56]">
                  <th className="py-2.5 px-3">{isAr ? 'المرجع' : 'Ref'}</th>
                  <th className="py-2.5 px-3">{isAr ? 'البيان' : 'Description'}</th>
                  <th className="py-2.5 px-3">{isAr ? 'البند' : 'Category'}</th>
                  <th className="py-2.5 px-3 text-end">{isAr ? 'المبلغ' : 'Amount'}</th>
                  <th className="py-2.5 px-3">{isAr ? 'التاريخ' : 'Date'}</th>
                  <th className="py-2.5 px-3 text-end">{isAr ? 'مرفق / حذف' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3E8ED] dark:divide-[#243A56]">
                {expenses.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-[#64748B]">
                      {isAr ? 'لا توجد مصروفات مسجلة بعد.' : 'No expenses recorded.'}
                    </td>
                  </tr>
                ) : (
                  expenses.map((ex) => (
                    <tr key={ex.id}>
                      <td className="py-2.5 px-3 font-mono font-bold text-[#2877B8]">{ex.expenseNumber}</td>
                      <td className="py-2.5 px-3">
                        <p className="font-semibold text-[#101C2C] dark:text-white">{ex.title}</p>
                        {ex.vendorOrPayee && (
                          <p className="text-[11px] text-[#64748B]">{ex.vendorOrPayee}</p>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-[#4A5568] dark:text-[#94A3B8]">
                        {EXPENSE_CAT_LABELS[ex.category]
                          ? isAr
                            ? EXPENSE_CAT_LABELS[ex.category].ar
                            : EXPENSE_CAT_LABELS[ex.category].en
                          : ex.category}
                      </td>
                      <td className="py-2.5 px-3 text-end font-mono tabular-nums font-bold text-[#101C2C] dark:text-white">
                        {formatCurrency(ex.amount, ex.currency)}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[#64748B]">{ex.expenseDate}</td>
                      <td className="py-2.5 px-3 text-end">
                        <div className="inline-flex items-center gap-1.5">
                          {ex.receiptAttachment?.downloadUrl && (
                            <a
                              href={ex.receiptAttachment.downloadUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] text-[#2877B8]"
                              title={isAr ? 'تنزيل الإيصال' : 'Download Receipt'}
                            >
                              <Download className="w-3.5 h-3.5" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteExpense(ex.id)}
                            className="p-1 text-gray-400 hover:text-red-500 cursor-pointer"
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
        </div>

        {/* RIGHT (5 cols): COMPANY LEGAL VAULT & VENDOR REGISTRATION KIT */}
        <div className="xl:col-span-5 bg-white dark:bg-[#142236] border border-[#E3E8ED] dark:border-[#243A56] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-[#2877B8]/10 text-[#2877B8] dark:text-[#63B3ED] flex items-center justify-center">
                <Shield className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-[#101C2C] dark:text-white">
                  {isAr ? 'حقيبة الشركة والملف القانوني' : 'Company Legal Vault & Vendor Kit'}
                </h2>
                <p className="text-[11px] text-[#64748B]">
                  {isAr ? 'مستندات التأسيس وجاهزية الاعتماد لدى المنظمات.' : 'Registration docs & instant vendor onboarding kit.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowVaultModal(true)}
              className="px-3 py-2 rounded-lg bg-[#101C2C] dark:bg-[#2877B8] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isAr ? 'إضافة وثيقة' : 'Add Doc'}</span>
            </button>
          </div>

          {/* 1-Click Copy Vendor Registration Kit */}
          <div className="p-4 rounded-xl bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-[#101C2C] dark:text-white">
                {isAr ? 'بطاقة الاعتماد الجاهزة (Vendor Kit)' : 'Ready Vendor Registration Kit'}
              </span>
              <button
                type="button"
                onClick={handleCopyVendorKit}
                className="px-3 py-1.5 rounded-lg bg-[#2877B8] hover:bg-[#1F649E] text-white font-bold flex items-center gap-1.5 cursor-pointer"
              >
                {copiedKit ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKit ? (isAr ? 'تم النسخ' : 'Copied') : isAr ? 'نسخ البيانات الكاملة' : 'Copy Kit'}</span>
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 text-[11px] text-[#4A5568] dark:text-[#94A3B8]">
              <div>
                <span className="font-semibold">{isAr ? 'السجل التجاري:' : 'CR #:'}</span>{' '}
                <span className="font-mono">{settings?.commercialRegistration || '—'}</span>
              </div>
              <div>
                <span className="font-semibold">{isAr ? 'الرقم الضريبي:' : 'Tax ID:'}</span>{' '}
                <span className="font-mono">{settings?.taxId || '—'}</span>
              </div>
            </div>
          </div>

          {/* Vault Documents List */}
          <div className="space-y-2.5">
            {companyVault.length === 0 ? (
              <p className="text-center py-6 text-xs text-[#64748B]">
                {isAr ? 'لا توجد وثائق مرفوعة في الحقيبة بعد.' : 'No legal documents stored yet.'}
              </p>
            ) : (
              companyVault.map((doc) => (
                <div
                  key={doc.id}
                  className="p-3.5 rounded-lg bg-white dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] flex items-start justify-between gap-3 text-xs"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <FileText className="w-4 h-4 text-[#2877B8] mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <span className="inline-block text-[10px] font-semibold text-[#2877B8] bg-[#2877B8]/10 px-1.5 py-0.5 rounded mb-1">
                        {VAULT_CAT_LABELS[doc.docCategory]
                          ? isAr
                            ? VAULT_CAT_LABELS[doc.docCategory].ar
                            : VAULT_CAT_LABELS[doc.docCategory].en
                          : doc.docCategory}
                      </span>
                      <p className="font-bold text-[#101C2C] dark:text-white">{doc.title}</p>
                      {(doc.referenceCode || doc.expiryDate) && (
                        <p className="text-[11px] font-mono text-[#64748B] mt-0.5">
                          {doc.referenceCode ? `#${doc.referenceCode}` : ''}{' '}
                          {doc.expiryDate ? `· Exp: ${doc.expiryDate}` : ''}
                        </p>
                      )}
                      {doc.notes && <p className="text-[11px] text-[#64748B] mt-1">{doc.notes}</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {doc.attachment?.downloadUrl && (
                      <a
                        href={doc.attachment.downloadUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] text-[#2877B8]"
                        title={isAr ? 'تنزيل' : 'Download'}
                      >
                        <Download className="w-3.5 h-3.5" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteVaultDoc(doc.id)}
                      className="p-1 text-gray-400 hover:text-red-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Add Expense Modal */}
      {showExpModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white dark:bg-[#142236] border border-[#E3E8ED] dark:border-[#243A56] rounded-xl overflow-hidden shadow-2xl">
            <div className="px-5 py-4 bg-[#17283D] text-white flex items-center justify-between">
              <h3 className="text-sm font-bold">{isAr ? 'تسجيل مصروف تشغيلي جديد' : 'Record Operating Expense'}</h3>
              <button type="button" onClick={() => setShowExpModal(false)} className="text-gray-300 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveExpense} className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                  {isAr ? 'وصف المصروف *' : 'Expense Title *'}
                </label>
                <input
                  required
                  value={expTitle}
                  onChange={(e) => setExpTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                    {isAr ? 'المبلغ *' : 'Amount *'}
                  </label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0.01"
                    dir="ltr"
                    value={expAmount}
                    onChange={(e) => setExpAmount(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg font-mono bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                    {isAr ? 'العملة' : 'Currency'}
                  </label>
                  <select
                    value={expCurrency}
                    onChange={(e) => setExpCurrency(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                  >
                    <option value="USD">USD</option>
                    <option value="SAR">SAR</option>
                    <option value="YER">YER</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                    {isAr ? 'التاريخ' : 'Date'}
                  </label>
                  <input
                    type="date"
                    dir="ltr"
                    value={expDate}
                    onChange={(e) => setExpDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg font-mono bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                    {isAr ? 'التصنيف' : 'Category'}
                  </label>
                  <select
                    value={expCat}
                    onChange={(e) => setExpCat(e.target.value as CompanyExpenseRecord['category'])}
                    className="w-full px-3 py-2 rounded-lg bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                  >
                    {Object.entries(EXPENSE_CAT_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {isAr ? v.ar : v.en}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                    {isAr ? 'المستفيد / الجهة' : 'Vendor / Payee'}
                  </label>
                  <input
                    value={expPayee}
                    onChange={(e) => setExpPayee(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                <div>
                  <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                    {isAr ? 'مرجع صفقة (اختياري)' : 'Linked Ref (Optional)'}
                  </label>
                  <input
                    dir="ltr"
                    value={expRef}
                    onChange={(e) => setExpRef(e.target.value)}
                    placeholder="FL-REQ-..."
                    className="w-full px-3 py-2 rounded-lg font-mono bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                  />
                </div>
                <div className="pt-4">
                  <label className="w-full px-3 py-2 rounded-lg border border-dashed border-[#2877B8] text-[#2877B8] font-bold flex items-center justify-center gap-2 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>
                      {uploadingExpFile
                        ? '...'
                        : expReceipt
                        ? expReceipt.fileName
                        : isAr
                        ? 'إرفاق صورة الإيصال'
                        : 'Attach Receipt'}
                    </span>
                    <input
                      type="file"
                      className="hidden"
                      onChange={async (ev) => {
                        const f = ev.target.files?.[0];
                        if (!f) return;
                        setUploadingExpFile(true);
                        try {
                          const att = await uploadSingleFile(f);
                          setExpReceipt(att);
                        } catch {
                          notify(isAr ? 'فشل رفع الإيصال' : 'Receipt upload failed');
                        } finally {
                          setUploadingExpFile(false);
                        }
                      }}
                    />
                  </label>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowExpModal(false)}
                  className="px-4 py-2 rounded-lg border border-[#E3E8ED] dark:border-[#243A56] cursor-pointer"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={savingExp}
                  className="px-5 py-2 rounded-lg bg-[#2877B8] text-white font-bold cursor-pointer"
                >
                  {savingExp ? '...' : isAr ? 'حفظ المصروف' : 'Save Expense'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Vault Document Modal */}
      {showVaultModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white dark:bg-[#142236] border border-[#E3E8ED] dark:border-[#243A56] rounded-xl overflow-hidden shadow-2xl">
            <div className="px-5 py-4 bg-[#17283D] text-white flex items-center justify-between">
              <h3 className="text-sm font-bold">{isAr ? 'إضافة وثيقة لحقيبة الشركة' : 'Add Legal Vault Document'}</h3>
              <button type="button" onClick={() => setShowVaultModal(false)} className="text-gray-300 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveVaultDoc} className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                  {isAr ? 'عنوان الوثيقة الرسمية *' : 'Document Title *'}
                </label>
                <input
                  required
                  value={vaultTitle}
                  onChange={(e) => setVaultTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                    {isAr ? 'التصنيف' : 'Category'}
                  </label>
                  <select
                    value={vaultCat}
                    onChange={(e) => setVaultCat(e.target.value as CompanyVaultDocument['docCategory'])}
                    className="w-full px-3 py-2 rounded-lg bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                  >
                    {Object.entries(VAULT_CAT_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {isAr ? v.ar : v.en}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                    {isAr ? 'رقم الوثيقة / القيد' : 'Reference Code'}
                  </label>
                  <input
                    dir="ltr"
                    value={vaultCode}
                    onChange={(e) => setVaultCode(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg font-mono bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                <div>
                  <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                    {isAr ? 'تاريخ الانتهاء (إن وجد)' : 'Expiry Date'}
                  </label>
                  <input
                    type="date"
                    dir="ltr"
                    value={vaultExpiry}
                    onChange={(e) => setVaultExpiry(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg font-mono bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                  />
                </div>
                <div className="pt-4">
                  <label className="w-full px-3 py-2 rounded-lg border border-dashed border-[#2877B8] text-[#2877B8] font-bold flex items-center justify-center gap-2 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>
                      {uploadingVaultFile
                        ? '...'
                        : vaultAttachment
                        ? vaultAttachment.fileName
                        : isAr
                        ? 'رفع ملف PDF / صورة'
                        : 'Upload File'}
                    </span>
                    <input
                      type="file"
                      className="hidden"
                      onChange={async (ev) => {
                        const f = ev.target.files?.[0];
                        if (!f) return;
                        setUploadingVaultFile(true);
                        try {
                          const att = await uploadSingleFile(f);
                          setVaultAttachment(att);
                        } catch {
                          notify(isAr ? 'فشل رفع الملف' : 'File upload failed');
                        } finally {
                          setUploadingVaultFile(false);
                        }
                      }}
                    />
                  </label>
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                  {isAr ? 'ملاحظات' : 'Notes'}
                </label>
                <input
                  value={vaultNotes}
                  onChange={(e) => setVaultNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowVaultModal(false)}
                  className="px-4 py-2 rounded-lg border border-[#E3E8ED] dark:border-[#243A56] cursor-pointer"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={savingVault}
                  className="px-5 py-2 rounded-lg bg-[#2877B8] text-white font-bold cursor-pointer"
                >
                  {savingVault ? '...' : isAr ? 'حفظ الوثيقة' : 'Save Document'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
