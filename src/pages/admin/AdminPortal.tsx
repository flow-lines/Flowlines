import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  ProcurementRequest,
  SupplierRecord,
  CustomerRecord,
  QuotationRecord,
  InvoiceRecord,
  CompanySettings,
  CMSContent,
  ContactMessageRecord,
} from '../../types';
import { formatCurrency } from '../../utils/procurementLogic';
import { copyTextWithFallback } from '../../utils/shareUtils';
import { PrintableQuotation } from '../../components/PrintableQuotation';
import { PrintableInvoice } from '../../components/PrintableInvoice';
import { HomePageCustomizer } from '../../components/admin/HomePageCustomizer';
import { InternalInbox } from '../../components/admin/InternalInbox';
import {
  LayoutDashboard,
  Inbox,
  Users,
  Building2,
  FileCheck2,
  Receipt,
  FileEdit,
  Settings as SettingsIcon,
  Shield,
  Plus,
  Printer,
  CheckCircle2,
  XCircle,
  Save,
  RefreshCw,
  LogOut,
  Download,
  Lock,
  Layers,
  Globe,
  Trash2,
  ArrowRightLeft,
  FileSpreadsheet,
  AlertTriangle,
  KeyRound,
  Database,
  Eye,
  EyeOff,
  Copy,
  Check,
  Send,
} from 'lucide-react';

