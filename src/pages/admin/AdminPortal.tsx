import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  ProcurementRequest,
  SupplierRecord,
  CustomerRecord,
  QuotationRecord,
  InvoiceRecord,
  CompanySettings,
  CMSContent,
  RequestActivity,
} from '../../types';
import { formatCurrency } from '../../utils/procurementLogic';
import { StaffDirectoryEntry, BOOTSTRAP_ADMIN_EMAIL } from '../../utils/serverSecurity';
import {
  syncSnapshotToFirestore,
  syncRecordToFirestore,
  savePublicSiteConfig,
  upsertFirestoreStaff,
  deleteFirestoreStaff,
  listFirestoreStaff,
  pullCloudOperationsSnapshot,
  purgeFirestoreIds,
} from '../../services/firestoreSync';
import { PrintableQuotation } from '../../components/PrintableQuotation';
import { PrintableInvoice } from '../../components/PrintableInvoice';
import { HomePageCustomizer } from '../../components/admin/HomePageCustomizer';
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
  Search,
  Plus,
  Printer,
  CheckCircle2,
  XCircle,
  Save,
  RefreshCw,
  LogOut,
  Mail,
  Download,
  Lock,
  Layers,
  Globe,
  UserPlus,
  Trash2,
  MessageSquare,
  ArrowRightLeft,
  Send,
  FileSpreadsheet,
  AlertTriangle,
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

