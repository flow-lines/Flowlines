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
  status: 'Draft' | 'Sent' | 'Approved' | 'Rejected' | 'Expired';
  items: QuotationLineItem[];
  createdAt: string;
  updatedAt: string;
}

export interface InvoiceRecord {
  id: string;
  invoiceNumber: string;
  quotationId?: string | null;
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
  items: { description: string; quantity: number; unit: string; unitPrice: number; lineTotal: number }[];
  createdAt: string;
  updatedAt: string;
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
  requestCount?: number;
  latestRequestDate?: string;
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
