import type {
  CompanyExpenseRecord,
  CustomerRecord,
  DealCosts,
  InvoiceRecord,
  OfficeTaskRecord,
  OfficialLetterRecord,
  PaymentReceiptRecord,
  PhonebookContact,
  ProcurementRequest,
  PurchaseOrderRecord,
  QuotationRecord,
  SupplierRecord,
} from '../types';

export function calculateDealProfitability(
  revenue: number,
  costs?: Partial<DealCosts> | null
): {
  revenue: number;
  totalCost: number;
  netProfit: number;
  marginPercent: number;
} {
  const safeRevenue = Math.max(0, Number(revenue) || 0);
  const supplierCost = Math.max(0, Number(costs?.supplierCost) || 0);
  const freightCost = Math.max(0, Number(costs?.freightCost) || 0);
  const customsCost = Math.max(0, Number(costs?.customsCost) || 0);
  const otherCost = Math.max(0, Number(costs?.otherCost) || 0);

  const totalCost = Math.round((supplierCost + freightCost + customsCost + otherCost) * 100) / 100;
  const netProfit = Math.round((safeRevenue - totalCost) * 100) / 100;
  const marginPercent = safeRevenue > 0 ? Math.round((netProfit / safeRevenue) * 1000) / 10 : 0;

  return {
    revenue: safeRevenue,
    totalCost,
    netProfit,
    marginPercent,
  };
}

export function isSlaOverdue(
  req: Pick<ProcurementRequest, 'status' | 'archived' | 'createdAt'>,
  nowMs: number = Date.now(),
  slaHours: number = 24
): boolean {
  if (req.archived || req.status !== 'New') return false;
  const createdMs = Date.parse(req.createdAt);
  if (!Number.isFinite(createdMs)) return false;
  return nowMs - createdMs >= slaHours * 3600 * 1000;
}

export function isFollowUpDue(
  followUpAt: string | null | undefined,
  nowMs: number = Date.now()
): boolean {
  if (!followUpAt) return false;
  const targetMs = Date.parse(followUpAt);
  if (!Number.isFinite(targetMs)) return false;
  // Consider due if follow-up date is today or earlier
  const endOfToday = new Date(nowMs);
  endOfToday.setHours(23, 59, 59, 999);
  return targetMs <= endOfToday.getTime();
}

export function normalizeWhatsAppDigits(phone: string | undefined | null): string {
  if (!phone) return '';
  return phone.replace(/[^\d]/g, '').replace(/^00/, '');
}

