import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  ProcurementRequest,
  SupplierRecord,
  ContactMessageRecord,
  RequestActivity,
  ServiceItem,
  QuotationRecord,
} from '../../types';
import { copyTextWithFallback, buildShareUrl } from '../../utils/shareUtils';
import {
  isSlaOverdue,
  isFollowUpDue,
  buildClientWhatsAppUrl,
} from '../../utils/operationsLogic';
import { InboxDealWorkspace } from './InboxDealWorkspace';
import { ManualRequestModal } from './ManualRequestModal';
import {
  Inbox,
  Search,
  Star,
  Archive,
  ArchiveRestore,
  Mail,
  MailOpen,
  Trash2,
  Download,
  Phone,
  MapPin,
  Building2,
  FileCheck2,
  MessageSquare,
  Package,
  Calendar,
  DollarSign,
  Copy,
  Check,
  RefreshCw,
  ArrowRight,
  ArrowLeft,
  Clock,
  Globe,
  CheckCircle2,
  Paperclip,
  Send,
  Layers,
  Plus,
  MessageCircle,
  BellRing,
  Eye,
  X,
  AlertTriangle,
} from 'lucide-react';

export type InboxItemKind = 'request' | 'supplier' | 'message';

export interface UnifiedInboxItem {
  uid: string;
  id: string;
  kind: InboxItemKind;
  referenceNumber: string;
  senderName: string;
  organization: string;
  email: string;
  phone: string;
  location: string;
  subject: string;
  categoryLabel: string;
  preview: string;
  body: string;
  extraNotes?: string;
  status: string;
  isRead: boolean;
  starred: boolean;
  archived: boolean;
  slaOverdue: boolean;
  followUpDue: boolean;
  followUpAt?: string | null;
  attachmentsCount: number;
  createdAt: string;
  rawRequest?: ProcurementRequest;
  rawSupplier?: SupplierRecord;
  rawMessage?: ContactMessageRecord;
}