function downloadCsvFile(filename: string, headers: string[], rows: (string | number | null | undefined)[][]) {
  const escapeCell = (val: string | number | null | undefined) => {
    const str = String(val ?? '');
    if (str.includes('"') || str.includes(',') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvLines = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))];
  const blob = new Blob(['\uFEFF' + csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function downloadJsonFile(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

interface AdminPortalProps {
  onNavigateHome: () => void;
}

interface StorageStatusResponse {
  supabase: {
    configured: boolean;
    connected: boolean;
    tablesReady: boolean;
    lastError: string | null;
    projectHost: string | null;
  };
  setupSql: string;
  counts: {
    requests: number;
    customers: number;
    suppliers: number;
    quotations: number;
    invoices: number;
    messages: number;
  };
}

const REQUEST_STATUS_LABELS: Record<string, { ar: string; en: string }> = {
  New: { ar: 'جديد', en: 'New' },
  'Under Review': { ar: 'قيد المراجعة', en: 'Under Review' },
  'Awaiting Information': { ar: 'بانتظار استكمال البيانات', en: 'Awaiting Information' },
  'Quotation Preparation': { ar: 'جاري إعداد عرض السعر', en: 'Quotation Preparation' },
  'Quotation Sent': { ar: 'تم إرسال عرض السعر', en: 'Quotation Sent' },
  Approved: { ar: 'معتمد', en: 'Approved' },
  'In Progress': { ar: 'قيد التنفيذ والتوريد', en: 'In Progress' },
  Completed: { ar: 'مكتمل ومسلّم', en: 'Completed' },
  Cancelled: { ar: 'ملغى', en: 'Cancelled' },
  Rejected: { ar: 'مرفوض', en: 'Rejected' },
};

const SUPPLIER_STATUS_LABELS: Record<string, { ar: string; en: string }> = {
  'Pending Review': { ar: 'قيد المراجعة الأولية', en: 'Pending Review' },
  'Under Assessment': { ar: 'قيد التقييم الفني', en: 'Under Assessment' },
  Approved: { ar: 'مورد معتمد', en: 'Approved' },
  Suspended: { ar: 'موقوف مؤقتاً', en: 'Suspended' },
  Rejected: { ar: 'مرفوض', en: 'Rejected' },
};

const INVOICE_STATUS_LABELS: Record<string, { ar: string; en: string }> = {
  Draft: { ar: 'مسودة', en: 'Draft' },
  Issued: { ar: 'صادرة', en: 'Issued' },
  'Partially Paid': { ar: 'مدفوعة جزئياً', en: 'Partially Paid' },
  Paid: { ar: 'مدفوعة بالكامل', en: 'Paid' },
  Overdue: { ar: 'متأخرة السداد', en: 'Overdue' },
  Cancelled: { ar: 'ملغاة', en: 'Cancelled' },
};

export const AdminPortal: React.FC<AdminPortalProps> = ({ onNavigateHome }) => {
  const {
    user,
    token,
    isAuthenticated,
    needsSetup,
    envLocked,
    authLoading,
    authError,
    setupAdminPassword,
    loginWithPassword,
    changeAdminPassword,
    logout,
    clearAuthError,
    getAuthHeaders,
  } = useAuth();

  const [adminLang, setAdminLang] = useState<'ar' | 'en'>('ar');
  const isAr = adminLang === 'ar';

  const [activeTab, setActiveTab] = useState<
    | 'inbox'
    | 'overview'
    | 'customers'
    | 'suppliers'
    | 'quotations'
    | 'invoices'
    | 'modules'
    | 'cms'
    | 'settings'
  >('inbox');

  // Login / First-run setup form state
  const [loginPassword, setLoginPassword] = useState('');
  const [setupPassword, setSetupPassword] = useState('');
  const [setupConfirmPassword, setSetupConfirmPassword] = useState('');
  const [showAuthPassword, setShowAuthPassword] = useState(false);
  const [localAuthError, setLocalAuthError] = useState<string | null>(null);

  // Change password state inside Settings
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmNewPwd, setConfirmNewPwd] = useState('');
  const [showChangePwd, setShowChangePwd] = useState(false);
  const [pwdFeedback, setPwdFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [savingPwd, setSavingPwd] = useState(false);

  // Operational Data State
  const [stats, setStats] = useState<any>(null);
  const [requests, setRequests] = useState<ProcurementRequest[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierRecord[]>([]);
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [quotations, setQuotations] = useState<QuotationRecord[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [contactMessages, setContactMessages] = useState<ContactMessageRecord[]>([]);
  const [settings, setSettings] = useState<CompanySettings | null>(null);
  const [cmsContent, setCmsContent] = useState<CMSContent | null>(null);
  const [storageStatus, setStorageStatus] = useState<StorageStatusResponse | null>(null);

  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);
  const [inboxSelectRequestId, setInboxSelectRequestId] = useState<string | null>(null);
  const [sqlCopied, setSqlCopied] = useState(false);
  const [copiedQuoteId, setCopiedQuoteId] = useState<string | null>(null);

  // Modals State
  const [selectedSupplier, setSelectedSupplier] = useState<SupplierRecord | null>(null);
  const [printableQuote, setPrintableQuote] = useState<QuotationRecord | null>(null);
  const [printableInvoice, setPrintableInvoice] = useState<InvoiceRecord | null>(null);
  const [confirmClearDemo, setConfirmClearDemo] = useState(false);
  const [clearingDemo, setClearingDemo] = useState(false);

  // Create Quotation Modal State
  const [showCreateQuoteModal, setShowCreateQuoteModal] = useState(false);
  const [newQuoteRecipient, setNewQuoteRecipient] = useState('');
  const [newQuoteEmail, setNewQuoteEmail] = useState('');
  const [newQuoteCompany, setNewQuoteCompany] = useState('');
  const [newQuoteCurrency, setNewQuoteCurrency] = useState('USD');
  const [newQuoteTaxRate, setNewQuoteTaxRate] = useState(0);
  const [newQuoteShipping, setNewQuoteShipping] = useState(0);
  const [newQuoteRequestId, setNewQuoteRequestId] = useState('');
  const [newQuoteItems, setNewQuoteItems] = useState<
    { description: string; quantity: number; unit: string; unitPrice: number; discountPercent: number }[]
  >([{ description: '', quantity: 1, unit: 'Units', unitPrice: 0, discountPercent: 0 }]);

  // Create / Update Invoice Modals
  const [showCreateInvoiceModal, setShowCreateInvoiceModal] = useState(false);
  const [invRecipientName, setInvRecipientName] = useState('');
  const [invRecipientEmail, setInvRecipientEmail] = useState('');
  const [invRecipientCompany, setInvRecipientCompany] = useState('');
  const [invCurrency, setInvCurrency] = useState('USD');
  const [invDescription, setInvDescription] = useState('');
  const [invAmount, setInvAmount] = useState<number>(0);
  const [invDueDate, setInvDueDate] = useState(() => new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0]);
  const [invNotes, setInvNotes] = useState('');

  const [editingInvoice, setEditingInvoice] = useState<InvoiceRecord | null>(null);
  const [editInvStatus, setEditInvStatus] = useState<string>('Issued');
  const [editInvAmountPaid, setEditInvAmountPaid] = useState<number>(0);
  const [editInvPaymentRef, setEditInvPaymentRef] = useState<string>('');
  const [editInvNotes, setEditInvNotes] = useState<string>('');

  const tStatus = (map: Record<string, { ar: string; en: string }>, key: string) =>
    map[key] ? (isAr ? map[key].ar : map[key].en) : key;

  const showNotification = useCallback((msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 4500);
  }, []);

  const unreadInboxCount = useMemo(() => {
    const reqUnread = requests.filter((r) => !r.archived && r.isRead === false).length;
    const supUnread = suppliers.filter((s) => !s.archived && s.isRead === false).length;
    const msgUnread = contactMessages.filter((m) => !m.archived && m.isRead === false).length;
    return reqUnread + supUnread + msgUnread;
  }, [requests, suppliers, contactMessages]);

  const fetchAllData = useCallback(async () => {
    if (!token) return;
    const headers = getAuthHeaders();
    setLoading(true);
    try {
      const [
        statsRes,
        reqRes,
        supRes,
        custRes,
        quotRes,
        invRes,
        msgRes,
        setRes,
        cmsRes,
        storageRes,
      ] = await Promise.all([
        fetch('/api/stats', { headers }),
        fetch('/api/requests', { headers }),
        fetch('/api/suppliers', { headers }),
        fetch('/api/customers', { headers }),
        fetch('/api/quotations', { headers }),
        fetch('/api/invoices', { headers }),
        fetch('/api/contact-messages', { headers }),
        fetch('/api/settings', { headers }),
        fetch('/api/content', { headers }),
        fetch('/api/admin/storage-status', { headers }),
      ]);

      if (statsRes.ok) setStats(await statsRes.json());
      if (reqRes.ok) {
        const d = await reqRes.json();
        setRequests(d.requests || []);
      }
      if (supRes.ok) {
        const d = await supRes.json();
        setSuppliers(d.suppliers || []);
      }
      if (custRes.ok) {
        const d = await custRes.json();
        setCustomers(d.customers || []);
      }
      if (quotRes.ok) {
        const d = await quotRes.json();
        setQuotations(d.quotations || []);
      }
      if (invRes.ok) {
        const d = await invRes.json();
        setInvoices(d.invoices || []);
      }
      if (msgRes.ok) {
        const d = await msgRes.json();
        setContactMessages(d.messages || []);
      }
      if (setRes.ok) {
        const d = await setRes.json();
        setSettings(d.settings);
      }
      if (cmsRes.ok) {
        const d = await cmsRes.json();
        setCmsContent(d.content);
      }
      if (storageRes.ok) {
        setStorageStatus(await storageRes.json());
      }
    } catch (err) {
      console.error('Error fetching admin data:', err);
    } finally {
      setLoading(false);
    }
  }, [token, getAuthHeaders]);

  useEffect(() => {
    if (isAuthenticated && token) {
      fetchAllData();
    }
  }, [isAuthenticated, token, fetchAllData]);

  const handleDownloadAttachment = async (attachmentId: string, fileName: string, downloadUrl?: string) => {
    const url = downloadUrl || `/api/uploads/${encodeURIComponent(attachmentId)}`;
    try {
      const res = await fetch(url, { headers: getAuthHeaders() });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(
          err.error ||
            (isAr
              ? 'هذا الملف عينة مبدئية ولا يحتوي على ملف مرفوع فعلياً على الخادم.'
              : 'Attachment binary is not stored on disk for this record.')
        );
      }
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objectUrl;
      a.download = fileName || 'attachment';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(objectUrl);
    } catch (err: any) {
      showNotification(err?.message || (isAr ? 'تعذر تنزيل الملف.' : 'Failed to download file.'));
    }
  };

  const handleOpenCreateQuoteFromRequest = (req: ProcurementRequest) => {
    setNewQuoteRecipient(req.fullName);
    setNewQuoteEmail(req.email);
    setNewQuoteCompany(req.organization || '');
    setNewQuoteRequestId(req.id);
    setShowCreateQuoteModal(true);
  };

  const handleUpdateSupplierStatus = async (supplierId: string, status: string, reviewNotes: string) => {
    try {
      const res = await fetch(`/api/suppliers/${supplierId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ status, reviewNotes, isRead: true }),
      });
      if (res.ok) {
        showNotification(isAr ? 'تم تحديث حالة اعتماد المورد بنجاح.' : 'Supplier status updated.');
        setSelectedSupplier(null);
        fetchAllData();
      } else {
        const err = await res.json().catch(() => ({}));
        showNotification(`${isAr ? 'خطأ:' : 'Error:'} ${err.error || 'Update failed'}`);
      }
    } catch (err: any) {
      showNotification(`${isAr ? 'خطأ:' : 'Error:'} ${err.message}`);
    }
  };

  const handleSaveSettings = async () => {
    if (!settings) return;
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ settings }),
      });
      if (res.ok) {
        showNotification(isAr ? 'تم حفظ إعدادات الشركة بنجاح.' : 'Company settings saved successfully.');
      } else {
        const err = await res.json().catch(() => ({}));
        showNotification(`${isAr ? 'خطأ:' : 'Error:'} ${err.error || 'Settings save failed'}`);
      }
    } catch (err: any) {
      showNotification(`${isAr ? 'خطأ:' : 'Error:'} ${err.message}`);
    }
  };

  const handleSaveCms = async () => {
    if (!cmsContent) return;
    try {
      const res = await fetch('/api/content', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ content: cmsContent }),
      });
      if (res.ok) {
        showNotification(isAr ? 'تم تحديث محتوى الموقع وحفظه بنجاح.' : 'Website CMS content updated successfully.');
      } else {
        const err = await res.json().catch(() => ({}));
        showNotification(`${isAr ? 'خطأ:' : 'Error:'} ${err.error || 'CMS save failed'}`);
      }
    } catch (err: any) {
      showNotification(`${isAr ? 'خطأ:' : 'Error:'} ${err.message}`);
    }
  };

  const handleCreateQuotation = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/quotations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          requestId: newQuoteRequestId || null,
          recipientName: newQuoteRecipient,
          recipientEmail: newQuoteEmail,
          recipientCompany: newQuoteCompany,
          currency: newQuoteCurrency,
          taxRatePercent: newQuoteTaxRate,
          shippingCost: newQuoteShipping,
          items: newQuoteItems,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setShowCreateQuoteModal(false);
        showNotification(
          isAr
            ? `تم إنشاء عرض السعر ${data.quotation.quoteNumber} بنجاح.`
            : `Quotation ${data.quotation.quoteNumber} created successfully.`
        );
        fetchAllData();
        setPrintableQuote(data.quotation);
      } else {
        const err = await res.json().catch(() => ({}));
        showNotification(`${isAr ? 'خطأ:' : 'Error:'} ${err.error || 'Failed to create quotation'}`);
      }
    } catch (err: any) {
      showNotification(`${isAr ? 'خطأ:' : 'Error:'} ${err.message}`);
    }
  };

  const handleMarkQuotationSent = async (qt: QuotationRecord) => {
    try {
      const res = await fetch(`/api/quotations/${qt.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ status: 'Sent' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update quotation status');
      showNotification(
        isAr
          ? `تم اعتماد عرض السعر ${qt.quoteNumber} وتحديث حالة الطلب المرتبط إلى (تم إرسال عرض السعر).`
          : `Quotation ${qt.quoteNumber} marked Sent.`
      );
      fetchAllData();
    } catch (err: any) {
      showNotification(`${isAr ? 'خطأ:' : 'Error:'} ${err.message}`);
    }
  };

  const handleCopyQuoteSummary = async (qt: QuotationRecord) => {
    const lines = [
      `FLOW LINES Supply Solutions — ${qt.quoteNumber}`,
      `${isAr ? 'العميل:' : 'Client:'} ${qt.recipientName}${qt.recipientCompany ? ` (${qt.recipientCompany})` : ''}`,
      `${isAr ? 'الإجمالي:' : 'Total:'} ${formatCurrency(qt.grandTotal, qt.currency)}`,
      `${isAr ? 'صالح حتى:' : 'Valid Until:'} ${qt.validUntil}`,
      ...qt.items.map((it, i) => `${i + 1}. ${it.description} (${it.quantity} ${it.unit}) — ${formatCurrency(it.lineTotal, qt.currency)}`),
    ];
    const ok = await copyTextWithFallback(lines.join('\n'));
    if (ok) {
      setCopiedQuoteId(qt.id);
      showNotification(isAr ? `تم نسخ ملخص العرض ${qt.quoteNumber} لمشاركته مع العميل.` : 'Quotation summary copied.');
      setTimeout(() => setCopiedQuoteId(null), 2500);
    }
  };

  const handleConvertQuoteToInvoice = async (qt: QuotationRecord) => {
    try {
      const res = await fetch('/api/invoices', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          quotationId: qt.id,
          customerId: qt.customerId || null,
          recipientName: qt.recipientName,
          recipientEmail: qt.recipientEmail,
          recipientCompany: qt.recipientCompany || '',
          currency: qt.currency,
          subtotal: qt.subtotal,
          taxAmount: qt.taxAmount,
          shippingCost: qt.shippingCost,
          grandTotal: qt.grandTotal,
          amountPaid: 0,
          status: 'Issued',
          notes: `فاتورة صادرة استناداً إلى عرض السعر رقم ${qt.quoteNumber}`,
          items: qt.items.map((it) => ({
            description: it.description,
            quantity: it.quantity,
            unit: it.unit,
            unitPrice: it.unitPrice,
            lineTotal: it.lineTotal,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to convert to invoice');
      showNotification(
        isAr
          ? `تم تحويل العرض ${qt.quoteNumber} إلى فاتورة رسمية رقم ${data.invoice.invoiceNumber}.`
          : `Converted quotation ${qt.quoteNumber} to invoice ${data.invoice.invoiceNumber}.`
      );
      setActiveTab('invoices');
      fetchAllData();
    } catch (err: any) {
      showNotification(`${isAr ? 'خطأ:' : 'Error:'} ${err.message}`);
    }
  };

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/invoices', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          recipientName: invRecipientName,
          recipientEmail: invRecipientEmail,
          recipientCompany: invRecipientCompany,
          currency: invCurrency,
          subtotal: invAmount,
          taxAmount: 0,
          shippingCost: 0,
          grandTotal: invAmount,
          amountPaid: 0,
          dueDate: invDueDate,
          status: 'Issued',
          notes: invNotes,
          items: [
            {
              description: invDescription || 'Supply & Logistics Services Package',
              quantity: 1,
              unit: 'Package',
              unitPrice: invAmount,
              lineTotal: invAmount,
            },
          ],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create invoice');
      setShowCreateInvoiceModal(false);
      setInvRecipientName('');
      setInvRecipientEmail('');
      setInvRecipientCompany('');
      setInvDescription('');
      setInvAmount(0);
      setInvNotes('');
      showNotification(
        isAr
          ? `تم إصدار الفاتورة ${data.invoice.invoiceNumber} بنجاح.`
          : `Invoice ${data.invoice.invoiceNumber} issued successfully.`
      );
      fetchAllData();
    } catch (err: any) {
      showNotification(`${isAr ? 'خطأ:' : 'Error:'} ${err.message}`);
    }
  };

  const handleUpdateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingInvoice) return;
    try {
      const res = await fetch(`/api/invoices/${editingInvoice.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          status: editInvStatus,
          amountPaid: editInvAmountPaid,
          paymentReference: editInvPaymentRef,
          notes: editInvNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Invoice update failed');
      setEditingInvoice(null);
      showNotification(
        isAr ? `تم تحديث حالة السداد للفاتورة ${data.invoice.invoiceNumber}.` : 'Invoice payment status updated.'
      );
      fetchAllData();
    } catch (err: any) {
      showNotification(`${isAr ? 'خطأ:' : 'Error:'} ${err.message}`);
    }
  };

  const handleExportFullBackup = () => {
    downloadJsonFile(`flowlines-backup-${new Date().toISOString().split('T')[0]}.json`, {
      exportedAt: new Date().toISOString(),
      exportedBy: user?.fullName,
      requests,
      customers,
      suppliers,
      quotations,
      invoices,
      contactMessages,
      settings,
      cmsContent,
    });
    showNotification(isAr ? 'تم تنزيل النسخة الاحتياطية الكاملة بصيغة JSON.' : 'Full JSON operations backup downloaded.');
  };

  const handleClearDemoData = async () => {
    setClearingDemo(true);
    try {
      const res = await fetch('/api/admin/clear-demo-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ mode: 'demo_only' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Cleanup failed');
      setConfirmClearDemo(false);
      showNotification(
        isAr
          ? 'تم حذف السجلات التجريبية وتطهير لوحة التحكم للعمل الفعلي بنجاح.'
          : 'Demo records removed cleanly.'
      );
      await fetchAllData();
    } catch (err: any) {
      showNotification(`${isAr ? 'خطأ:' : 'Error:'} ${err.message}`);
    } finally {
      setClearingDemo(false);
    }
  };

  const handleSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalAuthError(null);
    clearAuthError();
    if (setupPassword.length < 6) {
      setLocalAuthError(isAr ? 'كلمة المرور يجب أن تكون 6 أحرف على الأقل.' : 'Password must be at least 6 characters.');
      return;
    }
    if (setupPassword !== setupConfirmPassword) {
      setLocalAuthError(isAr ? 'كلمتا المرور غير متطابقتين.' : 'Passwords do not match.');
      return;
    }
    const ok = await setupAdminPassword(setupPassword);
    if (ok) {
      setSetupPassword('');
      setSetupConfirmPassword('');
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalAuthError(null);
    clearAuthError();
    if (!loginPassword) {
      setLocalAuthError(isAr ? 'يرجى إدخال كلمة المرور.' : 'Please enter your password.');
      return;
    }
    const ok = await loginWithPassword(loginPassword);
    if (ok) {
      setLoginPassword('');
    }
  };

  const handleChangePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdFeedback(null);
    if (newPwd.length < 6) {
      setPwdFeedback({
        ok: false,
        text: isAr ? 'كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل.' : 'New password must be at least 6 characters.',
      });
      return;
    }
    if (newPwd !== confirmNewPwd) {
      setPwdFeedback({
        ok: false,
        text: isAr ? 'تأكيد كلمة المرور الجديدة غير متطابق.' : 'Password confirmation does not match.',
      });
      return;
    }
    setSavingPwd(true);
    try {
      const res = await changeAdminPassword(currentPwd, newPwd);
      if (res.ok) {
        setCurrentPwd('');
        setNewPwd('');
        setConfirmNewPwd('');
        setPwdFeedback({
          ok: true,
          text: res.message || (isAr ? 'تم تغيير كلمة المرور بنجاح.' : 'Password updated successfully.'),
        });
        showNotification(isAr ? 'تم تحديث كلمة مرور لوحة التحكم وحفظها بنجاح.' : 'Admin password updated.');
      } else {
        setPwdFeedback({
          ok: false,
          text: res.error || (isAr ? 'تعذر تحديث كلمة المرور.' : 'Failed to change password.'),
        });
      }
    } finally {
      setSavingPwd(false);
    }
  };

  // Loading gate
  if (authLoading && !isAuthenticated) {
    return (
      <div
        dir={isAr ? 'rtl' : 'ltr'}
        className="min-h-screen flex items-center justify-center p-4 bg-[#F6F8FA] dark:bg-[#101C2C]"
      >
        <div className="text-center space-y-3 text-xs text-gray-500 dark:text-gray-300">
          <RefreshCw className="w-8 h-8 text-[#2877B8] animate-spin mx-auto" />
          <p className="font-semibold">
            {isAr ? 'جارٍ التحقق من بوابة الإدارة...' : 'Connecting to Admin Portal...'}
          </p>
        </div>
      </div>
    );
  }

  // Unauthenticated Password Setup or Login Screen
  if (!isAuthenticated) {
    const displayedError = localAuthError || authError;
    return (
      <div
        dir={isAr ? 'rtl' : 'ltr'}
        className="min-h-screen flex items-center justify-center p-4 bg-[#F6F8FA] dark:bg-[#101C2C]"
      >
        <div className="w-full max-w-md p-7 sm:p-8 rounded-2xl bg-white dark:bg-[#17283D] border border-[#E3E8ED] dark:border-[#243A56] shadow-xl space-y-6">
          <div className="flex items-center justify-between">
            <img
              src="/assets/aistudio/20261210_100622______6a343978.png"
              alt="FLOW LINES"
              className="h-14 w-auto rounded-lg object-contain"
            />
            <button
              type="button"
              onClick={() => setAdminLang(isAr ? 'en' : 'ar')}
              className="px-2.5 py-1 rounded border border-[#E3E8ED] dark:border-[#243A56] text-[11px] font-mono font-bold text-[#2877B8] dark:text-[#63B3ED] cursor-pointer"
            >
              {isAr ? 'EN' : 'عربي'}
            </button>
          </div>

          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-xl bg-[#101C2C] text-[#2877B8] flex items-center justify-center mx-auto border border-[#243A56]">
              {needsSetup ? <KeyRound className="w-6 h-6 text-[#149D96]" /> : <Lock className="w-6 h-6" />}
            </div>

            <h2 className="text-xl font-bold text-[#101C2C] dark:text-white">
              {needsSetup
                ? isAr
                  ? 'إعداد كلمة مرور لوحة التحكم لأول مرة'
                  : 'Set Up Admin Dashboard Password'
                : isAr
                ? 'دخول لوحة التحكم — فلو لاينز'
                : 'FLOW LINES Admin Login'}
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
              {needsSetup
                ? isAr
                  ? 'أنشئ كلمة المرور الخاصة بك الآن للدخول إلى صندوق الطلبات وإدارة المنصة. يمكنك تغييرها لاحقاً في أي وقت من الإعدادات.'
                  : 'Create your administrator password to access the Requests Inbox and platform settings. You can update it anytime inside Settings.'
                : isAr
                ? 'أدخل كلمة المرور للوصول إلى صندوق الطلبات والوارد وعروض الأسعار وإدارة المنصة.'
                : 'Enter your dashboard password to open the Internal Requests Inbox and workspace.'}
            </p>
          </div>

          {displayedError && (
            <div className="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-700/40 text-red-700 dark:text-red-300 text-xs font-semibold">
              {displayedError}
            </div>
          )}

          {needsSetup ? (
            <form onSubmit={handleSetupSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-200 mb-1.5">
                  {isAr ? 'كلمة المرور الجديدة (6 أحرف على الأقل)' : 'New Password (min 6 characters)'}
                </label>
                <div className="relative">
                  <input
                    type={showAuthPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={setupPassword}
                    onChange={(e) => setSetupPassword(e.target.value)}
                    placeholder={isAr ? 'أدخل كلمة المرور' : 'Enter password'}
                    className="w-full px-3.5 py-2.5 pe-10 rounded-lg border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C] text-[#101C2C] dark:text-white focus:outline-none focus:border-[#2877B8]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowAuthPassword((p) => !p)}
                    className="absolute top-2.5 end-3 text-gray-400 hover:text-gray-600 cursor-pointer"
                  >
                    {showAuthPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-200 mb-1.5">
                  {isAr ? 'تأكيد كلمة المرور' : 'Confirm Password'}
                </label>
                <input
                  type={showAuthPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={setupConfirmPassword}
                  onChange={(e) => setSetupConfirmPassword(e.target.value)}
                  placeholder={isAr ? 'أدخل كلمة المرور' : 'Enter password'}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C] text-[#101C2C] dark:text-white focus:outline-none focus:border-[#2877B8]"
                />
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3 px-4 rounded-lg font-bold text-xs bg-[#149D96] hover:bg-[#0F7F7A] text-white shadow-sm cursor-pointer transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <KeyRound className="w-4 h-4" />
                <span>{isAr ? 'حفظ كلمة المرور والدخول الآن' : 'Save Password & Enter'}</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleLoginSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-200 mb-1.5">
                  {isAr ? 'كلمة مرور لوحة التحكم' : 'Dashboard Password'}
                </label>
                <div className="relative">
                  <input
                    type={showAuthPassword ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder={isAr ? 'أدخل كلمة المرور' : 'Enter password'}
                    className="w-full px-3.5 py-2.5 pe-10 rounded-lg border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C] text-[#101C2C] dark:text-white focus:outline-none focus:border-[#2877B8]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowAuthPassword((p) => !p)}
                    className="absolute top-2.5 end-3 text-gray-400 hover:text-gray-600 cursor-pointer"
                  >
                    {showAuthPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3 px-4 rounded-lg font-bold text-xs bg-[#2877B8] hover:bg-[#1F649E] text-white shadow-sm cursor-pointer transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Shield className="w-4 h-4" />
                <span>{isAr ? 'دخول إلى لوحة التحكم' : 'Sign In to Dashboard'}</span>
              </button>
            </form>
          )}

          <div className="text-center pt-1">
            <button
              type="button"
              onClick={onNavigateHome}
              className="text-xs text-gray-500 hover:text-black dark:hover:text-white cursor-pointer"
            >
              {isAr ? 'العودة إلى الموقع العام' : 'Return to Public Website'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="min-h-screen bg-[#F6F8FA] dark:bg-[#101C2C] text-[#17212B] dark:text-[#E3E8ED] transition-colors duration-200"
    >
      {/* Toast Notification */}
      {notification && (
        <div className="fixed top-4 end-4 z-50 p-4 rounded-lg bg-[#17283D] text-white shadow-xl border border-[#2877B8] text-xs flex items-center gap-3">
          <Shield className="w-4 h-4 text-[#149D96] shrink-0" />
          <span>{notification}</span>
        </div>
      )}

      {/* Printable Quotation Modal */}
      {printableQuote && (
        <PrintableQuotation
          quotation={printableQuote}
          lang={adminLang}
          onClose={() => setPrintableQuote(null)}
        />
      )}

      {/* Printable Invoice Modal */}
      {printableInvoice && (
        <PrintableInvoice
          invoice={printableInvoice}
          lang={adminLang}
          onClose={() => setPrintableInvoice(null)}
        />
      )}

      {/* Top Admin Header */}
      <header className="bg-[#17283D] text-white border-b border-[#243A56] px-4 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-white p-1 flex items-center justify-center shrink-0">
            <img
              src="/assets/aistudio/20261210_100622______6a343978.png"
              alt="FLOW LINES"
              className="w-full h-full object-contain"
            />
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight">
              {isAr ? 'لوحة التشغيل والتحكم — فلو لاينز' : 'FLOW LINES Operations Workspace'}
            </h1>
            <p className="text-[11px] text-gray-300">
              {isAr
                ? 'صندوق الطلبات الداخلي وعروض الأسعار وإدارة المنصة'
                : 'Internal Requests Inbox, Quotations & Platform Control'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs">
          <button
            type="button"
            onClick={() => setAdminLang(isAr ? 'en' : 'ar')}
            className="px-2.5 py-1.5 rounded-md bg-[#101C2C] hover:bg-[#101C2C]/80 border border-[#243A56] text-[#90CDF4] font-mono font-bold cursor-pointer"
          >
            {isAr ? 'EN' : 'عربي'}
          </button>

          <button
            type="button"
            onClick={onNavigateHome}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#149D96] hover:bg-[#0F7F7A] text-white font-semibold transition-colors cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{isAr ? 'معاينة الموقع' : 'View Website'}</span>
          </button>

          <div className="flex items-center gap-2 bg-[#101C2C] px-3 py-1.5 rounded-md border border-[#243A56]">
            <span className="font-medium truncate max-w-[170px] sm:max-w-none">{user?.fullName || 'Saleem Alabsi'}</span>
          </div>

          <button
            type="button"
            onClick={async () => {
              await logout();
              setActiveTab('inbox');
            }}
            className="p-1.5 text-gray-300 hover:text-white rounded hover:bg-white/10 transition-colors cursor-pointer"
            title={isAr ? 'تسجيل الخروج' : 'Log Out'}
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <div className="max-w-7xl mx-auto px-3 sm:px-8 py-4 sm:py-8 flex flex-col md:flex-row items-start gap-4 sm:gap-8">
        {/* Sidebar */}
        <aside className="w-full md:w-64 shrink-0 bg-white dark:bg-[#17283D] rounded-xl border border-[#E3E8ED] dark:border-[#243A56] p-2 sm:p-3 shadow-xs">
          <nav className="flex md:flex-col overflow-x-auto md:overflow-x-visible gap-1.5 md:gap-1 text-xs font-medium pb-1 md:pb-0">
            {[
              {
                id: 'inbox',
                icon: <Inbox className="w-4 h-4" />,
                label: isAr ? 'صندوق الطلبات والوارد' : 'Requests Inbox',
                count: unreadInboxCount > 0 ? unreadInboxCount : requests.length + suppliers.length + contactMessages.length,
                highlightUnread: unreadInboxCount > 0,
              },
              { id: 'overview', icon: <LayoutDashboard className="w-4 h-4" />, label: isAr ? 'نظرة عامة' : 'Overview' },
              { id: 'customers', icon: <Users className="w-4 h-4" />, label: isAr ? 'العملاء والجهات' : 'Customers & Orgs', count: customers.length },
              { id: 'suppliers', icon: <Building2 className="w-4 h-4" />, label: isAr ? 'سجل الموردين' : 'Suppliers', count: suppliers.length },
              { id: 'quotations', icon: <FileCheck2 className="w-4 h-4" />, label: isAr ? 'عروض الأسعار' : 'Quotations', count: quotations.length },
              { id: 'invoices', icon: <Receipt className="w-4 h-4" />, label: isAr ? 'الفواتير والتحصيل' : 'Invoices', count: invoices.length },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`shrink-0 md:w-full flex items-center justify-between gap-2 px-3 py-2 sm:py-2.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-[#2877B8] text-white font-bold'
                    : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  {tab.icon}
                  <span>{tab.label}</span>
                </span>
                {typeof tab.count === 'number' && (
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-bold ${
                      tab.highlightUnread && activeTab !== tab.id
                        ? 'bg-[#E52521] text-white'
                        : activeTab === tab.id
                        ? 'bg-white/20 text-white'
                        : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            ))}

            <div className="hidden md:block pt-2 border-t border-gray-200 dark:border-gray-800" />

            <button
              onClick={() => setActiveTab('modules')}
              className={`shrink-0 md:w-full flex items-center justify-between gap-2 px-3 py-2 sm:py-2.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'modules'
                  ? 'bg-[#149D96] text-white font-bold shadow-xs'
                  : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Layers className="w-4 h-4" />
                <span className="font-semibold">
                  {isAr ? 'تخصيص الصفحة الرئيسية' : 'Homepage Customizer'}
                </span>
              </span>
              <span
                className={`text-[9px] px-1.5 py-0.5 rounded font-mono font-bold ${
                  activeTab === 'modules'
                    ? 'bg-white/20 text-white'
                    : 'bg-[#149D96]/15 text-[#149D96] dark:text-[#5eead4]'
                }`}
              >
                12
              </span>
            </button>

            <button
              onClick={() => setActiveTab('cms')}
              className={`shrink-0 md:w-full flex items-center justify-between gap-2 px-3 py-2 sm:py-2.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'cms'
                  ? 'bg-[#2877B8] text-white font-bold'
                  : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <FileEdit className="w-4 h-4" />
                <span>{isAr ? 'محتوى الموقع' : 'Website CMS'}</span>
              </span>
            </button>

            <button
              onClick={() => setActiveTab('settings')}
              className={`shrink-0 md:w-full flex items-center justify-between gap-2 px-3 py-2 sm:py-2.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'settings'
                  ? 'bg-[#2877B8] text-white font-bold'
                  : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <SettingsIcon className="w-4 h-4" />
                <span>{isAr ? 'الإعدادات وكلمة المرور' : 'Settings & Password'}</span>
              </span>
            </button>
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 w-full min-w-0 space-y-6">
          {/* TAB 1 (DEFAULT): UNIFIED INTERNAL REQUESTS INBOX */}
          {activeTab === 'inbox' && (
            <InternalInbox
              adminLang={adminLang}
              requests={requests}
              suppliers={suppliers}
              contactMessages={contactMessages}
              loading={loading}
              getAuthHeaders={getAuthHeaders}
              onRefresh={fetchAllData}
              onDownloadAttachment={handleDownloadAttachment}
              onCreateQuotationFromRequest={handleOpenCreateQuoteFromRequest}
              onNotification={showNotification}
              initialSelectRequestId={inboxSelectRequestId}
              onClearInitialSelection={() => setInboxSelectRequestId(null)}
            />
          )}

          {/* TAB 2: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-5 rounded-xl bg-white dark:bg-[#17283D] border border-[#E3E8ED] dark:border-[#243A56] shadow-xs">
                  <span className="text-xs text-gray-500 font-medium">
                    {isAr ? 'إجمالي طلبات التوريد' : 'Total Requisitions'}
                  </span>
                  <p className="font-mono text-2xl font-bold text-[#101C2C] dark:text-white mt-1">
                    {stats?.totalRequests ?? requests.length}
                  </p>
                  <span className="text-[11px] text-gray-400 mt-1 block">
                    {isAr ? 'مسجلة في صندوق الطلبات' : 'Stored in Requests Inbox'}
                  </span>
                </div>

                <div className="p-5 rounded-xl bg-white dark:bg-[#17283D] border border-[#E3E8ED] dark:border-[#243A56] shadow-xs">
                  <span className="text-xs text-blue-600 dark:text-blue-400 font-medium">
                    {isAr ? 'غير مقروء في الصندوق' : 'Unread in Inbox'}
                  </span>
                  <p className="font-mono text-2xl font-bold text-[#2877B8] dark:text-[#63B3ED] mt-1">
                    {unreadInboxCount}
                  </p>
                  <span className="text-[11px] text-gray-400 mt-1 block">
                    {isAr ? 'طلبات ورسائل بانتظار الفتح' : 'Items awaiting review'}
                  </span>
                </div>

                <div className="p-5 rounded-xl bg-white dark:bg-[#17283D] border border-[#E3E8ED] dark:border-[#243A56] shadow-xs">
                  <span className="text-xs text-amber-600 dark:text-amber-400 font-medium">
                    {isAr ? 'عروض الأسعار النشطة' : 'Active Quotations'}
                  </span>
                  <p className="font-mono text-2xl font-bold text-[#D99A3B] mt-1">{quotations.length}</p>
                  <span className="text-[11px] text-gray-400 mt-1 block font-mono">
                    {isAr ? 'الإجمالي:' : 'Total:'} ${(stats?.totalQuotedValue || 0).toLocaleString()}
                  </span>
                </div>

                <div className="p-5 rounded-xl bg-white dark:bg-[#17283D] border border-[#E3E8ED] dark:border-[#243A56] shadow-xs">
                  <span className="text-xs text-teal-600 dark:text-teal-400 font-medium">
                    {isAr ? 'موردون قيد الاعتماد' : 'Suppliers Under Review'}
                  </span>
                  <p className="font-mono text-2xl font-bold text-[#149D96] mt-1">
                    {suppliers.filter((s) => s.status === 'Pending Review' || s.status === 'Under Assessment').length}
                  </p>
                  <span className="text-[11px] text-gray-400 mt-1 block">
                    {isAr ? 'بانتظار مطابقة الوثائق' : 'Pending document verification'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="p-6 rounded-xl bg-white dark:bg-[#17283D] border border-[#E3E8ED] dark:border-[#243A56] shadow-xs">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-4">
                    {isAr ? 'توزيع حالات الطلبات' : 'Status Distribution'}
                  </h3>
                  <div className="space-y-2.5 text-xs">
                    {['New', 'Under Review', 'Quotation Preparation', 'Approved', 'Completed'].map((st) => {
                      const count = requests.filter((r) => r.status === st).length;
                      const pct = requests.length > 0 ? Math.round((count / requests.length) * 100) : 0;
                      return (
                        <div key={st}>
                          <div className="flex justify-between text-gray-600 dark:text-gray-300 mb-1">
                            <span>{tStatus(REQUEST_STATUS_LABELS, st)}</span>
                            <span className="font-mono font-semibold">
                              {count} ({pct}%)
                            </span>
                          </div>
                          <div className="w-full h-1.5 bg-gray-200 dark:bg-gray-800 rounded-full overflow-hidden">
                            <div className="h-full bg-[#2877B8]" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="lg:col-span-2 p-6 rounded-xl bg-white dark:bg-[#17283D] border border-[#E3E8ED] dark:border-[#243A56] shadow-xs">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">
                      {isAr ? 'أحدث طلبات التوريد واللوجستيات' : 'Recent Requisitions'}
                    </h3>
                    <button
                      onClick={() => setActiveTab('inbox')}
                      className="text-xs text-[#2877B8] dark:text-[#63B3ED] hover:underline cursor-pointer"
                    >
                      {isAr ? 'فتح صندوق الطلبات' : 'Open Requests Inbox'}
                    </button>
                  </div>

                  <div className="divide-y divide-gray-100 dark:divide-gray-800 text-xs">
                    {requests.slice(0, 5).map((req) => (
                      <div
                        key={req.id}
                        onClick={() => {
                          setInboxSelectRequestId(req.id);
                          setActiveTab('inbox');
                        }}
                        className="py-3 flex items-center justify-between gap-4 hover:bg-gray-50 dark:hover:bg-gray-800/50 cursor-pointer rounded px-2 transition-colors"
                      >
                        <div>
                          <span className="font-mono font-bold text-[#2877B8] dark:text-[#63B3ED] block">
                            {req.referenceNumber}
                          </span>
                          <span className="text-gray-800 dark:text-gray-200 font-medium">
                            {req.fullName} {req.organization && `• ${req.organization}`}
                          </span>
                          <span className="text-gray-400 block text-[11px]">
                            {req.serviceId.replace(/_/g, ' ')} • {new Date(req.createdAt).toLocaleDateString()}
                          </span>
                        </div>

                        <span className="px-2.5 py-1 rounded text-[11px] font-semibold bg-gray-100 dark:bg-[#101C2C] text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700 shrink-0">
                          {tStatus(REQUEST_STATUS_LABELS, req.status)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: CUSTOMERS & ORGS */}
          {activeTab === 'customers' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-base font-bold text-[#101C2C] dark:text-white">
                  {isAr ? 'سجل العملاء والجهات المستفيدة' : 'Clients & Institutional Directory'}
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    downloadCsvFile(
                      `flowlines-customers-${new Date().toISOString().split('T')[0]}.csv`,
                      ['Entity', 'Type', 'Contact', 'Email', 'Phone', 'City', 'Country', 'Requisitions'],
                      customers.map((c) => [
                        c.companyName || c.contactName,
                        c.organizationType,
                        c.contactName,
                        c.email,
                        c.phone,
                        c.city || '',
                        c.country || '',
                        c.requestCount || 1,
                      ])
                    )
                  }
                  className="px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D] text-gray-700 dark:text-gray-200 hover:border-[#2877B8] flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-[#149D96]" />
                  <span>{isAr ? 'تصدير CSV' : 'Export CSV'}</span>
                </button>
              </div>
              <div className="bg-white dark:bg-[#17283D] rounded-xl border border-[#E3E8ED] dark:border-[#243A56] overflow-x-auto shadow-xs">
                <table className={`w-full ${isAr ? 'text-right' : 'text-left'} text-xs`}>
                  <thead className="bg-[#101C2C] text-white">
                    <tr>
                      <th className="py-3 px-4 font-semibold">{isAr ? 'الجهة / الشركة' : 'Entity / Company'}</th>
                      <th className="py-3 px-4 font-semibold">{isAr ? 'التصنيف' : 'Type'}</th>
                      <th className="py-3 px-4 font-semibold">{isAr ? 'جهة الاتصال' : 'Primary Contact'}</th>
                      <th className="py-3 px-4 font-semibold">{isAr ? 'البريد والهاتف' : 'Email & Phone'}</th>
                      <th className="py-3 px-4 font-semibold">{isAr ? 'الموقع' : 'Location'}</th>
                      <th className="py-3 px-4 font-semibold text-center">{isAr ? 'عدد الطلبات' : 'Requisitions'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E3E8ED] dark:divide-[#243A56]">
                    {customers.map((cust) => (
                      <tr key={cust.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/40">
                        <td className="py-3 px-4 font-bold text-gray-900 dark:text-white">
                          {cust.companyName || cust.contactName}
                        </td>
                        <td className="py-3 px-4 uppercase text-[11px] font-semibold text-gray-500">
                          {cust.organizationType}
                        </td>
                        <td className="py-3 px-4 font-medium text-gray-800 dark:text-gray-200">{cust.contactName}</td>
                        <td className="py-3 px-4 text-gray-600 dark:text-gray-400">
                          <div className="font-mono">{cust.email}</div>
                          <div className="text-[11px] font-mono">{cust.phone}</div>
                        </td>
                        <td className="py-3 px-4 text-gray-600 dark:text-gray-400">
                          {cust.city ? `${cust.city}, ` : ''}
                          {cust.country || (isAr ? 'غير محدد' : 'N/A')}
                        </td>
                        <td className="py-3 px-4 text-center font-mono font-bold text-[#2877B8] dark:text-[#63B3ED]">
                          {cust.requestCount || 1}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: SUPPLIERS */}
          {activeTab === 'suppliers' && (
            <div className="bg-white dark:bg-[#17283D] rounded-xl border border-[#E3E8ED] dark:border-[#243A56] overflow-x-auto shadow-xs">
              <table className={`w-full ${isAr ? 'text-right' : 'text-left'} text-xs`}>
                <thead className="bg-[#101C2C] text-white">
                  <tr>
                    <th className="py-3 px-4 font-semibold">{isAr ? 'رمز المورد' : 'Supplier Code'}</th>
                    <th className="py-3 px-4 font-semibold">{isAr ? 'اسم الشركة' : 'Company Name'}</th>
                    <th className="py-3 px-4 font-semibold">{isAr ? 'مجالات التوريد' : 'Categories'}</th>
                    <th className="py-3 px-4 font-semibold">{isAr ? 'الموقع' : 'Location'}</th>
                    <th className="py-3 px-4 font-semibold">{isAr ? 'حالة التقييم' : 'Review Status'}</th>
                    <th className="py-3 px-4 font-semibold text-end">{isAr ? 'إجراء' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E8ED] dark:divide-[#243A56]">
                  {suppliers.map((sup) => (
                    <tr key={sup.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/40">
                      <td className="py-3 px-4 font-mono font-bold text-[#D99A3B]">{sup.referenceNumber}</td>
                      <td className="py-3 px-4">
                        <span className="font-bold block text-gray-900 dark:text-white">{sup.companyName}</span>
                        <span className="text-[11px] text-gray-500">
                          {sup.contactName} • {sup.email}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap gap-1">
                          {sup.businessCategories.slice(0, 2).map((cat, i) => (
                            <span
                              key={i}
                              className="px-1.5 py-0.5 rounded bg-gray-100 dark:bg-[#101C2C] text-[10px] text-gray-600 dark:text-gray-300"
                            >
                              {cat.replace(/_/g, ' ')}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-gray-600 dark:text-gray-400">
                        {sup.city}, {sup.country}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                            sup.status === 'Approved'
                              ? 'bg-emerald-500/20 text-emerald-600'
                              : sup.status === 'Under Assessment'
                              ? 'bg-amber-500/20 text-amber-600'
                              : 'bg-gray-200 dark:bg-gray-800 text-gray-600'
                          }`}
                        >
                          {tStatus(SUPPLIER_STATUS_LABELS, sup.status)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-end">
                        <button
                          onClick={() => setSelectedSupplier(sup)}
                          className="px-3 py-1.5 bg-gray-800 hover:bg-black text-white dark:bg-[#2877B8] dark:hover:bg-[#1F649E] rounded text-xs font-semibold cursor-pointer"
                        >
                          {isAr ? 'مراجعة وتقييم' : 'Evaluate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 5: QUOTATIONS */}
          {activeTab === 'quotations' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-bold text-[#101C2C] dark:text-white">
                    {isAr ? 'سجل عروض الأسعار التجارية' : 'Commercial Quotations Registry'}
                  </h3>
                  <p className="text-xs text-gray-500">
                    {isAr
                      ? 'عروض الأسعار الرسمية المفصلة مع الطباعة كـ PDF ونسخ الملخص والتحويل المباشر إلى فواتير.'
                      : 'Official itemized quotations with PDF print, summary copy, and invoice conversion.'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      downloadCsvFile(
                        `flowlines-quotations-${new Date().toISOString().split('T')[0]}.csv`,
                        ['Quote Number', 'Recipient', 'Email', 'Company', 'Currency', 'Grand Total', 'Valid Until', 'Status'],
                        quotations.map((q) => [
                          q.quoteNumber,
                          q.recipientName,
                          q.recipientEmail,
                          q.recipientCompany || '',
                          q.currency,
                          q.grandTotal,
                          q.validUntil,
                          q.status,
                        ])
                      )
                    }
                    className="px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D] text-gray-700 dark:text-gray-200 hover:border-[#2877B8] flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-[#149D96]" />
                    <span>{isAr ? 'تصدير CSV' : 'Export CSV'}</span>
                  </button>
                  <button
                    onClick={() => setShowCreateQuoteModal(true)}
                    className="px-4 py-2 bg-[#2877B8] hover:bg-[#1F649E] text-white rounded text-xs font-semibold flex items-center gap-2 cursor-pointer shadow-xs"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{isAr ? 'إنشاء عرض سعر جديد' : 'Create Quotation'}</span>
                  </button>
                </div>
              </div>

              <div className="bg-white dark:bg-[#17283D] rounded-xl border border-[#E3E8ED] dark:border-[#243A56] overflow-x-auto shadow-xs">
                <table className={`w-full ${isAr ? 'text-right' : 'text-left'} text-xs`}>
                  <thead className="bg-[#101C2C] text-white">
                    <tr>
                      <th className="py-3 px-4 font-semibold">{isAr ? 'رقم العرض' : 'Quote Number'}</th>
                      <th className="py-3 px-4 font-semibold">{isAr ? 'الجهة المستفيدة' : 'Recipient'}</th>
                      <th className="py-3 px-4 font-semibold">{isAr ? 'الطلب المرتبط' : 'Linked Request'}</th>
                      <th className="py-3 px-4 font-semibold">{isAr ? 'صالح حتى' : 'Valid Until'}</th>
                      <th className="py-3 px-4 font-semibold text-end">{isAr ? 'الإجمالي' : 'Grand Total'}</th>
                      <th className="py-3 px-4 font-semibold">{isAr ? 'الحالة' : 'Status'}</th>
                      <th className="py-3 px-4 font-semibold text-end">{isAr ? 'إجراءات' : 'Actions'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E3E8ED] dark:divide-[#243A56]">
                    {quotations.map((qt) => (
                      <tr key={qt.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/40">
                        <td className="py-3 px-4 font-mono font-bold text-[#2877B8] dark:text-[#63B3ED]">
                          {qt.quoteNumber}
                        </td>
                        <td className="py-3 px-4 font-medium text-gray-900 dark:text-white">
                          {qt.recipientName}
                          {qt.recipientCompany && ` (${qt.recipientCompany})`}
                        </td>
                        <td className="py-3 px-4 font-mono text-gray-500">
                          {qt.requestId || (isAr ? 'عرض مباشر' : 'Direct')}
                        </td>
                        <td className="py-3 px-4 text-gray-600 dark:text-gray-400 font-mono">{qt.validUntil}</td>
                        <td className="py-3 px-4 text-end font-mono font-bold text-gray-900 dark:text-white">
                          {formatCurrency(qt.grandTotal, qt.currency)}
                        </td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-gray-100 dark:bg-[#101C2C] text-gray-800 dark:text-gray-200 border border-gray-300 dark:border-gray-700">
                            {qt.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-end">
                          <div className="flex items-center justify-end gap-1.5 flex-wrap">
                            {qt.status !== 'Sent' && (
                              <button
                                type="button"
                                onClick={() => handleMarkQuotationSent(qt)}
                                className="px-2.5 py-1 bg-[#2877B8] hover:bg-[#1F649E] text-white rounded font-semibold flex items-center gap-1 cursor-pointer"
                              >
                                <Send className="w-3 h-3" />
                                <span>{isAr ? 'اعتماد وإرسال' : 'Mark Sent'}</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleCopyQuoteSummary(qt)}
                              className="px-2.5 py-1 bg-gray-100 hover:bg-gray-200 dark:bg-[#101C2C] dark:hover:bg-gray-800 text-[#17212B] dark:text-white rounded border border-gray-300 dark:border-gray-700 font-semibold flex items-center gap-1 cursor-pointer"
                            >
                              {copiedQuoteId === qt.id ? (
                                <Check className="w-3.5 h-3.5 text-[#1EB25A]" />
                              ) : (
                                <Copy className="w-3.5 h-3.5 text-[#149D96]" />
                              )}
                              <span>{isAr ? 'نسخ الملخص' : 'Copy Summary'}</span>
                            </button>
                            <button
                              onClick={() => handleConvertQuoteToInvoice(qt)}
                              className="px-2.5 py-1 bg-[#149D96]/15 hover:bg-[#149D96]/25 text-[#149D96] dark:text-[#5EEAD4] rounded border border-[#149D96]/30 font-semibold flex items-center gap-1 cursor-pointer"
                            >
                              <ArrowRightLeft className="w-3.5 h-3.5" />
                              <span>{isAr ? 'تحويل لفاتورة' : 'Invoice'}</span>
                            </button>
                            <button
                              onClick={() => setPrintableQuote(qt)}
                              className="px-2.5 py-1 bg-gray-100 hover:bg-gray-200 dark:bg-[#101C2C] dark:hover:bg-gray-800 text-[#17212B] dark:text-white rounded border border-gray-300 dark:border-gray-700 font-semibold flex items-center gap-1 cursor-pointer"
                            >
                              <Printer className="w-3.5 h-3.5 text-[#2877B8]" />
                              <span>{isAr ? 'طباعة / PDF' : 'Print'}</span>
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

          {/* TAB 6: INVOICES */}
          {activeTab === 'invoices' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-bold text-[#101C2C] dark:text-white">
                    {isAr ? 'سجل الفواتير والتحصيل المالي' : 'Invoices & Payments Registry'}
                  </h3>
                  <p className="text-xs text-gray-500">
                    {isAr
                      ? 'إصدار الفواتير التجارية ومتابعة الدفعات والمبالغ المحصلة.'
                      : 'Issue commercial invoices and track verified payments.'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      downloadCsvFile(
                        `flowlines-invoices-${new Date().toISOString().split('T')[0]}.csv`,
                        ['Invoice #', 'Recipient', 'Email', 'Company', 'Currency', 'Grand Total', 'Paid', 'Due Date', 'Status', 'Payment Ref'],
                        invoices.map((i) => [
                          i.invoiceNumber,
                          i.recipientName,
                          i.recipientEmail,
                          i.recipientCompany || '',
                          i.currency,
                          i.grandTotal,
                          i.amountPaid || 0,
                          i.dueDate,
                          i.status,
                          i.paymentReference || '',
                        ])
                      )
                    }
                    className="px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D] text-gray-700 dark:text-gray-200 hover:border-[#2877B8] flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-[#149D96]" />
                    <span>{isAr ? 'تصدير CSV' : 'Export CSV'}</span>
                  </button>
                  <button
                    onClick={() => setShowCreateInvoiceModal(true)}
                    className="px-4 py-2 bg-[#2877B8] hover:bg-[#1F649E] text-white rounded text-xs font-semibold flex items-center gap-2 cursor-pointer shadow-xs"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{isAr ? 'إنشاء فاتورة جديدة' : 'New Invoice'}</span>
                  </button>
                </div>
              </div>

              <div className="bg-white dark:bg-[#17283D] rounded-xl border border-[#E3E8ED] dark:border-[#243A56] overflow-x-auto shadow-xs">
                <table className={`w-full ${isAr ? 'text-right' : 'text-left'} text-xs`}>
                  <thead className="bg-[#101C2C] text-white">
                    <tr>
                      <th className="py-3 px-4 font-semibold">{isAr ? 'رقم الفاتورة' : 'Invoice #'}</th>
                      <th className="py-3 px-4 font-semibold">{isAr ? 'العميل / الجهة' : 'Recipient'}</th>
                      <th className="py-3 px-4 font-semibold">{isAr ? 'تاريخ الاستحقاق' : 'Due Date'}</th>
                      <th className="py-3 px-4 font-semibold text-end">{isAr ? 'الإجمالي' : 'Amount'}</th>
                      <th className="py-3 px-4 font-semibold text-end">{isAr ? 'المدفوع' : 'Paid'}</th>
                      <th className="py-3 px-4 font-semibold">{isAr ? 'حالة السداد' : 'Status'}</th>
                      <th className="py-3 px-4 font-semibold text-end">{isAr ? 'إجراء' : 'Action'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E3E8ED] dark:divide-[#243A56]">
                    {invoices.map((inv) => (
                      <tr key={inv.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/40">
                        <td className="py-3 px-4 font-mono font-bold text-gray-900 dark:text-white">
                          {inv.invoiceNumber}
                        </td>
                        <td className="py-3 px-4 font-medium">
                          {inv.recipientName} {inv.recipientCompany && `• ${inv.recipientCompany}`}
                        </td>
                        <td className="py-3 px-4 text-gray-500 font-mono">{inv.dueDate}</td>
                        <td className="py-3 px-4 text-end font-mono font-bold text-[#2877B8] dark:text-[#63B3ED]">
                          {formatCurrency(inv.grandTotal, inv.currency)}
                        </td>
                        <td className="py-3 px-4 text-end font-mono text-emerald-600 dark:text-emerald-400">
                          {formatCurrency(inv.amountPaid || 0, inv.currency)}
                        </td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-gray-100 dark:bg-[#101C2C] text-gray-800 dark:text-gray-200 border border-gray-300 dark:border-gray-700">
                            {tStatus(INVOICE_STATUS_LABELS, inv.status)}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-end">
                          <div className="flex items-center justify-end gap-1.5 flex-wrap">
                            <button
                              type="button"
                              onClick={() => setPrintableInvoice(inv)}
                              className="px-2.5 py-1 bg-gray-100 hover:bg-gray-200 dark:bg-[#101C2C] dark:hover:bg-gray-800 text-[#17212B] dark:text-white rounded border border-gray-300 dark:border-gray-700 font-semibold flex items-center gap-1 cursor-pointer"
                            >
                              <Printer className="w-3.5 h-3.5 text-[#2877B8]" />
                              <span>{isAr ? 'طباعة / PDF' : 'Print'}</span>
                            </button>
                            <button
                              onClick={() => {
                                setEditingInvoice(inv);
                                setEditInvStatus(inv.status);
                                setEditInvAmountPaid(inv.amountPaid || 0);
                                setEditInvPaymentRef(inv.paymentReference || '');
                                setEditInvNotes(inv.notes || '');
                              }}
                              className="px-2.5 py-1 bg-[#2877B8] hover:bg-[#1F649E] text-white rounded text-xs font-semibold cursor-pointer"
                            >
                              {isAr ? 'تسجيل دفعة' : 'Update Payment'}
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

          {/* TAB 7: HOMEPAGE 12-MODULE CUSTOMIZER */}
          {activeTab === 'modules' && (
            <HomePageCustomizer
              adminLang={adminLang}
              onNotification={showNotification}
              onPreviewHome={onNavigateHome}
            />
          )}

          {/* TAB 8: WEBSITE CMS */}
          {activeTab === 'cms' && cmsContent && (
            <div className="p-6 rounded-2xl bg-white dark:bg-[#17283D] border border-[#E3E8ED] dark:border-[#243A56] space-y-8 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E3E8ED] dark:border-[#243A56] pb-4">
                <div>
                  <h3 className="text-base font-bold text-[#101C2C] dark:text-white">
                    {isAr ? 'إدارة النصوص المؤسسية للموقع' : 'Website Content Management (Arabic & English)'}
                  </h3>
                  <p className="text-gray-500">
                    {isAr
                      ? 'تعديل عناوين الهيرو والرسالة المؤسسية مع الحفظ الفوري.'
                      : 'Edit corporate statements and homepage hero copy directly.'}
                  </p>
                </div>
                <button
                  onClick={handleSaveCms}
                  className="px-4 py-2 bg-[#2877B8] hover:bg-[#1F649E] text-white rounded text-xs font-semibold flex items-center gap-2 cursor-pointer shadow-xs"
                >
                  <Save className="w-4 h-4" />
                  <span>{isAr ? 'حفظ المحتوى' : 'Save CMS Content'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium text-gray-700 dark:text-gray-300 mb-1">
                    {isAr ? 'العنوان الرئيسي (عربي)' : 'Hero Title (Arabic)'}
                  </label>
                  <input
                    type="text"
                    dir="rtl"
                    value={cmsContent.hero.titleAr}
                    onChange={(e) =>
                      setCmsContent({
                        ...cmsContent,
                        hero: { ...cmsContent.hero, titleAr: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C]"
                  />
                </div>
                <div>
                  <label className="block font-medium text-gray-700 dark:text-gray-300 mb-1">
                    {isAr ? 'العنوان الرئيسي (إنجليزي)' : 'Hero Title (English)'}
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={cmsContent.hero.titleEn}
                    onChange={(e) =>
                      setCmsContent({
                        ...cmsContent,
                        hero: { ...cmsContent.hero, titleEn: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C]"
                  />
                </div>
                <div>
                  <label className="block font-medium text-gray-700 dark:text-gray-300 mb-1">
                    {isAr ? 'النص التعريفي (عربي)' : 'Positioning Statement (Arabic)'}
                  </label>
                  <textarea
                    rows={3}
                    dir="rtl"
                    value={cmsContent.hero.descriptionAr}
                    onChange={(e) =>
                      setCmsContent({
                        ...cmsContent,
                        hero: { ...cmsContent.hero, descriptionAr: e.target.value },
                      })
                    }
                    className="w-full p-2.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C]"
                  />
                </div>
                <div>
                  <label className="block font-medium text-gray-700 dark:text-gray-300 mb-1">
                    {isAr ? 'النص التعريفي (إنجليزي)' : 'Positioning Statement (English)'}
                  </label>
                  <textarea
                    rows={3}
                    dir="ltr"
                    value={cmsContent.hero.descriptionEn}
                    onChange={(e) =>
                      setCmsContent({
                        ...cmsContent,
                        hero: { ...cmsContent.hero, descriptionEn: e.target.value },
                      })
                    }
                    className="w-full p-2.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 9: SETTINGS, CHANGE PASSWORD & SUPABASE PERSISTENCE */}
          {activeTab === 'settings' && (
            <div className="space-y-6 text-xs">
              {/* 1. Change Password Card */}
              <div className="p-6 rounded-2xl bg-white dark:bg-[#17283D] border border-[#E3E8ED] dark:border-[#243A56] space-y-4 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E3E8ED] dark:border-[#243A56] pb-3">
                  <div>
                    <h3 className="text-base font-bold text-[#101C2C] dark:text-white flex items-center gap-2">
                      <KeyRound className="w-4 h-4 text-[#2877B8]" />
                      <span>{isAr ? 'كلمة مرور لوحة التحكم' : 'Admin Dashboard Password'}</span>
                    </h3>
                    <p className="text-gray-500 mt-0.5">
                      {isAr
                        ? 'غيّر كلمة المرور الخاصة بك في أي وقت مع تشفير فوري على الخادم وقاعدة البيانات.'
                        : 'Change your dashboard password anytime with salted scrypt server hashing.'}
                    </p>
                  </div>
                </div>

                {envLocked ? (
                  <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-700/40 text-amber-900 dark:text-amber-200">
                    {isAr
                      ? 'كلمة المرور تُدار حالياً من متغير البيئة ADMIN_PASSWORD في إعدادات الاستضافة (Render). إذا أردت تغييرها مباشرة من هنا، احذف ADMIN_PASSWORD من Render.'
                      : 'Password is currently managed by the ADMIN_PASSWORD environment variable. Remove ADMIN_PASSWORD in Render to manage it directly here.'}
                  </div>
                ) : (
                  <form onSubmit={handleChangePasswordSubmit} className="space-y-4">
                    {pwdFeedback && (
                      <div
                        className={`p-3 rounded-lg border font-semibold ${
                          pwdFeedback.ok
                            ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-700/40 text-emerald-700 dark:text-emerald-300'
                            : 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-700/40 text-red-700 dark:text-red-300'
                        }`}
                      >
                        {pwdFeedback.text}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block font-medium text-gray-700 dark:text-gray-300 mb-1">
                          {isAr ? 'كلمة المرور الحالية' : 'Current Password'}
                        </label>
                        <input
                          type={showChangePwd ? 'text' : 'password'}
                          required
                          value={currentPwd}
                          onChange={(e) => setCurrentPwd(e.target.value)}
                          placeholder={isAr ? 'أدخل كلمة المرور' : 'Enter password'}
                          className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C]"
                        />
                      </div>

                      <div>
                        <label className="block font-medium text-gray-700 dark:text-gray-300 mb-1">
                          {isAr ? 'كلمة المرور الجديدة' : 'New Password'}
                        </label>
                        <input
                          type={showChangePwd ? 'text' : 'password'}
                          required
                          minLength={6}
                          value={newPwd}
                          onChange={(e) => setNewPwd(e.target.value)}
                          placeholder={isAr ? 'أدخل كلمة المرور' : 'Enter password'}
                          className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C]"
                        />
                      </div>

                      <div>
                        <label className="block font-medium text-gray-700 dark:text-gray-300 mb-1">
                          {isAr ? 'تأكيد كلمة المرور الجديدة' : 'Confirm New Password'}
                        </label>
                        <input
                          type={showChangePwd ? 'text' : 'password'}
                          required
                          minLength={6}
                          value={confirmNewPwd}
                          onChange={(e) => setConfirmNewPwd(e.target.value)}
                          placeholder={isAr ? 'أدخل كلمة المرور' : 'Enter password'}
                          className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C]"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <label className="inline-flex items-center gap-2 text-gray-600 dark:text-gray-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={showChangePwd}
                          onChange={(e) => setShowChangePwd(e.target.checked)}
                        />
                        <span>{isAr ? 'إظهار كلمات المرور' : 'Show passwords'}</span>
                      </label>

                      <button
                        type="submit"
                        disabled={savingPwd}
                        className="px-4 py-2 bg-[#149D96] hover:bg-[#0F7F7A] text-white rounded font-semibold flex items-center gap-2 cursor-pointer disabled:opacity-50"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        <span>{savingPwd ? '...' : isAr ? 'تحديث كلمة المرور' : 'Update Password'}</span>
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* 2. Supabase Cloud Persistence Status & Setup Guide */}
              <div className="p-6 rounded-2xl bg-white dark:bg-[#17283D] border border-[#E3E8ED] dark:border-[#243A56] space-y-4 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E3E8ED] dark:border-[#243A56] pb-3">
                  <div>
                    <h3 className="text-base font-bold text-[#101C2C] dark:text-white flex items-center gap-2">
                      <Database className="w-4 h-4 text-[#149D96]" />
                      <span>{isAr ? 'حفظ البيانات الدائم (Supabase Cloud Database)' : 'Supabase Cloud Persistence'}</span>
                    </h3>
                    <p className="text-gray-500 mt-0.5">
                      {isAr
                        ? 'يحفظ كل الطلبات والموردين وكلمة المرور وعروض الأسعار والمرفقات بشكل دائم لا يضيع عند إعادة تشغيل Render.'
                        : 'Persists requests, suppliers, password hashes, quotes, and uploads across Render restarts.'}
                    </p>
                  </div>

                  <span
                    className={`px-3 py-1 rounded font-mono text-[11px] font-bold ${
                      storageStatus?.supabase.configured && storageStatus?.supabase.tablesReady
                        ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                        : storageStatus?.supabase.configured
                        ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                        : 'bg-slate-200 dark:bg-[#101C2C] text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {storageStatus?.supabase.configured && storageStatus?.supabase.tablesReady
                      ? isAr
                        ? 'متصل ويعمل سحابياً'
                        : 'CONNECTED & ACTIVE'
                      : storageStatus?.supabase.configured
                      ? isAr
                        ? 'بانتظار إنشاء الجدولين في Supabase'
                        : 'TABLES REQUIRED'
                      : isAr
                      ? 'تخزين محلي — بانتظار ربط Supabase'
                      : 'LOCAL STORAGE — SUPABASE NOT SET'}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-[#F6F8FA] dark:bg-[#101C2C] border border-[#E3E8ED] dark:border-[#243A56] space-y-2">
                    <div className="font-bold text-[#101C2C] dark:text-white">
                      {isAr ? 'خطوات الربط البسيطة (مرة واحدة فقط):' : 'One-Time Connection Steps:'}
                    </div>
                    <ol className="list-decimal list-inside space-y-1.5 text-gray-600 dark:text-gray-300 leading-relaxed">
                      <li>
                        {isAr
                          ? 'من مشروعك في Supabase، افتح SQL Editor والصق كود SQL المجاور ثم اضغط Run.'
                          : 'Open Supabase SQL Editor, paste the SQL snippet, and click Run.'}
                      </li>
                      <li>
                        {isAr ? (
                          <>
                            من Supabase ← <strong>Project Settings → API Keys</strong> انسخ <strong>Project URL</strong> و<strong>Secret key</strong> (وليس Publishable key) واستخدمهما كـ:{' '}
                            <code className="font-mono text-[#2877B8] dark:text-[#63B3ED]">SUPABASE_URL</code> +{' '}
                            <code className="font-mono text-[#2877B8] dark:text-[#63B3ED]">SUPABASE_SECRET_KEY</code>
                          </>
                        ) : (
                          <>
                            From Supabase <strong>Project Settings → API Keys</strong>, copy <strong>Project URL</strong> and <strong>Secret key</strong> (not Publishable key) as:{' '}
                            <code className="font-mono text-[#2877B8] dark:text-[#63B3ED]">SUPABASE_URL</code> +{' '}
                            <code className="font-mono text-[#2877B8] dark:text-[#63B3ED]">SUPABASE_SECRET_KEY</code>
                          </>
                        )}
                      </li>
                      <li>
                        {isAr
                          ? 'أضف هذين المتغيرين في Render (Environment → Add Environment Variable) واحفظ لتتزامن البيانات تلقائياً.'
                          : 'Add both variables in Render Environment and save.'}
                      </li>
                    </ol>
                    {storageStatus?.supabase.lastError && (
                      <p className="text-[11px] font-mono text-amber-600 dark:text-amber-300 pt-1" dir="ltr">
                        {storageStatus.supabase.lastError}
                      </p>
                    )}
                  </div>

                  <div className="p-4 rounded-xl bg-[#101C2C] text-slate-200 border border-[#243A56] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] text-[#63B3ED]">Supabase SQL Editor Snippet</span>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!storageStatus?.setupSql) return;
                          const ok = await copyTextWithFallback(storageStatus.setupSql);
                          if (ok) {
                            setSqlCopied(true);
                            setTimeout(() => setSqlCopied(false), 2500);
                          }
                        }}
                        className="px-2.5 py-1 rounded bg-[#2877B8] hover:bg-[#1F649E] text-white font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        {sqlCopied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        <span>{sqlCopied ? (isAr ? 'تم النسخ' : 'Copied') : isAr ? 'نسخ الكود' : 'Copy SQL'}</span>
                      </button>
                    </div>
                    <pre
                      dir="ltr"
                      className="text-[10px] font-mono text-slate-300 overflow-x-auto max-h-40 whitespace-pre leading-relaxed"
                    >
                      {storageStatus?.setupSql || 'Loading SQL setup script...'}
                    </pre>
                  </div>
                </div>
              </div>

              {/* 3. Company Info Settings */}
              {settings && (
                <div className="p-6 rounded-2xl bg-white dark:bg-[#17283D] border border-[#E3E8ED] dark:border-[#243A56] space-y-6 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E3E8ED] dark:border-[#243A56] pb-4">
                    <div>
                      <h3 className="text-base font-bold text-[#101C2C] dark:text-white">
                        {isAr ? 'بيانات الشركة والمقر الرئيسي' : 'Company Coordinates & Settings'}
                      </h3>
                      <p className="text-gray-500">
                        {isAr
                          ? 'تحديث بيانات المقر الرئيسي والاتصال المعروضة في الفواتير وعروض الأسعار والموقع.'
                          : 'Configure official corporate coordinates shown on prints and website.'}
                      </p>
                    </div>
                    <button
                      onClick={handleSaveSettings}
                      className="px-4 py-2 bg-[#2877B8] hover:bg-[#1F649E] text-white rounded text-xs font-semibold flex items-center gap-2 cursor-pointer shadow-xs"
                    >
                      <Save className="w-4 h-4" />
                      <span>{isAr ? 'حفظ الإعدادات' : 'Save Settings'}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-medium text-gray-700 dark:text-gray-300 mb-1">
                        {isAr ? 'اسم الشركة الرسمي' : 'Company Name'}
                      </label>
                      <input
                        type="text"
                        value={settings.companyName}
                        onChange={(e) => setSettings({ ...settings, companyName: e.target.value })}
                        className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C]"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-gray-700 dark:text-gray-300 mb-1">
                        {isAr ? 'البريد العام للشركة' : 'General Email'}
                      </label>
                      <input
                        type="email"
                        value={settings.contactEmail}
                        onChange={(e) => setSettings({ ...settings, contactEmail: e.target.value })}
                        className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C]"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-gray-700 dark:text-gray-300 mb-1">
                        {isAr ? 'بريد المشتريات' : 'Procurement Desk Email'}
                      </label>
                      <input
                        type="email"
                        value={settings.procurementEmail}
                        onChange={(e) => setSettings({ ...settings, procurementEmail: e.target.value })}
                        className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C]"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-gray-700 dark:text-gray-300 mb-1">
                        {isAr ? 'هاتف العمليات المباشر' : 'Operations Phone'}
                      </label>
                      <input
                        type="text"
                        value={settings.phone}
                        onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                        className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C]"
                      />
                    </div>
                  </div>

                  {/* Live Launch & Data Backup Tools */}
                  <div className="p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-700/40 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h4 className="font-bold text-[#101C2C] dark:text-amber-200 flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 text-[#D99A3B]" />
                          <span>{isAr ? 'أدوات الانطلاق الفعلي والنسخ الاحتياطي' : 'Live Launch & Data Backup'}</span>
                        </h4>
                        <p className="text-[11px] text-gray-600 dark:text-gray-300 mt-0.5">
                          {isAr
                            ? 'نزّل نسخة احتياطية كاملة بصيغة JSON، أو احذف بيانات العينة التجريبية للبدء بالطلبات الحقيقية فقط.'
                            : 'Download a full JSON backup or clear initial sample records before going live.'}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={handleExportFullBackup}
                          className="px-3.5 py-2 rounded bg-white dark:bg-[#17283D] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white font-semibold flex items-center gap-1.5 cursor-pointer hover:border-[#2877B8]"
                        >
                          <Download className="w-3.5 h-3.5 text-[#2877B8]" />
                          <span>{isAr ? 'نسخة احتياطية JSON' : 'Full JSON Backup'}</span>
                        </button>
                        {!confirmClearDemo && (
                          <button
                            type="button"
                            onClick={() => setConfirmClearDemo(true)}
                            className="px-3.5 py-2 rounded bg-[#E52521] hover:bg-[#c81e1a] text-white font-semibold flex items-center gap-1.5 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>{isAr ? 'تصفير البيانات التجريبية' : 'Clear Demo Data'}</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {confirmClearDemo && (
                      <div className="p-3 rounded-lg bg-white dark:bg-[#17283D] border border-red-300 dark:border-red-700/50 flex flex-wrap items-center justify-between gap-3">
                        <span className="text-red-700 dark:text-red-300 font-semibold">
                          {isAr
                            ? 'هل أنت متأكد من حذف بيانات العينة الافتراضية مع الإبقاء على طلباتك الفعلية؟'
                            : 'Confirm deleting seeded sample records while keeping real entries?'}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setConfirmClearDemo(false)}
                            disabled={clearingDemo}
                            className="px-3 py-1.5 rounded border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 cursor-pointer"
                          >
                            {isAr ? 'إلغاء' : 'Cancel'}
                          </button>
                          <button
                            type="button"
                            onClick={handleClearDemoData}
                            disabled={clearingDemo}
                            className="px-3.5 py-1.5 rounded bg-[#E52521] text-white font-bold cursor-pointer disabled:opacity-50"
                          >
                            {clearingDemo ? '...' : isAr ? 'نعم، احذف السجلات التجريبية' : 'Confirm Delete Demo'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* SUPPLIER EVALUATION MODAL */}
      {selectedSupplier && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-2xl bg-white dark:bg-[#17283D] text-[#17212B] dark:text-white rounded-xl shadow-2xl border border-[#E3E8ED] dark:border-[#243A56] p-6 sm:p-8 space-y-6 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-[#E3E8ED] dark:border-[#243A56]">
              <div>
                <span className="font-mono text-sm font-bold text-[#D99A3B]">{selectedSupplier.referenceNumber}</span>
                <h3 className="text-base font-bold">{selectedSupplier.companyName}</h3>
              </div>
              <button
                onClick={() => setSelectedSupplier(null)}
                className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-700 cursor-pointer"
              >
                <XCircle className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <span className="text-gray-400 block text-[11px]">{isAr ? 'الممثل المسؤول' : 'Representative'}</span>
                <span className="font-semibold">
                  {selectedSupplier.contactName} ({selectedSupplier.email})
                </span>
              </div>
              <div>
                <span className="text-gray-400 block text-[11px]">{isAr ? 'الدولة والمدينة' : 'Country & City'}</span>
                <span className="font-semibold">
                  {selectedSupplier.city}, {selectedSupplier.country}
                </span>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-gray-50 dark:bg-[#101C2C]">
              <span className="text-gray-400 block text-[11px] mb-1 font-bold">
                {isAr ? 'ملخص القدرات التوريدية واللوجستية' : 'Capabilities Summary'}
              </span>
              <p className="leading-relaxed">{selectedSupplier.capabilitiesSummary}</p>
            </div>

            {Array.isArray(selectedSupplier.documents) && selectedSupplier.documents.length > 0 && (
              <div className="space-y-2">
                <span className="font-bold block text-[11px] text-gray-500">
                  {isAr ? 'الوثائق والتراخيص المرفقة' : 'Submitted Compliance Documents'}
                </span>
                {selectedSupplier.documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between p-2.5 rounded bg-gray-50 dark:bg-[#101C2C] border border-[#E3E8ED] dark:border-[#243A56]"
                  >
                    <span className="truncate font-mono text-[11px]">{doc.fileName}</span>
                    <button
                      type="button"
                      onClick={() => handleDownloadAttachment(doc.id, doc.fileName, doc.downloadUrl)}
                      className="px-2.5 py-1 rounded bg-[#2877B8] text-white font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{isAr ? 'تنزيل' : 'Download'}</span>
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-3 pt-2">
              <span className="font-bold block">{isAr ? 'قرار لجنة التقييم والاعتماد' : 'Evaluation Action'}</span>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() =>
                    handleUpdateSupplierStatus(
                      selectedSupplier.id,
                      'Approved',
                      'تم التحقق من السجل التجاري والقدرات التوريدية واعتماد المورد.'
                    )
                  }
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-semibold cursor-pointer flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isAr ? 'اعتماد المورد' : 'Approve Supplier'}</span>
                </button>
                <button
                  onClick={() =>
                    handleUpdateSupplierStatus(
                      selectedSupplier.id,
                      'Under Assessment',
                      'قيد المراجعة الفنية ومطابقة المواصفات.'
                    )
                  }
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded font-semibold cursor-pointer"
                >
                  {isAr ? 'وضع قيد التقييم' : 'Under Assessment'}
                </button>
                <button
                  onClick={() =>
                    handleUpdateSupplierStatus(selectedSupplier.id, 'Rejected', 'لا يستوفي المعايير المعتمدة حالياً.')
                  }
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded font-semibold cursor-pointer"
                >
                  {isAr ? 'رفض الطلب' : 'Reject'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CREATE QUOTATION MODAL */}
      {showCreateQuoteModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-3xl bg-white dark:bg-[#17283D] text-[#17212B] dark:text-white rounded-xl shadow-2xl border border-[#E3E8ED] dark:border-[#243A56] p-6 sm:p-8 space-y-6 my-8 max-h-[88vh] overflow-y-auto text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-[#E3E8ED] dark:border-[#243A56]">
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white">
                  {isAr ? 'إعداد عرض سعر تجاري رسمي' : 'Prepare Commercial Quotation'}
                </h3>
                <p className="text-gray-500 text-[11px]">
                  {isAr ? 'احتساب البنود والخصومات والضريبة وإصدار نسخة PDF للطباعة.' : 'Calculate line items and issue printable quotation.'}
                </p>
              </div>
              <button
                onClick={() => setShowCreateQuoteModal(false)}
                className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-700 cursor-pointer"
              >
                <XCircle className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            <form onSubmit={handleCreateQuotation} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 mb-1 font-medium">
                    {isAr ? 'اسم المستلم *' : 'Recipient Name *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={newQuoteRecipient}
                    onChange={(e) => setNewQuoteRecipient(e.target.value)}
                    className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#101C2C]"
                  />
                </div>
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 mb-1 font-medium">
                    {isAr ? 'البريد الإلكتروني *' : 'Recipient Email *'}
                  </label>
                  <input
                    type="email"
                    required
                    value={newQuoteEmail}
                    onChange={(e) => setNewQuoteEmail(e.target.value)}
                    className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#101C2C]"
                  />
                </div>
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 mb-1 font-medium">
                    {isAr ? 'الشركة / المؤسسة' : 'Organization'}
                  </label>
                  <input
                    type="text"
                    value={newQuoteCompany}
                    onChange={(e) => setNewQuoteCompany(e.target.value)}
                    className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#101C2C]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 mb-1 font-medium">
                    {isAr ? 'العملة' : 'Currency'}
                  </label>
                  <select
                    value={newQuoteCurrency}
                    onChange={(e) => setNewQuoteCurrency(e.target.value)}
                    className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#101C2C]"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="SAR">SAR</option>
                    <option value="AED">AED</option>
                  </select>
                </div>
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 mb-1 font-medium">
                    {isAr ? 'الضريبة %' : 'Tax / VAT %'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={newQuoteTaxRate}
                    onChange={(e) => setNewQuoteTaxRate(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#101C2C]"
                  />
                </div>
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 mb-1 font-medium">
                    {isAr ? 'تكلفة الشحن واللوجستيات' : 'Freight & Logistics'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={newQuoteShipping}
                    onChange={(e) => setNewQuoteShipping(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#101C2C]"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-gray-800 dark:text-gray-200">
                    {isAr ? 'بنود عرض السعر' : 'Quotation Line Items'}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setNewQuoteItems([
                        ...newQuoteItems,
                        { description: '', quantity: 1, unit: 'Units', unitPrice: 0, discountPercent: 0 },
                      ])
                    }
                    className="text-[#2877B8] dark:text-[#63B3ED] hover:underline font-semibold cursor-pointer"
                  >
                    {isAr ? '+ إضافة بند جديد' : '+ Add Line Item'}
                  </button>
                </div>

                {newQuoteItems.map((item, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 p-2 rounded bg-gray-50 dark:bg-[#101C2C] items-center">
                    <div className="col-span-5">
                      <input
                        type="text"
                        required
                        placeholder={isAr ? 'وصف البند والمواصفة' : 'Item specification'}
                        value={item.description}
                        onChange={(e) => {
                          const updated = [...newQuoteItems];
                          updated[idx].description = e.target.value;
                          setNewQuoteItems(updated);
                        }}
                        className="w-full px-2 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                      />
                    </div>
                    <div className="col-span-2">
                      <input
                        type="number"
                        min="1"
                        placeholder={isAr ? 'الكمية' : 'Qty'}
                        value={item.quantity}
                        onChange={(e) => {
                          const updated = [...newQuoteItems];
                          updated[idx].quantity = Number(e.target.value);
                          setNewQuoteItems(updated);
                        }}
                        className="w-full px-2 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                      />
                    </div>
                    <div className="col-span-2">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder={isAr ? 'السعر' : 'Price'}
                        value={item.unitPrice}
                        onChange={(e) => {
                          const updated = [...newQuoteItems];
                          updated[idx].unitPrice = Number(e.target.value);
                          setNewQuoteItems(updated);
                        }}
                        className="w-full px-2 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                      />
                    </div>
                    <div className="col-span-2">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        placeholder={isAr ? 'خصم %' : 'Disc %'}
                        value={item.discountPercent}
                        onChange={(e) => {
                          const updated = [...newQuoteItems];
                          updated[idx].discountPercent = Number(e.target.value);
                          setNewQuoteItems(updated);
                        }}
                        className="w-full px-2 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                      />
                    </div>
                    <div className="col-span-1 text-center">
                      {newQuoteItems.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setNewQuoteItems(newQuoteItems.filter((_, i) => i !== idx))}
                          className="text-red-500 hover:text-red-700 cursor-pointer"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-[#E3E8ED] dark:border-[#243A56] flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowCreateQuoteModal(false)}
                  className="px-4 py-2 text-gray-500 hover:text-black dark:hover:text-white cursor-pointer"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-[#2877B8] hover:bg-[#1F649E] text-white rounded font-semibold cursor-pointer"
                >
                  {isAr ? 'حفظ وإصدار عرض السعر للطباعة' : 'Save & Generate Printable Quotation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE INVOICE MODAL */}
      {showCreateInvoiceModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white dark:bg-[#17283D] rounded-xl shadow-2xl border border-[#E3E8ED] dark:border-[#243A56] p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-[#E3E8ED] dark:border-[#243A56]">
              <h3 className="text-base font-bold">{isAr ? 'إصدار فاتورة تجارية جديدة' : 'Issue New Invoice'}</h3>
              <button onClick={() => setShowCreateInvoiceModal(false)} className="cursor-pointer text-gray-400">
                ✕
              </button>
            </div>
            <form onSubmit={handleCreateInvoice} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1 font-medium">{isAr ? 'اسم المستلم *' : 'Recipient Name *'}</label>
                  <input
                    type="text"
                    required
                    value={invRecipientName}
                    onChange={(e) => setInvRecipientName(e.target.value)}
                    className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#101C2C]"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-medium">{isAr ? 'البريد الإلكتروني *' : 'Recipient Email *'}</label>
                  <input
                    type="email"
                    required
                    value={invRecipientEmail}
                    onChange={(e) => setInvRecipientEmail(e.target.value)}
                    className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#101C2C]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block mb-1 font-medium">{isAr ? 'الشركة' : 'Company'}</label>
                  <input
                    type="text"
                    value={invRecipientCompany}
                    onChange={(e) => setInvRecipientCompany(e.target.value)}
                    className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#101C2C]"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-medium">{isAr ? 'المبلغ الإجمالي *' : 'Amount *'}</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={invAmount}
                    onChange={(e) => setInvAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#101C2C]"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-medium">{isAr ? 'العملة' : 'Currency'}</label>
                  <select
                    value={invCurrency}
                    onChange={(e) => setInvCurrency(e.target.value)}
                    className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#101C2C]"
                  >
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                    <option value="SAR">SAR</option>
                    <option value="AED">AED</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1 font-medium">{isAr ? 'وصف البند / التوريد *' : 'Description *'}</label>
                  <input
                    type="text"
                    required
                    value={invDescription}
                    onChange={(e) => setInvDescription(e.target.value)}
                    className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#101C2C]"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-medium">{isAr ? 'تاريخ الاستحقاق' : 'Due Date'}</label>
                  <input
                    type="date"
                    value={invDueDate}
                    onChange={(e) => setInvDueDate(e.target.value)}
                    className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#101C2C]"
                  />
                </div>
              </div>
              <div>
                <label className="block mb-1 font-medium">{isAr ? 'ملاحظات' : 'Notes'}</label>
                <textarea
                  rows={2}
                  value={invNotes}
                  onChange={(e) => setInvNotes(e.target.value)}
                  className="w-full p-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#101C2C]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateInvoiceModal(false)}
                  className="px-4 py-2 text-gray-500 cursor-pointer"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#2877B8] text-white rounded font-semibold cursor-pointer"
                >
                  {isAr ? 'إصدار وحفظ الفاتورة' : 'Issue Invoice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* UPDATE INVOICE PAYMENT MODAL */}
      {editingInvoice && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-[#17283D] rounded-xl shadow-2xl border border-[#E3E8ED] dark:border-[#243A56] p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-[#E3E8ED] dark:border-[#243A56]">
              <div>
                <span className="font-mono font-bold text-[#2877B8]">{editingInvoice.invoiceNumber}</span>
                <h3 className="font-bold text-sm">{isAr ? 'تحديث السداد وحالة الفاتورة' : 'Update Payment Status'}</h3>
              </div>
              <button onClick={() => setEditingInvoice(null)} className="cursor-pointer text-gray-400">
                ✕
              </button>
            </div>
            <form onSubmit={handleUpdateInvoice} className="space-y-3">
              <div>
                <label className="block mb-1 font-medium">{isAr ? 'الحالة' : 'Status'}</label>
                <select
                  value={editInvStatus}
                  onChange={(e) => setEditInvStatus(e.target.value)}
                  className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#101C2C]"
                >
                  {Object.keys(INVOICE_STATUS_LABELS).map((k) => (
                    <option key={k} value={k}>
                      {tStatus(INVOICE_STATUS_LABELS, k)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block mb-1 font-medium">
                  {isAr
                    ? `المبلغ المحصل (من إجمالي ${formatCurrency(editingInvoice.grandTotal, editingInvoice.currency)})`
                    : 'Amount Paid'}
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={editInvAmountPaid}
                  onChange={(e) => setEditInvAmountPaid(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#101C2C]"
                />
              </div>
              <div>
                <label className="block mb-1 font-medium">
                  {isAr ? 'رقم الحوالة / المرجع البنكي' : 'Payment / Bank Reference'}
                </label>
                <input
                  type="text"
                  value={editInvPaymentRef}
                  onChange={(e) => setEditInvPaymentRef(e.target.value)}
                  className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#101C2C]"
                />
              </div>
              <div>
                <label className="block mb-1 font-medium">{isAr ? 'ملاحظات التحصيل' : 'Notes'}</label>
                <textarea
                  rows={2}
                  value={editInvNotes}
                  onChange={(e) => setEditInvNotes(e.target.value)}
                  className="w-full p-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#101C2C]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingInvoice(null)}
                  className="px-4 py-2 text-gray-500 cursor-pointer"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#149D96] hover:bg-[#0F7F7A] text-white rounded font-semibold cursor-pointer"
                >
                  {isAr ? 'حفظ التحديث' : 'Save Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
