import { RequestStatus, ServiceCategoryId } from '../utils/procurementLogic';

export interface ServiceItem {
  id: ServiceCategoryId;
  titleEn: string;
  titleAr: string;
  categoryGroup: 'energy' | 'technical' | 'supplies' | 'logistics';
  overviewEn: string;
  overviewAr: string;
  scopeEn: string;
  scopeAr: string;
  examplesEn: string[];
  examplesAr: string[];
  useCasesEn: string[];
  useCasesAr: string[];
  displayOrder: number;
}

export interface Attachment {
  id: string;
  fileName: string;
  fileSize: number;
  fileType: string;
  downloadUrl?: string;
  uploadedAt: string;
}

export interface RequestActivity {
  id: string;
  requestId: string;
  actorName: string;
  action: string;
  previousStatus: RequestStatus | null;
  newStatus: RequestStatus;
  notes: string;
  createdAt: string;
}

export interface SupplierQuoteEntry {
  id: string;
  supplierId?: string | null;
  supplierName: string;
  currency: string;
  quotedCost: number;
  leadTimeDays?: number | null;
  notes?: string;
  selected?: boolean;
  createdAt: string;
}

export interface DealCosts {
  supplierCost: number;
  freightCost: number;
  customsCost: number;
  otherCost: number;
  currency: string;
  notes?: string;
}

export interface ClientFeedbackEntry {
  action: 'Approved' | 'Revision Requested';
  note?: string;
  submittedAt: string;
}

export interface ProcurementRequest {
  id: string;
  referenceNumber: string;
  customerId?: string;
  fullName: string;
  email: string;
  phone: string;
  organization?: string;
  serviceId: ServiceCategoryId;
  requirements: string;
  country?: string;
  city?: string;
  deliveryLocation?: string;
  quantity?: number | null;
  unitOfMeasurement?: string;
  requiredDeliveryDate?: string | null;
  estimatedBudget?: number | null;
  additionalInstructions?: string;
  status: RequestStatus;
  assignedTo?: string | null;
  assignedToName?: string;
  internalNotes?: string;
  sourceChannel?: 'website' | 'whatsapp' | 'phone' | 'direct';
  followUpAt?: string | null;
  followUpNote?: string;
  supplierQuotes?: SupplierQuoteEntry[];
  dealCosts?: DealCosts | null;
  clientFeedback?: ClientFeedbackEntry | null;
  isRead?: boolean;
  starred?: boolean;
  archived?: boolean;
  attachments: Attachment[];
  createdAt: string;
  updatedAt: string;
}

export interface SupplierDocument {
  id: string;
  documentTitle: string;
  fileName: string;
  fileSize: number;
  downloadUrl?: string;
  uploadedAt: string;
}

export interface SupplierRecord {
  id: string;
  referenceNumber: string;
  companyName: string;
  contactName: string;
  email: string;
  phone: string;
  country: string;
  city: string;
  website?: string;
  businessCategories: string[];
  capabilitiesSummary: string;
  status: 'Pending Review' | 'Under Assessment' | 'Approved' | 'Suspended' | 'Rejected';
  reviewNotes?: string;
  rating?: number;
  paymentTerms?: string;
  leadTimeDays?: number | null;
  isRead?: boolean;
  starred?: boolean;
  archived?: boolean;
  documents: SupplierDocument[];
  createdAt: string;
  updatedAt: string;
}

export interface QuotationLineItem {
  id: string;
  description: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  discountPercent: number;
  lineTotal: number;
}

export interface QuotationRecord {
  id: string;
  quoteNumber: string;
  requestId?: string | null;
  customerId?: string | null;
  recipientName: string;
  recipientEmail: string;
  recipientCompany?: string;
  currency: string;
  taxRatePercent: number;
  shippingCost: number;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  grandTotal: number;
  validUntil: string;
  termsAndConditions: string;
  paymentTerms: string;
  status: 'Draft' | 'Sent' | 'Approved' | 'Revision Requested' | 'Rejected' | 'Expired';
  items: QuotationLineItem[];
  createdAt: string;
  updatedAt: string;
}

export interface PaymentReceiptRecord {
  id: string;
  receiptNumber: string;
  amount: number;
  method: string;
  reference?: string;
  paidAt: string;
  notes?: string;
}

export interface InvoiceRecord {
  id: string;
  invoiceNumber: string;
  quotationId?: string | null;
  requestId?: string | null;
  customerId?: string | null;
  recipientName: string;
  recipientEmail: string;
  recipientCompany?: string;
  currency: string;
  subtotal: number;
  taxAmount: number;
  shippingCost: number;
  grandTotal: number;
  amountPaid: number;
  issueDate: string;
  dueDate: string;
  status: 'Draft' | 'Issued' | 'Paid' | 'Partially Paid' | 'Overdue' | 'Cancelled';
  paymentReference?: string;
  notes?: string;
  payments?: PaymentReceiptRecord[];
  items: { description: string; quantity: number; unit: string; unitPrice: number; lineTotal: number }[];
  createdAt: string;
  updatedAt: string;
}

export interface PurchaseOrderRecord {
  id: string;
  poNumber: string;
  requestId?: string | null;
  requestRef?: string | null;
  supplierId?: string | null;
  supplierName: string;
  supplierEmail?: string;
  supplierPhone?: string;
  currency: string;
  totalAmount: number;
  expectedDeliveryDate?: string;
  deliveryAddress?: string;
  paymentTerms?: string;
  notes?: string;
  status: 'Draft' | 'Issued' | 'Confirmed' | 'Delivered' | 'Cancelled';
  items: { description: string; quantity: number; unit: string; unitPrice: number; lineTotal: number }[];
  createdAt: string;
  updatedAt: string;
}