interface InternalInboxProps {
  adminLang: 'ar' | 'en';
  requests: ProcurementRequest[];
  suppliers: SupplierRecord[];
  contactMessages: ContactMessageRecord[];
  services: ServiceItem[];
  quotations: QuotationRecord[];
  loading: boolean;
  getAuthHeaders: () => Record<string, string>;
  onRefresh: () => Promise<void> | void;
  onDownloadAttachment: (attachmentId: string, fileName: string, downloadUrl?: string) => void;
  onCreateQuotationFromRequest: (req: ProcurementRequest) => void;
  onCreatePurchaseOrderFromRequest: (prefill: {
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
  onNotification: (msg: string) => void;
  initialSelectRequestId?: string | null;
  onClearInitialSelection?: () => void;
}

const REQUEST_STATUS_LABELS: Record<string, { ar: string; en: string }> = {
  New: { ar: 'جديد', en: 'New' },
  'Under Review': { ar: 'قيد المراجعة', en: 'Under Review' },
  'Awaiting Information': { ar: 'بانتظار استكمال البيانات', en: 'Awaiting Info' },
  'Quotation Preparation': { ar: 'إعداد عرض السعر', en: 'Quotation Prep' },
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

const MESSAGE_STATUS_LABELS: Record<string, { ar: string; en: string }> = {
  new: { ar: 'جديدة', en: 'New' },
  in_progress: { ar: 'قيد المتابعة', en: 'In Progress' },
  resolved: { ar: 'تمت المعالجة', en: 'Resolved' },
};

const SERVICE_TITLES_AR: Record<string, string> = {
  solar_energy: 'أنظمة الطاقة الشمسية',
  alternative_energy: 'حلول الطاقة البديلة',
  air_conditioning_refrigeration: 'التكييف والتبريد وسلاسل التبريد',
  electrical_supplies: 'التجهيزات الكهربائية',
  mechanical_supplies: 'التجهيزات الميكانيكية',
  agricultural_equipment: 'المعدات الزراعية',
  institutional_office_supplies: 'المستلزمات المؤسسية والمكتبية',
  sea_freight: 'الشحن البحري',
  air_freight: 'الشحن الجوي',
  land_freight: 'النقل البري',
  land_transportation: 'النقل البري',
  customs_clearance: 'التخليص الجمركي',
  emergency_relief_logistics: 'إمداد الطوارئ والإغاثة',
  custom_sourcing: 'التوريد المخصص وجداول الكميات',
};

function formatShortDate(iso: string, isAr: boolean): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  if (sameDay) {
    return date.toLocaleTimeString(isAr ? 'ar-EG' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  return date.toLocaleDateString(isAr ? 'ar-EG' : 'en-US', {
    month: 'short',
    day: 'numeric',
  });
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'FL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export const InternalInbox: React.FC<InternalInboxProps> = ({
  adminLang,
  requests,
  suppliers,
  contactMessages,
  services,
  quotations,
  loading,
  getAuthHeaders,
  onRefresh,
  onDownloadAttachment,
  onCreateQuotationFromRequest,
  onCreatePurchaseOrderFromRequest,
  onNotification,
  initialSelectRequestId,
  onClearInitialSelection,
}) => {
  const isAr = adminLang === 'ar';
  const BackArrow = isAr ? ArrowRight : ArrowLeft;

  const [folder, setFolder] = useState<'all' | 'requests' | 'suppliers' | 'messages' | 'attention' | 'starred' | 'archived'>('all');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [confirmDeleteUid, setConfirmDeleteUid] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showManualModal, setShowManualModal] = useState(false);

  // Attachment inline preview state
  const [previewAttachment, setPreviewAttachment] = useState<{
    fileName: string;
    fileType: string;
    blobUrl: string;
  } | null>(null);
  const [loadingPreviewId, setLoadingPreviewId] = useState<string | null>(null);

  // Reading pane workflow controls
  const [activityLog, setActivityLog] = useState<RequestActivity[]>([]);
  const [loadingActivity, setLoadingActivity] = useState(false);
  const [editStatus, setEditStatus] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editFollowUpAt, setEditFollowUpAt] = useState('');
  const [editFollowUpNote, setEditFollowUpNote] = useState('');
  const [savingUpdate, setSavingUpdate] = useState(false);

  const items = useMemo<UnifiedInboxItem[]>(() => {
    const reqItems: UnifiedInboxItem[] = requests.map((r) => {
      const catLabel = isAr
        ? SERVICE_TITLES_AR[r.serviceId] || r.serviceId.replace(/_/g, ' ')
        : r.serviceId.replace(/_/g, ' ');
      return {
        uid: `request:${r.id}`,
        id: r.id,
        kind: 'request',
        referenceNumber: r.referenceNumber,
        senderName: r.fullName,
        organization: r.organization || '',
        email: r.email,
        phone: r.phone || '',
        location: [r.city, r.country].filter(Boolean).join(', '),
        subject: r.organization
          ? `${catLabel} — ${r.organization}`
          : `${isAr ? 'طلب توريد:' : 'Requisition:'} ${catLabel}`,
        categoryLabel: catLabel,
        preview: r.requirements,
        body: r.requirements,
        extraNotes: r.additionalInstructions || '',
        status: r.status,
        isRead: typeof r.isRead === 'boolean' ? r.isRead : r.status !== 'New',
        starred: Boolean(r.starred),
        archived: Boolean(r.archived),
        slaOverdue: isSlaOverdue(r),
        followUpDue: isFollowUpDue(r.followUpAt),
        followUpAt: r.followUpAt || null,
        attachmentsCount: Array.isArray(r.attachments) ? r.attachments.length : 0,
        createdAt: r.createdAt,
        rawRequest: r,
      };
    });

    const supItems: UnifiedInboxItem[] = suppliers.map((s) => ({
      uid: `supplier:${s.id}`,
      id: s.id,
      kind: 'supplier',
      referenceNumber: s.referenceNumber,
      senderName: s.contactName,
      organization: s.companyName,
      email: s.email,
      phone: s.phone || '',
      location: [s.city, s.country].filter((v) => v && v !== 'Not specified').join(', '),
      subject: `${isAr ? 'طلب تسجيل واعتماد مورد:' : 'Supplier Registration:'} ${s.companyName}`,
      categoryLabel: s.businessCategories.map((c) => (isAr ? SERVICE_TITLES_AR[c] || c : c)).join(' · '),
      preview: s.capabilitiesSummary,
      body: s.capabilitiesSummary,
      extraNotes: s.reviewNotes || '',
      status: s.status,
      isRead: typeof s.isRead === 'boolean' ? s.isRead : s.status !== 'Pending Review',
      starred: Boolean(s.starred),
      archived: Boolean(s.archived),
      slaOverdue: false,
      followUpDue: false,
      followUpAt: null,
      attachmentsCount: Array.isArray(s.documents) ? s.documents.length : 0,
      createdAt: s.createdAt,
      rawSupplier: s,
    }));

    const msgItems: UnifiedInboxItem[] = contactMessages.map((m) => ({
      uid: `message:${m.id}`,
      id: m.id,
      kind: 'message',
      referenceNumber: m.id.toUpperCase(),
      senderName: m.fullName,
      organization: m.serviceInterest && m.serviceInterest !== 'General' ? m.serviceInterest : '',
      email: m.email,
      phone: m.phone || '',
      location: '',
      subject: m.subject || (isAr ? 'رسالة تواصل مباشر' : 'Direct Inquiry'),
      categoryLabel: m.routedTo || (isAr ? 'رسالة تواصل' : 'Contact Inquiry'),
      preview: m.message,
      body: m.message,
      extraNotes: m.internalNotes || '',
      status: m.status || 'new',
      isRead: typeof m.isRead === 'boolean' ? m.isRead : m.status !== 'new',
      starred: Boolean(m.starred),
      archived: Boolean(m.archived),
      slaOverdue: false,
      followUpDue: false,
      followUpAt: null,
      attachmentsCount: 0,
      createdAt: m.createdAt,
      rawMessage: m,
    }));

    return [...reqItems, ...supItems, ...msgItems].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [requests, suppliers, contactMessages, isAr]);

  const counts = useMemo(() => {
    const active = items.filter((i) => !i.archived);
    return {
      all: active.length,
      unreadAll: active.filter((i) => !i.isRead).length,
      requests: active.filter((i) => i.kind === 'request').length,
      unreadRequests: active.filter((i) => i.kind === 'request' && !i.isRead).length,
      suppliers: active.filter((i) => i.kind === 'supplier').length,
      unreadSuppliers: active.filter((i) => i.kind === 'supplier' && !i.isRead).length,
      messages: active.filter((i) => i.kind === 'message').length,
      unreadMessages: active.filter((i) => i.kind === 'message' && !i.isRead).length,
      attention: active.filter((i) => i.slaOverdue || i.followUpDue).length,
      starred: active.filter((i) => i.starred).length,
      archived: items.filter((i) => i.archived).length,
    };
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (folder === 'archived') {
        if (!item.archived) return false;
      } else {
        if (item.archived) return false;
        if (folder === 'requests' && item.kind !== 'request') return false;
        if (folder === 'suppliers' && item.kind !== 'supplier') return false;
        if (folder === 'messages' && item.kind !== 'message') return false;
        if (folder === 'attention' && !item.slaOverdue && !item.followUpDue) return false;
        if (folder === 'starred' && !item.starred) return false;
      }

      if (unreadOnly && item.isRead) return false;

      if (!q) return true;
      return (
        item.referenceNumber.toLowerCase().includes(q) ||
        item.senderName.toLowerCase().includes(q) ||
        item.organization.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.phone.toLowerCase().includes(q) ||
        item.subject.toLowerCase().includes(q) ||
        item.body.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q)
      );
    });
  }, [items, folder, unreadOnly, searchQuery]);

  const selectedItem = useMemo(
    () => items.find((i) => i.uid === selectedUid) || null,
    [items, selectedUid]
  );

  const endpointFor = (kind: InboxItemKind, id: string) => {
    if (kind === 'request') return `/api/requests/${id}`;
    if (kind === 'supplier') return `/api/suppliers/${id}`;
    return `/api/contact-messages/${id}`;
  };

  const patchInboxFlags = useCallback(
    async (
      item: UnifiedInboxItem,
      patch: Record<string, unknown>,
      silent = false
    ) => {
      try {
        const res = await fetch(endpointFor(item.kind, item.id), {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders(),
          },
          body: JSON.stringify(patch),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || 'Update failed');
        }
        await onRefresh();
        return true;
      } catch (err: any) {
        if (!silent) {
          onNotification(`${isAr ? 'خطأ:' : 'Error:'} ${err?.message || 'Request failed'}`);
        }
        return false;
      }
    },
    [getAuthHeaders, onRefresh, onNotification, isAr]
  );

  const loadRequestActivity = useCallback(
    async (requestId: string) => {
      setLoadingActivity(true);
      try {
        const res = await fetch(`/api/requests/${requestId}`, { headers: getAuthHeaders() });
        if (res.ok) {
          const data = await res.json();
          setActivityLog(data.activity || []);
        }
      } catch {
        setActivityLog([]);
      } finally {
        setLoadingActivity(false);
      }
    },
    [getAuthHeaders]
  );

  const selectItem = useCallback(
    async (item: UnifiedInboxItem) => {
      setSelectedUid(item.uid);
      setConfirmDeleteUid(null);
      setEditStatus(item.status);
      setEditNotes(
        item.kind === 'request'
          ? item.rawRequest?.internalNotes || ''
          : item.kind === 'supplier'
          ? item.rawSupplier?.reviewNotes || ''
          : item.rawMessage?.internalNotes || ''
      );
      setEditFollowUpAt(item.kind === 'request' ? item.rawRequest?.followUpAt || '' : '');
      setEditFollowUpNote(item.kind === 'request' ? item.rawRequest?.followUpNote || '' : '');

      if (item.kind === 'request') {
        loadRequestActivity(item.id);
      } else {
        setActivityLog([]);
      }

      if (!item.isRead) {
        await patchInboxFlags(item, { isRead: true }, true);
      }
    },
    [loadRequestActivity, patchInboxFlags]
  );

  // Allow parent tabs (e.g. Overview recent request click) to open a request directly inside the inbox
  useEffect(() => {
    if (!initialSelectRequestId) return;
    const match = items.find((i) => i.kind === 'request' && i.id === initialSelectRequestId);
    if (match) {
      setFolder('all');
      selectItem(match);
      onClearInitialSelection?.();
    }
  }, [initialSelectRequestId, items, selectItem, onClearInitialSelection]);

  // Keep edit inputs synchronized when item refreshes
  useEffect(() => {
    if (!selectedItem) return;
    setEditStatus(selectedItem.status);
    setEditNotes(
      selectedItem.kind === 'request'
        ? selectedItem.rawRequest?.internalNotes || ''
        : selectedItem.kind === 'supplier'
        ? selectedItem.rawSupplier?.reviewNotes || ''
        : selectedItem.rawMessage?.internalNotes || ''
    );
    setEditFollowUpAt(selectedItem.kind === 'request' ? selectedItem.rawRequest?.followUpAt || '' : '');
    setEditFollowUpNote(selectedItem.kind === 'request' ? selectedItem.rawRequest?.followUpNote || '' : '');
  }, [selectedItem?.uid, selectedItem?.status]);

  const handleSaveItemWorkflow = async () => {
    if (!selectedItem) return;
    setSavingUpdate(true);
    try {
      const payload: Record<string, unknown> =
        selectedItem.kind === 'request'
          ? {
              status: editStatus !== selectedItem.status ? editStatus : undefined,
              internalNotes: editNotes,
              followUpAt: editFollowUpAt || null,
              followUpNote: editFollowUpNote,
              isRead: true,
            }
          : selectedItem.kind === 'supplier'
          ? {
              status: editStatus,
              reviewNotes: editNotes,
              isRead: true,
            }
          : {
              status: editStatus,
              internalNotes: editNotes,
              isRead: true,
            };

      const ok = await patchInboxFlags(selectedItem, payload);
      if (ok) {
        if (selectedItem.kind === 'request') {
          await loadRequestActivity(selectedItem.id);
        }
        onNotification(
          isAr
            ? `تم حفظ التحديثات للطلب ${selectedItem.referenceNumber} بنجاح.`
            : `Updated ${selectedItem.referenceNumber} successfully.`
        );
      }
    } finally {
      setSavingUpdate(false);
    }
  };

  const handlePreviewAttachment = async (attachmentId: string, fileName: string, fileType?: string, downloadUrl?: string) => {
    setLoadingPreviewId(attachmentId);
    try {
      const targetUrl = downloadUrl ? `${downloadUrl}?inline=1` : `/api/uploads/${attachmentId}?inline=1`;
      const res = await fetch(targetUrl, { headers: getAuthHeaders() });
      if (!res.ok) {
        throw new Error(isAr ? 'هذا المرفق تجريبي أو لم يعد متوفراً للمعاينة' : 'Attachment binary not available');
      }
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      setPreviewAttachment({
        fileName,
        fileType: fileType || blob.type || 'application/octet-stream',
        blobUrl,
      });
    } catch (err: any) {
      onNotification(err?.message || 'Preview failed');
    } finally {
      setLoadingPreviewId(null);
    }
  };

  const closePreviewAttachment = () => {
    if (previewAttachment?.blobUrl) {
      URL.revokeObjectURL(previewAttachment.blobUrl);
    }
    setPreviewAttachment(null);
  };

  const handleDeleteItem = async (item: UnifiedInboxItem) => {
    try {
      const res = await fetch(endpointFor(item.kind, item.id), {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      if (!res.ok) throw new Error('Delete failed');
      setConfirmDeleteUid(null);
      setSelectedUid(null);
      onNotification(isAr ? 'تم حذف العنصر من الصندوق نهائياً.' : 'Item deleted from inbox.');
      await onRefresh();
    } catch (err: any) {
      onNotification(`${isAr ? 'خطأ:' : 'Error:'} ${err?.message || 'Delete failed'}`);
    }
  };

  const handleCopy = async (key: string, text: string) => {
    const ok = await copyTextWithFallback(text);
    if (ok) {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    }
  };

  const getStatusText = (kind: InboxItemKind, status: string) => {
    const map =
      kind === 'request'
        ? REQUEST_STATUS_LABELS
        : kind === 'supplier'
        ? SUPPLIER_STATUS_LABELS
        : MESSAGE_STATUS_LABELS;
    return map[status] ? (isAr ? map[status].ar : map[status].en) : status;
  };

  const getKindLabel = (kind: InboxItemKind) => {
    if (kind === 'request') return isAr ? 'طلب توريد' : 'Requisition';
    if (kind === 'supplier') return isAr ? 'طلب مورد' : 'Supplier';
    return isAr ? 'رسالة تواصل' : 'Inquiry';
  };

  const folderButtons: {
    id: typeof folder;
    label: string;
    count: number;
    unread?: number;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'all',
      label: isAr ? 'الوارد' : 'All Inbox',
      count: counts.all,
      unread: counts.unreadAll,
      icon: <Inbox className="w-3.5 h-3.5" />,
    },
    {
      id: 'requests',
      label: isAr ? 'طلبات التوريد' : 'Requisitions',
      count: counts.requests,
      unread: counts.unreadRequests,
      icon: <Package className="w-3.5 h-3.5" />,
    },
    {
      id: 'suppliers',
      label: isAr ? 'الموردون' : 'Suppliers',
      count: counts.suppliers,
      unread: counts.unreadSuppliers,
      icon: <Building2 className="w-3.5 h-3.5" />,
    },
    {
      id: 'messages',
      label: isAr ? 'رسائل التواصل' : 'Inquiries',
      count: counts.messages,
      unread: counts.unreadMessages,
      icon: <MessageSquare className="w-3.5 h-3.5" />,
    },
    {
      id: 'attention',
      label: isAr ? 'متابعة / متأخر' : 'Follow-up / SLA',
      count: counts.attention,
      unread: counts.attention,
      icon: <BellRing className="w-3.5 h-3.5" />,
    },
    {
      id: 'starred',
      label: isAr ? 'المميزة' : 'Starred',
      count: counts.starred,
      icon: <Star className="w-3.5 h-3.5" />,
    },
    {
      id: 'archived',
      label: isAr ? 'الأرشيف' : 'Archived',
      count: counts.archived,
      icon: <Archive className="w-3.5 h-3.5" />,
    },
  ];

  return (
    <div className="space-y-4 text-xs">
      {/* Top Inbox Header + Folder Filter Strip */}
      <div className="p-4 rounded-xl bg-white dark:bg-[#17283D] border border-[#E3E8ED] dark:border-[#243A56] shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#101C2C] dark:text-white flex items-center gap-2">
              <Inbox className="w-5 h-5 text-[#2877B8]" />
              <span>{isAr ? 'صندوق الطلبات والرسائل الداخلي' : 'Internal Requests & Communications Inbox'}</span>
              {counts.unreadAll > 0 && (
                <span className="px-2 py-0.5 rounded bg-[#2877B8] text-white font-mono text-[11px] font-bold">
                  {counts.unreadAll} {isAr ? 'جديد' : 'unread'}
                </span>
              )}
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {isAr
                ? 'جميع طلبات عروض الأسعار وطلبات تسجيل الموردين ورسائل العملاء تصل مباشرة هنا بواجهة بريدية متكاملة.'
                : 'Unified client requisitions, supplier applications, and direct inquiries inside one workspace.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowManualModal(true)}
              className="px-3 py-2 rounded-lg bg-[#149D96] hover:bg-[#0F7F7A] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>{isAr ? 'طلب يدوي' : 'Manual Request'}</span>
            </button>

            <div className="relative min-w-[200px] sm:min-w-[240px]">
              <Search className="w-4 h-4 text-slate-400 absolute top-2.5 start-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isAr ? 'بحث بالاسم، المرجع، الشركة، أو البريد...' : 'Search sender, ref, company, email...'}
                className="w-full ps-9 pe-3 py-2 rounded-lg border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C] text-xs focus:outline-none focus:border-[#2877B8]"
              />
            </div>

            <button
              type="button"
              onClick={() => setUnreadOnly((prev) => !prev)}
              className={`px-3 py-2 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                unreadOnly
                  ? 'bg-[#2877B8] border-[#2877B8] text-white'
                  : 'bg-[#F6F8FA] dark:bg-[#101C2C] border-[#E3E8ED] dark:border-[#243A56] text-slate-700 dark:text-slate-200 hover:border-[#2877B8]'
              }`}
            >
              {isAr ? 'غير المقروء فقط' : 'Unread Only'}
            </button>

            <button
              type="button"
              onClick={() => onRefresh()}
              disabled={loading}
              className="p-2 rounded-lg border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C] text-slate-600 dark:text-slate-300 hover:text-black dark:hover:text-white cursor-pointer"
              title={isAr ? 'تحديث الصندوق' : 'Refresh Inbox'}
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Segmented Folder Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pt-1 border-t border-[#E3E8ED] dark:border-[#243A56]">
          {folderButtons.map((btn) => {
            const active = folder === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => setFolder(btn.id)}
                className={`shrink-0 px-3 py-1.5 rounded-lg flex items-center gap-2 font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#101C2C] dark:bg-[#2877B8] text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#101C2C]'
                }`}
              >
                {btn.icon}
                <span>{btn.label}</span>
                <span className={`font-mono text-[10px] ${active ? 'text-sky-200' : 'text-slate-400'}`}>
                  {btn.count}
                </span>
                {typeof btn.unread === 'number' && btn.unread > 0 && (
                  <span className="px-1.5 py-0.2 rounded bg-[#E52521] text-white font-mono text-[10px] font-bold">
                    {btn.unread}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Split-Pane Master-Detail Email Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* MASTER MESSAGE LIST */}
        <div
          className={`lg:col-span-5 bg-white dark:bg-[#17283D] rounded-xl border border-[#E3E8ED] dark:border-[#243A56] shadow-xs overflow-hidden ${
            selectedItem ? 'hidden lg:block' : 'block'
          }`}
        >
          <div className="px-4 py-2.5 bg-[#F6F8FA] dark:bg-[#101C2C] border-b border-[#E3E8ED] dark:border-[#243A56] flex items-center justify-between text-[11px] text-slate-500">
            <span className="font-semibold">
              {filteredItems.length} {isAr ? 'رسالة وطلب' : 'items'}
            </span>
            <span className="font-mono">{isAr ? 'الأحدث أولاً' : 'Newest first'}</span>
          </div>

          <div className="divide-y divide-[#E3E8ED] dark:divide-[#243A56] max-h-[680px] overflow-y-auto">
            {filteredItems.length === 0 ? (
              <div className="py-16 px-6 text-center space-y-2 text-slate-500 dark:text-slate-400">
                <Inbox className="w-8 h-8 mx-auto opacity-40" />
                <p className="font-semibold text-slate-700 dark:text-slate-300">
                  {isAr ? 'لا توجد رسائل أو طلبات مطابقة في هذا القسم' : 'No items match this folder'}
                </p>
                <p className="text-[11px]">
                  {isAr
                    ? 'ستظهر هنا طلبات التوريد والموردون ورسائل التواصل بمجرد إرسالها.'
                    : 'Incoming requisitions, supplier records, and inquiries will appear here.'}
                </p>
              </div>
            ) : (
              filteredItems.map((item) => {
                const isSelected = selectedItem?.uid === item.uid;
                const isUnread = !item.isRead;
                return (
                  <div
                    key={item.uid}
                    role="button"
                    tabIndex={0}
                    aria-pressed={isSelected}
                    onClick={() => selectItem(item)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        selectItem(item);
                      }
                    }}
                    className={`p-3.5 cursor-pointer transition-colors relative border-s-4 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[#2877B8] ${
                      isSelected
                        ? 'bg-[#2877B8]/10 dark:bg-[#2877B8]/20 border-s-[#2877B8]'
                        : isUnread
                        ? 'bg-sky-50/60 dark:bg-[#13253B] border-s-[#00A4E4] hover:bg-sky-50 dark:hover:bg-[#18304B]'
                        : 'border-s-transparent hover:bg-slate-50 dark:hover:bg-[#101C2C]/60'
                    }`}
                  >
                    {/* Line 1: Sender + Timestamp + Star */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {isUnread && (
                          <span
                            className="w-2 h-2 rounded-full bg-[#2877B8] shrink-0"
                            title={isAr ? 'غير مقروء' : 'Unread'}
                          />
                        )}
                        <span
                          className={`truncate text-xs ${
                            isUnread
                              ? 'font-extrabold text-[#101C2C] dark:text-white'
                              : 'font-semibold text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {item.senderName}
                        </span>
                        {item.organization && (
                          <span className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                            · {item.organization}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                          {formatShortDate(item.createdAt, isAr)}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            patchInboxFlags(item, { starred: !item.starred }, true);
                          }}
                          className={`p-1 rounded cursor-pointer ${
                            item.starred
                              ? 'text-[#D99A3B]'
                              : 'text-slate-300 dark:text-slate-600 hover:text-[#D99A3B]'
                          }`}
                          title={isAr ? 'تمييز بنجمة' : 'Star'}
                        >
                          <Star className={`w-3.5 h-3.5 ${item.starred ? 'fill-current' : ''}`} />
                        </button>
                      </div>
                    </div>

                    {/* Line 2: Subject */}
                    <div
                      className={`mt-1 truncate text-xs ${
                        isUnread
                          ? 'font-bold text-[#1351B4] dark:text-[#63B3ED]'
                          : 'font-medium text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {item.subject}
                    </div>

                    {/* Line 3: 2-line preview */}
                    <p
                      dir="auto"
                      className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed"
                    >
                      {item.preview}
                    </p>

                    {/* Line 4: Clean unboxed metadata strip */}
                    <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-mono text-slate-500 dark:text-slate-400">
                      <span className="text-[#2877B8] dark:text-[#63B3ED] font-semibold">
                        {getKindLabel(item.kind)}
                      </span>
                      <span>·</span>
                      <span>{item.referenceNumber}</span>
                      <span>·</span>
                      <span>{getStatusText(item.kind, item.status)}</span>
                      {item.slaOverdue && (
                        <>
                          <span>·</span>
                          <span className="text-[#F57C00] font-bold">
                            {isAr ? 'تأخر الرد (+24س)' : 'SLA +24h'}
                          </span>
                        </>
                      )}
                      {item.followUpDue && (
                        <>
                          <span>·</span>
                          <span className="text-[#E52521] font-bold">
                            {isAr ? 'متابعة مستحقة' : 'Follow-up Due'}
                          </span>
                        </>
                      )}
                      {item.attachmentsCount > 0 && (
                        <>
                          <span>·</span>
                          <span className="inline-flex items-center gap-0.5 text-slate-600 dark:text-slate-300">
                            <Paperclip className="w-3 h-3" />
                            {item.attachmentsCount}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* DETAIL EMAIL READING PANE */}
        <div
          className={`lg:col-span-7 bg-white dark:bg-[#17283D] rounded-xl border border-[#E3E8ED] dark:border-[#243A56] shadow-xs overflow-hidden ${
            selectedItem ? 'block' : 'hidden lg:block'
          }`}
        >
          {!selectedItem ? (
            <div className="py-28 px-8 text-center space-y-3 text-slate-500 dark:text-slate-400">
              <div className="w-14 h-14 rounded-2xl bg-[#F6F8FA] dark:bg-[#101C2C] border border-[#E3E8ED] dark:border-[#243A56] flex items-center justify-center mx-auto text-[#2877B8]">
                <MailOpen className="w-7 h-7" />
              </div>
              <h3 className="text-sm font-bold text-[#101C2C] dark:text-white">
                {isAr ? 'اختر طلباً أو رسالة من القائمة لعرض التفاصيل الكاملة' : 'Select an item to read full details'}
              </h3>
              <p className="text-xs max-w-sm mx-auto leading-relaxed">
                {isAr
                  ? 'يمكنك قراءة المواصفات، تنزيل المرفقات، تحديث الحالة، وإنشاء عرض سعر مباشر للعميل من شاشة واحدة.'
                  : 'Inspect full specifications, download attachments, update workflow status, or generate quotations in one place.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#E3E8ED] dark:divide-[#243A56]">
              {/* Top Reading Action Toolbar (Sticky on mobile portrait) */}
              <div className="sticky top-0 z-10 px-4 sm:px-6 py-2.5 bg-[#F6F8FA]/95 dark:bg-[#101C2C]/95 backdrop-blur-md flex flex-wrap items-center justify-between gap-2 border-b border-[#E3E8ED] dark:border-[#243A56]">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedUid(null)}
                    className="lg:hidden px-3 min-h-[40px] rounded-lg border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D] text-slate-700 dark:text-slate-200 font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <BackArrow className="w-4 h-4" />
                    <span>{isAr ? 'العودة للصندوق' : 'Back to Inbox'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => patchInboxFlags(selectedItem, { starred: !selectedItem.starred }, true)}
                    className={`p-2 rounded-lg border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D] shrink-0 cursor-pointer ${
                      selectedItem.starred ? 'text-[#D99A3B]' : 'text-slate-500 hover:text-[#D99A3B]'
                    }`}
                    title={isAr ? 'تمييز بنجمة' : 'Toggle Star'}
                  >
                    <Star className={`w-4 h-4 ${selectedItem.starred ? 'fill-current' : ''}`} />
                  </button>

                  <button
                    type="button"
                    onClick={() => patchInboxFlags(selectedItem, { isRead: !selectedItem.isRead }, true)}
                    className="px-2.5 py-1.5 rounded-lg border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D] text-slate-600 dark:text-slate-300 hover:text-black dark:hover:text-white flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    {selectedItem.isRead ? <Mail className="w-3.5 h-3.5 shrink-0" /> : <MailOpen className="w-3.5 h-3.5 shrink-0" />}
                    <span>{selectedItem.isRead ? (isAr ? 'غير مقروء' : 'Mark Unread') : isAr ? 'مقروء' : 'Mark Read'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      patchInboxFlags(
                        selectedItem,
                        { archived: !selectedItem.archived },
                        false
                      ).then((ok) => {
                        if (ok && !selectedItem.archived) setSelectedUid(null);
                      })
                    }
                    className="px-2.5 py-1.5 rounded-lg border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D] text-slate-600 dark:text-slate-300 hover:text-black dark:hover:text-white flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    {selectedItem.archived ? (
                      <>
                        <ArchiveRestore className="w-3.5 h-3.5 shrink-0 text-[#149D96]" />
                        <span>{isAr ? 'استعادة' : 'Unarchive'}</span>
                      </>
                    ) : (
                      <>
                        <Archive className="w-3.5 h-3.5 shrink-0" />
                        <span>{isAr ? 'أرشفة' : 'Archive'}</span>
                      </>
                    )}
                  </button>

                  {confirmDeleteUid === selectedItem.uid ? (
                    <div className="flex items-center gap-1 ms-1">
                      <button
                        type="button"
                        onClick={() => handleDeleteItem(selectedItem)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#E52521] text-white font-bold cursor-pointer"
                      >
                        {isAr ? 'تأكيد الحذف' : 'Confirm Delete'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteUid(null)}
                        className="px-2 py-1.5 rounded-lg border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D] cursor-pointer"
                      >
                        {isAr ? 'إلغاء' : 'Cancel'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteUid(selectedItem.uid)}
                      className="p-2 rounded-lg border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D] text-slate-500 hover:text-[#E52521] cursor-pointer"
                      title={isAr ? 'حذف' : 'Delete'}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {selectedItem.phone && (
                    <a
                      href={buildClientWhatsAppUrl({
                        phone: selectedItem.phone,
                        clientName: selectedItem.senderName,
                        referenceNumber: selectedItem.referenceNumber,
                        statusLabel: getStatusText(selectedItem.kind, selectedItem.status),
                        trackingUrl:
                          selectedItem.kind === 'request' && typeof window !== 'undefined'
                            ? buildShareUrl({ page: 'track', ref: selectedItem.referenceNumber }, window.location.origin + '/')
                            : undefined,
                        isAr,
                      })}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-[#1EB25A] hover:bg-[#17964B] text-white font-bold flex items-center gap-1.5 whitespace-nowrap shadow-xs"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>{isAr ? 'واتساب العميل' : 'WhatsApp'}</span>
                    </a>
                  )}

                  {selectedItem.kind === 'request' && selectedItem.rawRequest && (
                    <button
                      type="button"
                      onClick={() => onCreateQuotationFromRequest(selectedItem.rawRequest!)}
                      className="px-3.5 py-1.5 rounded-lg bg-[#149D96] hover:bg-[#0F7F7A] text-white font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer shadow-xs"
                    >
                      <FileCheck2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'إنشاء عرض سعر' : 'Create Quotation'}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Email Subject & Timestamp Block */}
              <div className="p-5 sm:p-6 space-y-4">
                {selectedItem.kind === 'request' && selectedItem.rawRequest?.clientFeedback && (
                  <div
                    className={`p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-xs ${
                      selectedItem.rawRequest.clientFeedback.action === 'Approved'
                        ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-700/50 text-emerald-900 dark:text-emerald-200'
                        : 'bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-700/50 text-amber-900 dark:text-amber-200'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-bold">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>
                        {selectedItem.rawRequest.clientFeedback.action === 'Approved'
                          ? isAr
                            ? 'قام العميل باعتماد وتعميد عرض السعر عبر بوابة التتبع'
                            : 'Client Approved Quotation via Tracking Portal'
                          : isAr
                          ? 'طلب العميل مراجعة / تعديل عرض السعر'
                          : 'Client Requested Quotation Revision'}
                      </span>
                    </div>
                    {selectedItem.rawRequest.clientFeedback.note && (
                      <span className="text-[11px] font-medium" dir="auto">
                        {selectedItem.rawRequest.clientFeedback.note}
                      </span>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                      <span className="px-2 py-0.5 rounded bg-[#2877B8]/15 text-[#2877B8] dark:text-[#63B3ED] font-bold">
                        {getKindLabel(selectedItem.kind)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy('ref', selectedItem.referenceNumber)}
                        className="inline-flex items-center gap-1 font-bold text-slate-700 dark:text-slate-200 hover:text-[#2877B8] cursor-pointer"
                        title={isAr ? 'نسخ الرقم المرجعي' : 'Copy Reference'}
                      >
                        <span>{selectedItem.referenceNumber}</span>
                        {copiedKey === 'ref' ? (
                          <Check className="w-3 h-3 text-[#1EB25A]" />
                        ) : (
                          <Copy className="w-3 h-3 text-slate-400" />
                        )}
                      </button>
                      <span className="text-slate-400">·</span>
                      <span className="font-semibold text-[#149D96]">
                        {getStatusText(selectedItem.kind, selectedItem.status)}
                      </span>
                      {selectedItem.rawRequest?.sourceChannel && selectedItem.rawRequest.sourceChannel !== 'website' && (
                        <>
                          <span className="text-slate-400">·</span>
                          <span className="uppercase text-[10px] font-bold text-slate-500">
                            {selectedItem.rawRequest.sourceChannel}
                          </span>
                        </>
                      )}
                      {selectedItem.followUpAt && (
                        <>
                          <span className="text-slate-400">·</span>
                          <span className="text-amber-600 dark:text-amber-300 font-semibold">
                            {isAr ? `متابعة: ${selectedItem.followUpAt}` : `Follow-up: ${selectedItem.followUpAt}`}
                          </span>
                        </>
                      )}
                    </div>

                    <h3 className="text-base sm:text-lg font-extrabold text-[#101C2C] dark:text-white leading-snug">
                      {selectedItem.subject}
                    </h3>
                  </div>

                  <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 flex items-center gap-1.5 shrink-0">
                    <Clock className="w-3.5 h-3.5" />
                    <span dir="ltr">
                      {new Date(selectedItem.createdAt).toLocaleString(isAr ? 'ar-EG' : 'en-US')}
                    </span>
                  </div>
                </div>

                {/* Email-style Sender Header Card */}
                <div className="p-4 rounded-xl bg-[#F6F8FA] dark:bg-[#101C2C] border border-[#E3E8ED] dark:border-[#243A56] flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-[#1351B4] text-white font-mono font-bold text-sm flex items-center justify-center shrink-0">
                      {getInitials(selectedItem.senderName)}
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-[#101C2C] dark:text-white flex flex-wrap items-center gap-x-1.5">
                        <span dir="auto">{selectedItem.senderName}</span>
                        {selectedItem.organization && (
                          <span dir="auto" className="font-normal text-slate-500 dark:text-slate-400">
                            · {selectedItem.organization}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-[11px] font-mono">
                        <button
                          type="button"
                          onClick={() => handleCopy('email', selectedItem.email)}
                          className="inline-flex items-center gap-1 text-[#2877B8] dark:text-[#63B3ED] hover:underline cursor-pointer"
                          dir="ltr"
                        >
                          <Mail className="w-3 h-3" />
                          <span>{selectedItem.email}</span>
                          {copiedKey === 'email' && <Check className="w-3 h-3 text-[#1EB25A]" />}
                        </button>

                        {selectedItem.phone && (
                          <a
                            href={`tel:${selectedItem.phone}`}
                            className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-300 hover:text-[#149D96]"
                            dir="ltr"
                          >
                            <Phone className="w-3 h-3 text-[#149D96]" />
                            <span>{selectedItem.phone}</span>
                          </a>
                        )}

                        {selectedItem.location && (
                          <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                            <MapPin className="w-3 h-3" />
                            <span>{selectedItem.location}</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Structured Metadata Grid depending on record kind */}
                {selectedItem.kind === 'request' && selectedItem.rawRequest && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-[#101C2C]/70 border border-[#E3E8ED] dark:border-[#243A56]">
                    <div>
                      <span className="text-[10px] text-slate-400 flex items-center gap-1">
                        <Layers className="w-3 h-3" />
                        {isAr ? 'القطاع' : 'Category'}
                      </span>
                      <span className="font-bold text-slate-800 dark:text-slate-100 block mt-0.5">
                        {selectedItem.categoryLabel}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 flex items-center gap-1">
                        <Package className="w-3 h-3" />
                        {isAr ? 'الكمية المطلوبة' : 'Quantity'}
                      </span>
                      <span className="font-mono font-bold text-slate-800 dark:text-slate-100 block mt-0.5">
                        {selectedItem.rawRequest.quantity
                          ? `${selectedItem.rawRequest.quantity} ${selectedItem.rawRequest.unitOfMeasurement || ''}`
                          : isAr
                          ? 'غير محددة'
                          : 'N/A'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {isAr ? 'موعد التسليم' : 'Target Date'}
                      </span>
                      <span className="font-mono font-bold text-slate-800 dark:text-slate-100 block mt-0.5">
                        {selectedItem.rawRequest.requiredDeliveryDate || (isAr ? 'مرن' : 'Flexible')}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 flex items-center gap-1">
                        <DollarSign className="w-3 h-3" />
                        {isAr ? 'الميزانية التقديرية' : 'Est. Budget'}
                      </span>
                      <span className="font-mono font-bold text-slate-800 dark:text-slate-100 block mt-0.5">
                        {selectedItem.rawRequest.estimatedBudget
                          ? `$${Number(selectedItem.rawRequest.estimatedBudget).toLocaleString()}`
                          : isAr
                          ? 'غير محددة'
                          : 'N/A'}
                      </span>
                    </div>
                    {selectedItem.rawRequest.deliveryLocation && (
                      <div className="col-span-2 sm:col-span-4 pt-2 border-t border-[#E3E8ED] dark:border-[#243A56]">
                        <span className="text-[10px] text-slate-400 block">
                          {isAr ? 'موقع التسليم التفصيلي' : 'Delivery Destination'}
                        </span>
                        <span className="font-semibold text-slate-800 dark:text-slate-100">
                          {selectedItem.rawRequest.deliveryLocation}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {selectedItem.kind === 'supplier' && selectedItem.rawSupplier && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-[#101C2C]/70 border border-[#E3E8ED] dark:border-[#243A56]">
                    <div>
                      <span className="text-[10px] text-slate-400 block">{isAr ? 'مجالات التوريد' : 'Business Categories'}</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-100 block mt-0.5">
                        {selectedItem.categoryLabel || (isAr ? 'توريد عام' : 'General Supply')}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 flex items-center gap-1">
                        <Globe className="w-3 h-3" />
                        {isAr ? 'الموقع الإلكتروني' : 'Website'}
                      </span>
                      <span className="font-mono text-slate-700 dark:text-slate-200 block mt-0.5" dir="ltr">
                        {selectedItem.rawSupplier.website || '—'}
                      </span>
                    </div>
                  </div>
                )}

                {/* Full Email Body / Technical Specs */}
                <div className="space-y-3">
                  <div className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#101C2C] border border-[#E3E8ED] dark:border-[#243A56] space-y-3">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                      {selectedItem.kind === 'request'
                        ? isAr
                          ? 'نص الطلب والمتطلبات الفنية'
                          : 'Requisition Scope & Requirements'
                        : selectedItem.kind === 'supplier'
                        ? isAr
                          ? 'ملخص القدرات التوريدية واللوجستية'
                          : 'Operational Capabilities Summary'
                        : isAr
                        ? 'محتوى الرسالة'
                        : 'Inquiry Message'}
                    </span>
                    <p
                      dir="auto"
                      className="text-sm text-slate-800 dark:text-slate-100 leading-relaxed whitespace-pre-line"
                    >
                      {selectedItem.body}
                    </p>

                    {selectedItem.kind === 'request' && selectedItem.extraNotes && (
                      <div className="pt-3 border-t border-[#E3E8ED] dark:border-[#243A56]">
                        <span className="text-[11px] font-bold text-[#2877B8] dark:text-[#63B3ED] block mb-1">
                          {isAr ? 'المواصفات التقنية والتعليمات الإضافية' : 'Technical Specifications & Additional Notes'}
                        </span>
                        <p
                          dir="auto"
                          className="font-mono text-xs text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line"
                        >
                          {selectedItem.extraNotes}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Attachments Block */}
                {((selectedItem.rawRequest?.attachments?.length || 0) > 0 ||
                  (selectedItem.rawSupplier?.documents?.length || 0) > 0) && (
                  <div className="space-y-2">
                    <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5">
                      <Paperclip className="w-3.5 h-3.5" />
                      <span>{isAr ? 'المرفقات والوثائق المرفوعة' : 'Uploaded Attachments'}</span>
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {(selectedItem.rawRequest?.attachments || selectedItem.rawSupplier?.documents || []).map((att) => {
                        const lowerName = (att.fileName || '').toLowerCase();
                        const canPreview =
                          lowerName.endsWith('.pdf') ||
                          lowerName.endsWith('.png') ||
                          lowerName.endsWith('.jpg') ||
                          lowerName.endsWith('.jpeg') ||
                          lowerName.endsWith('.webp');
                        return (
                          <div
                            key={att.id}
                            className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-[#F6F8FA] dark:bg-[#101C2C] border border-[#E3E8ED] dark:border-[#243A56]"
                          >
                            <div className="min-w-0">
                              <span className="font-mono text-[11px] font-semibold block truncate text-slate-800 dark:text-slate-200">
                                {att.fileName}
                              </span>
                              <span className="font-mono text-[10px] text-slate-400">
                                {Math.max(1, Math.round((att.fileSize || 0) / 1024))} KB
                              </span>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              {canPreview && (
                                <button
                                  type="button"
                                  disabled={loadingPreviewId === att.id}
                                  onClick={() =>
                                    handlePreviewAttachment(
                                      att.id,
                                      att.fileName,
                                      (att as any).fileType,
                                      att.downloadUrl
                                    )
                                  }
                                  className="px-2 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D] hover:border-[#2877B8] text-slate-700 dark:text-slate-200 font-semibold flex items-center gap-1 cursor-pointer"
                                  title={isAr ? 'معاينة داخلية' : 'Preview'}
                                >
                                  <Eye className="w-3.5 h-3.5 text-[#2877B8]" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onDownloadAttachment(att.id, att.fileName, att.downloadUrl)}
                                className="px-2.5 py-1.5 rounded bg-[#2877B8] hover:bg-[#1F649E] text-white font-semibold flex items-center gap-1 cursor-pointer"
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span>{isAr ? 'تنزيل' : 'Download'}</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Blind Supplier RFQ & Margin Calculator inside Request Reading Pane */}
                {selectedItem.kind === 'request' && selectedItem.rawRequest && (
                  <InboxDealWorkspace
                    isAr={isAr}
                    request={selectedItem.rawRequest}
                    serviceTitle={selectedItem.categoryLabel}
                    suppliers={suppliers}
                    linkedQuote={quotations.find((q) => q.requestId === selectedItem.id) || null}
                    onSaveDealData={async (patch) => {
                      const ok = await patchInboxFlags(selectedItem, patch);
                      if (ok) {
                        onNotification(isAr ? 'تم حفظ بيانات التسعير والتكاليف بنجاح.' : 'Deal RFQ & cost data saved.');
                      }
                      return ok;
                    }}
                    onCreatePurchaseOrder={onCreatePurchaseOrderFromRequest}
                  />
                )}

                {/* Workflow Control, Follow-up Reminder & Notes Form */}
                <div className="p-4 rounded-xl bg-[#F6F8FA] dark:bg-[#101C2C] border border-[#E3E8ED] dark:border-[#243A56] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-[#101C2C] dark:text-white flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-[#149D96]" />
                      <span>{isAr ? 'تحديث الحالة والملاحظات وتذكير المتابعة' : 'Workflow Status, Follow-up & Notes'}</span>
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">
                        {isAr ? 'الحالة' : 'Status'}
                      </label>
                      <select
                        value={editStatus}
                        onChange={(e) => setEditStatus(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                      >
                        {selectedItem.kind === 'request' &&
                          Object.keys(REQUEST_STATUS_LABELS).map((k) => (
                            <option key={k} value={k}>
                              {isAr ? REQUEST_STATUS_LABELS[k].ar : REQUEST_STATUS_LABELS[k].en}
                            </option>
                          ))}
                        {selectedItem.kind === 'supplier' &&
                          Object.keys(SUPPLIER_STATUS_LABELS).map((k) => (
                            <option key={k} value={k}>
                              {isAr ? SUPPLIER_STATUS_LABELS[k].ar : SUPPLIER_STATUS_LABELS[k].en}
                            </option>
                          ))}
                        {selectedItem.kind === 'message' &&
                          Object.keys(MESSAGE_STATUS_LABELS).map((k) => (
                            <option key={k} value={k}>
                              {isAr ? MESSAGE_STATUS_LABELS[k].ar : MESSAGE_STATUS_LABELS[k].en}
                            </option>
                          ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-[11px] text-slate-500 mb-1">
                        {isAr ? 'ملاحظات المراجعة والتنفيذ' : 'Review & Processing Notes'}
                      </label>
                      <input
                        type="text"
                        value={editNotes}
                        onChange={(e) => setEditNotes(e.target.value)}
                        placeholder={isAr ? 'أضف ملاحظة داخلية أو خطوة المتابعة...' : 'Add internal note or follow-up decision...'}
                        className="w-full px-3 py-2 rounded-lg border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                      />
                    </div>
                  </div>

                  {selectedItem.kind === 'request' && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                      <div>
                        <label className="block text-[11px] text-slate-500 mb-1">
                          {isAr ? 'جدولة تذكير متابعة (Follow-up)' : 'Follow-up Reminder Date'}
                        </label>
                        <input
                          type="date"
                          value={editFollowUpAt}
                          onChange={(e) => setEditFollowUpAt(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D] font-mono"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] text-slate-500 mb-1">
                          {isAr ? 'سبب / ملاحظة التذكير' : 'Follow-up Note'}
                        </label>
                        <input
                          type="text"
                          value={editFollowUpNote}
                          onChange={(e) => setEditFollowUpNote(e.target.value)}
                          placeholder={isAr ? 'مثال: الاتصال بالعميل لتأكيد عرض السعر...' : 'e.g. Call client to confirm quote...'}
                          className="w-full px-3 py-2 rounded-lg border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                        />
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      disabled={savingUpdate}
                      onClick={handleSaveItemWorkflow}
                      className="px-4 py-2 rounded-lg bg-[#2877B8] hover:bg-[#1F649E] text-white font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{savingUpdate ? '...' : isAr ? 'حفظ التحديث' : 'Save Update'}</span>
                    </button>
                  </div>
                </div>

                {/* Audit Timeline for Quote Requests */}
                {selectedItem.kind === 'request' && (
                  <div className="space-y-2 pt-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                      {isAr ? 'سجل الحركات والمتابعة (Audit Log)' : 'Activity Audit Trail'}
                    </span>
                    {loadingActivity ? (
                      <p className="text-[11px] text-slate-400">{isAr ? 'جارٍ تحميل السجل...' : 'Loading log...'}</p>
                    ) : activityLog.length === 0 ? (
                      <p className="text-[11px] text-slate-400">{isAr ? 'لا توجد حركات مسجلة بعد.' : 'No activity yet.'}</p>
                    ) : (
                      <div className="space-y-1.5">
                        {activityLog.map((act) => (
                          <div
                            key={act.id}
                            className="p-2.5 rounded-lg bg-[#F6F8FA] dark:bg-[#101C2C] border border-[#E3E8ED] dark:border-[#243A56] flex flex-wrap items-center justify-between gap-2 text-[11px]"
                          >
                            <div>
                              <span className="font-bold text-slate-900 dark:text-white">
                                {act.actorName} · {act.action} ({getStatusText('request', act.newStatus)})
                              </span>
                              <p className="text-slate-500 mt-0.5">{act.notes}</p>
                            </div>
                            <span className="font-mono text-[10px] text-slate-400" dir="ltr">
                              {new Date(act.createdAt).toLocaleString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Manual Request Intake Modal */}
      {showManualModal && (
        <ManualRequestModal
          isAr={isAr}
          services={services}
          getAuthHeaders={getAuthHeaders}
          onClose={() => setShowManualModal(false)}
          onNotification={onNotification}
          onCreated={async (newId) => {
            setShowManualModal(false);
            await onRefresh();
            setFolder('all');
            setSelectedUid(`request:${newId}`);
          }}
        />
      )}

      {/* Inline Attachment Preview Modal */}
      {previewAttachment && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-4xl bg-white dark:bg-[#17283D] rounded-2xl shadow-2xl border border-[#E3E8ED] dark:border-[#243A56] overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-5 py-3.5 bg-[#101C2C] text-white flex items-center justify-between">
              <span className="font-mono text-xs font-bold truncate">{previewAttachment.fileName}</span>
              <button type="button" onClick={closePreviewAttachment} className="p-1 text-slate-300 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 bg-slate-100 dark:bg-[#0D1624] p-4 overflow-auto flex items-center justify-center min-h-[380px]">
              {previewAttachment.fileType.startsWith('image/') ? (
                <img
                  src={previewAttachment.blobUrl}
                  alt={previewAttachment.fileName}
                  className="max-w-full max-h-[75vh] rounded shadow"
                />
              ) : (
                <iframe
                  src={previewAttachment.blobUrl}
                  title={previewAttachment.fileName}
                  className="w-full h-[75vh] rounded bg-white"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
