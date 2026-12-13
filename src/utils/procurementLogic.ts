/**
 * Pure procurement business logic for FLOW LINES Supply Solutions & Logistics
 * Unit tested via node:test without UI or DOM dependencies
 */

export const APPROVED_SERVICE_CATEGORIES = [
  'solar_energy',
  'air_conditioning_refrigeration',
  'electrical_supplies',
  'maintenance_installation',
  'electronic_devices',
  'digital_systems',
  'stationery_printing',
  'food_supplies',
  'cleaning_disinfection',
  'air_freight',
  'sea_freight',
  'land_transportation',
] as const;

export type ServiceCategoryId = (typeof APPROVED_SERVICE_CATEGORIES)[number];

export const ALLOWED_FILE_EXTENSIONS = [
  'pdf',
  'doc',
  'docx',
  'xls',
  'xlsx',
  'csv',
  'jpg',
  'jpeg',
  'png',
  'webp',
  'txt',
  'zip',
] as const;

export const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15MB default limit

export type RequestStatus =
  | 'New'
  | 'Under Review'
  | 'Awaiting Information'
  | 'Quotation Preparation'
  | 'Quotation Sent'
  | 'Approved'
  | 'In Progress'
  | 'Completed'
  | 'Cancelled'
  | 'Rejected';

/**
 * Generates a standard FLOW LINES reference code.
 * Example: FL-REQ-202611-8421
 */
export function generateReferenceNumber(
  prefix: 'REQ' | 'QT' | 'SUP' | 'INV' | 'PO' | 'RCP' | 'LTR' | 'SHP' | 'EXP',
  randomSuffix?: string
): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const code = randomSuffix || Math.floor(1000 + Math.random() * 9000).toString();
  return `FL-${prefix}-${year}${month}-${code}`;
}

/**
 * Validates request input fields.
 */
export function validateRequestPayload(payload: {
  fullName?: string;
  email?: string;
  phone?: string;
  serviceId?: string;
  requirements?: string;
}): { valid: boolean; errors: Record<string, string> } {
  const errors: Record<string, string> = {};

  if (!payload.fullName || payload.fullName.trim().length < 2) {
    errors.fullName = 'Full Name is required (minimum 2 characters)';
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!payload.email || !emailRegex.test(payload.email.trim())) {
    errors.email = 'Valid corporate or institutional email address is required';
  }

  if (!payload.phone || payload.phone.trim().length < 6) {
    errors.phone = 'Valid contact phone number is required';
  }

  if (!payload.serviceId || !APPROVED_SERVICE_CATEGORIES.includes(payload.serviceId as ServiceCategoryId)) {
    errors.serviceId = 'Please select a valid official FLOW LINES service category';
  }

  if (!payload.requirements || payload.requirements.trim().length < 10) {
    errors.requirements = 'Detailed description of requirements is required (minimum 10 characters)';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Validates file attachments against allowed extensions and file size limits.
 */
export function validateAttachment(file: { name: string; size: number }): { valid: boolean; error?: string } {
  if (!file.name) {
    return { valid: false, error: 'File name is missing' };
  }

  const parts = file.name.split('.');
  if (parts.length < 2) {
    return { valid: false, error: 'File has no extension' };
  }

  const ext = parts.pop()?.toLowerCase();
  if (!ext || !ALLOWED_FILE_EXTENSIONS.includes(ext as any)) {
    return {
      valid: false,
      error: `File extension .${ext} is not allowed. Supported formats: ${ALLOWED_FILE_EXTENSIONS.join(', ')}`,
    };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: `File size exceeds the 15MB limit (${(file.size / (1024 * 1024)).toFixed(1)}MB)`,
    };
  }

  return { valid: true };
}

export interface QuotationLineItem {
  id?: string;
  description: string;
  quantity: number;
  unitPrice: number;
  unit?: string;
  discountPercent?: number;
}

export interface QuotationCalculationResult {
  subtotal: number;
  totalDiscount: number;
  netSubtotal: number;
  taxAmount: number;
  shippingCost: number;
  grandTotal: number;
}

/**
 * Calculates accurate quotation totals with rounding to 2 decimal places.
 */
export function calculateQuotationTotals(
  items: QuotationLineItem[],
  taxRatePercent: number = 0,
  shippingCost: number = 0
): QuotationCalculationResult {
  let subtotal = 0;
  let totalDiscount = 0;

  for (const item of items) {
    const qty = Math.max(0, Number(item.quantity) || 0);
    const price = Math.max(0, Number(item.unitPrice) || 0);
    const lineGross = qty * price;
    const discountRate = Math.min(100, Math.max(0, Number(item.discountPercent) || 0)) / 100;
    const lineDiscount = lineGross * discountRate;

    subtotal += lineGross;
    totalDiscount += lineDiscount;
  }

  subtotal = Math.round(subtotal * 100) / 100;
  totalDiscount = Math.round(totalDiscount * 100) / 100;
  const netSubtotal = Math.round((subtotal - totalDiscount) * 100) / 100;

  const validTaxRate = Math.max(0, Number(taxRatePercent) || 0) / 100;
  const taxAmount = Math.round(netSubtotal * validTaxRate * 100) / 100;
  const validShipping = Math.round(Math.max(0, Number(shippingCost) || 0) * 100) / 100;

  const grandTotal = Math.round((netSubtotal + taxAmount + validShipping) * 100) / 100;

  return {
    subtotal,
    totalDiscount,
    netSubtotal,
    taxAmount,
    shippingCost: validShipping,
    grandTotal,
  };
}

/**
 * State machine validation for procurement request statuses.
 */
export function canTransitionRequestStatus(current: RequestStatus, next: RequestStatus): boolean {
  if (current === next) return true;

  // Terminal states cannot transition back to active unless explicitly reopened
  if (current === 'Completed') {
    return next === 'Under Review'; // Allow reopening if needed
  }
  if (current === 'Cancelled' || current === 'Rejected') {
    return next === 'Under Review'; // Allow reopening for reassessment
  }

  const validTransitions: Record<RequestStatus, RequestStatus[]> = {
    'New': ['Under Review', 'Cancelled', 'Rejected'],
    'Under Review': ['Awaiting Information', 'Quotation Preparation', 'Cancelled', 'Rejected'],
    'Awaiting Information': ['Under Review', 'Quotation Preparation', 'Cancelled', 'Rejected'],
    'Quotation Preparation': ['Quotation Sent', 'Under Review', 'Cancelled', 'Rejected'],
    'Quotation Sent': ['Approved', 'Quotation Preparation', 'Cancelled', 'Rejected'],
    'Approved': ['In Progress', 'Cancelled'],
    'In Progress': ['Completed', 'Cancelled'],
    'Completed': ['Under Review'],
    'Cancelled': ['Under Review'],
    'Rejected': ['Under Review'],
  };

  return validTransitions[current]?.includes(next) ?? false;
}

/**
 * Currency formatter with support for USD, EUR, SAR, AED, etc.
 */
export function formatCurrency(amount: number, currency: string = 'USD'): string {
  const validAmount = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency.toUpperCase(),
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(validAmount);
}
