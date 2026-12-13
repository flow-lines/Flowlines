import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  ProcurementRequest,
  SupplierRecord,
  CustomerRecord,
  QuotationRecord,
  InvoiceRecord,
  PurchaseOrderRecord,
  CatalogItemRecord,
  ServiceItem,
  CompanySettings,
  CMSContent,
  ContactMessageRecord,
  PhonebookContact,
  OfficialLetterRecord,
  OfficeTaskRecord,
  ShipmentTrackingRecord,
  CompanyExpenseRecord,
  CompanyVaultDocument,
} from '../../types';
import { INITIAL_SERVICES } from '../../data/initialData';
import { formatCurrency } from '../../utils/procurementLogic';
import { copyTextWithFallback } from '../../utils/shareUtils';
import { PrintableQuotation } from '../../components/PrintableQuotation';
import { PrintableInvoice } from '../../components/PrintableInvoice';
import { PrintablePurchaseOrder } from '../../components/admin/PrintablePurchaseOrder';
import { HomePageCustomizer } from '../../components/admin/HomePageCustomizer';
import { InternalInbox } from '../../components/admin/InternalInbox';
import { PurchaseOrdersPanel, PurchaseOrderPrefill } from '../../components/admin/PurchaseOrdersPanel';
import { InvoicePaymentsModal } from '../../components/admin/InvoicePaymentsModal';
import { SupplierDirectoryPanel } from '../../components/admin/SupplierDirectoryPanel';
import { CustomersDirectoryPanel } from '../../components/admin/CustomersDirectoryPanel';
import { DocumentsCenterPanel } from '../../components/admin/DocumentsCenterPanel';
import { OperationsDeskPanel } from '../../components/admin/OperationsDeskPanel';
import { PhonebookPanel } from '../../components/admin/PhonebookPanel';
import { FinanceVaultPanel } from '../../components/admin/FinanceVaultPanel';
import {
  buildDocumentVerificationUrl,
  buildDocumentWhatsAppUrl,
  collectAdminAlerts,
  GlobalSearchHit,
  runGlobalAdminSearch,
} from '../../utils/operationsLogic';
import { getServiceTitle } from '../../utils/i18nData';
import { AdminMobileDock } from '../../components/admin/AdminMobileDock';
import { PWAInstallButton } from '../../components/PWAInstallButton';
import {
  LayoutDashboard,
  Inbox,
  Users,
  BookUser,
  ScrollText,
  CheckSquare,
  Wallet,
  Building2,
  FileCheck2,
  Receipt,
  ShoppingCart,
  FileEdit,
  Settings as SettingsIcon,
  Shield,
  Plus,
  Printer,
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
  BellRing,
  BookmarkPlus,
  TrendingUp,
  Search,
  Menu,
  X,
  MessageCircle,
  Sparkles,
  Edit3,
  Smartphone,
  ArrowUpRight,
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
  onServicesUpdated?: (services: ServiceItem[]) => void;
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

export const AdminPortal: React.FC<AdminPortalProps> = ({ onNavigateHome, onServicesUpdated }) => {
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
    | 'purchaseOrders'
    | 'invoices'
    | 'documents'
    | 'operations'
    | 'phonebook'
    | 'financeVault'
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
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrderRecord[]>([]);
  const [catalogItems, setCatalogItems] = useState<CatalogItemRecord[]>([]);
  const [services, setServices] = useState<ServiceItem[]>(INITIAL_SERVICES);
  const [contactMessages, setContactMessages] = useState<ContactMessageRecord[]>([]);
  const [phonebookContacts, setPhonebookContacts] = useState<PhonebookContact[]>([]);
  const [officialLetters, setOfficialLetters] = useState<OfficialLetterRecord[]>([]);
  const [officeTasks, setOfficeTasks] = useState<OfficeTaskRecord[]>([]);
  const [shipments, setShipments] = useState<ShipmentTrackingRecord[]>([]);
  const [expenses, setExpenses] = useState<CompanyExpenseRecord[]>([]);
  const [companyVault, setCompanyVault] = useState<CompanyVaultDocument[]>([]);
  const [settings, setSettings] = useState<CompanySettings | null>(null);
  const [cmsContent, setCmsContent] = useState<CMSContent | null>(null);
  const [storageStatus, setStorageStatus] = useState<StorageStatusResponse | null>(null);

  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);
  const [inboxSelectRequestId, setInboxSelectRequestId] = useState<string | null>(null);
  const [sqlCopied, setSqlCopied] = useState(false);
  const [copiedQuoteId, setCopiedQuoteId] = useState<string | null>(null);

  // Modals & Operational Prefill State
  const [poPrefill, setPoPrefill] = useState<PurchaseOrderPrefill | null>(null);
  const [invoiceLedgerTarget, setInvoiceLedgerTarget] = useState<InvoiceRecord | null>(null);
  const [printableQuote, setPrintableQuote] = useState<QuotationRecord | null>(null);
  const [printableInvoice, setPrintableInvoice] = useState<InvoiceRecord | null>(null);
  const [printablePo, setPrintablePo] = useState<PurchaseOrderRecord | null>(null);
  const [confirmClearDemo, setConfirmClearDemo] = useState(false);
  const [clearingDemo, setClearingDemo] = useState(false);

  // Telegram Settings transient inputs
  const [telegramNewToken, setTelegramNewToken] = useState('');
  const [clearTelegramToken, setClearTelegramToken] = useState(false);
  const [testingTelegram, setTestingTelegram] = useState(false);

  // Create Quotation Modal State
  const [showCreateQuoteModal, setShowCreateQuoteModal] = useState(false);
  const [newQuoteRecipient, setNewQuoteRecipient] = useState('');
  const [newQuoteEmail, setNewQuoteEmail] = useState('');
  const [newQuoteCompany, setNewQuoteCompany] = useState('');
  const [newQuoteCurrency, setNewQuoteCurrency] = useState('USD');
  const [newQuoteTaxRate, setNewQuoteTaxRate] = useState(0);
  const [newQuoteShipping, setNewQuoteShipping] = useState(0);
  const [newQuoteRequestId, setNewQuoteRequestId] = useState('');
  const [selectedCatalogId, setSelectedCatalogId] = useState('');
  const [newQuoteItems, setNewQuoteItems] = useState<
    { description: string; quantity: number; unit: string; unitPrice: number; discountPercent: number }[]
  >([{ description: '', quantity: 1, unit: 'Units', unitPrice: 0, discountPercent: 0 }]);

  // Create Invoice Modal State
  const [showCreateInvoiceModal, setShowCreateInvoiceModal] = useState(false);
  const [invRecipientName, setInvRecipientName] = useState('');
  const [invRecipientEmail, setInvRecipientEmail] = useState('');
  const [invRecipientCompany, setInvRecipientCompany] = useState('');
  const [invCurrency, setInvCurrency] = useState('USD');
  const [invDescription, setInvDescription] = useState('');
  const [invAmount, setInvAmount] = useState<number>(0);
  const [invDueDate, setInvDueDate] = useState(() => new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0]);
  const [invNotes, setInvNotes] = useState('');

  // Mobile Drawer, Global Search & Service CMS State
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  const [selectedServiceId, setSelectedServiceId] = useState<string>('solar_energy');
  const [serviceDraft, setServiceDraft] = useState<{
    titleAr: string;
    titleEn: string;
    overviewAr: string;
    overviewEn: string;
    scopeAr: string;
    scopeEn: string;
  } | null>(null);
  const [savingService, setSavingService] = useState(false);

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

  const adminAlerts = useMemo(
    () => collectAdminAlerts({ requests, invoices, vaultDocs: companyVault }),
    [requests, invoices, companyVault]
  );

  const globalSearchHits = useMemo(
    () =>
      runGlobalAdminSearch(
        globalSearchQuery,
        {
          requests,
          customers,
          suppliers,
          quotations,
          invoices,
          purchaseOrders,
          letters: officialLetters,
        },
        18
      ),
    [globalSearchQuery, requests, customers, suppliers, quotations, invoices, purchaseOrders, officialLetters]
  );

  const partnerPhoneLookup = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of customers) {
      if (!c.phone) continue;
      if (c.email) map.set(`email:${c.email.trim().toLowerCase()}`, c.phone);
      if (c.contactName) map.set(`name:${c.contactName.trim().toLowerCase()}`, c.phone);
      if (c.companyName) map.set(`co:${c.companyName.trim().toLowerCase()}`, c.phone);
    }
    for (const r of requests) {
      if (!r.phone) continue;
      if (r.email) map.set(`email:${r.email.trim().toLowerCase()}`, r.phone);
      if (r.fullName) map.set(`name:${r.fullName.trim().toLowerCase()}`, r.phone);
    }
    for (const pb of phonebookContacts) {
      const tel = pb.whatsapp || pb.phone;
      if (!tel) continue;
      if (pb.email) map.set(`email:${pb.email.trim().toLowerCase()}`, tel);
      if (pb.name) map.set(`name:${pb.name.trim().toLowerCase()}`, tel);
    }
    return map;
  }, [customers, requests, phonebookContacts]);

  const resolvePartnerPhone = useCallback(
    (email?: string, name?: string, company?: string): string => {
      if (email && partnerPhoneLookup.has(`email:${email.trim().toLowerCase()}`)) {
        return partnerPhoneLookup.get(`email:${email.trim().toLowerCase()}`) || '';
      }
      if (company && partnerPhoneLookup.has(`co:${company.trim().toLowerCase()}`)) {
        return partnerPhoneLookup.get(`co:${company.trim().toLowerCase()}`) || '';
      }
      if (name && partnerPhoneLookup.has(`name:${name.trim().toLowerCase()}`)) {
        return partnerPhoneLookup.get(`name:${name.trim().toLowerCase()}`) || '';
      }
      return '';
    },
    [partnerPhoneLookup]
  );

  useEffect(() => {
    const match = services.find((s) => s.id === selectedServiceId) || services[0];
    if (match) {
      setServiceDraft({
        titleAr: match.titleAr || '',
        titleEn: match.titleEn || '',
        overviewAr: match.overviewAr || '',
        overviewEn: match.overviewEn || '',
        scopeAr: match.scopeAr || '',
        scopeEn: match.scopeEn || '',
      });
    }
  }, [selectedServiceId, services]);

  const handleSelectSearchHit = (hit: GlobalSearchHit) => {
    if (hit.requestId) {
      setInboxSelectRequestId(hit.requestId);
    }
    setActiveTab(hit.targetTab);
    setShowSearchModal(false);
    setGlobalSearchQuery('');
  };

  const handleSaveServiceEditor = async () => {
    const target = services.find((s) => s.id === selectedServiceId);
    if (!target || !serviceDraft) return;
    setSavingService(true);
    try {
      const res = await fetch(`/api/services/${encodeURIComponent(target.id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ service: serviceDraft }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to update service copy');
      const nextServices = services.map((s) => (s.id === target.id && data.service ? data.service : s));
      setServices(nextServices);
      onServicesUpdated?.(nextServices);
      showNotification(isAr ? 'تم تحديث بيانات الخدمة وحفظها في الموقع.' : 'Service landing content updated cleanly.');
    } catch (err: any) {
      showNotification(`${isAr ? 'خطأ:' : 'Error:'} ${err?.message || 'Save failed'}`);
    } finally {
      setSavingService(false);
    }
  };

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
        poRes,
        catRes,
        srvRes,
        msgRes,
        phonebookRes,
        lettersRes,
        tasksRes,
        shipmentsRes,
        expensesRes,
        vaultRes,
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
        fetch('/api/purchase-orders', { headers }),
        fetch('/api/catalog-items', { headers }),
        fetch('/api/services', { headers }),
        fetch('/api/contact-messages', { headers }),
        fetch('/api/phonebook', { headers }),
        fetch('/api/letters', { headers }),
        fetch('/api/tasks', { headers }),
        fetch('/api/shipments', { headers }),
        fetch('/api/expenses', { headers }),
        fetch('/api/company-vault', { headers }),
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
      if (poRes.ok) {
        const d = await poRes.json();
        setPurchaseOrders(d.purchaseOrders || []);
      }
      if (catRes.ok) {
        const d = await catRes.json();
        setCatalogItems(d.items || []);
      }
      if (srvRes.ok) {
        const d = await srvRes.json();
        if (Array.isArray(d.services) && d.services.length > 0) setServices(d.services);
      }
      if (msgRes.ok) {
        const d = await msgRes.json();
        setContactMessages(d.messages || []);
      }
      if (phonebookRes.ok) {
        const d = await phonebookRes.json();
        setPhonebookContacts(d.contacts || []);
      }
      if (lettersRes.ok) {
        const d = await lettersRes.json();
        setOfficialLetters(d.letters || []);
      }
      if (tasksRes.ok) {
        const d = await tasksRes.json();
        setOfficeTasks(d.tasks || []);
      }
      if (shipmentsRes.ok) {
        const d = await shipmentsRes.json();
        setShipments(d.shipments || []);
      }
      if (expensesRes.ok) {
        const d = await expensesRes.json();
        setExpenses(d.expenses || []);
      }
      if (vaultRes.ok) {
        const d = await vaultRes.json();
        setCompanyVault(d.documents || []);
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

  const handleSaveSettings = async () => {
    if (!settings) return;
    try {
      const payload: Record<string, unknown> = { ...settings };
      if (telegramNewToken.trim()) {
        payload.telegramBotToken = telegramNewToken.trim();
      }
      if (clearTelegramToken) {
        payload.clearTelegramToken = true;
      }

      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ settings: payload }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.settings) setSettings(data.settings);
        setTelegramNewToken('');
        setClearTelegramToken(false);
        showNotification(isAr ? 'تم حفظ إعدادات الشركة والتنبيهات بنجاح.' : 'Company & alerts settings saved.');
      } else {
        const err = await res.json().catch(() => ({}));
        showNotification(`${isAr ? 'خطأ:' : 'Error:'} ${err.error || 'Settings save failed'}`);
      }
    } catch (err: any) {
      showNotification(`${isAr ? 'خطأ:' : 'Error:'} ${err.message}`);
    }
  };

  const handleTestTelegram = async () => {
    setTestingTelegram(true);
    try {
      const res = await fetch('/api/admin/test-telegram', {
        method: 'POST',
        headers: getAuthHeaders(),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Telegram test failed');
      showNotification(isAr ? 'تم إرسال إشعار اختباري إلى تيليجرام بنجاح.' : 'Test Telegram alert sent.');
    } catch (err: any) {
      showNotification(`${isAr ? 'تنبيه:' : 'Alert:'} ${err?.message || 'Telegram test failed'}`);
    } finally {
      setTestingTelegram(false);
    }
  };

  const handleSaveLineItemToCatalog = async (item: {
    description: string;
    unit: string;
    unitPrice: number;
  }) => {
    if (!item.description.trim()) return;
    try {
      const res = await fetch('/api/catalog-items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({
          title: item.description.trim(),
          unit: item.unit || 'Units',
          defaultUnitPrice: item.unitPrice || 0,
          currency: newQuoteCurrency,
        }),
      });
      const data = await res.json();
      if (res.ok && data.item) {
        setCatalogItems((prev) => [data.item, ...prev]);
        showNotification(isAr ? 'تم حفظ البند في مكتبة الأسعار الجاهزة.' : 'Item saved to Catalog Presets.');
      }
    } catch {
      // Ignore silent catalog error
    }
  };

  const handleDeleteCatalogItem = async (itemId: string) => {
    try {
      await fetch(`/api/catalog-items/${itemId}`, { method: 'DELETE', headers: getAuthHeaders() });
      setCatalogItems((prev) => prev.filter((c) => c.id !== itemId));
    } catch {
      // Ignore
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
          requestId: qt.requestId || null,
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

  const handleExportFullBackup = () => {
    downloadJsonFile(`flowlines-backup-${new Date().toISOString().split('T')[0]}.json`, {
      exportedAt: new Date().toISOString(),
      exportedBy: user?.fullName,
      requests,
      customers,
      suppliers,
      quotations,
      purchaseOrders,
      invoices,
      catalogItems,
      contactMessages,
      phonebookContacts,
      officialLetters,
      officeTasks,
      shipments,
      expenses,
      companyVault,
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
          settings={settings}
          lang={adminLang}
          onClose={() => setPrintableQuote(null)}
        />
      )}

      {/* Printable Invoice Modal */}
      {printableInvoice && (
        <PrintableInvoice
          invoice={printableInvoice}
          settings={settings}
          lang={adminLang}
          onClose={() => setPrintableInvoice(null)}
        />
      )}

      {/* Printable Purchase Order Modal */}
      {printablePo && (
        <PrintablePurchaseOrder
          purchaseOrder={printablePo}
          settings={settings}
          lang={adminLang}
          onClose={() => setPrintablePo(null)}
        />
      )}

      {/* Executive Top Admin Header */}
      <header className="no-print sticky top-0 z-30 h-14 bg-[#08183A] text-white border-b border-white/10 px-3 sm:px-6 flex items-center justify-between gap-2 shadow-sm">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            aria-label={isAr ? 'فتح القائمة' : 'Open menu'}
            className="md:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg hover:bg-white/10 text-white cursor-pointer shrink-0"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="w-8 h-8 rounded-md bg-white p-0.5 flex items-center justify-center shrink-0">
            <img
              src="/assets/aistudio/20261210_100622______6a343978.png"
              alt="FLOW LINES"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <h1 className="text-xs sm:text-sm font-bold tracking-tight truncate">
              {isAr ? 'فلو لاينز — الإدارة' : 'FLOW LINES Ops'}
            </h1>
            <p className="hidden sm:block text-[10px] text-slate-300 truncate">
              {isAr
                ? 'منظومة التشغيل، العروض والفواتير، والمراسلات'
                : 'Operations, Quotations, Invoices & Outbox'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5 text-xs shrink-0">
          <button
            type="button"
            onClick={() => setShowSearchModal(true)}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 min-h-[38px] rounded-lg bg-[#10254B] hover:bg-[#163161] border border-white/15 text-slate-100 font-medium transition-colors cursor-pointer whitespace-nowrap"
            title={isAr ? 'بحث شامل (الطلبات، العملاء، الفواتير...)' : 'Global Search'}
          >
            <Search className="w-3.5 h-3.5 text-[#00A4E4] shrink-0" />
            <span className="hidden sm:inline">{isAr ? 'بحث شامل...' : 'Search...'}</span>
          </button>

          <button
            type="button"
            onClick={() => setAdminLang(isAr ? 'en' : 'ar')}
            className="px-2.5 min-h-[38px] rounded-lg bg-[#10254B] hover:bg-[#163161] border border-white/15 text-[#90CDF4] font-mono font-bold cursor-pointer whitespace-nowrap"
          >
            {isAr ? 'EN' : 'عربي'}
          </button>

          <button
            type="button"
            onClick={onNavigateHome}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 min-h-[38px] rounded-lg bg-[#149D96] hover:bg-[#0F7F7A] text-white font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Globe className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">{isAr ? 'معاينة الموقع' : 'Website'}</span>
          </button>

          <div className="hidden lg:flex items-center gap-2 bg-[#10254B] px-3 min-h-[38px] rounded-lg border border-white/15">
            <span className="font-medium truncate max-w-[140px]">{user?.fullName || 'Saleem Alabsi'}</span>
          </div>

          <button
            type="button"
            onClick={async () => {
              await logout();
              setActiveTab('inbox');
            }}
            className="min-w-[38px] min-h-[38px] flex items-center justify-center text-gray-300 hover:text-white rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
            title={isAr ? 'تسجيل الخروج' : 'Log Out'}
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Slide-Over Mobile Drawer Navigation */}
      {mobileDrawerOpen && (
        <div className="no-print md:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full bg-white dark:bg-[#17283D] border-e border-[#E3E8ED] dark:border-[#243A56] shadow-2xl flex flex-col">
            <div className="px-4 py-3.5 bg-[#08183A] text-white flex items-center justify-between border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded bg-white p-0.5 flex items-center justify-center">
                  <img
                    src="/assets/aistudio/20261210_100622______6a343978.png"
                    alt="FLOW LINES"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div>
                  <div className="text-xs font-bold">{user?.fullName || 'Saleem Alabsi'}</div>
                  <div className="text-[10px] text-sky-300">
                    {isAr ? 'أقسام لوحة التشغيل' : 'Workspace Sections'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg hover:bg-white/10 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-5 text-xs">
              {[
                {
                  title: isAr ? 'العمليات اليومية' : 'Daily Operations',
                  items: [
                    {
                      id: 'inbox',
                      icon: <Inbox className="w-4 h-4" />,
                      label: isAr ? 'صندوق الطلبات والوارد' : 'Requests Inbox',
                      count: unreadInboxCount > 0 ? unreadInboxCount : requests.length + suppliers.length + contactMessages.length,
                      highlightUnread: unreadInboxCount > 0,
                    },
                    { id: 'overview', icon: <LayoutDashboard className="w-4 h-4" />, label: isAr ? 'نظرة عامة ومؤشرات' : 'Overview KPIs' },
                    {
                      id: 'operations',
                      icon: <CheckSquare className="w-4 h-4" />,
                      label: isAr ? 'المهام والشحنات' : 'Tasks & Shipments',
                      count: officeTasks.filter((t) => !t.completed).length,
                    },
                  ],
                },
                {
                  title: isAr ? 'الشركاء والمستندات' : 'Partners & Outbox',
                  items: [
                    { id: 'customers', icon: <Users className="w-4 h-4" />, label: isAr ? 'العملاء والجهات' : 'Customers & Orgs', count: customers.length },
                    { id: 'suppliers', icon: <Building2 className="w-4 h-4" />, label: isAr ? 'سجل الموردين' : 'Suppliers', count: suppliers.length },
                    { id: 'documents', icon: <ScrollText className="w-4 h-4" />, label: isAr ? 'المراسلات والخطابات' : 'Letters & Outbox', count: officialLetters.length },
                    { id: 'phonebook', icon: <BookUser className="w-4 h-4" />, label: isAr ? 'دليل الهاتف الذكي' : 'Smart Phonebook', count: phonebookContacts.length },
                  ],
                },
                {
                  title: isAr ? 'المالية والمشتريات' : 'Finance & Procurement',
                  items: [
                    { id: 'quotations', icon: <FileCheck2 className="w-4 h-4" />, label: isAr ? 'عروض الأسعار' : 'Quotations', count: quotations.length },
                    { id: 'purchaseOrders', icon: <ShoppingCart className="w-4 h-4" />, label: isAr ? 'أوامر الشراء' : 'Purchase Orders', count: purchaseOrders.length },
                    { id: 'invoices', icon: <Receipt className="w-4 h-4" />, label: isAr ? 'الفواتير والتحصيل' : 'Invoices', count: invoices.length },
                    { id: 'financeVault', icon: <Wallet className="w-4 h-4" />, label: isAr ? 'المصروفات والخزنة' : 'Expenses & Vault', count: expenses.length + companyVault.length },
                  ],
                },
                {
                  title: isAr ? 'الموقع والإعدادات' : 'Website & System',
                  items: [
                    { id: 'modules', icon: <Layers className="w-4 h-4" />, label: isAr ? 'تخصيص الصفحة الرئيسية' : 'Homepage Customizer', count: 12 },
                    { id: 'cms', icon: <FileEdit className="w-4 h-4" />, label: isAr ? 'محتوى الموقع والخدمات' : 'Website & Services CMS' },
                    { id: 'settings', icon: <SettingsIcon className="w-4 h-4" />, label: isAr ? 'الإعدادات وكلمة المرور' : 'Settings & Password' },
                  ],
                },
              ].map((group) => (
                <div key={group.title} className="space-y-1.5">
                  <div className="px-2 text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-slate-400">
                    {group.title}
                  </div>
                  <div className="space-y-1">
                    {group.items.map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setActiveTab(tab.id as any);
                          setMobileDrawerOpen(false);
                        }}
                        className={`w-full min-h-[42px] flex items-center justify-between gap-2 px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                          activeTab === tab.id
                            ? 'bg-[#1351B4] text-white font-bold'
                            : 'text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/10'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 truncate">
                          {tab.icon}
                          <span className="truncate">{tab.label}</span>
                        </span>
                        {typeof tab.count === 'number' && (
                          <span
                            className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-bold tabular-nums ${
                              (tab as any).highlightUnread && activeTab !== tab.id
                                ? 'bg-[#E52521] text-white'
                                : activeTab === tab.id
                                ? 'bg-white/20 text-white'
                                : 'bg-gray-100 dark:bg-[#101C2C] text-gray-600 dark:text-gray-300'
                            }`}
                          >
                            {tab.count}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </aside>
        </div>
      )}

      {/* Main Workspace */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 pb-20 md:pb-8 flex flex-col md:flex-row items-start gap-5">
        {/* Desktop Grouped Sidebar (hidden on mobile; mobile uses Slide-Over Drawer + Fixed Bottom Dock) */}
        <aside className="hidden md:block w-64 shrink-0 bg-white dark:bg-[#17283D] rounded-xl border border-[#E3E8ED] dark:border-[#243A56] p-3 shadow-xs sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto">
          <nav className="space-y-5 text-xs font-medium">
            {[
              {
                title: isAr ? 'العمليات اليومية' : 'Daily Operations',
                items: [
                  {
                    id: 'inbox',
                    icon: <Inbox className="w-4 h-4" />,
                    label: isAr ? 'صندوق الطلبات والوارد' : 'Requests Inbox',
                    count: unreadInboxCount > 0 ? unreadInboxCount : requests.length + suppliers.length + contactMessages.length,
                    highlightUnread: unreadInboxCount > 0,
                  },
                  { id: 'overview', icon: <LayoutDashboard className="w-4 h-4" />, label: isAr ? 'نظرة عامة ومؤشرات' : 'Overview' },
                  {
                    id: 'operations',
                    icon: <CheckSquare className="w-4 h-4" />,
                    label: isAr ? 'المهام والشحنات' : 'Tasks & Shipments',
                    count: officeTasks.filter((t) => !t.completed).length,
                  },
                ],
              },
              {
                title: isAr ? 'الشركاء والمستندات' : 'Partners & Outbox',
                items: [
                  { id: 'customers', icon: <Users className="w-4 h-4" />, label: isAr ? 'العملاء والجهات' : 'Customers & Orgs', count: customers.length },
                  { id: 'suppliers', icon: <Building2 className="w-4 h-4" />, label: isAr ? 'سجل الموردين' : 'Suppliers', count: suppliers.length },
                  { id: 'documents', icon: <ScrollText className="w-4 h-4" />, label: isAr ? 'المراسلات والخطابات' : 'Letters & Outbox', count: officialLetters.length },
                  { id: 'phonebook', icon: <BookUser className="w-4 h-4" />, label: isAr ? 'دليل الهاتف الذكي' : 'Smart Phonebook', count: phonebookContacts.length },
                ],
              },
              {
                title: isAr ? 'المالية والمشتريات' : 'Finance & Procurement',
                items: [
                  { id: 'quotations', icon: <FileCheck2 className="w-4 h-4" />, label: isAr ? 'عروض الأسعار' : 'Quotations', count: quotations.length },
                  { id: 'purchaseOrders', icon: <ShoppingCart className="w-4 h-4" />, label: isAr ? 'أوامر الشراء' : 'Purchase Orders', count: purchaseOrders.length },
                  { id: 'invoices', icon: <Receipt className="w-4 h-4" />, label: isAr ? 'الفواتير والتحصيل' : 'Invoices', count: invoices.length },
                  { id: 'financeVault', icon: <Wallet className="w-4 h-4" />, label: isAr ? 'المصروفات وخزنة الشركة' : 'Expenses & Vault', count: expenses.length + companyVault.length },
                ],
              },
              {
                title: isAr ? 'الموقع والإعدادات' : 'Website & Settings',
                items: [
                  { id: 'modules', icon: <Layers className="w-4 h-4" />, label: isAr ? 'تخصيص الصفحة الرئيسية' : 'Homepage Customizer', count: 12 },
                  { id: 'cms', icon: <FileEdit className="w-4 h-4" />, label: isAr ? 'محتوى الموقع والخدمات' : 'Website & Services CMS' },
                  { id: 'settings', icon: <SettingsIcon className="w-4 h-4" />, label: isAr ? 'الإعدادات وكلمة المرور' : 'Settings & Password' },
                ],
              },
            ].map((group) => (
              <div key={group.title} className="space-y-1">
                <div className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-slate-400">
                  {group.title}
                </div>
                {group.items.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg transition-colors cursor-pointer ${
                      activeTab === tab.id
                        ? tab.id === 'modules'
                          ? 'bg-[#149D96] text-white font-bold shadow-xs'
                          : 'bg-[#1351B4] text-white font-bold shadow-xs'
                        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      {tab.icon}
                      <span className="truncate">{tab.label}</span>
                    </span>
                    {typeof tab.count === 'number' && (
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-bold tabular-nums ${
                          (tab as any).highlightUnread && activeTab !== tab.id
                            ? 'bg-[#E52521] text-white'
                            : activeTab === tab.id
                            ? 'bg-white/20 text-white'
                            : 'bg-gray-100 dark:bg-[#101C2C] text-gray-700 dark:text-gray-300'
                        }`}
                      >
                        {tab.count}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            ))}
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 w-full min-w-0 space-y-5">
          {/* Proactive Alerts Strip */}
          {adminAlerts.length > 0 && (
            <div className="rounded-xl bg-amber-50/95 dark:bg-amber-950/25 border border-amber-300 dark:border-amber-700/50 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
              <div className="flex items-start sm:items-center gap-2 text-amber-900 dark:text-amber-200 font-bold">
                <BellRing className="w-4 h-4 text-[#F57C00] shrink-0 mt-0.5 sm:mt-0" />
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  {adminAlerts.map((alert) => (
                    <span key={alert.id}>
                      {isAr ? alert.titleAr : alert.titleEn}
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {adminAlerts.map((alert) => (
                  <button
                    key={`btn-${alert.id}`}
                    type="button"
                    onClick={() => setActiveTab(alert.targetTab)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#08183A] hover:bg-[#1351B4] text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                  >
                    {isAr ? 'مراجعة' : 'Review'}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Executive Quick-Actions Strip on Inbox & Overview */}
          {(activeTab === 'inbox' || activeTab === 'overview') && (
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => setShowCreateQuoteModal(true)}
                className="min-h-[40px] px-3 py-2 rounded-lg bg-[#1351B4] hover:bg-[#0E3F91] text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isAr ? 'عرض سعر' : 'New Quote'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowCreateInvoiceModal(true)}
                className="min-h-[40px] px-3 py-2 rounded-lg bg-white dark:bg-[#17283D] border border-[#E3E8ED] dark:border-[#243A56] hover:border-[#1351B4] text-[#101C2C] dark:text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Receipt className="w-3.5 h-3.5 text-[#1EB25A]" />
                <span>{isAr ? '+ فاتورة' : '+ Invoice'}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('purchaseOrders')}
                className="min-h-[40px] px-3 py-2 rounded-lg bg-white dark:bg-[#17283D] border border-[#E3E8ED] dark:border-[#243A56] hover:border-[#1351B4] text-[#101C2C] dark:text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <ShoppingCart className="w-3.5 h-3.5 text-[#F57C00]" />
                <span>{isAr ? 'أمر شراء' : 'Purchase Order'}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('documents')}
                className="min-h-[40px] px-3 py-2 rounded-lg bg-white dark:bg-[#17283D] border border-[#E3E8ED] dark:border-[#243A56] hover:border-[#1351B4] text-[#101C2C] dark:text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <ScrollText className="w-3.5 h-3.5 text-[#149D96]" />
                <span>{isAr ? 'إصدار خطاب' : 'Official Letter'}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('operations')}
                className="min-h-[40px] px-3 py-2 rounded-lg bg-white dark:bg-[#17283D] border border-[#E3E8ED] dark:border-[#243A56] hover:border-[#1351B4] text-[#101C2C] dark:text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <CheckSquare className="w-3.5 h-3.5 text-[#2877B8]" />
                <span>{isAr ? 'المهام والشحنات' : 'Tasks & Freight'}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('financeVault')}
                className="min-h-[40px] px-3 py-2 rounded-lg bg-white dark:bg-[#17283D] border border-[#E3E8ED] dark:border-[#243A56] hover:border-[#1351B4] text-[#101C2C] dark:text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Wallet className="w-3.5 h-3.5 text-[#D99A3B]" />
                <span>{isAr ? 'المصروفات والخزنة' : 'Vault & Expenses'}</span>
              </button>
            </div>
          )}

          {/* TAB 1 (DEFAULT): UNIFIED INTERNAL REQUESTS INBOX */}
          {activeTab === 'inbox' && (
            <InternalInbox
              adminLang={adminLang}
              requests={requests}
              suppliers={suppliers}
              contactMessages={contactMessages}
              services={services}
              quotations={quotations}
              loading={loading}
              getAuthHeaders={getAuthHeaders}
              onRefresh={fetchAllData}
              onDownloadAttachment={handleDownloadAttachment}
              onCreateQuotationFromRequest={handleOpenCreateQuoteFromRequest}
              onCreatePurchaseOrderFromRequest={(prefill) => {
                setPoPrefill(prefill);
                setActiveTab('purchaseOrders');
              }}
              onNotification={showNotification}
              initialSelectRequestId={inboxSelectRequestId}
              onClearInitialSelection={() => setInboxSelectRequestId(null)}
            />
          )}

          {/* TAB 2: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {((stats?.overdueCount || 0) > 0 || (stats?.dueFollowUpsCount || 0) > 0) && (
                <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700/50 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5 text-amber-900 dark:text-amber-200 font-bold">
                    <BellRing className="w-4 h-4 text-[#F57C00] shrink-0" />
                    <span>
                      {isAr
                        ? `تنبيهات التشغيل: ${stats?.overdueCount || 0} طلبات متأخرة (+24 ساعة) · ${stats?.dueFollowUpsCount || 0} متابعات مستحقة اليوم`
                        : `Attention Needed: ${stats?.overdueCount || 0} SLA overdue (+24h) · ${stats?.dueFollowUpsCount || 0} due follow-ups`}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('inbox')}
                    className="px-3 py-1.5 rounded-lg bg-[#101C2C] text-white font-semibold cursor-pointer"
                  >
                    {isAr ? 'مراجعة الصندوق الآن' : 'Review in Inbox'}
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-5 rounded-xl bg-white dark:bg-[#17283D] border border-[#E3E8ED] dark:border-[#243A56] shadow-xs">
                  <span className="text-xs text-gray-500 font-medium">
                    {isAr ? 'إجمالي طلبات التوريد' : 'Total Requisitions'}
                  </span>
                  <p className="font-mono text-2xl font-bold text-[#101C2C] dark:text-white mt-1">
                    {stats?.totalRequests ?? requests.length}
                  </p>
                  <span className="text-[11px] text-gray-400 mt-1 block">
                    {isAr ? `${unreadInboxCount} غير مقروء في الصندوق` : `${unreadInboxCount} unread in inbox`}
                  </span>
                </div>

                <div className="p-5 rounded-xl bg-white dark:bg-[#17283D] border border-[#E3E8ED] dark:border-[#243A56] shadow-xs">
                  <span className="text-xs text-amber-600 dark:text-amber-400 font-medium">
                    {isAr ? 'عروض الأسعار الصادرة' : 'Active Quotations'}
                  </span>
                  <p className="font-mono text-2xl font-bold text-[#D99A3B] mt-1">{quotations.length}</p>
                  <span className="text-[11px] text-gray-400 mt-1 block font-mono">
                    {isAr ? 'القيمة:' : 'Value:'} ${(stats?.totalQuotedValue || 0).toLocaleString()}
                  </span>
                </div>

                <div className="p-5 rounded-xl bg-white dark:bg-[#17283D] border border-[#E3E8ED] dark:border-[#243A56] shadow-xs">
                  <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                    {isAr ? 'المبالغ المحصلة من الفواتير' : 'Collected Invoice Revenue'}
                  </span>
                  <p className="font-mono text-2xl font-bold text-[#1EB25A] mt-1">
                    ${(stats?.totalCollected || 0).toLocaleString()}
                  </p>
                  <span className="text-[11px] text-gray-400 mt-1 block font-mono">
                    {isAr ? 'من إجمالي مفوتر:' : 'Of billed:'} ${(stats?.totalInvoicedValue || 0).toLocaleString()}
                  </span>
                </div>

                <div className="p-5 rounded-xl bg-white dark:bg-[#17283D] border border-[#E3E8ED] dark:border-[#243A56] shadow-xs">
                  <span className="text-xs text-teal-600 dark:text-teal-400 font-medium flex items-center gap-1">
                    <TrendingUp className="w-3.5 h-3.5" />
                    <span>{isAr ? 'صافي التدفق النقدي' : 'Net Office Cashflow'}</span>
                  </span>
                  <p className="font-mono text-2xl font-bold text-[#149D96] mt-1">
                    ${(stats?.netCashflow ?? stats?.netProfit ?? 0).toLocaleString()}
                  </p>
                  <span className="text-[11px] text-gray-400 mt-1 block font-mono">
                    {isAr
                      ? `مصاريف تشغيل: $${(stats?.totalOperatingExpenses || 0).toLocaleString()} · شحنات نشطة: ${stats?.activeShipmentsCount ?? shipments.filter((s) => s.stage !== 'Delivered').length}`
                      : `OpEx: $${(stats?.totalOperatingExpenses || 0).toLocaleString()} · Active Shipments: ${stats?.activeShipmentsCount ?? shipments.filter((s) => s.stage !== 'Delivered').length}`}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <button
                  type="button"
                  onClick={() => setActiveTab('operations')}
                  className="p-4 rounded-xl bg-white dark:bg-[#17283D] border border-[#E3E8ED] dark:border-[#243A56] hover:border-[#2877B8] text-start transition-colors cursor-pointer"
                >
                  <span className="text-gray-500 block">{isAr ? 'مهام المكتب المفتوحة' : 'Open Office Tasks'}</span>
                  <span className="font-mono text-lg font-bold text-[#101C2C] dark:text-white mt-0.5 block">
                    {stats?.openTasksCount ?? officeTasks.filter((t) => !t.completed).length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('operations')}
                  className="p-4 rounded-xl bg-white dark:bg-[#17283D] border border-[#E3E8ED] dark:border-[#243A56] hover:border-[#2877B8] text-start transition-colors cursor-pointer"
                >
                  <span className="text-gray-500 block">{isAr ? 'الشحنات قيد التتبع' : 'Live Shipments'}</span>
                  <span className="font-mono text-lg font-bold text-[#2877B8] dark:text-[#63B3ED] mt-0.5 block">
                    {stats?.activeShipmentsCount ?? shipments.filter((s) => s.stage !== 'Delivered').length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('documents')}
                  className="p-4 rounded-xl bg-white dark:bg-[#17283D] border border-[#E3E8ED] dark:border-[#243A56] hover:border-[#2877B8] text-start transition-colors cursor-pointer"
                >
                  <span className="text-gray-500 block">{isAr ? 'أرشيف الخطابات الرسمية' : 'Official Letters Archive'}</span>
                  <span className="font-mono text-lg font-bold text-[#149D96] mt-0.5 block">
                    {stats?.lettersCount ?? officialLetters.length}
                  </span>
                </button>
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

          {/* TAB 3: CUSTOMERS 360 DOSSIERS & STATEMENTS */}
          {activeTab === 'customers' && (
            <CustomersDirectoryPanel
              customers={customers}
              requests={requests}
              invoices={invoices}
              settings={settings}
              getAuthHeaders={getAuthHeaders}
              onRefresh={fetchAllData}
              notify={showNotification}
              lang={adminLang}
            />
          )}

          {/* TAB 4: SUPPLIERS SCORECARDS & DIRECTORY */}
          {activeTab === 'suppliers' && (
            <SupplierDirectoryPanel
              isAr={isAr}
              suppliers={suppliers}
              services={services}
              getAuthHeaders={getAuthHeaders}
              onDownloadAttachment={handleDownloadAttachment}
              onRefresh={fetchAllData}
              onNotification={showNotification}
            />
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

              {/* Mobile Card Stack for Quotations */}
              <div className="md:hidden space-y-3">
                {quotations.map((qt) => {
                  const partnerPhone = resolvePartnerPhone(qt.recipientEmail, qt.recipientName, qt.recipientCompany);
                  const waUrl = buildDocumentWhatsAppUrl({
                    phone: partnerPhone,
                    docNumber: qt.quoteNumber,
                    docKind: 'quotation',
                    recipientName: qt.recipientName,
                    amountFormatted: formatCurrency(qt.grandTotal, qt.currency),
                    verifyUrl: buildDocumentVerificationUrl(qt.quoteNumber, settings?.websiteUrl || 'https://flowlines.pro'),
                    isAr,
                  });
                  return (
                    <div
                      key={`mob-qt-${qt.id}`}
                      className="p-4 rounded-xl bg-white dark:bg-[#17283D] border border-[#E3E8ED] dark:border-[#243A56] shadow-xs space-y-3 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-mono font-bold text-sm text-[#1351B4] dark:text-[#63B3ED]">
                            {qt.quoteNumber}
                          </div>
                          <div className="font-semibold text-gray-900 dark:text-white mt-0.5">
                            {qt.recipientName}
                            {qt.recipientCompany ? ` · ${qt.recipientCompany}` : ''}
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-gray-100 dark:bg-[#101C2C] text-gray-800 dark:text-gray-200 border border-gray-300 dark:border-gray-700 shrink-0">
                          {qt.status}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-100 dark:border-white/10">
                        <div>
                          <span className="text-[10px] text-gray-400 block">{isAr ? 'الإجمالي' : 'Grand Total'}</span>
                          <span className="font-mono font-bold tabular-nums text-gray-900 dark:text-white">
                            {formatCurrency(qt.grandTotal, qt.currency)}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-gray-400 block">{isAr ? 'صالح حتى' : 'Valid Until'}</span>
                          <span className="font-mono text-gray-600 dark:text-gray-300 tabular-nums">{qt.validUntil}</span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-gray-100 dark:border-white/10">
                        {qt.status !== 'Sent' && (
                          <button
                            type="button"
                            onClick={() => handleMarkQuotationSent(qt)}
                            className="min-h-[36px] px-2.5 py-1.5 bg-[#2877B8] hover:bg-[#1F649E] text-white rounded font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                          >
                            <Send className="w-3 h-3" />
                            <span>{isAr ? 'اعتماد' : 'Send'}</span>
                          </button>
                        )}
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[36px] px-2.5 py-1.5 bg-[#1EB25A] hover:bg-[#17944a] text-white rounded font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>{isAr ? 'واتساب' : 'WhatsApp'}</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => handleCopyQuoteSummary(qt)}
                          className="min-h-[36px] px-2.5 py-1.5 bg-gray-100 dark:bg-[#101C2C] text-[#17212B] dark:text-white rounded border border-gray-300 dark:border-gray-700 font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          {copiedQuoteId === qt.id ? (
                            <Check className="w-3.5 h-3.5 text-[#1EB25A]" />
                          ) : (
                            <Copy className="w-3.5 h-3.5 text-[#149D96]" />
                          )}
                          <span>{isAr ? 'نسخ' : 'Copy'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleConvertQuoteToInvoice(qt)}
                          className="min-h-[36px] px-2.5 py-1.5 bg-[#149D96]/15 text-[#149D96] dark:text-[#5EEAD4] rounded border border-[#149D96]/30 font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          <ArrowRightLeft className="w-3.5 h-3.5" />
                          <span>{isAr ? 'لفاتورة' : 'Invoice'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPrintableQuote(qt)}
                          className="min-h-[36px] px-2.5 py-1.5 bg-gray-100 dark:bg-[#101C2C] text-[#17212B] dark:text-white rounded border border-gray-300 dark:border-gray-700 font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          <Printer className="w-3.5 h-3.5 text-[#2877B8]" />
                          <span>PDF</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table for Quotations */}
              <div className="hidden md:block bg-white dark:bg-[#17283D] rounded-xl border border-[#E3E8ED] dark:border-[#243A56] overflow-x-auto shadow-xs">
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
                    {quotations.map((qt) => {
                      const partnerPhone = resolvePartnerPhone(qt.recipientEmail, qt.recipientName, qt.recipientCompany);
                      const waUrl = buildDocumentWhatsAppUrl({
                        phone: partnerPhone,
                        docNumber: qt.quoteNumber,
                        docKind: 'quotation',
                        recipientName: qt.recipientName,
                        amountFormatted: formatCurrency(qt.grandTotal, qt.currency),
                        verifyUrl: buildDocumentVerificationUrl(qt.quoteNumber, settings?.websiteUrl || 'https://flowlines.pro'),
                        isAr,
                      });
                      return (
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
                          <td className="py-3 px-4 text-gray-600 dark:text-gray-400 font-mono tabular-nums">{qt.validUntil}</td>
                          <td className="py-3 px-4 text-end font-mono font-bold text-gray-900 dark:text-white tabular-nums">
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
                                  className="px-2.5 py-1 bg-[#2877B8] hover:bg-[#1F649E] text-white rounded font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                                >
                                  <Send className="w-3 h-3" />
                                  <span>{isAr ? 'اعتماد وإرسال' : 'Mark Sent'}</span>
                                </button>
                              )}
                              <a
                                href={waUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-2.5 py-1 bg-[#1EB25A] hover:bg-[#17944a] text-white rounded font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                <span>{isAr ? 'واتساب' : 'WhatsApp'}</span>
                              </a>
                              <button
                                type="button"
                                onClick={() => handleCopyQuoteSummary(qt)}
                                className="px-2.5 py-1 bg-gray-100 hover:bg-gray-200 dark:bg-[#101C2C] dark:hover:bg-gray-800 text-[#17212B] dark:text-white rounded border border-gray-300 dark:border-gray-700 font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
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
                                className="px-2.5 py-1 bg-[#149D96]/15 hover:bg-[#149D96]/25 text-[#149D96] dark:text-[#5EEAD4] rounded border border-[#149D96]/30 font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                              >
                                <ArrowRightLeft className="w-3.5 h-3.5" />
                                <span>{isAr ? 'تحويل لفاتورة' : 'Invoice'}</span>
                              </button>
                              <button
                                onClick={() => setPrintableQuote(qt)}
                                className="px-2.5 py-1 bg-gray-100 hover:bg-gray-200 dark:bg-[#101C2C] dark:hover:bg-gray-800 text-[#17212B] dark:text-white rounded border border-gray-300 dark:border-gray-700 font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                              >
                                <Printer className="w-3.5 h-3.5 text-[#2877B8]" />
                                <span>{isAr ? 'طباعة / PDF' : 'Print'}</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 5B: PURCHASE ORDERS (SUPPLIER POs) */}
          {activeTab === 'purchaseOrders' && (
            <PurchaseOrdersPanel
              isAr={isAr}
              purchaseOrders={purchaseOrders}
              suppliers={suppliers}
              settings={settings}
              prefill={poPrefill}
              onClearPrefill={() => setPoPrefill(null)}
              getAuthHeaders={getAuthHeaders}
              onRefresh={fetchAllData}
              onNotification={showNotification}
              onExportCsv={downloadCsvFile}
            />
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

              {/* Mobile Card Stack for Invoices */}
              <div className="md:hidden space-y-3">
                {invoices.map((inv) => {
                  const partnerPhone = resolvePartnerPhone(inv.recipientEmail, inv.recipientName, inv.recipientCompany);
                  const waUrl = buildDocumentWhatsAppUrl({
                    phone: partnerPhone,
                    docNumber: inv.invoiceNumber,
                    docKind: 'invoice',
                    recipientName: inv.recipientName,
                    amountFormatted: formatCurrency(inv.grandTotal, inv.currency),
                    verifyUrl: buildDocumentVerificationUrl(inv.invoiceNumber, settings?.websiteUrl || 'https://flowlines.pro'),
                    isAr,
                  });
                  return (
                    <div
                      key={`mob-inv-${inv.id}`}
                      className="p-4 rounded-xl bg-white dark:bg-[#17283D] border border-[#E3E8ED] dark:border-[#243A56] shadow-xs space-y-3 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-mono font-bold text-sm text-gray-900 dark:text-white">
                            {inv.invoiceNumber}
                          </div>
                          <div className="font-medium text-gray-700 dark:text-gray-200 mt-0.5">
                            {inv.recipientName}
                            {inv.recipientCompany ? ` · ${inv.recipientCompany}` : ''}
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-gray-100 dark:bg-[#101C2C] text-gray-800 dark:text-gray-200 border border-gray-300 dark:border-gray-700 shrink-0">
                          {tStatus(INVOICE_STATUS_LABELS, inv.status)}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-gray-100 dark:border-white/10">
                        <div>
                          <span className="text-[10px] text-gray-400 block">{isAr ? 'الإجمالي' : 'Amount'}</span>
                          <span className="font-mono font-bold tabular-nums text-[#2877B8] dark:text-[#63B3ED]">
                            {formatCurrency(inv.grandTotal, inv.currency)}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-gray-400 block">{isAr ? 'المدفوع' : 'Paid'}</span>
                          <span className="font-mono font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                            {formatCurrency(inv.amountPaid || 0, inv.currency)}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-gray-400 block">{isAr ? 'الاستحقاق' : 'Due'}</span>
                          <span className="font-mono text-gray-500 tabular-nums">{inv.dueDate}</span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-gray-100 dark:border-white/10">
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[36px] px-2.5 py-1.5 bg-[#1EB25A] hover:bg-[#17944a] text-white rounded font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>{isAr ? 'واتساب' : 'WhatsApp'}</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => setPrintableInvoice(inv)}
                          className="min-h-[36px] px-2.5 py-1.5 bg-gray-100 dark:bg-[#101C2C] text-[#17212B] dark:text-white rounded border border-gray-300 dark:border-gray-700 font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          <Printer className="w-3.5 h-3.5 text-[#2877B8]" />
                          <span>PDF</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setInvoiceLedgerTarget(inv)}
                          className="min-h-[36px] px-3 py-1.5 bg-[#2877B8] hover:bg-[#1F649E] text-white rounded font-semibold cursor-pointer whitespace-nowrap"
                        >
                          {isAr ? 'الدفعات وسندات القبض' : 'Payments & Receipts'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table for Invoices */}
              <div className="hidden md:block bg-white dark:bg-[#17283D] rounded-xl border border-[#E3E8ED] dark:border-[#243A56] overflow-x-auto shadow-xs">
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
                    {invoices.map((inv) => {
                      const partnerPhone = resolvePartnerPhone(inv.recipientEmail, inv.recipientName, inv.recipientCompany);
                      const waUrl = buildDocumentWhatsAppUrl({
                        phone: partnerPhone,
                        docNumber: inv.invoiceNumber,
                        docKind: 'invoice',
                        recipientName: inv.recipientName,
                        amountFormatted: formatCurrency(inv.grandTotal, inv.currency),
                        verifyUrl: buildDocumentVerificationUrl(inv.invoiceNumber, settings?.websiteUrl || 'https://flowlines.pro'),
                        isAr,
                      });
                      return (
                        <tr key={inv.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/40">
                          <td className="py-3 px-4 font-mono font-bold text-gray-900 dark:text-white">
                            {inv.invoiceNumber}
                          </td>
                          <td className="py-3 px-4 font-medium">
                            {inv.recipientName} {inv.recipientCompany && `• ${inv.recipientCompany}`}
                          </td>
                          <td className="py-3 px-4 text-gray-500 font-mono tabular-nums">{inv.dueDate}</td>
                          <td className="py-3 px-4 text-end font-mono font-bold text-[#2877B8] dark:text-[#63B3ED] tabular-nums">
                            {formatCurrency(inv.grandTotal, inv.currency)}
                          </td>
                          <td className="py-3 px-4 text-end font-mono text-emerald-600 dark:text-emerald-400 tabular-nums">
                            {formatCurrency(inv.amountPaid || 0, inv.currency)}
                          </td>
                          <td className="py-3 px-4">
                            <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-gray-100 dark:bg-[#101C2C] text-gray-800 dark:text-gray-200 border border-gray-300 dark:border-gray-700">
                              {tStatus(INVOICE_STATUS_LABELS, inv.status)}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-end">
                            <div className="flex items-center justify-end gap-1.5 flex-wrap">
                              <a
                                href={waUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-2.5 py-1 bg-[#1EB25A] hover:bg-[#17944a] text-white rounded font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                <span>{isAr ? 'واتساب' : 'WhatsApp'}</span>
                              </a>
                              <button
                                type="button"
                                onClick={() => setPrintableInvoice(inv)}
                                className="px-2.5 py-1 bg-gray-100 hover:bg-gray-200 dark:bg-[#101C2C] dark:hover:bg-gray-800 text-[#17212B] dark:text-white rounded border border-gray-300 dark:border-gray-700 font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                              >
                                <Printer className="w-3.5 h-3.5 text-[#2877B8]" />
                                <span>{isAr ? 'طباعة / PDF' : 'Print'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setInvoiceLedgerTarget(inv)}
                                className="px-2.5 py-1 bg-[#2877B8] hover:bg-[#1F649E] text-white rounded text-xs font-semibold cursor-pointer whitespace-nowrap"
                              >
                                {isAr ? 'الدفعات وسندات القبض' : 'Payments & Receipts'}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 6B: OFFICIAL LETTERS & UNIFIED OUTBOX REGISTRY */}
          {activeTab === 'documents' && (
            <DocumentsCenterPanel
              letters={officialLetters}
              quotations={quotations}
              purchaseOrders={purchaseOrders}
              invoices={invoices}
              settings={settings}
              getAuthHeaders={getAuthHeaders}
              onRefresh={fetchAllData}
              onPrintQuotation={setPrintableQuote}
              onPrintPurchaseOrder={setPrintablePo}
              onPrintInvoice={setPrintableInvoice}
              notify={showNotification}
              lang={adminLang}
            />
          )}

          {/* TAB 6C: DAILY OFFICE TASKS & LOGISTICS SHIPMENT TRACKER */}
          {activeTab === 'operations' && (
            <OperationsDeskPanel
              tasks={officeTasks}
              shipments={shipments}
              requests={requests}
              getAuthHeaders={getAuthHeaders}
              onRefresh={fetchAllData}
              notify={showNotification}
              lang={adminLang}
            />
          )}

          {/* TAB 6D: UNIFIED SMART OFFICE PHONEBOOK */}
          {activeTab === 'phonebook' && (
            <PhonebookPanel
              contacts={phonebookContacts}
              customers={customers}
              suppliers={suppliers}
              getAuthHeaders={getAuthHeaders}
              onRefresh={fetchAllData}
              notify={showNotification}
              lang={adminLang}
            />
          )}

          {/* TAB 6E: OPERATING EXPENSES CASHBOOK & COMPANY LEGAL VAULT */}
          {activeTab === 'financeVault' && (
            <FinanceVaultPanel
              expenses={expenses}
              companyVault={companyVault}
              totalCollected={stats?.totalCollected ?? 0}
              totalDealCosts={stats?.totalDealCosts ?? 0}
              settings={settings}
              getAuthHeaders={getAuthHeaders}
              onRefresh={fetchAllData}
              notify={showNotification}
              lang={adminLang}
            />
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

              {/* 12 Services Landing Pages Content Editor */}
              {serviceDraft && (
                <div className="pt-6 border-t border-[#E3E8ED] dark:border-[#243A56] space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h4 className="text-sm font-bold text-[#101C2C] dark:text-white flex items-center gap-2">
                        <Edit3 className="w-4 h-4 text-[#149D96]" />
                        <span>{isAr ? 'الخدمات الـ 12 ومحتوى صفحات الهبوط التسويقية' : '12 Services Marketing & Landing Copy Editor'}</span>
                      </h4>
                      <p className="text-gray-500 mt-0.5">
                        {isAr
                          ? 'اختر أي خدمة لتعديل عنوانها ووصفها التسويقي ونطاق عملها الظاهر في صفحة الهبوط الخاصة بها.'
                          : 'Pick any division to update its headline, marketing overview, and operational scope on its landing page.'}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={`/?page=service&service=${encodeURIComponent(selectedServiceId)}`}
                        className="px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C] text-[#1351B4] dark:text-[#63B3ED] font-semibold inline-flex items-center gap-1.5 hover:border-[#1351B4] whitespace-nowrap"
                      >
                        <ArrowUpRight className="w-3.5 h-3.5" />
                        <span>{isAr ? 'معاينة صفحة الهبوط' : 'Open Landing Page'}</span>
                      </a>
                      <button
                        type="button"
                        disabled={savingService}
                        onClick={handleSaveServiceEditor}
                        className="px-4 py-2 bg-[#149D96] hover:bg-[#0F7F7A] text-white rounded font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>{savingService ? '...' : isAr ? 'حفظ بيانات الخدمة' : 'Save Service Copy'}</span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                      {isAr ? 'اختر الخدمة المراد تحريرها:' : 'Select Service Division:'}
                    </label>
                    <select
                      value={selectedServiceId}
                      onChange={(e) => setSelectedServiceId(e.target.value)}
                      className="w-full sm:w-96 px-3 py-2 rounded-lg border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C] font-semibold"
                    >
                      {services.map((srv) => (
                        <option key={srv.id} value={srv.id}>
                          {String(srv.displayOrder).padStart(2, '0')} ·{' '}
                          {getServiceTitle(srv.id, isAr ? 'ar' : 'en', srv.titleEn, srv.titleAr)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-medium text-gray-700 dark:text-gray-300 mb-1">
                        {isAr ? 'عنوان الخدمة (عربي)' : 'Service Title (Arabic)'}
                      </label>
                      <input
                        type="text"
                        dir="rtl"
                        value={serviceDraft.titleAr}
                        onChange={(e) => setServiceDraft({ ...serviceDraft, titleAr: e.target.value })}
                        className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C]"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-gray-700 dark:text-gray-300 mb-1">
                        {isAr ? 'عنوان الخدمة (إنجليزي)' : 'Service Title (English)'}
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={serviceDraft.titleEn}
                        onChange={(e) => setServiceDraft({ ...serviceDraft, titleEn: e.target.value })}
                        className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C]"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-gray-700 dark:text-gray-300 mb-1">
                        {isAr ? 'الوصف التسويقي العام (عربي)' : 'Marketing Overview (Arabic)'}
                      </label>
                      <textarea
                        rows={3}
                        dir="rtl"
                        value={serviceDraft.overviewAr}
                        onChange={(e) => setServiceDraft({ ...serviceDraft, overviewAr: e.target.value })}
                        className="w-full p-2.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C]"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-gray-700 dark:text-gray-300 mb-1">
                        {isAr ? 'الوصف التسويقي العام (إنجليزي)' : 'Marketing Overview (English)'}
                      </label>
                      <textarea
                        rows={3}
                        dir="ltr"
                        value={serviceDraft.overviewEn}
                        onChange={(e) => setServiceDraft({ ...serviceDraft, overviewEn: e.target.value })}
                        className="w-full p-2.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C]"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-gray-700 dark:text-gray-300 mb-1">
                        {isAr ? 'نطاق التنفيذ والتوريد (عربي)' : 'Operational Scope (Arabic)'}
                      </label>
                      <textarea
                        rows={2}
                        dir="rtl"
                        value={serviceDraft.scopeAr}
                        onChange={(e) => setServiceDraft({ ...serviceDraft, scopeAr: e.target.value })}
                        className="w-full p-2.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C]"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-gray-700 dark:text-gray-300 mb-1">
                        {isAr ? 'نطاق التنفيذ والتوريد (إنجليزي)' : 'Operational Scope (English)'}
                      </label>
                      <textarea
                        rows={2}
                        dir="ltr"
                        value={serviceDraft.scopeEn}
                        onChange={(e) => setServiceDraft({ ...serviceDraft, scopeEn: e.target.value })}
                        className="w-full p-2.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C]"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 9: SETTINGS, CHANGE PASSWORD & SUPABASE PERSISTENCE */}
          {activeTab === 'settings' && (
            <div className="space-y-6 text-xs">
              {/* 0. Install App on Mobile / Desktop (PWA) */}
              <div className="p-5 rounded-2xl bg-white dark:bg-[#17283D] border border-[#E3E8ED] dark:border-[#243A56] flex flex-wrap items-center justify-between gap-4 shadow-xs">
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-[#101C2C] dark:text-white flex items-center gap-2">
                    <Smartphone className="w-4 h-4 text-[#149D96]" />
                    <span>{isAr ? 'تثبيت منظومة فلو لاينز كتطبيق (PWA)' : 'Install FLOW LINES App (Mobile & Desktop PWA)'}</span>
                  </h3>
                  <p className="text-gray-500">
                    {isAr
                      ? 'ثبّت المنصة على الشاشة الرئيسية لجوالك أو جهاز المكتب للفتح الفوري بملء الشاشة دون أي اشتراكات.'
                      : 'Install the operations workspace onto your home screen or desktop for native-style full-screen launch.'}
                  </p>
                </div>
                <PWAInstallButton isAr={isAr} />
              </div>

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
                    <div>
                      <label className="block font-medium text-gray-700 dark:text-gray-300 mb-1">
                        {isAr ? 'نص الختم الرسمي للمستندات' : 'Official Seal Text (PDFs)'}
                      </label>
                      <input
                        type="text"
                        value={settings.officialSealText || ''}
                        onChange={(e) => setSettings({ ...settings, officialSealText: e.target.value })}
                        placeholder="FLOW LINES — ADEN HQ OFFICIAL SEAL"
                        className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C]"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-gray-700 dark:text-gray-300 mb-1">
                        {isAr ? 'بيانات الحساب البنكي للتحويل (تظهر في الفواتير)' : 'Bank Settlement Details (Printed on Invoices)'}
                      </label>
                      <textarea
                        rows={2}
                        value={settings.bankDetails || ''}
                        onChange={(e) => setSettings({ ...settings, bankDetails: e.target.value })}
                        placeholder={isAr ? 'اسم البنك، رقم الحساب / IBAN، اسم المستفيد...' : 'Bank Name, IBAN / Account Number...'}
                        className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C]"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-gray-700 dark:text-gray-300 mb-1">
                        {isAr ? 'رقم السجل التجاري' : 'Commercial Registration (CR)'}
                      </label>
                      <input
                        type="text"
                        value={settings.commercialRegistration || ''}
                        onChange={(e) => setSettings({ ...settings, commercialRegistration: e.target.value })}
                        placeholder="CR-ADEN-2026-..."
                        className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C] font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-gray-700 dark:text-gray-300 mb-1">
                        {isAr ? 'الرقم الضريبي' : 'Tax Registration ID'}
                      </label>
                      <input
                        type="text"
                        value={settings.taxId || ''}
                        onChange={(e) => setSettings({ ...settings, taxId: e.target.value })}
                        placeholder="TAX-YE-..."
                        className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C] font-mono"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-medium text-gray-700 dark:text-gray-300 mb-1">
                        {isAr ? 'الموقع الإلكتروني الرسمي (تظهر روابط QR عليه)' : 'Official Website URL (Used for Document QR Codes)'}
                      </label>
                      <input
                        type="url"
                        dir="ltr"
                        value={settings.websiteUrl || ''}
                        onChange={(e) => setSettings({ ...settings, websiteUrl: e.target.value })}
                        placeholder="https://flowlines.pro"
                        className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C] font-mono"
                      />
                    </div>
                  </div>

                  {/* Telegram Instant Notifications Card */}
                  <div className="p-4 rounded-xl bg-[#F6F8FA] dark:bg-[#101C2C] border border-[#E3E8ED] dark:border-[#243A56] space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="font-bold text-[#101C2C] dark:text-white flex items-center gap-2">
                          <BellRing className="w-4 h-4 text-[#2877B8]" />
                          <span>{isAr ? 'إشعارات تيليجرام الفورية (Telegram Alerts)' : 'Instant Telegram Bot Alerts'}</span>
                        </h4>
                        <p className="text-[11px] text-gray-500 mt-0.5">
                          {isAr
                            ? 'استلم إشعاراً فورياً على جوالك فور وصول أي طلب توريد جديد أو تعميد عميل أو مرفق عبر الموقع.'
                            : 'Receive instant mobile alerts whenever a new requisition, client approval, or upload arrives.'}
                        </p>
                      </div>
                      <label className="inline-flex items-center gap-2 font-bold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(settings.telegramEnabled)}
                          onChange={(e) => setSettings({ ...settings, telegramEnabled: e.target.checked })}
                        />
                        <span>{isAr ? 'تفعيل الإشعارات' : 'Enable Alerts'}</span>
                      </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block mb-1 font-medium text-gray-700 dark:text-gray-300">
                          {isAr ? 'معرّف المحادثة / القناة (Chat ID)' : 'Telegram Chat ID'}
                        </label>
                        <input
                          type="text"
                          value={settings.telegramChatId || ''}
                          onChange={(e) => setSettings({ ...settings, telegramChatId: e.target.value })}
                          placeholder="e.g. 123456789"
                          className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D] font-mono"
                        />
                      </div>
                      <div>
                        <label className="block mb-1 font-medium text-gray-700 dark:text-gray-300">
                          {isAr ? 'رمز البوت (Bot Token من @BotFather)' : 'Telegram Bot Token'}
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="password"
                            value={telegramNewToken}
                            onChange={(e) => {
                              setTelegramNewToken(e.target.value);
                              setClearTelegramToken(false);
                            }}
                            placeholder={
                              settings.telegramBotTokenConfigured && !clearTelegramToken
                                ? isAr
                                  ? 'محفوظ حالياً — اكتب رمزاً جديداً للتغيير'
                                  : 'Configured — enter new token to replace'
                                : '123456:ABC-DEF...'
                            }
                            className="flex-1 px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D] font-mono"
                          />
                          {settings.telegramBotTokenConfigured && (
                            <button
                              type="button"
                              onClick={() => {
                                setClearTelegramToken((p) => !p);
                                setTelegramNewToken('');
                              }}
                              className="px-2.5 py-1.5 rounded border border-red-300 text-red-600 font-semibold cursor-pointer"
                            >
                              {clearTelegramToken ? (isAr ? 'تراجع' : 'Undo') : isAr ? 'مسح الرمز' : 'Clear'}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <span className="text-[11px] text-gray-500">
                        {isAr
                          ? 'ملاحظة: اضغط "حفظ الإعدادات" أعلاه أولاً قبل الضغط على اختبار الإشعار.'
                          : 'Note: Click Save Settings above before sending a test alert.'}
                      </span>
                      <button
                        type="button"
                        disabled={testingTelegram}
                        onClick={handleTestTelegram}
                        className="px-3.5 py-1.5 rounded bg-[#149D96] hover:bg-[#0F7F7A] text-white font-semibold cursor-pointer disabled:opacity-50"
                      >
                        {testingTelegram ? '...' : isAr ? 'اختبار إرسال إشعار تيليجرام' : 'Send Test Telegram Alert'}
                      </button>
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

              {/* Catalog Presets Quick Insert Bar */}
              <div className="p-3 rounded-lg bg-[#F6F8FA] dark:bg-[#101C2C] border border-[#E3E8ED] dark:border-[#243A56] space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-[11px] text-gray-700 dark:text-gray-200 flex items-center gap-1.5">
                    <BookmarkPlus className="w-3.5 h-3.5 text-[#149D96]" />
                    <span>{isAr ? 'مكتبة البنود والأسعار الجاهزة:' : 'Saved Catalog Item Presets:'}</span>
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <select
                      value={selectedCatalogId}
                      onChange={(e) => setSelectedCatalogId(e.target.value)}
                      className="px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D] max-w-[260px]"
                    >
                      <option value="">{isAr ? 'اختر بنداً جاهزاً للإدراج...' : 'Pick saved catalog item...'}</option>
                      {catalogItems.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.title} ({cat.defaultUnitPrice} {cat.currency}/{cat.unit})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={!selectedCatalogId}
                      onClick={() => {
                        const match = catalogItems.find((c) => c.id === selectedCatalogId);
                        if (!match) return;
                        const entry = {
                          description: match.title,
                          quantity: 1,
                          unit: match.unit || 'Units',
                          unitPrice: match.defaultUnitPrice || 0,
                          discountPercent: 0,
                        };
                        if (newQuoteItems.length === 1 && !newQuoteItems[0].description.trim()) {
                          setNewQuoteItems([entry]);
                        } else {
                          setNewQuoteItems([...newQuoteItems, entry]);
                        }
                        setSelectedCatalogId('');
                      }}
                      className="px-3 py-1.5 rounded bg-[#149D96] hover:bg-[#0F7F7A] text-white font-semibold cursor-pointer disabled:opacity-40"
                    >
                      {isAr ? '+ إدراج البند' : '+ Insert'}
                    </button>
                    {selectedCatalogId && (
                      <button
                        type="button"
                        onClick={() => {
                          handleDeleteCatalogItem(selectedCatalogId);
                          setSelectedCatalogId('');
                        }}
                        className="p-1.5 text-red-500 hover:text-red-700 cursor-pointer"
                        title={isAr ? 'حذف من المكتبة' : 'Remove preset'}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-2 pt-1">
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
                    <div className="col-span-1">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        placeholder="%"
                        value={item.discountPercent}
                        onChange={(e) => {
                          const updated = [...newQuoteItems];
                          updated[idx].discountPercent = Number(e.target.value);
                          setNewQuoteItems(updated);
                        }}
                        className="w-full px-1.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                      />
                    </div>
                    <div className="col-span-2 flex items-center justify-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleSaveLineItemToCatalog(item)}
                        title={isAr ? 'حفظ البند في المكتبة' : 'Save to Catalog'}
                        className="p-1 text-[#149D96] hover:text-[#0F7F7A] cursor-pointer"
                      >
                        <BookmarkPlus className="w-4 h-4" />
                      </button>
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

      {/* INVOICE INSTALLMENTS, RECEIPTS & DELIVERY NOTE MODAL */}
      {invoiceLedgerTarget && (
        <InvoicePaymentsModal
          invoice={invoiceLedgerTarget}
          settings={settings}
          isAr={isAr}
          getAuthHeaders={getAuthHeaders}
          onClose={() => setInvoiceLedgerTarget(null)}
          onUpdated={fetchAllData}
          onNotification={showNotification}
        />
      )}

      {/* GLOBAL EXECUTIVE SEARCH MODAL */}
      {showSearchModal && (
        <div className="no-print fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-start justify-center p-4 pt-16 sm:pt-24">
          <div className="w-full max-w-2xl bg-white dark:bg-[#17283D] rounded-2xl border border-[#E3E8ED] dark:border-[#243A56] shadow-2xl overflow-hidden text-xs">
            <div className="p-3.5 border-b border-[#E3E8ED] dark:border-[#243A56] flex items-center gap-2.5 bg-[#F6F8FA] dark:bg-[#101C2C]">
              <Search className="w-4 h-4 text-[#1351B4] dark:text-[#00A4E4] shrink-0" />
              <input
                type="text"
                autoFocus
                value={globalSearchQuery}
                onChange={(e) => setGlobalSearchQuery(e.target.value)}
                placeholder={
                  isAr
                    ? 'ابحث في الطلبات، العملاء، الموردين، عروض الأسعار، أوامر الشراء، الفواتير، الخطابات...'
                    : 'Search requests, clients, suppliers, quotations, POs, invoices, letters...'
                }
                className="flex-1 bg-transparent text-sm text-[#101C2C] dark:text-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  setShowSearchModal(false);
                  setGlobalSearchQuery('');
                }}
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg hover:bg-gray-200 dark:hover:bg-white/10 text-gray-500 dark:text-gray-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto divide-y divide-gray-100 dark:divide-white/10">
              {globalSearchQuery.trim().length < 2 ? (
                <div className="p-8 text-center text-gray-500 dark:text-slate-400 space-y-1.5">
                  <Sparkles className="w-6 h-6 text-[#149D96] mx-auto" />
                  <p className="font-semibold text-gray-700 dark:text-gray-200">
                    {isAr ? 'اكتب حرفين على الأقل للبحث الفوري عبر 7 سجلات' : 'Type at least 2 characters to search across 7 modules'}
                  </p>
                </div>
              ) : globalSearchHits.length === 0 ? (
                <div className="p-8 text-center text-gray-500 dark:text-slate-400">
                  {isAr ? 'لا توجد نتائج مطابقة لبحثك.' : 'No matching records found.'}
                </div>
              ) : (
                globalSearchHits.map((hit) => (
                  <button
                    key={hit.id}
                    type="button"
                    onClick={() => handleSelectSearchHit(hit)}
                    className="w-full p-3.5 flex items-center justify-between gap-3 text-start hover:bg-gray-50 dark:hover:bg-white/5 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-[#1351B4]/10 dark:bg-[#00A4E4]/15 text-[#1351B4] dark:text-[#63B3ED] text-[10px] font-bold">
                          {isAr ? hit.kindLabelAr : hit.kindLabelEn}
                        </span>
                        <span className="font-mono font-bold text-gray-900 dark:text-white">{hit.code}</span>
                      </div>
                      <div className="font-semibold text-gray-800 dark:text-gray-100 truncate">{hit.title}</div>
                      {hit.subtitle && <div className="text-[11px] text-gray-500 truncate">{hit.subtitle}</div>}
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-gray-400 shrink-0" />
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* MOBILE BOTTOM NAVIGATION DOCK */}
      <AdminMobileDock
        activeTab={activeTab}
        unreadInboxCount={unreadInboxCount}
        isAr={isAr}
        onSelectTab={(tab) => setActiveTab(tab)}
        onOpenDrawer={() => setMobileDrawerOpen(true)}
      />
    </div>
  );
};