interface ContactMessageRecord {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  serviceInterest?: string;
  routedTo?: string;
  status: string;
  createdAt: string;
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
    firebaseEmail,
    isAuthenticated,
    isAdmin,
    authLoading,
    authError,
    signInWithGoogle,
    logout,
    getAuthHeaders,
  } = useAuth();

  // Default Admin Control Panel language is natively Arabic ('ar')
  const [adminLang, setAdminLang] = useState<'ar' | 'en'>('ar');
  const isAr = adminLang === 'ar';

  const [activeTab, setActiveTab] = useState<
    | 'overview'
    | 'requests'
    | 'customers'
    | 'suppliers'
    | 'quotations'
    | 'invoices'
    | 'messages'
    | 'modules'
    | 'cms'
    | 'settings'
  >('overview');

  // Operational Data State
  const [stats, setStats] = useState<any>(null);
  const [requests, setRequests] = useState<ProcurementRequest[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierRecord[]>([]);
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [quotations, setQuotations] = useState<QuotationRecord[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [contactMessages, setContactMessages] = useState<ContactMessageRecord[]>([]);
  const [staffList, setStaffList] = useState<StaffDirectoryEntry[]>([]);
  const [settings, setSettings] = useState<CompanySettings | null>(null);
  const [cmsContent, setCmsContent] = useState<CMSContent | null>(null);
  const [emailStatus, setEmailStatus] = useState<{
    configured: boolean;
    provider: 'resend' | 'webhook' | 'none';
    fromAddress: string;
    routingDirectory: { general: string; procurement: string; executive: string };
  } | null>(null);

  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);

  // Selected Items for Modals
  const [selectedRequest, setSelectedRequest] = useState<ProcurementRequest | null>(null);
  const [requestActivity, setRequestActivity] = useState<RequestActivity[]>([]);
  const [selectedSupplier, setSelectedSupplier] = useState<SupplierRecord | null>(null);
  const [printableQuote, setPrintableQuote] = useState<QuotationRecord | null>(null);
  const [printableInvoice, setPrintableInvoice] = useState<InvoiceRecord | null>(null);
  const [sendingEmailId, setSendingEmailId] = useState<string | null>(null);
  const [rfqSupplierIds, setRfqSupplierIds] = useState<string[]>([]);
  const [rfqCustomNote, setRfqCustomNote] = useState('');
  const [rfqDispatching, setRfqDispatching] = useState(false);
  const [confirmClearDemo, setConfirmClearDemo] = useState(false);
  const [clearingDemo, setClearingDemo] = useState(false);
  const skipNextCloudHydrationRef = useRef(false);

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

  // Staff Management Form State
  const [staffEmail, setStaffEmail] = useState('');
  const [staffFullName, setStaffFullName] = useState('');
  const [staffRole, setStaffRole] = useState<'admin' | 'staff'>('staff');

  // Filters
  const [requestSearch, setRequestSearch] = useState('');
  const [requestStatusFilter, setRequestStatusFilter] = useState('all');

  // Status Change Inputs
  const [targetStatus, setTargetStatus] = useState<string>('');
  const [statusNotes, setStatusNotes] = useState<string>('');
  const [assignedStaff, setAssignedStaff] = useState<string>('');

  const tStatus = (map: Record<string, { ar: string; en: string }>, key: string) =>
    map[key] ? (isAr ? map[key].ar : map[key].en) : key;

  const showNotification = useCallback((msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 4500);
  }, []);

  const fetchAllData = useCallback(async () => {
    if (!token) return;
    const headers = getAuthHeaders();
    setLoading(true);
    try {
      // Two-way Firestore sync: hydrate server with any cloud records created in prior sessions
      if (skipNextCloudHydrationRef.current) {
        skipNextCloudHydrationRef.current = false;
      } else {
        try {
          const cloudSnapshot = await pullCloudOperationsSnapshot();
          const hasCloudRecords =
            cloudSnapshot.requests.length > 0 ||
            cloudSnapshot.suppliers.length > 0 ||
            cloudSnapshot.customers.length > 0 ||
            cloudSnapshot.quotations.length > 0 ||
            cloudSnapshot.invoices.length > 0 ||
            cloudSnapshot.contactMessages.length > 0;
          if (hasCloudRecords) {
            await fetch('/api/admin/hydrate-from-cloud', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', ...headers },
              body: JSON.stringify(cloudSnapshot),
            });
          }
        } catch {
          // Non-fatal fallback if cloud offline
        }
      }

      const [
        statsRes,
        reqRes,
        supRes,
        custRes,
        quotRes,
        invRes,
        msgRes,
        staffRes,
        setRes,
        cmsRes,
        emailRes,
      ] = await Promise.all([
        fetch('/api/stats', { headers }),
        fetch('/api/requests', { headers }),
        fetch('/api/suppliers', { headers }),
        fetch('/api/customers', { headers }),
        fetch('/api/quotations', { headers }),
        fetch('/api/invoices', { headers }),
        fetch('/api/contact-messages', { headers }),
        fetch('/api/auth/staff', { headers }),
        fetch('/api/settings', { headers }),
        fetch('/api/content', { headers }),
        fetch('/api/email/status', { headers }),
      ]);

      const nextSnapshot: any = {};

      if (statsRes.ok) setStats(await statsRes.json());
      if (reqRes.ok) {
        const d = await reqRes.json();
        setRequests(d.requests || []);
        nextSnapshot.requests = d.requests || [];
      }
      if (supRes.ok) {
        const d = await supRes.json();
        setSuppliers(d.suppliers || []);
        nextSnapshot.suppliers = d.suppliers || [];
      }
      if (custRes.ok) {
        const d = await custRes.json();
        setCustomers(d.customers || []);
        nextSnapshot.customers = d.customers || [];
      }
      if (quotRes.ok) {
        const d = await quotRes.json();
        setQuotations(d.quotations || []);
        nextSnapshot.quotations = d.quotations || [];
      }
      if (invRes.ok) {
        const d = await invRes.json();
        setInvoices(d.invoices || []);
        nextSnapshot.invoices = d.invoices || [];
      }
      if (msgRes.ok) {
        const d = await msgRes.json();
        setContactMessages(d.messages || []);
        nextSnapshot.contactMessages = d.messages || [];
      }
      if (staffRes.ok) {
        const d = await staffRes.json();
        const serverStaff: StaffDirectoryEntry[] = d.staff || [];
        const cloudStaff = await listFirestoreStaff();
        const mergedMap = new Map<string, StaffDirectoryEntry>();
        for (const s of [...serverStaff, ...cloudStaff]) {
          if (s.email) mergedMap.set(s.email.toLowerCase(), s);
        }
        setStaffList(Array.from(mergedMap.values()));
      }
      if (setRes.ok) {
        const d = await setRes.json();
        setSettings(d.settings);
      }
      if (cmsRes.ok) {
        const d = await cmsRes.json();
        setCmsContent(d.content);
      }
      if (emailRes.ok) {
        setEmailStatus(await emailRes.json());
      }

      // Sync operational dataset to Cloud Firestore in background
      syncSnapshotToFirestore(nextSnapshot).catch(() => {});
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

  const openRequestDetail = async (req: ProcurementRequest) => {
    setSelectedRequest(req);
    setTargetStatus(req.status);
    setAssignedStaff(req.assignedTo || '');
    setStatusNotes('');
    setRfqSupplierIds([]);
    setRfqCustomNote('');
    try {
      const res = await fetch(`/api/requests/${req.id}`, { headers: getAuthHeaders() });
      if (res.ok) {
        const data = await res.json();
        setRequestActivity(data.activity || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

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

  const handleUpdateRequestStatus = async () => {
    if (!selectedRequest) return;
    try {
      const res = await fetch(`/api/requests/${selectedRequest.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          status: targetStatus !== selectedRequest.status ? targetStatus : undefined,
          assignedTo: assignedStaff,
          internalNotes: statusNotes,
          actorName: user?.fullName || 'Authorized Staff',
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setSelectedRequest(data.request);
        await syncRecordToFirestore('requests', data.request.id, data.request);
        showNotification(
          isAr
            ? `تم تحديث الطلب ${data.request.referenceNumber} وحفظه في السحابة بنجاح.`
            : `Requisition ${data.request.referenceNumber} updated successfully.`
        );
        fetchAllData();
        openRequestDetail(data.request);
      } else {
        const err = await res.json().catch(() => ({}));
        showNotification(`${isAr ? 'خطأ:' : 'Error:'} ${err.error || 'Failed to update status'}`);
      }
    } catch (err: any) {
      showNotification(`${isAr ? 'خطأ:' : 'Error:'} ${err.message}`);
    }
  };

  const handleUpdateSupplierStatus = async (supplierId: string, status: string, reviewNotes: string) => {
    try {
      const res = await fetch(`/api/suppliers/${supplierId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ status, reviewNotes }),
      });
      if (res.ok) {
        const data = await res.json();
        await syncRecordToFirestore('suppliers', supplierId, data.supplier);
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
        await savePublicSiteConfig('settings', settings);
        showNotification(
          isAr ? 'تم حفظ إعدادات الشركة والربط السحابي بنجاح.' : 'Company settings saved successfully.'
        );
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
        await savePublicSiteConfig('cmsContent', cmsContent);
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
        await syncRecordToFirestore('quotations', data.quotation.id, data.quotation);
        setShowCreateQuoteModal(false);
        setSelectedRequest(null);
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
      await syncRecordToFirestore('invoices', data.invoice.id, data.invoice);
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
      await syncRecordToFirestore('invoices', data.invoice.id, data.invoice);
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
      await syncRecordToFirestore('invoices', editingInvoice.id, data.invoice);
      setEditingInvoice(null);
      showNotification(
        isAr ? `تم تحديث حالة السداد للفاتورة ${data.invoice.invoiceNumber}.` : 'Invoice payment status updated.'
      );
      fetchAllData();
    } catch (err: any) {
      showNotification(`${isAr ? 'خطأ:' : 'Error:'} ${err.message}`);
    }
  };

  const handleUpdateMessageStatus = async (id: string, status: string) => {
    try {
      const res = await fetch(`/api/contact-messages/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        const data = await res.json();
        await syncRecordToFirestore('contactMessages', id, data.message);
        showNotification(isAr ? 'تم تحديث حالة الرسالة.' : 'Message status updated.');
        fetchAllData();
      }
    } catch (err: any) {
      showNotification(`${isAr ? 'خطأ:' : 'Error:'} ${err.message}`);
    }
  };

  const handleAddStaffMember = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/auth/staff', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          email: staffEmail,
          fullName: staffFullName,
          role: staffRole,
          isActive: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to add staff member');
      await upsertFirestoreStaff({
        email: staffEmail,
        fullName: staffFullName,
        role: staffRole,
        isActive: true,
      });
      setStaffEmail('');
      setStaffFullName('');
      setStaffRole('staff');
      showNotification(isAr ? 'تمت إضافة الموظف وتحديث الصلاحيات السحابية.' : 'Staff member added and synced.');
      fetchAllData();
    } catch (err: any) {
      showNotification(`${isAr ? 'خطأ:' : 'Error:'} ${err.message}`);
    }
  };

  const handleToggleStaffActive = async (member: StaffDirectoryEntry) => {
    if (member.email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL) return;
    try {
      const res = await fetch('/api/auth/staff', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          email: member.email,
          fullName: member.fullName,
          role: member.role,
          isActive: !member.isActive,
        }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || 'Failed to update staff');
      }
      await upsertFirestoreStaff({
        email: member.email,
        fullName: member.fullName,
        role: member.role,
        isActive: !member.isActive,
      });
      showNotification(isAr ? 'تم تحديث حالة صلاحية الموظف.' : 'Staff status updated.');
      fetchAllData();
    } catch (err: any) {
      showNotification(`${isAr ? 'خطأ:' : 'Error:'} ${err.message}`);
    }
  };

  const handleRemoveStaffMember = async (email: string) => {
    if (email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL) return;
    try {
      const res = await fetch(`/api/auth/staff/${encodeURIComponent(email)}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || 'Delete failed');
      }
      await deleteFirestoreStaff(email);
      showNotification(isAr ? 'تم سحب صلاحية الحساب بنجاح.' : 'Staff access revoked.');
      fetchAllData();
    } catch (err: any) {
      showNotification(`${isAr ? 'خطأ:' : 'Error:'} ${err.message}`);
    }
  };

  const handleSendQuotationEmail = async (qt: QuotationRecord) => {
    setSendingEmailId(qt.id);
    try {
      const res = await fetch(`/api/quotations/${qt.id}/send-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ language: adminLang }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to dispatch quotation email');
      await syncRecordToFirestore('quotations', qt.id, data.quotation);
      if (data.sent) {
        showNotification(
          isAr
            ? `تم إرسال عرض السعر ${qt.quoteNumber} بالبريد الإلكتروني إلى ${qt.recipientEmail}.`
            : `Quotation ${qt.quoteNumber} emailed to ${qt.recipientEmail}.`
        );
      } else {
        showNotification(
          isAr
            ? `تم اعتماد العرض ${qt.quoteNumber} كـ (مُرسل). لتسليم البريد فعلياً أضف بيانات SMTP (هوستنجر) أو مفتاح RESEND_API_KEY.`
            : `Quotation ${qt.quoteNumber} marked Sent (configure SMTP or RESEND_API_KEY to deliver email).`
        );
      }
      fetchAllData();
    } catch (err: any) {
      showNotification(`${isAr ? 'خطأ:' : 'Error:'} ${err.message}`);
    } finally {
      setSendingEmailId(null);
    }
  };

  const handleSendInvoiceEmail = async (inv: InvoiceRecord) => {
    setSendingEmailId(inv.id);
    try {
      const res = await fetch(`/api/invoices/${inv.id}/send-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ language: adminLang }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to send invoice email');
      await syncRecordToFirestore('invoices', inv.id, data.invoice);
      if (data.sent) {
        showNotification(
          isAr
            ? `تم إرسال الفاتورة ${inv.invoiceNumber} بالبريد الإلكتروني إلى ${inv.recipientEmail}.`
            : `Invoice ${inv.invoiceNumber} emailed to ${inv.recipientEmail}.`
        );
      } else {
        showNotification(
          isAr
            ? `تم إصدار الفاتورة ${inv.invoiceNumber}. لتسليم البريد فعلياً أضف بيانات SMTP (هوستنجر) أو مفتاح RESEND_API_KEY.`
            : `Invoice ${inv.invoiceNumber} issued (configure SMTP or RESEND_API_KEY to deliver email).`
        );
      }
      fetchAllData();
    } catch (err: any) {
      showNotification(`${isAr ? 'خطأ:' : 'Error:'} ${err.message}`);
    } finally {
      setSendingEmailId(null);
    }
  };

  const handleDispatchRfq = async () => {
    if (!selectedRequest || rfqSupplierIds.length === 0) return;
    setRfqDispatching(true);
    try {
      const res = await fetch(`/api/requests/${selectedRequest.id}/rfq-dispatch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ supplierIds: rfqSupplierIds, customNote: rfqCustomNote }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to dispatch RFQ');
      if (data.request) {
        setSelectedRequest(data.request);
        await syncRecordToFirestore('requests', data.request.id, data.request);
      }
      showNotification(
        isAr
          ? `تم توجيه طلب التسعير (RFQ) لعدد ${data.dispatchedCount} موردين (${data.emailConfigured ? `تم إرسال ${data.sentCount}` : 'بانتظار إعداد بيانات SMTP أو RESEND_API_KEY للإرسال البريدي'}).`
          : `RFQ logged for ${data.dispatchedCount} suppliers.`
      );
      setRfqSupplierIds([]);
      setRfqCustomNote('');
      fetchAllData();
      if (data.request) openRequestDetail(data.request);
    } catch (err: any) {
      showNotification(`${isAr ? 'خطأ:' : 'Error:'} ${err.message}`);
    } finally {
      setRfqDispatching(false);
    }
  };

  const handleExportFullBackup = () => {
    downloadJsonFile(`flowlines-backup-${new Date().toISOString().split('T')[0]}.json`, {
      exportedAt: new Date().toISOString(),
      exportedBy: user?.email,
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
    skipNextCloudHydrationRef.current = true;
    try {
      const res = await fetch('/api/admin/clear-demo-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ mode: 'demo_only' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Cleanup failed');
      await purgeFirestoreIds({
        requests: ['req-01', 'req-02'],
        customers: ['cust-01', 'cust-02'],
        suppliers: ['sup-01', 'sup-02'],
        quotations: ['qt-01'],
        invoices: ['inv-01'],
        contactMessages: ['msg-01'],
      });
      setConfirmClearDemo(false);
      showNotification(
        isAr
          ? 'تم حذف السجلات التجريبية وتطهير لوحة التحكم للعمل الفعلي بنجاح.'
          : 'Demo records removed cleanly across server and cloud database.'
      );
      await fetchAllData();
    } catch (err: any) {
      skipNextCloudHydrationRef.current = false;
      showNotification(`${isAr ? 'خطأ:' : 'Error:'} ${err.message}`);
    } finally {
      setClearingDemo(false);
    }
  };

  // Unauthenticated / Loading Security Gate
  if (authLoading) {
    return (
      <div
        dir={isAr ? 'rtl' : 'ltr'}
        className="min-h-screen flex items-center justify-center p-4 bg-[#F6F8FA] dark:bg-[#101C2C]"
      >
        <div className="text-center space-y-3 text-xs text-gray-500 dark:text-gray-300">
          <RefreshCw className="w-8 h-8 text-[#2877B8] animate-spin mx-auto" />
          <p className="font-semibold">
            {isAr ? 'جارٍ التحقق من جلسة المصادقة وصلاحيات الوصول...' : 'Verifying authenticated session...'}
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div
        dir={isAr ? 'rtl' : 'ltr'}
        className="min-h-screen flex items-center justify-center p-4 bg-[#F6F8FA] dark:bg-[#101C2C]"
      >
        <div className="w-full max-w-md p-8 rounded-2xl bg-white dark:bg-[#17283D] border border-[#E3E8ED] dark:border-[#243A56] shadow-xl text-center space-y-6">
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

          <div className="w-12 h-12 rounded-xl bg-[#101C2C] text-[#2877B8] flex items-center justify-center mx-auto border border-[#243A56]">
            <Lock className="w-6 h-6" />
          </div>

          <div>
            <h2 className="text-xl font-bold text-[#101C2C] dark:text-white">
              {isAr ? 'تسجيل الدخول إلى بوابة الإدارة والعمليات' : 'FLOW LINES Administrative Portal'}
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1.5 leading-relaxed">
              {isAr
                ? 'منصة محمية مخصصة لإدارة الطلبات والموردين وعروض الأسعار والفواتير عبر حسابات Google المعتمدة.'
                : 'Protected operations workspace restricted to authorized FLOW LINES Google accounts.'}
            </p>
          </div>

          {authError && (
            <div className="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-700/40 text-red-700 dark:text-red-300 text-xs text-start space-y-2">
              <p className="font-semibold">{authError}</p>
              {firebaseEmail && (
                <div className="flex items-center justify-between pt-1 border-t border-red-200 dark:border-red-800/50">
                  <span className="font-mono text-[11px]" dir="ltr">{firebaseEmail}</span>
                  <button
                    type="button"
                    onClick={logout}
                    className="underline font-bold cursor-pointer"
                  >
                    {isAr ? 'تسجيل الخروج' : 'Sign Out'}
                  </button>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={signInWithGoogle}
            className="w-full py-3 px-4 rounded-lg font-bold text-xs bg-[#2877B8] hover:bg-[#1F649E] text-white shadow-sm cursor-pointer transition-colors flex items-center justify-center gap-2.5"
          >
            <Shield className="w-4 h-4" />
            <span>{isAr ? 'تسجيل الدخول عبر حساب Google المعتمد' : 'Sign in with Authorized Google Account'}</span>
          </button>

          <button
            type="button"
            onClick={onNavigateHome}
            className="text-xs text-gray-500 hover:text-black dark:hover:text-white cursor-pointer"
          >
            {isAr ? 'العودة إلى الموقع العام' : 'Return to Public Website'}
          </button>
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

      {/* Top Admin Sub-Header */}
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
                ? 'مركز المشتريات والعروض والفواتير وإدارة المنصة السحابية'
                : 'Procurement Desk & Cloud Operations Registry'}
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
            <span className="w-2 h-2 rounded-full bg-[#149D96]" />
            <span className="font-medium truncate max-w-[130px] sm:max-w-none">{user?.fullName}</span>
            <span className="bg-[#2877B8]/30 text-[#90CDF4] text-[10px] font-mono px-1.5 py-0.5 rounded">
              {isAdmin ? (isAr ? 'مدير عام' : 'ADMIN') : isAr ? 'طاقم العمليات' : 'STAFF'}
            </span>
          </div>

          <button
            type="button"
            onClick={logout}
            className="p-1.5 text-gray-300 hover:text-white rounded hover:bg-white/10 transition-colors cursor-pointer"
            title={isAr ? 'تسجيل الخروج' : 'Log Out'}
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Admin Workspace */}
      <div className="max-w-7xl mx-auto px-3 sm:px-8 py-4 sm:py-8 flex flex-col md:flex-row items-start gap-4 sm:gap-8">
        {/* Responsive Sidebar */}
        <aside className="w-full md:w-64 shrink-0 bg-white dark:bg-[#17283D] rounded-xl border border-[#E3E8ED] dark:border-[#243A56] p-2 sm:p-3 shadow-xs">
          <nav className="flex md:flex-col overflow-x-auto md:overflow-x-visible gap-1.5 md:gap-1 text-xs font-medium pb-1 md:pb-0">
            {[
              { id: 'overview', icon: <LayoutDashboard className="w-4 h-4" />, label: isAr ? 'نظرة عامة' : 'Overview' },
              { id: 'requests', icon: <Inbox className="w-4 h-4" />, label: isAr ? 'طلبات التوريد' : 'Requisitions', count: requests.length },
              { id: 'customers', icon: <Users className="w-4 h-4" />, label: isAr ? 'العملاء والجهات' : 'Customers & Orgs', count: customers.length },
              { id: 'suppliers', icon: <Building2 className="w-4 h-4" />, label: isAr ? 'الموردون' : 'Suppliers', count: suppliers.length },
              { id: 'quotations', icon: <FileCheck2 className="w-4 h-4" />, label: isAr ? 'عروض الأسعار' : 'Quotations', count: quotations.length },
              { id: 'invoices', icon: <Receipt className="w-4 h-4" />, label: isAr ? 'الفواتير والتحصيل' : 'Invoices', count: invoices.length },
              { id: 'messages', icon: <MessageSquare className="w-4 h-4" />, label: isAr ? 'رسائل التواصل' : 'Messages', count: contactMessages.length },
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
                    className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono ${
                      activeTab === tab.id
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
                <span>{isAr ? 'الإعدادات والصلاحيات' : 'Settings & Staff'}</span>
              </span>
            </button>
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 w-full min-w-0 space-y-6">
          {/* TAB 1: OVERVIEW */}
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
                    {isAr ? 'مسجلة في قاعدة البيانات السحابية' : 'Recorded in cloud database'}
                  </span>
                </div>

                <div className="p-5 rounded-xl bg-white dark:bg-[#17283D] border border-[#E3E8ED] dark:border-[#243A56] shadow-xs">
                  <span className="text-xs text-blue-600 dark:text-blue-400 font-medium">
                    {isAr ? 'طلبات جديدة للمراجعة' : 'New / Unreviewed'}
                  </span>
                  <p className="font-mono text-2xl font-bold text-[#2877B8] dark:text-[#63B3ED] mt-1">
                    {stats?.newRequests ?? requests.filter((r) => r.status === 'New').length}
                  </p>
                  <span className="text-[11px] text-gray-400 mt-1 block">
                    {isAr ? 'بانتظار الفرز الأولي' : 'Awaiting initial triage'}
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
                      onClick={() => setActiveTab('requests')}
                      className="text-xs text-[#2877B8] dark:text-[#63B3ED] hover:underline cursor-pointer"
                    >
                      {isAr ? 'عرض جميع الطلبات' : 'View All Requisitions'}
                    </button>
                  </div>

                  <div className="divide-y divide-gray-100 dark:divide-gray-800 text-xs">
                    {requests.slice(0, 5).map((req) => (
                      <div
                        key={req.id}
                        onClick={() => openRequestDetail(req)}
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

          {/* TAB 2: REQUESTS MANAGEMENT */}
          {activeTab === 'requests' && (
            <div className="space-y-6">
              <div className="p-4 rounded-xl bg-white dark:bg-[#17283D] border border-[#E3E8ED] dark:border-[#243A56] flex flex-wrap items-center justify-between gap-4 text-xs">
                <div className="flex flex-wrap items-center gap-3 flex-1">
                  <div className="relative min-w-[220px]">
                    <Search className="w-4 h-4 text-gray-400 absolute top-2.5 start-2.5" />
                    <input
                      type="text"
                      value={requestSearch}
                      onChange={(e) => setRequestSearch(e.target.value)}
                      placeholder={
                        isAr
                          ? 'ابحث بالرقم المرجعي أو اسم العميل أو الجهة...'
                          : 'Search reference, client, organization...'
                      }
                      className="w-full ps-8 pe-3 py-2 rounded-md border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C] text-xs"
                    />
                  </div>

                  <select
                    value={requestStatusFilter}
                    onChange={(e) => setRequestStatusFilter(e.target.value)}
                    className="px-3 py-2 rounded-md border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C] text-xs"
                  >
                    <option value="all">{isAr ? 'جميع الحالات' : 'All Statuses'}</option>
                    {Object.keys(REQUEST_STATUS_LABELS).map((k) => (
                      <option key={k} value={k}>
                        {tStatus(REQUEST_STATUS_LABELS, k)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      downloadCsvFile(
                        `flowlines-requisitions-${new Date().toISOString().split('T')[0]}.csv`,
                        ['Reference', 'Client Name', 'Email', 'Phone', 'Organization', 'Category', 'City', 'Country', 'Status', 'Created'],
                        requests.map((r) => [
                          r.referenceNumber,
                          r.fullName,
                          r.email,
                          r.phone,
                          r.organization || '',
                          r.serviceId,
                          r.city || '',
                          r.country || '',
                          r.status,
                          r.createdAt,
                        ])
                      )
                    }
                    className="px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C] text-gray-700 dark:text-gray-200 hover:border-[#2877B8] flex items-center gap-1.5 font-semibold cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-[#149D96]" />
                    <span>{isAr ? 'تصدير CSV' : 'Export CSV'}</span>
                  </button>
                  <button
                    onClick={fetchAllData}
                    disabled={loading}
                    className="p-2 text-gray-500 hover:text-black dark:hover:text-white rounded border border-[#E3E8ED] dark:border-[#243A56] cursor-pointer"
                    title={isAr ? 'تحديث البيانات' : 'Refresh'}
                  >
                    <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                  </button>
                </div>
              </div>

              <div className="bg-white dark:bg-[#17283D] rounded-xl border border-[#E3E8ED] dark:border-[#243A56] overflow-x-auto shadow-xs">
                <table className={`w-full ${isAr ? 'text-right' : 'text-left'} text-xs`}>
                  <thead className="bg-[#101C2C] text-white">
                    <tr>
                      <th className="py-3 px-4 font-semibold">{isAr ? 'الرقم المرجعي' : 'Reference'}</th>
                      <th className="py-3 px-4 font-semibold">{isAr ? 'العميل / الجهة' : 'Client / Org'}</th>
                      <th className="py-3 px-4 font-semibold">{isAr ? 'القطاع' : 'Service Category'}</th>
                      <th className="py-3 px-4 font-semibold">{isAr ? 'الوجهة' : 'Destination'}</th>
                      <th className="py-3 px-4 font-semibold">{isAr ? 'الحالة' : 'Status'}</th>
                      <th className="py-3 px-4 font-semibold">{isAr ? 'المسؤول' : 'Assigned Desk'}</th>
                      <th className="py-3 px-4 font-semibold text-end">{isAr ? 'إجراء' : 'Actions'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E3E8ED] dark:divide-[#243A56]">
                    {requests
                      .filter((r) => {
                        const matchesSearch =
                          r.referenceNumber.toLowerCase().includes(requestSearch.toLowerCase()) ||
                          r.fullName.toLowerCase().includes(requestSearch.toLowerCase()) ||
                          (r.organization && r.organization.toLowerCase().includes(requestSearch.toLowerCase()));
                        const matchesStatus =
                          requestStatusFilter === 'all' || r.status === requestStatusFilter;
                        return matchesSearch && matchesStatus;
                      })
                      .map((req) => (
                        <tr key={req.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/40 transition-colors">
                          <td className="py-3 px-4 font-mono font-bold text-[#2877B8] dark:text-[#63B3ED]">
                            {req.referenceNumber}
                          </td>
                          <td className="py-3 px-4">
                            <span className="font-semibold block text-gray-900 dark:text-white">{req.fullName}</span>
                            <span className="text-[11px] text-gray-500">{req.organization || req.email}</span>
                          </td>
                          <td className="py-3 px-4 text-gray-700 dark:text-gray-300">
                            {req.serviceId.replace(/_/g, ' ')}
                          </td>
                          <td className="py-3 px-4 text-gray-600 dark:text-gray-400">
                            {req.city || req.country || (isAr ? 'غير محدد' : 'N/A')}
                          </td>
                          <td className="py-3 px-4">
                            <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-gray-100 dark:bg-[#101C2C] text-gray-800 dark:text-gray-200 border border-gray-300 dark:border-gray-700">
                              {tStatus(REQUEST_STATUS_LABELS, req.status)}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-gray-500">
                            {req.assignedToName || (isAr ? 'غير مسند' : 'Unassigned')}
                          </td>
                          <td className="py-3 px-4 text-end">
                            <button
                              onClick={() => openRequestDetail(req)}
                              className="px-3 py-1.5 bg-[#2877B8] hover:bg-[#1F649E] text-white rounded text-xs font-semibold cursor-pointer transition-colors"
                            >
                              {isAr ? 'إدارة الطلب' : 'Manage'}
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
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
                      ? 'عروض الأسعار الرسمية المفصلة مع إمكانية الطباعة والتحويل المباشر إلى فواتير.'
                      : 'Official itemized quotations with PDF print and direct invoice conversion.'}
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
                            <button
                              type="button"
                              disabled={sendingEmailId === qt.id}
                              onClick={() => handleSendQuotationEmail(qt)}
                              className="px-2.5 py-1 bg-[#2877B8] hover:bg-[#1F649E] text-white rounded font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                              title={isAr ? 'إرسال العرض بالبريد للعميل' : 'Email Quotation to Client'}
                            >
                              <Send className="w-3 h-3" />
                              <span>{sendingEmailId === qt.id ? '...' : isAr ? 'إرسال' : 'Send'}</span>
                            </button>
                            <button
                              onClick={() => handleConvertQuoteToInvoice(qt)}
                              className="px-2.5 py-1 bg-[#149D96]/15 hover:bg-[#149D96]/25 text-[#149D96] dark:text-[#5EEAD4] rounded border border-[#149D96]/30 font-semibold flex items-center gap-1 cursor-pointer"
                              title={isAr ? 'تحويل عرض السعر إلى فاتورة' : 'Convert to Invoice'}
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
                              disabled={sendingEmailId === inv.id}
                              onClick={() => handleSendInvoiceEmail(inv)}
                              className="px-2.5 py-1 bg-[#149D96] hover:bg-[#0F7F7A] text-white rounded text-xs font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                              title={isAr ? 'إرسال الفاتورة بالبريد' : 'Email Invoice'}
                            >
                              <Send className="w-3 h-3" />
                              <span>{sendingEmailId === inv.id ? '...' : isAr ? 'إرسال' : 'Send'}</span>
                            </button>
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

          {/* TAB: CONTACT MESSAGES */}
          {activeTab === 'messages' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-[#101C2C] dark:text-white">
                  {isAr ? 'صندوق رسائل التواصل والاستفسارات' : 'Omnichannel Contact Inbox'}
                </h3>
                <p className="text-xs text-gray-500">
                  {isAr
                    ? 'متابعة رسائل العملاء الواردة عبر نموذج الاتصال المباشر وتوثيق حالتها.'
                    : 'Review client contact inquiries and mark triage progress.'}
                </p>
              </div>
              <div className="space-y-3">
                {contactMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className="p-5 rounded-xl bg-white dark:bg-[#17283D] border border-[#E3E8ED] dark:border-[#243A56] space-y-2.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-bold text-sm text-[#101C2C] dark:text-white">{msg.subject}</span>
                        <span className="block text-[11px] text-gray-500 font-mono">
                          {msg.fullName} · {msg.email} {msg.phone ? `· ${msg.phone}` : ''}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded font-semibold ${
                            msg.status === 'resolved'
                              ? 'bg-emerald-500/20 text-emerald-600'
                              : 'bg-blue-500/20 text-blue-600'
                          }`}
                        >
                          {msg.status === 'resolved'
                            ? isAr ? 'تمت المعالجة' : 'Resolved'
                            : isAr ? 'جديدة' : 'New'}
                        </span>
                        {msg.status !== 'resolved' && (
                          <button
                            onClick={() => handleUpdateMessageStatus(msg.id, 'resolved')}
                            className="px-2.5 py-1 rounded bg-[#149D96] text-white font-semibold cursor-pointer"
                          >
                            {isAr ? 'إغلاق ومعالجة' : 'Mark Resolved'}
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="text-gray-700 dark:text-gray-300 leading-relaxed bg-[#F6F8FA] dark:bg-[#101C2C] p-3 rounded-lg">
                      {msg.message}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB: HOMEPAGE 12-MODULE CUSTOMIZER */}
          {activeTab === 'modules' && (
            <HomePageCustomizer
              adminLang={adminLang}
              onNotification={showNotification}
              onPreviewHome={onNavigateHome}
            />
          )}

          {/* TAB: WEBSITE CMS */}
          {activeTab === 'cms' && cmsContent && (
            <div className="p-6 rounded-2xl bg-white dark:bg-[#17283D] border border-[#E3E8ED] dark:border-[#243A56] space-y-8 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E3E8ED] dark:border-[#243A56] pb-4">
                <div>
                  <h3 className="text-base font-bold text-[#101C2C] dark:text-white">
                    {isAr ? 'إدارة النصوص المؤسسية للموقع' : 'Website Content Management (Arabic & English)'}
                  </h3>
                  <p className="text-gray-500">
                    {isAr
                      ? 'تعديل عناوين الهيرو والرسالة المؤسسية مع الحفظ السحابي الفوري.'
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

          {/* TAB: SETTINGS, STAFF PERMISSIONS & CLOUD ARCHITECTURE */}
          {activeTab === 'settings' && settings && (
            <div className="space-y-6 text-xs">
              <div className="p-6 rounded-2xl bg-white dark:bg-[#17283D] border border-[#E3E8ED] dark:border-[#243A56] space-y-6 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E3E8ED] dark:border-[#243A56] pb-4">
                  <div>
                    <h3 className="text-base font-bold text-[#101C2C] dark:text-white">
                      {isAr ? 'إعدادات الشركة والحوكمة التشغيلية' : 'Company Information & Governance'}
                    </h3>
                    <p className="text-gray-500">
                      {isAr
                        ? 'تحديث بيانات المقر الرئيسي والبريد الرسمي ومعايير التشغيل.'
                        : 'Configure official corporate coordinates and operational parameters.'}
                    </p>
                  </div>
                  {isAdmin && (
                    <button
                      onClick={handleSaveSettings}
                      className="px-4 py-2 bg-[#2877B8] hover:bg-[#1F649E] text-white rounded text-xs font-semibold flex items-center gap-2 cursor-pointer shadow-xs"
                    >
                      <Save className="w-4 h-4" />
                      <span>{isAr ? 'حفظ الإعدادات' : 'Save Settings'}</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-medium text-gray-700 dark:text-gray-300 mb-1">
                      {isAr ? 'اسم الشركة الرسمي' : 'Company Name'}
                    </label>
                    <input
                      type="text"
                      disabled={!isAdmin}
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
                      disabled={!isAdmin}
                      value={settings.contactEmail}
                      onChange={(e) => setSettings({ ...settings, contactEmail: e.target.value })}
                      className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C]"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-gray-700 dark:text-gray-300 mb-1">
                      {isAr ? 'بريد مكتب المشتريات (CRM)' : 'Procurement Desk Email'}
                    </label>
                    <input
                      type="email"
                      disabled={!isAdmin}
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
                      disabled={!isAdmin}
                      value={settings.phone}
                      onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                      className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C]"
                    />
                  </div>
                </div>

                {/* Staff & Permissions Registry */}
                <div className="p-4 rounded-xl bg-gray-50 dark:bg-[#101C2C] border border-[#E3E8ED] dark:border-[#243A56] space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-gray-800 dark:text-white flex items-center gap-2">
                        <UserPlus className="w-4 h-4 text-[#2877B8]" />
                        <span>{isAr ? 'إدارة فريق العمل والصلاحيات (Google Auth)' : 'Authorized Staff Directory'}</span>
                      </h4>
                      <p className="text-[11px] text-gray-500 mt-0.5">
                        {isAr
                          ? 'أضف حسابات Google المصرح لها بالدخول إلى لوحة التحكم بدور مدير أو موظف عمليات.'
                          : 'Authorize verified Google emails for Admin or Operations Staff access.'}
                      </p>
                    </div>
                  </div>

                  {isAdmin && (
                    <form onSubmit={handleAddStaffMember} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                      <input
                        type="email"
                        required
                        dir="ltr"
                        value={staffEmail}
                        onChange={(e) => setStaffEmail(e.target.value)}
                        placeholder="staff@gmail.com"
                        className="px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                      />
                      <input
                        type="text"
                        required
                        value={staffFullName}
                        onChange={(e) => setStaffFullName(e.target.value)}
                        placeholder={isAr ? 'الاسم الوظيفي الكامل' : 'Full Name'}
                        className="px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                      />
                      <select
                        value={staffRole}
                        onChange={(e) => setStaffRole(e.target.value as 'admin' | 'staff')}
                        className="px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                      >
                        <option value="staff">{isAr ? 'موظف عمليات (Staff)' : 'Operations Staff'}</option>
                        <option value="admin">{isAr ? 'مدير عام (Admin)' : 'Administrator'}</option>
                      </select>
                      <button
                        type="submit"
                        className="px-4 py-2 rounded bg-[#149D96] hover:bg-[#0F7F7A] text-white font-semibold cursor-pointer"
                      >
                        {isAr ? '+ تخويل حساب جديد' : '+ Authorize Account'}
                      </button>
                    </form>
                  )}

                  <div className="divide-y divide-[#E3E8ED] dark:divide-[#243A56]">
                    {staffList.map((member) => {
                      const isOwner = member.email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL;
                      return (
                        <div
                          key={member.email}
                          className="py-2.5 flex flex-wrap items-center justify-between gap-2"
                        >
                          <div>
                            <span className="font-bold text-gray-900 dark:text-white">{member.fullName}</span>
                            <span className="block font-mono text-[11px] text-gray-500" dir="ltr">
                              {member.email}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded bg-[#2877B8]/15 text-[#2877B8] dark:text-[#63B3ED] font-mono text-[10px] font-bold uppercase">
                              {member.role === 'admin' ? (isAr ? 'مدير عام' : 'ADMIN') : isAr ? 'طاقم عمليات' : 'STAFF'}
                            </span>
                            {isOwner ? (
                              <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-600 text-[10px] font-semibold">
                                {isAr ? 'المالك الأساسي' : 'Primary Owner'}
                              </span>
                            ) : (
                              isAdmin && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleToggleStaffActive(member)}
                                    className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                                      member.isActive
                                        ? 'bg-emerald-500/20 text-emerald-600'
                                        : 'bg-red-500/20 text-red-500'
                                    }`}
                                  >
                                    {member.isActive
                                      ? isAr ? 'مفعّل' : 'Active'
                                      : isAr ? 'معطّل' : 'Disabled'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveStaffMember(member.email)}
                                    className="p-1 text-red-500 hover:text-red-700 cursor-pointer"
                                    title={isAr ? 'حذف' : 'Remove'}
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Email Delivery Provider Status */}
                <div className="p-4 rounded-xl bg-gray-50 dark:bg-[#101C2C] border border-[#E3E8ED] dark:border-[#243A56] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-gray-800 dark:text-gray-200 flex items-center gap-2">
                      <Mail className="w-4 h-4 text-[#2877B8]" />
                      <span>{isAr ? 'حالة الإرسال البريدي التلقائي (SMTP / Resend / Webhook)' : 'Transactional Email Delivery'}</span>
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-mono ${
                        emailStatus?.configured
                          ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                          : 'bg-amber-500/20 text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {emailStatus?.configured
                        ? `متصل (${emailStatus.provider.toUpperCase()})`
                        : isAr ? 'قائمة حفظ آمنة (بحاجة لبيانات SMTP أو RESEND)' : 'SAFE QUEUE (UNCONFIGURED)'}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] font-mono text-gray-600 dark:text-gray-300">
                    <div className="p-2 rounded bg-white dark:bg-[#17283D] border border-gray-200 dark:border-white/10">
                      <span className="text-gray-400 block">{isAr ? 'البريد العام' : 'General Desk'}</span>
                      <span>{emailStatus?.routingDirectory.general || 'info@flowlines.pro'}</span>
                    </div>
                    <div className="p-2 rounded bg-white dark:bg-[#17283D] border border-gray-200 dark:border-white/10">
                      <span className="text-gray-400 block">{isAr ? 'المشتريات (CRM)' : 'Procurement / CRM'}</span>
                      <span>{emailStatus?.routingDirectory.procurement || 'crm@flowlines.pro'}</span>
                    </div>
                    <div className="p-2 rounded bg-white dark:bg-[#17283D] border border-gray-200 dark:border-white/10">
                      <span className="text-gray-400 block">{isAr ? 'مكتب الإدارة' : 'Executive Office'}</span>
                      <span>{emailStatus?.routingDirectory.executive || 'ceo@flowlines.pro'}</span>
                    </div>
                  </div>
                </div>

                {/* Firebase Cloud Firestore Status */}
                <div className="p-4 rounded-xl bg-gray-50 dark:bg-[#101C2C] border border-[#E3E8ED] dark:border-[#243A56] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-gray-800 dark:text-gray-200">
                      {isAr ? 'مزامنة قاعدة البيانات السحابية (Cloud Firestore & Firebase Auth)' : 'Cloud Firestore Synchronization'}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-emerald-500/20 text-emerald-600">
                      {isAr ? 'متصل ونشط' : 'ACTIVE'}
                    </span>
                  </div>
                  <p className="text-gray-500 text-[11px]">
                    {isAr
                      ? 'جميع الطلبات والموردين وعروض الأسعار والفواتير وإعدادات الواجهة مزامنة ثنائياً ومحمية بقواعد Firestore Rules.'
                      : 'Requests, suppliers, quotations, invoices, and modular settings sync two-way with Firebase Auth & Firestore Security Rules.'}
                  </p>
                </div>

                {/* Live Launch & Data Backup Tools */}
                {isAdmin && (
                  <div className="p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-700/40 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h4 className="font-bold text-[#101C2C] dark:text-amber-200 flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 text-[#D99A3B]" />
                          <span>{isAr ? 'أدوات الانطلاق الفعلي والنسخ الاحتياطي (Live Launch)' : 'Live Launch & Data Management Tools'}</span>
                        </h4>
                        <p className="text-[11px] text-gray-600 dark:text-gray-300 mt-0.5">
                          {isAr
                            ? 'نزّل نسخة احتياطية كاملة قبل التشغيل، أو احذف السجلات التجريبية للبدء ببيانات عملاء وموردين حقيقية 100%.'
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
                            ? 'هل أنت متأكد من حذف بيانات العينة الافتراضية (الطلبات/الموردين/العروض التجريبية) مع الإبقاء على بياناتك الفعلية؟'
                            : 'Confirm deleting seeded sample records while keeping any real operational entries?'}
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
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* REQUEST DETAIL & STATUS MANAGEMENT MODAL */}
      {selectedRequest && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-3xl bg-white dark:bg-[#17283D] text-[#17212B] dark:text-white rounded-xl shadow-2xl border border-[#E3E8ED] dark:border-[#243A56] p-6 sm:p-8 space-y-6 my-8 max-h-[88vh] overflow-y-auto text-xs">
            <div className="flex items-center justify-between pb-4 border-b border-[#E3E8ED] dark:border-[#243A56]">
              <div>
                <span className="font-mono text-sm font-bold text-[#2877B8] dark:text-[#63B3ED]">
                  {selectedRequest.referenceNumber}
                </span>
                <h3 className="text-base font-bold text-gray-900 dark:text-white mt-0.5">
                  {isAr ? 'تفاصيل طلب التوريد وإدارة مسار التنفيذ' : 'Requisition Details & Workflow Control'}
                </h3>
              </div>
              <button
                onClick={() => setSelectedRequest(null)}
                className="p-1.5 rounded hover:bg-gray-200 dark:hover:bg-gray-700 cursor-pointer"
              >
                <XCircle className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span className="text-gray-400 block text-[11px]">{isAr ? 'العميل والبريد الإلكتروني' : 'Client & Email'}</span>
                <span className="font-semibold">
                  {selectedRequest.fullName} ({selectedRequest.email})
                </span>
              </div>
              <div>
                <span className="text-gray-400 block text-[11px]">{isAr ? 'الجهة / المؤسسة' : 'Organization'}</span>
                <span className="font-semibold">{selectedRequest.organization || (isAr ? 'غير محدد' : 'Not specified')}</span>
              </div>
              <div>
                <span className="text-gray-400 block text-[11px]">{isAr ? 'القطاع' : 'Category'}</span>
                <span className="font-semibold">{selectedRequest.serviceId.replace(/_/g, ' ')}</span>
              </div>
              <div>
                <span className="text-gray-400 block text-[11px]">{isAr ? 'موقع التسليم' : 'Delivery Location'}</span>
                <span className="font-semibold">
                  {selectedRequest.deliveryLocation || `${selectedRequest.city || ''}, ${selectedRequest.country || ''}`}
                </span>
              </div>
            </div>

            <div className="p-3.5 rounded-lg bg-[#F6F8FA] dark:bg-[#101C2C] border border-[#E3E8ED] dark:border-[#243A56] space-y-2">
              <div>
                <span className="text-gray-400 block text-[11px] mb-1 font-bold uppercase">
                  {isAr ? 'تفاصيل المتطلبات والمواصفات الفنية' : 'Detailed Requisition Requirements'}
                </span>
                <p className="text-gray-800 dark:text-gray-200 leading-relaxed whitespace-pre-line">
                  {selectedRequest.requirements}
                </p>
              </div>
              {selectedRequest.additionalInstructions && (
                <div className="pt-2 border-t border-[#E3E8ED] dark:border-[#243A56]">
                  <span className="text-[#2877B8] dark:text-[#63B3ED] block text-[11px] mb-1 font-bold">
                    {isAr ? 'مواصفات تقنية وتعليمات إضافية' : 'Technical Specifications & Notes'}
                  </span>
                  <p className="text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-line font-mono text-[11px]">
                    {selectedRequest.additionalInstructions}
                  </p>
                </div>
              )}
            </div>

            {/* Uploaded Attachments */}
            {Array.isArray(selectedRequest.attachments) && selectedRequest.attachments.length > 0 && (
              <div className="space-y-2">
                <span className="text-gray-500 font-bold block text-[11px]">
                  {isAr ? 'المرفقات والملفات المرفوعة' : 'Uploaded Attachments'}
                </span>
                <div className="space-y-1.5">
                  {selectedRequest.attachments.map((att) => (
                    <div
                      key={att.id}
                      className="flex items-center justify-between p-2.5 rounded-lg bg-[#F6F8FA] dark:bg-[#101C2C] border border-[#E3E8ED] dark:border-[#243A56]"
                    >
                      <span className="truncate font-mono text-[11px]">
                        {att.fileName} ({Math.max(1, Math.round((att.fileSize || 0) / 1024))} KB)
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDownloadAttachment(att.id, att.fileName, att.downloadUrl)}
                        className="px-2.5 py-1 rounded bg-[#2877B8] hover:bg-[#1F649E] text-white font-semibold flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{isAr ? 'تنزيل' : 'Download'}</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Workflow Control Box */}
            <div className="p-4 rounded-xl bg-gray-50 dark:bg-[#101C2C] border border-[#E3E8ED] dark:border-[#243A56] space-y-4">
              <h4 className="font-bold text-sm text-[#2877B8] dark:text-[#63B3ED]">
                {isAr ? 'تحديث حالة الطلب وإسناد المسؤول' : 'Update Requisition Status & Assignment'}
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 mb-1 font-medium">
                    {isAr ? 'الحالة الجديدة' : 'New Status'}
                  </label>
                  <select
                    value={targetStatus}
                    onChange={(e) => setTargetStatus(e.target.value)}
                    className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                  >
                    {Object.keys(REQUEST_STATUS_LABELS).map((k) => (
                      <option key={k} value={k}>
                        {tStatus(REQUEST_STATUS_LABELS, k)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-gray-600 dark:text-gray-400 mb-1 font-medium">
                    {isAr ? 'الموظف المسؤول' : 'Assigned Staff'}
                  </label>
                  <select
                    value={assignedStaff}
                    onChange={(e) => setAssignedStaff(e.target.value)}
                    className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                  >
                    <option value="">{isAr ? 'غير مسند' : 'Unassigned'}</option>
                    {staffList.map((member) => (
                      <option key={member.email} value={member.id || member.email}>
                        {member.fullName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-gray-600 dark:text-gray-400 mb-1 font-medium">
                  {isAr ? 'ملاحظات العمليات الداخلية (تُسجل في سجل التدقيق)' : 'Internal Operations Notes'}
                </label>
                <input
                  type="text"
                  value={statusNotes}
                  onChange={(e) => setStatusNotes(e.target.value)}
                  placeholder={isAr ? 'مثال: تم التحقق من توافر الأصناف ومراسلة المورد.' : 'e.g. Sourcing options assessed.'}
                  className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                />
              </div>

              <div className="flex flex-wrap justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateQuoteModal(true);
                    setNewQuoteRecipient(selectedRequest.fullName);
                    setNewQuoteEmail(selectedRequest.email);
                    setNewQuoteCompany(selectedRequest.organization || '');
                    setNewQuoteRequestId(selectedRequest.id);
                  }}
                  className="px-4 py-2 bg-[#149D96] hover:bg-[#0F7F7A] text-white rounded font-semibold cursor-pointer"
                >
                  {isAr ? 'إنشاء عرض سعر للطلب' : 'Create Quotation'}
                </button>
                <button
                  type="button"
                  onClick={handleUpdateRequestStatus}
                  className="px-4 py-2 bg-[#2877B8] hover:bg-[#1F649E] text-white rounded font-semibold cursor-pointer"
                >
                  {isAr ? 'حفظ الحالة والملاحظات' : 'Save Status & Notes'}
                </button>
              </div>
            </div>

            {/* Supplier RFQ Dispatch Box */}
            <div className="p-4 rounded-xl bg-gray-50 dark:bg-[#101C2C] border border-[#E3E8ED] dark:border-[#243A56] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-bold text-sm text-[#149D96] flex items-center gap-2">
                  <Send className="w-4 h-4" />
                  <span>{isAr ? 'إرسال طلب تسعير للموردين (Supplier RFQ)' : 'Dispatch RFQ to Suppliers'}</span>
                </h4>
                <span className="text-[11px] text-gray-500 font-mono">
                  {rfqSupplierIds.length} {isAr ? 'محدد' : 'selected'}
                </span>
              </div>

              {suppliers.length === 0 ? (
                <p className="text-[11px] text-gray-500">
                  {isAr ? 'لا يوجد موردون مسجلون حالياً.' : 'No registered suppliers available.'}
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-36 overflow-y-auto p-1">
                  {suppliers.map((sup) => {
                    const checked = rfqSupplierIds.includes(sup.id);
                    return (
                      <label
                        key={sup.id}
                        className={`flex items-center justify-between gap-2 p-2 rounded border cursor-pointer text-[11px] ${
                          checked
                            ? 'border-[#149D96] bg-[#149D96]/10 text-[#101C2C] dark:text-white font-semibold'
                            : 'border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setRfqSupplierIds((prev) =>
                                prev.includes(sup.id) ? prev.filter((id) => id !== sup.id) : [...prev, sup.id]
                              )
                            }
                          />
                          <span className="truncate">{sup.companyName}</span>
                        </span>
                        <span className="text-[10px] font-mono text-gray-400 shrink-0">{sup.status}</span>
                      </label>
                    );
                  })}
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={rfqCustomNote}
                  onChange={(e) => setRfqCustomNote(e.target.value)}
                  placeholder={isAr ? 'ملاحظات أو مهلة تقديم عرض المورد (اختياري)...' : 'Supplier RFQ deadline / specification note...'}
                  className="flex-1 px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                />
                <button
                  type="button"
                  disabled={rfqDispatching || rfqSupplierIds.length === 0}
                  onClick={handleDispatchRfq}
                  className="px-4 py-2 rounded bg-[#149D96] hover:bg-[#0F7F7A] text-white font-semibold cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5 shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{rfqDispatching ? '...' : isAr ? 'إرسال طلب التسعير (RFQ)' : 'Send RFQ'}</span>
                </button>
              </div>
            </div>

            {/* Audit Trail */}
            <div>
              <h4 className="font-bold text-gray-700 dark:text-gray-300 uppercase text-[11px] mb-3">
                {isAr ? 'سجل الإجراءات والتدقيق' : 'Activity Audit Log'}
              </h4>
              <div className="space-y-2">
                {requestActivity.map((act) => (
                  <div
                    key={act.id}
                    className="p-2.5 rounded bg-gray-50 dark:bg-[#101C2C] flex items-center justify-between gap-2 text-[11px]"
                  >
                    <div>
                      <span className="font-semibold text-gray-900 dark:text-white">
                        {act.actorName}: {act.action} ({tStatus(REQUEST_STATUS_LABELS, act.newStatus)})
                      </span>
                      <p className="text-gray-500 mt-0.5">{act.notes}</p>
                    </div>
                    <span className="text-gray-400 font-mono text-[10px] shrink-0">
                      {new Date(act.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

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