export interface CatalogItemRecord {
  id: string;
  title: string;
  category?: string;
  unit: string;
  defaultUnitPrice: number;
  currency: string;
  notes?: string;
  createdAt: string;
}

export interface CustomerRecord {
  id: string;
  companyName?: string;
  organizationType: string;
  contactName: string;
  email: string;
  phone: string;
  country?: string;
  city?: string;
  address?: string;
  commercialRegistration?: string;
  taxId?: string;
  authorizedPerson?: string;
  notes?: string;
  documents?: Attachment[];
  starred?: boolean;
  requestCount?: number;
  latestRequestDate?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface PhonebookContact {
  id: string;
  name: string;
  organization?: string;
  category:
    | 'customs_broker'
    | 'shipping_agent'
    | 'driver_logistics'
    | 'bank_exchange'
    | 'maintenance_tech'
    | 'government_partner'
    | 'client'
    | 'supplier'
    | 'other';
  phone: string;
  whatsapp?: string;
  email?: string;
  city?: string;
  country?: string;
  notes?: string;
  favorite?: boolean;
  source?: 'manual' | 'customer' | 'supplier';
  createdAt: string;
  updatedAt?: string;
}

export interface OfficialLetterRecord {
  id: string;
  letterNumber: string;
  templateType: 'intro' | 'authorization' | 'award' | 'handover' | 'payment_demand' | 'custom';
  direction: 'outgoing' | 'incoming';
  recipientName: string;
  recipientOrganization?: string;
  recipientEmail?: string;
  subject: string;
  body: string;
  linkedRequestRef?: string;
  issueDate: string;
  status: 'Draft' | 'Issued' | 'Archived';
  attachment?: Attachment | null;
  createdAt: string;
  updatedAt: string;
}

export interface OfficeTaskRecord {
  id: string;
  title: string;
  category: 'follow_up' | 'customs' | 'finance' | 'sourcing' | 'admin';
  priority: 'high' | 'medium' | 'low';
  dueDate?: string;
  linkedRef?: string;
  notes?: string;
  completed: boolean;
  completedAt?: string | null;
  createdAt: string;
}

export interface ShipmentTrackingRecord {
  id: string;
  shipmentNumber: string;
  requestId?: string | null;
  requestRef?: string | null;
  clientName?: string;
  carrierName: string;
  mode: 'sea' | 'air' | 'land';
  trackingCode: string;
  origin: string;
  destination: string;
  stage: 'Booked' | 'In Transit' | 'Port Clearance' | 'Customs Released' | 'Out for Delivery' | 'Delivered';
  etaDate?: string;
  notes?: string;
  showOnClientTrack?: boolean;
  updatedAt: string;
  createdAt: string;
}

export interface CompanyExpenseRecord {
  id: string;
  expenseNumber: string;
  title: string;
  category:
    | 'logistics_freight'
    | 'customs_clearance'
    | 'bank_fees'
    | 'office_hosting'
    | 'marketing'
    | 'travel_field'
    | 'other';
  amount: number;
  currency: string;
  expenseDate: string;
  linkedRequestRef?: string;
  vendorOrPayee?: string;
  notes?: string;
  receiptAttachment?: Attachment | null;
  createdAt: string;
}

export interface CompanyVaultDocument {
  id: string;
  title: string;
  docCategory: 'registration' | 'tax_compliance' | 'profile_kit' | 'banking' | 'certificate' | 'contract_template';
  referenceCode?: string;
  expiryDate?: string;
  notes?: string;
  attachment?: Attachment | null;
  createdAt: string;
}

export interface CompanySettings {
  id: number;
  companyName: string;
  taglineEn: string;
  taglineAr: string;
  contactEmail: string;
  procurementEmail: string;
  phone: string;
  headquartersCountry: string;
  headquartersCity: string;
  address: string;
  maxAttachmentSizeMb: number;
  emailDeliveryEnabled: boolean;
  emailProviderConfigured: boolean;
  emailProviderType: string;
  operationalNoticeEn: string;
  operationalNoticeAr: string;
  bankDetails?: string;
  officialSealText?: string;
  commercialRegistration?: string;
  taxId?: string;
  websiteUrl?: string;
  telegramEnabled?: boolean;
  telegramChatId?: string;
  telegramBotTokenConfigured?: boolean;
  telegramBotToken?: string;
}

export interface CMSContent {
  hero: {
    badgeEn: string;
    badgeAr: string;
    titleEn: string;
    titleAr: string;
    descriptionEn: string;
    descriptionAr: string;
    ctaPrimaryEn: string;
    ctaPrimaryAr: string;
    ctaSecondaryEn: string;
    ctaSecondaryAr: string;
  };
  about: {
    headingEn: string;
    headingAr: string;
    overviewEn: string;
    overviewAr: string;
    missionEn: string;
    missionAr: string;
    principlesEn: { title: string; desc: string }[];
    principlesAr: { title: string; desc: string }[];
  };
  workflow: {
    titleEn: string;
    titleAr: string;
    subtitleEn: string;
    subtitleAr: string;
    stepsEn: { step: string; title: string; desc: string }[];
    stepsAr: { step: string; title: string; desc: string }[];
  };
  audiences: {
    id: string;
    titleEn: string;
    titleAr: string;
    descEn: string;
    descAr: string;
  }[];
}

export interface ContactMessageRecord {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  serviceInterest?: string;
  routedTo?: string;
  status: string;
  internalNotes?: string;
  isRead?: boolean;
  starred?: boolean;
  archived?: boolean;
  createdAt: string;
}

export interface AdminUser {
  id: string;
  email?: string;
  fullName: string;
  role: 'admin';
}