export function buildClientWhatsAppUrl(params: {
  phone: string;
  clientName: string;
  referenceNumber: string;
  statusLabel?: string;
  trackingUrl?: string;
  isAr?: boolean;
}): string {
  const digits = normalizeWhatsAppDigits(params.phone);
  if (!digits) return '';
  const isAr = params.isAr !== false;
  const lines = isAr
    ? [
        `السلام عليكم أ. ${params.clientName}،`,
        `معكم شركة فلو لاينز (FLOW LINES) بخصوص طلبكم رقم: ${params.referenceNumber}`,
        params.statusLabel ? `الحالة الحالية: ${params.statusLabel}` : '',
        params.trackingUrl ? `رابط متابعة الطلب واعتماد العرض: ${params.trackingUrl}` : '',
      ]
    : [
        `Hello ${params.clientName},`,
        `FLOW LINES Supply & Logistics regarding your requisition ${params.referenceNumber}.`,
        params.statusLabel ? `Current status: ${params.statusLabel}` : '',
        params.trackingUrl ? `Track & respond here: ${params.trackingUrl}` : '',
      ];

  const text = lines.filter(Boolean).join('\n');
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export function buildBlindSupplierRfqText(params: {
  referenceNumber: string;
  serviceTitle: string;
  requirements: string;
  quantity?: number | null;
  unitOfMeasurement?: string;
  deliveryCity?: string;
  deliveryCountry?: string;
  requiredDeliveryDate?: string | null;
  additionalInstructions?: string;
  isAr?: boolean;
}): string {
  const isAr = params.isAr !== false;
  const qtyText =
    params.quantity && params.quantity > 0
      ? `${params.quantity} ${params.unitOfMeasurement || ''}`.trim()
      : isAr
      ? 'حسب الكشف الفني'
      : 'Per technical scope';
  const destination = [params.deliveryCity, params.deliveryCountry].filter(Boolean).join(' / ') || (isAr ? 'يُحدد لاحقاً' : 'TBD');

  const lines = isAr
    ? [
        `*طلب تسعير مورد (RFQ) — شركة فلو لاينز (FLOW LINES)*`,
        `المرجع: ${params.referenceNumber}`,
        `القطاع: ${params.serviceTitle}`,
        `الكمية: ${qtyText}`,
        `وجهة التسليم: ${destination}`,
        params.requiredDeliveryDate ? `الموعد المطلوب: ${params.requiredDeliveryDate}` : '',
        `المواصفات المطلوبة:\n${params.requirements}`,
        params.additionalInstructions ? `ملاحظات فنية:\n${params.additionalInstructions}` : '',
        `يرجى تزويدنا بأفضل عرض سعر شامل مدة التوريد وصلاحية العرض.`,
      ]
    : [
        `*Supplier Request for Quotation (RFQ) — FLOW LINES*`,
        `Reference: ${params.referenceNumber}`,
        `Category: ${params.serviceTitle}`,
        `Quantity: ${qtyText}`,
        `Destination: ${destination}`,
        params.requiredDeliveryDate ? `Required Date: ${params.requiredDeliveryDate}` : '',
        `Technical Specifications:\n${params.requirements}`,
        params.additionalInstructions ? `Technical Notes:\n${params.additionalInstructions}` : '',
        `Please share your best commercial offer, lead time, and quote validity.`,
      ];

  return lines.filter(Boolean).join('\n');
}

export function summarizeInvoicePayments(
  payments: Pick<PaymentReceiptRecord, 'amount'>[] | undefined,
  grandTotal: number,
  currentStatus: string
): {
  amountPaid: number;
  remainingBalance: number;
  recommendedStatus: 'Paid' | 'Partially Paid' | 'Issued' | string;
} {
  const total = Math.max(0, Number(grandTotal) || 0);
  const amountPaid =
    Math.round(
      (payments || []).reduce((acc, p) => acc + Math.max(0, Number(p.amount) || 0), 0) * 100
    ) / 100;
  const remainingBalance = Math.max(0, Math.round((total - amountPaid) * 100) / 100);

  let recommendedStatus = currentStatus;
  if (currentStatus !== 'Cancelled') {
    if (total > 0 && amountPaid >= total) {
      recommendedStatus = 'Paid';
    } else if (amountPaid > 0) {
      recommendedStatus = 'Partially Paid';
    } else if (currentStatus === 'Paid' || currentStatus === 'Partially Paid') {
      recommendedStatus = 'Issued';
    }
  }

  return { amountPaid, remainingBalance, recommendedStatus };
}

export function filterSuppliersList(
  suppliers: SupplierRecord[],
  query: string,
  categoryFilter: string,
  statusFilter: string
): SupplierRecord[] {
  const q = query.trim().toLowerCase();
  return suppliers.filter((s) => {
    if (statusFilter !== 'all' && s.status !== statusFilter) return false;
    if (categoryFilter !== 'all' && !(s.businessCategories || []).includes(categoryFilter)) return false;
    if (!q) return true;
    const haystack = [
      s.referenceNumber,
      s.companyName,
      s.contactName,
      s.email,
      s.phone,
      s.city,
      s.country,
      s.capabilitiesSummary,
      ...(s.businessCategories || []),
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

export function calculateCustomerStatement(
  customer: Pick<CustomerRecord, 'id' | 'email' | 'companyName' | 'contactName'>,
  invoices: InvoiceRecord[],
  requests: ProcurementRequest[] = []
): {
  customerInvoices: InvoiceRecord[];
  customerRequests: ProcurementRequest[];
  totalBilled: number;
  totalPaid: number;
  outstandingBalance: number;
} {
  const emailLower = (customer.email || '').trim().toLowerCase();
  const companyLower = (customer.companyName || '').trim().toLowerCase();

  const customerRequests = requests.filter(
    (r) =>
      r.customerId === customer.id ||
      (emailLower && (r.email || '').trim().toLowerCase() === emailLower) ||
      (companyLower && (r.organization || '').trim().toLowerCase() === companyLower)
  );

  const reqIds = new Set(customerRequests.map((r) => r.id));

  const customerInvoices = invoices.filter(
    (inv) =>
      inv.status !== 'Cancelled' &&
      (inv.customerId === customer.id ||
        (inv.requestId && reqIds.has(inv.requestId)) ||
        (emailLower && (inv.recipientEmail || '').trim().toLowerCase() === emailLower))
  );

  const totalBilled =
    Math.round(customerInvoices.reduce((acc, inv) => acc + Math.max(0, Number(inv.grandTotal) || 0), 0) * 100) / 100;
  const totalPaid =
    Math.round(customerInvoices.reduce((acc, inv) => acc + Math.max(0, Number(inv.amountPaid) || 0), 0) * 100) / 100;
  const outstandingBalance = Math.max(0, Math.round((totalBilled - totalPaid) * 100) / 100);

  return {
    customerInvoices,
    customerRequests,
    totalBilled,
    totalPaid,
    outstandingBalance,
  };
}

export function calculateNetCashflow(params: {
  totalCollected: number;
  totalDealCosts: number;
  expenses: Pick<CompanyExpenseRecord, 'amount'>[];
}): {
  totalCollected: number;
  totalDealCosts: number;
  totalOperatingExpenses: number;
  netCashflow: number;
} {
  const totalCollected = Math.max(0, Number(params.totalCollected) || 0);
  const totalDealCosts = Math.max(0, Number(params.totalDealCosts) || 0);
  const totalOperatingExpenses =
    Math.round(
      (params.expenses || []).reduce((acc, ex) => acc + Math.max(0, Number(ex.amount) || 0), 0) * 100
    ) / 100;
  const netCashflow =
    Math.round((totalCollected - totalDealCosts - totalOperatingExpenses) * 100) / 100;

  return {
    totalCollected,
    totalDealCosts,
    totalOperatingExpenses,
    netCashflow,
  };
}

export function buildUnifiedPhonebookList(params: {
  manualContacts: PhonebookContact[];
  customers: CustomerRecord[];
  suppliers: SupplierRecord[];
}): PhonebookContact[] {
  const manual = (params.manualContacts || []).map((c) => ({ ...c, source: 'manual' as const }));

  const custContacts: PhonebookContact[] = (params.customers || []).map((c) => ({
    id: `cust-pb-${c.id}`,
    name: c.contactName,
    organization: c.companyName || c.organizationType,
    category: 'client',
    phone: c.phone,
    whatsapp: c.phone,
    email: c.email,
    city: c.city,
    country: c.country,
    notes: c.authorizedPerson ? `المفوض: ${c.authorizedPerson}` : c.address,
    favorite: Boolean(c.starred),
    source: 'customer',
    createdAt: c.createdAt,
  }));

  const supContacts: PhonebookContact[] = (params.suppliers || []).map((s) => ({
    id: `sup-pb-${s.id}`,
    name: s.contactName,
    organization: s.companyName,
    category: 'supplier',
    phone: s.phone,
    whatsapp: s.phone,
    email: s.email,
    city: s.city,
    country: s.country,
    notes: s.capabilitiesSummary,
    favorite: Boolean(s.starred),
    source: 'supplier',
    createdAt: s.createdAt,
  }));

  return [...manual, ...custContacts, ...supContacts];
}

export function filterPhonebookContacts(
  contacts: PhonebookContact[],
  query: string,
  categoryFilter: string
): PhonebookContact[] {
  const q = query.trim().toLowerCase();
  return contacts.filter((c) => {
    if (categoryFilter === 'favorites' && !c.favorite) return false;
    if (categoryFilter !== 'all' && categoryFilter !== 'favorites' && c.category !== categoryFilter) {
      return false;
    }
    if (!q) return true;
    const haystack = [
      c.name,
      c.organization,
      c.phone,
      c.whatsapp,
      c.email,
      c.city,
      c.country,
      c.notes,
      c.category,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

export function buildOfficialLetterTemplate(params: {
  templateType: OfficialLetterRecord['templateType'];
  recipientName?: string;
  recipientOrganization?: string;
  linkedRequestRef?: string;
  companyName?: string;
  isAr?: boolean;
}): { subject: string; body: string } {
  const isAr = params.isAr !== false;
  const target = params.recipientOrganization || params.recipientName || (isAr ? 'الجهة المحترمة' : 'Valued Partner');
  const refPart = params.linkedRequestRef ? ` (${params.linkedRequestRef})` : '';
  const coName = params.companyName || (isAr ? 'شركة فلو لاينز لحلول الإمداد والخدمات اللوجستية' : 'FLOW LINES Supply Solutions & Logistics');

  if (!isAr) {
    switch (params.templateType) {
      case 'intro':
        return {
          subject: `Corporate Introduction & Vendor Profile — ${coName}`,
          body: `Dear ${target},\n\nGreetings from ${coName} (Aden HQ, Yemen).\n\nWe are pleased to submit our official corporate profile and express our readiness to support your upcoming procurement, solar energy, technical supplies, and multimodal logistics requirements.\n\nOur operations desk handles end-to-end sourcing, quality verification, and timely regional delivery under strict institutional compliance.\n\nSincerely,\nSaleem Alabsi — CEO`,
        };
      case 'authorization':
        return {
          subject: `Official Authorization for Customs Clearance & Cargo Collection${refPart}`,
          body: `To Whom It May Concern,\n\n${coName} hereby authorizes our appointed logistics representative / ${target} to complete customs clearance formalities, port handling, and cargo release procedures for shipment reference${refPart || ' [Insert BL/AWB]'}.\n\nKindly extend all necessary facilitation in accordance with applicable port and customs regulations.`,
        };
      case 'award':
        return {
          subject: `Notice of Purchase Award & Supply Confirmation${refPart}`,
          body: `Dear ${target},\n\nFollowing our commercial evaluation, we confirm the award and activation of supply execution under reference${refPart}.\n\nPlease proceed according to the approved technical specifications and agreed delivery schedule.`,
        };
      case 'handover':
        return {
          subject: `Final Delivery & Handover Certificate${refPart}`,
          body: `Dear ${target},\n\nThis document certifies the complete delivery, inspection, and formal handover of all contracted goods/services under requisition${refPart} in full compliance with agreed quality standards.`,
        };
      case 'payment_demand':
        return {
          subject: `Formal Payment Settlement Reminder${refPart}`,
          body: `Dear ${target},\n\nWe kindly remind you regarding the settlement of the due invoice balance associated with reference${refPart}. Please remit payment to our official bank account and upload the transfer receipt via the tracking portal.`,
        };
      default:
        return { subject: '', body: '' };
    }
  }

  switch (params.templateType) {
    case 'intro':
      return {
        subject: `خطاب تعريف واعتماد مورد — ${coName}`,
        body: `السادة / ${target} المحترمين،\nتحية طيبة وبعد،،،\n\nتهديكم ${coName} (المقر الرئيسي: خور مكسر، عدن) أطيب التحيات، ويسعدنا تقديم ملف الشركة للتعريف بقدراتنا في التوريد المؤسسي، وحلول الطاقة الشمسية والمعدات الفنية، وخدمات الشحن واللوجستيات المتكاملة.\n\nنلتزم في فلو لاينز بأعلى معايير الدقة الفنية وسرعة التنفيذ وسلاسة الإمداد لجميع الجهات والمنظمات والشركات.\n\nوتفضلوا بقبول فائق الاحترام،،،`,
      };
    case 'authorization':
      return {
        subject: `خطاب تفويض رسمي للتخليص الجمركي واستلام شحنة${refPart}`,
        body: `إلى من يهمه الأمر / إدارة الجمارك والمنافذ المحترمين،\nتحية طيبة وبعد،،،\n\nنفوض نحن ${coName} ممثلنا / السادة ${target} بمتابعة وإنهاء كافة إجراءات التخليص الجمركي وسحب وإخراج الشحنة المرتبطة بالمرجع${refPart || ' [يُذكر رقم البوليصة]'}.\n\nنرجو منكم التفضل بتقديم التسهيلات اللازمة وفق الأنظمة المتبعة، مع خالص الشكر والتقدير.`,
      };
    case 'award':
      return {
        subject: `إشعار ترسية وتعميد توريد رسمي${refPart}`,
        body: `السادة / ${target} المحترمين،\nتحية طيبة وبعد،،،\n\nإشارةً إلى عرضكم المقدم والمعتمد، نؤكد لكم ترسية وتعميد عملية التوريد وفق المرجع${refPart}، ونأمل المباشرة في التجهيز والالتزام بالمواصفات الفنية والجدول الزمني المعتمد.\n\nمع خالص التحية،،،`,
      };
    case 'handover':
      return {
        subject: `محضر استلام وتسليم نهائي للأصناف والمعدات${refPart}`,
        body: `السادة / ${target} المحترمين،\n\nنشهد بأن كافة الأصناف والخدمات المطلوبة ضمن المرجع${refPart} قد تم توريدها وفحصها واستلامها بحالة سليمة ومطابقة تماماً للمواصفات المتعاقد عليها.\n\nيُعتمد هذا المحضر كإبراء تسليم فني رسمي.`,
      };
    case 'payment_demand':
      return {
        subject: `إشعار ومطالبة مالية رسمية بسداد مستحقات${refPart}`,
        body: `السادة / ${target} المحترمين،\nتحية طيبة وبعد،،،\n\nنرجو التكرم بمراجعة وسداد الرصيد المستحق عن الفاتورة المرتبطة بالمرجع${refPart} عبر الحساب البنكي المعتمد للشركة، وتزويدنا بصورة إيصال التحويل لإصدار سند القبض الرسمي فوراً.\n\nشاكرين لكم حسن تعاونكم،،،`,
      };
    default:
      return { subject: '', body: '' };
  }
}

export interface OutboxRegistryEntry {
  id: string;
  docNumber: string;
  docType: 'quotation' | 'purchase_order' | 'invoice' | 'letter';
  partyName: string;
  subjectOrTitle: string;
  amount?: number;
  currency?: string;
  status: string;
  date: string;
  sourceRecord: QuotationRecord | PurchaseOrderRecord | InvoiceRecord | OfficialLetterRecord;
}

export function buildCorrespondenceRegistry(params: {
  quotations: QuotationRecord[];
  purchaseOrders: PurchaseOrderRecord[];
  invoices: InvoiceRecord[];
  letters: OfficialLetterRecord[];
}): OutboxRegistryEntry[] {
  const entries: OutboxRegistryEntry[] = [
    ...(params.letters || []).map((l) => ({
      id: `out-ltr-${l.id}`,
      docNumber: l.letterNumber,
      docType: 'letter' as const,
      partyName: l.recipientOrganization || l.recipientName,
      subjectOrTitle: l.subject,
      status: l.status,
      date: l.issueDate || l.createdAt,
      sourceRecord: l,
    })),
    ...(params.quotations || []).map((q) => ({
      id: `out-qt-${q.id}`,
      docNumber: q.quoteNumber,
      docType: 'quotation' as const,
      partyName: q.recipientCompany || q.recipientName,
      subjectOrTitle: q.items?.[0]?.description || 'Commercial Quotation',
      amount: q.grandTotal,
      currency: q.currency,
      status: q.status,
      date: q.createdAt,
      sourceRecord: q,
    })),
    ...(params.purchaseOrders || []).map((po) => ({
      id: `out-po-${po.id}`,
      docNumber: po.poNumber,
      docType: 'purchase_order' as const,
      partyName: po.supplierName,
      subjectOrTitle: po.items?.[0]?.description || 'Purchase Order',
      amount: po.totalAmount,
      currency: po.currency,
      status: po.status,
      date: po.createdAt,
      sourceRecord: po,
    })),
    ...(params.invoices || []).map((inv) => ({
      id: `out-inv-${inv.id}`,
      docNumber: inv.invoiceNumber,
      docType: 'invoice' as const,
      partyName: inv.recipientCompany || inv.recipientName,
      subjectOrTitle: inv.items?.[0]?.description || 'Commercial Invoice',
      amount: inv.grandTotal,
      currency: inv.currency,
      status: inv.status,
      date: inv.issueDate || inv.createdAt,
      sourceRecord: inv,
    })),
  ];

  return entries.sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
}

export function filterOfficeTasks(
  tasks: OfficeTaskRecord[],
  statusFilter: 'all' | 'open' | 'completed'
): OfficeTaskRecord[] {
  return (tasks || []).filter((t) => {
    if (statusFilter === 'open') return !t.completed;
    if (statusFilter === 'completed') return Boolean(t.completed);
    return true;
  });
}

export function buildDocumentVerificationUrl(docCode: string, origin = 'https://flowlines.pro'): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  return `${cleanOrigin}/?page=verify&doc=${encodeURIComponent(docCode.trim())}`;
}

export interface GlobalSearchHit {
  id: string;
  targetTab:
    | 'inbox'
    | 'customers'
    | 'suppliers'
    | 'quotations'
    | 'purchaseOrders'
    | 'invoices'
    | 'documents'
    | 'operations';
  kindLabelAr: string;
  kindLabelEn: string;
  code: string;
  title: string;
  subtitle: string;
  requestId?: string;
}

export function runGlobalAdminSearch(
  query: string,
  data: {
    requests: ProcurementRequest[];
    customers: CustomerRecord[];
    suppliers: SupplierRecord[];
    quotations: QuotationRecord[];
    invoices: InvoiceRecord[];
    purchaseOrders: PurchaseOrderRecord[];
    letters: OfficialLetterRecord[];
  },
  limit = 16
): GlobalSearchHit[] {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  const hits: GlobalSearchHit[] = [];

  for (const r of data.requests || []) {
    const text = [r.referenceNumber, r.fullName, r.organization, r.email, r.phone, r.city, r.requirements]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    if (text.includes(q)) {
      hits.push({
        id: `req-${r.id}`,
        targetTab: 'inbox',
        kindLabelAr: 'طلب توريد',
        kindLabelEn: 'Request',
        code: r.referenceNumber,
        title: `${r.fullName}${r.organization ? ` · ${r.organization}` : ''}`,
        subtitle: r.requirements,
        requestId: r.id,
      });
    }
  }

  for (const c of data.customers || []) {
    const text = [c.companyName, c.contactName, c.email, c.phone, c.city].filter(Boolean).join(' ').toLowerCase();
    if (text.includes(q)) {
      hits.push({
        id: `cust-${c.id}`,
        targetTab: 'customers',
        kindLabelAr: 'عميل',
        kindLabelEn: 'Customer',
        code: c.phone || c.email,
        title: c.companyName || c.contactName,
        subtitle: `${c.contactName} · ${c.city || ''}`,
      });
    }
  }

  for (const s of data.suppliers || []) {
    const text = [s.referenceNumber, s.companyName, s.contactName, s.city, s.capabilitiesSummary]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    if (text.includes(q)) {
      hits.push({
        id: `sup-${s.id}`,
        targetTab: 'suppliers',
        kindLabelAr: 'مورد',
        kindLabelEn: 'Supplier',
        code: s.referenceNumber,
        title: s.companyName,
        subtitle: `${s.contactName} · ${s.city}`,
      });
    }
  }

  for (const qt of data.quotations || []) {
    const text = [qt.quoteNumber, qt.recipientName, qt.recipientCompany, qt.recipientEmail]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    if (text.includes(q)) {
      hits.push({
        id: `qt-${qt.id}`,
        targetTab: 'quotations',
        kindLabelAr: 'عرض سعر',
        kindLabelEn: 'Quote',
        code: qt.quoteNumber,
        title: qt.recipientCompany || qt.recipientName,
        subtitle: `${qt.grandTotal} ${qt.currency} · ${qt.status}`,
      });
    }
  }

  for (const inv of data.invoices || []) {
    const text = [inv.invoiceNumber, inv.recipientName, inv.recipientCompany]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    if (text.includes(q)) {
      hits.push({
        id: `inv-${inv.id}`,
        targetTab: 'invoices',
        kindLabelAr: 'فاتورة',
        kindLabelEn: 'Invoice',
        code: inv.invoiceNumber,
        title: inv.recipientCompany || inv.recipientName,
        subtitle: `${inv.grandTotal} ${inv.currency} · ${inv.status}`,
      });
    }
  }

  for (const po of data.purchaseOrders || []) {
    const text = [po.poNumber, po.supplierName, po.requestRef].filter(Boolean).join(' ').toLowerCase();
    if (text.includes(q)) {
      hits.push({
        id: `po-${po.id}`,
        targetTab: 'purchaseOrders',
        kindLabelAr: 'أمر شراء',
        kindLabelEn: 'PO',
        code: po.poNumber,
        title: po.supplierName,
        subtitle: `${po.totalAmount} ${po.currency} · ${po.status}`,
      });
    }
  }

  for (const ltr of data.letters || []) {
    const text = [ltr.letterNumber, ltr.subject, ltr.recipientName, ltr.recipientOrganization]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    if (text.includes(q)) {
      hits.push({
        id: `ltr-${ltr.id}`,
        targetTab: 'documents',
        kindLabelAr: 'خطاب رسمي',
        kindLabelEn: 'Letter',
        code: ltr.letterNumber,
        title: ltr.subject,
        subtitle: ltr.recipientOrganization || ltr.recipientName,
      });
    }
  }

  return hits.slice(0, limit);
}

export interface AdminAlertItem {
  id: string;
  severity: 'urgent' | 'warning';
  targetTab: 'inbox' | 'invoices' | 'financeVault';
  titleAr: string;
  titleEn: string;
}

export function collectAdminAlerts(params: {
  requests: Pick<ProcurementRequest, 'id' | 'status' | 'archived' | 'createdAt'>[];
  invoices: Pick<InvoiceRecord, 'id' | 'invoiceNumber' | 'status' | 'dueDate' | 'grandTotal' | 'amountPaid'>[];
  vaultDocs: { id: string; title: string; expiryDate?: string }[];
  nowMs?: number;
}): AdminAlertItem[] {
  const now = params.nowMs ?? Date.now();
  const alerts: AdminAlertItem[] = [];

  const overdueReqs = (params.requests || []).filter((r) => isSlaOverdue(r, now, 24));
  if (overdueReqs.length > 0) {
    alerts.push({
      id: 'alert-sla',
      severity: 'urgent',
      targetTab: 'inbox',
      titleAr: `${overdueReqs.length} طلبات جديدة متأخرة عن الرد (+24 ساعة)`,
      titleEn: `${overdueReqs.length} New requests overdue (+24h SLA)`,
    });
  }

  const overdueInvoices = (params.invoices || []).filter((inv) => {
    if (inv.status === 'Paid' || inv.status === 'Cancelled') return false;
    const dueMs = Date.parse(inv.dueDate || '');
    return Number.isFinite(dueMs) && dueMs < now && (inv.grandTotal || 0) > (inv.amountPaid || 0);
  });
  if (overdueInvoices.length > 0) {
    alerts.push({
      id: 'alert-invoices',
      severity: 'urgent',
      targetTab: 'invoices',
      titleAr: `${overdueInvoices.length} فواتير مستحقة ومتأخرة السداد`,
      titleEn: `${overdueInvoices.length} Overdue unpaid invoices`,
    });
  }

  const thirtyDaysMs = 30 * 86400 * 1000;
  const expiringDocs = (params.vaultDocs || []).filter((doc) => {
    if (!doc.expiryDate) return false;
    const expMs = Date.parse(doc.expiryDate);
    return Number.isFinite(expMs) && expMs - now <= thirtyDaysMs;
  });
  if (expiringDocs.length > 0) {
    alerts.push({
      id: 'alert-vault',
      severity: 'warning',
      targetTab: 'financeVault',
      titleAr: `${expiringDocs.length} وثائق رسمية بالخزنة قاربت الانتهاء`,
      titleEn: `${expiringDocs.length} Vault documents expiring <=30 days`,
    });
  }

  return alerts;
}

export function buildDocumentWhatsAppUrl(params: {
  phone?: string | null;
  docNumber: string;
  docKind: 'quotation' | 'invoice';
  recipientName: string;
  amountFormatted: string;
  verifyUrl?: string;
  isAr?: boolean;
}): string {
  const digits = normalizeWhatsAppDigits(params.phone);
  const isAr = params.isAr !== false;
  const label =
    params.docKind === 'quotation'
      ? isAr
        ? 'عرض السعر التجاري'
        : 'Commercial Quotation'
      : isAr
      ? 'الفاتورة التجارية'
      : 'Commercial Invoice';

  const lines = isAr
    ? [
        `السلام عليكم أ. ${params.recipientName}،`,
        `مرفق تفاصيل ${label} رقم *${params.docNumber}* من شركة فلو لاينز (FLOW LINES).`,
        `القيمة الإجمالية: *${params.amountFormatted}*`,
        params.verifyUrl ? `رابط التحقق الرسمي من الوثيقة:\n${params.verifyUrl}` : '',
        `نسعد بخدمتكم والرد على أي استفسار.`,
      ]
    : [
        `Hello ${params.recipientName},`,
        `Here are the details for ${label} *${params.docNumber}* from FLOW LINES.`,
        `Total Amount: *${params.amountFormatted}*`,
        params.verifyUrl ? `Verify Document Online:\n${params.verifyUrl}` : '',
        `Please let us know if you need any adjustments.`,
      ];

  const encoded = encodeURIComponent(lines.filter(Boolean).join('\n'));
  return digits ? `https://wa.me/${digits}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}


