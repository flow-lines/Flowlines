import type { SupportedLanguage } from './i18nData';
import type { QuotationRecord, InvoiceRecord, ProcurementRequest } from '../types';
import { formatCurrency } from './procurementLogic';

export type InquiryChannel = 'general' | 'procurement' | 'supplier' | 'executive' | 'consultation';

export interface EmailRoutingDecision {
  recipient: string;
  cc?: string;
  departmentLabel: string;
  subject: string;
}

export interface EmailProviderStatus {
  configured: boolean;
  provider: 'smtp' | 'resend' | 'webhook' | 'none';
  fromAddress: string;
  routingDirectory: {
    general: string;
    procurement: string;
    executive: string;
  };
}

export const OFFICIAL_DEPARTMENT_EMAILS = {
  general: 'info@flowlines.pro',
  procurement: 'crm@flowlines.pro',
  executive: 'ceo@flowlines.pro',
} as const;

export function getDepartmentEmail(channel: InquiryChannel): string {
  switch (channel) {
    case 'executive':
      return OFFICIAL_DEPARTMENT_EMAILS.executive;
    case 'procurement':
    case 'supplier':
      return OFFICIAL_DEPARTMENT_EMAILS.procurement;
    case 'consultation':
    case 'general':
    default:
      return OFFICIAL_DEPARTMENT_EMAILS.general;
  }
}

export function buildLocalizedSubject(
  channel: InquiryChannel,
  referenceNumber: string,
  language: SupportedLanguage = 'en'
): string {
  const templates: Record<SupportedLanguage, Record<InquiryChannel, string>> = {
    en: {
      procurement: `FLOW LINES Requisition Confirmation · ${referenceNumber}`,
      supplier: `FLOW LINES Supplier Application Logged · ${referenceNumber}`,
      general: `FLOW LINES Inquiry Received · ${referenceNumber}`,
      consultation: `FLOW LINES Briefing Request · ${referenceNumber}`,
      executive: `FLOW LINES Executive Correspondence · ${referenceNumber}`,
    },
    ar: {
      procurement: `تأكيد استلام طلب توريد فلو لاينز · ${referenceNumber}`,
      supplier: `تسجيل طلب تأهيل مورد فلو لاينز · ${referenceNumber}`,
      general: `تأكيد استلام استفسار فلو لاينز · ${referenceNumber}`,
      consultation: `طلب موعد تنسيق فني فلو لاينز · ${referenceNumber}`,
      executive: `مراسلة مكتب الإدارة التنفيذية · ${referenceNumber}`,
    },
    fr: {
      procurement: `Confirmation de demande FLOW LINES · ${referenceNumber}`,
      supplier: `Dossier fournisseur enregistré FLOW LINES · ${referenceNumber}`,
      general: `Accusé de réception FLOW LINES · ${referenceNumber}`,
      consultation: `Demande d’entretien technique FLOW LINES · ${referenceNumber}`,
      executive: `Correspondance Direction FLOW LINES · ${referenceNumber}`,
    },
    de: {
      procurement: `FLOW LINES Anfragenbestätigung · ${referenceNumber}`,
      supplier: `FLOW LINES Lieferantenregistrierung · ${referenceNumber}`,
      general: `FLOW LINES Eingangsbestätigung · ${referenceNumber}`,
      consultation: `FLOW LINES Terminanfrage · ${referenceNumber}`,
      executive: `FLOW LINES Geschäftsleitung · ${referenceNumber}`,
    },
    zh: {
      procurement: `FLOW LINES 采购需求受理回执 · ${referenceNumber}`,
      supplier: `FLOW LINES 供应商入驻受理回执 · ${referenceNumber}`,
      general: `FLOW LINES 业务咨询受理确认 · ${referenceNumber}`,
      consultation: `FLOW LINES 技术对接预约 · ${referenceNumber}`,
      executive: `FLOW LINES 高管办公室函件 · ${referenceNumber}`,
    },
  };

  const langSet = templates[language] || templates.en;
  return langSet[channel] || langSet.general;
}

export function resolveEmailRouting(
  channel: InquiryChannel,
  referenceNumber: string,
  language: SupportedLanguage = 'en'
): EmailRoutingDecision {
  const recipient = getDepartmentEmail(channel);
  const departmentLabel =
    recipient === OFFICIAL_DEPARTMENT_EMAILS.executive
      ? 'Executive Office'
      : recipient === OFFICIAL_DEPARTMENT_EMAILS.procurement
      ? 'Customer Service & Procurement Desk'
      : 'General Operations Desk';

  return {
    recipient,
    departmentLabel,
    subject: buildLocalizedSubject(channel, referenceNumber, language),
  };
}

export function buildClientConfirmationEmail(params: {
  channel: InquiryChannel;
  referenceNumber: string;
  recipientName: string;
  trackingUrl?: string;
  language?: SupportedLanguage;
}): { subject: string; text: string } {
  const lang = params.language || 'en';
  const subject = buildLocalizedSubject(params.channel, params.referenceNumber, lang);
  const desk = getDepartmentEmail(params.channel);

  if (lang === 'ar') {
    return {
      subject,
      text: [
        `عزيزي/عزيزتي ${params.recipientName}،`,
        '',
        'شكراً لتواصلكم مع شركة فلو لاينز لحلول التوريد والخدمات اللوجستية (FLOW LINES).',
        `تم استلام وتسجيل معاملتكم بنجاح بالرقم المرجعي: ${params.referenceNumber}`,
        `القسم المختص: ${desk}`,
        params.trackingUrl ? `رابط تتبع حالة الطلب: ${params.trackingUrl}` : '',
        '',
        'سيقوم فريق المشتريات والعمليات بمراجعة المتطلبات والتواصل معكم في أقرب وقت.',
        '',
        'مع التحية،',
        'شركة فلو لاينز لحلول التوريد والخدمات اللوجستية',
        'عدن – خور مكسر | +967-773995695 | https://flowlines.pro',
      ]
        .filter(Boolean)
        .join('\n'),
    };
  }

  return {
    subject,
    text: [
      `Dear ${params.recipientName},`,
      '',
      'Thank you for contacting FLOW LINES Supply Solutions & Logistics Services.',
      `Your submission has been logged under Reference Number: ${params.referenceNumber}`,
      `Assigned Operations Desk: ${desk}`,
      params.trackingUrl ? `Track Requisition Status: ${params.trackingUrl}` : '',
      '',
      'Our procurement and logistics team is reviewing your inquiry and will respond promptly.',
      '',
      'Best regards,',
      'FLOW LINES Supply Solutions & Logistics Services',
      'Khormaksar, Aden, Yemen | +967-773995695 | https://flowlines.pro',
    ]
      .filter(Boolean)
      .join('\n'),
  };
}

export function buildQuotationEmail(params: {
  quotation: QuotationRecord;
  language?: 'ar' | 'en';
}): { subject: string; text: string } {
  const { quotation } = params;
  const isAr = params.language === 'ar';
  const linesText = (quotation.items || [])
    .map(
      (it, idx) =>
        `${idx + 1}. ${it.description} — ${it.quantity} ${it.unit} × ${formatCurrency(
          it.unitPrice,
          quotation.currency
        )} = ${formatCurrency(it.lineTotal, quotation.currency)}`
    )
    .join('\n');

  if (isAr) {
    return {
      subject: `عرض سعر رسمي رقم ${quotation.quoteNumber} · فلو لاينز (FLOW LINES)`,
      text: [
        `السادة / ${quotation.recipientCompany || quotation.recipientName} المحترمين،`,
        `عناية: ${quotation.recipientName}`,
        '',
        `يسعدنا تزويدكم بعرض السعر التجاري رقم: ${quotation.quoteNumber}`,
        `صالح حتى تاريخ: ${quotation.validUntil}`,
        '',
        'بنود العرض:',
        linesText,
        '',
        `الشحن واللوجستيات: ${formatCurrency(quotation.shippingCost || 0, quotation.currency)}`,
        `الإجمالي النهائي: ${formatCurrency(quotation.grandTotal, quotation.currency)}`,
        '',
        `شروط السداد: ${quotation.paymentTerms}`,
        '',
        'لتأكيد أمر الشراء أو لأي استفسار يرجى الرد على crm@flowlines.pro أو الاتصال على +967-773995695.',
        'شركة فلو لاينز لحلول التوريد والخدمات اللوجستية — https://flowlines.pro',
      ].join('\n'),
    };
  }

  return {
    subject: `Official Commercial Quotation ${quotation.quoteNumber} · FLOW LINES`,
    text: [
      `Dear ${quotation.recipientName}${quotation.recipientCompany ? ` (${quotation.recipientCompany})` : ''},`,
      '',
      `Please find below Official Commercial Quotation ${quotation.quoteNumber}.`,
      `Valid Until: ${quotation.validUntil}`,
      '',
      'Itemized Scope:',
      linesText,
      '',
      `Freight & Logistics: ${formatCurrency(quotation.shippingCost || 0, quotation.currency)}`,
      `Grand Total: ${formatCurrency(quotation.grandTotal, quotation.currency)}`,
      '',
      `Payment Terms: ${quotation.paymentTerms}`,
      '',
      'To confirm your purchase order or request adjustments, reply to crm@flowlines.pro or call +967-773995695.',
      'FLOW LINES Supply Solutions & Logistics Services — https://flowlines.pro',
    ].join('\n'),
  };
}

export function buildInvoiceEmail(params: {
  invoice: InvoiceRecord;
  language?: 'ar' | 'en';
}): { subject: string; text: string } {
  const { invoice } = params;
  const isAr = params.language === 'ar';
  const balance = Math.max(0, (invoice.grandTotal || 0) - (invoice.amountPaid || 0));

  if (isAr) {
    return {
      subject: `فاتورة تجارية رقم ${invoice.invoiceNumber} · فلو لاينز (FLOW LINES)`,
      text: [
        `السادة / ${invoice.recipientCompany || invoice.recipientName} المحترمين،`,
        '',
        `مرفق تفاصيل الفاتورة رقم: ${invoice.invoiceNumber}`,
        `تاريخ الإصدار: ${invoice.issueDate} | تاريخ الاستحقاق: ${invoice.dueDate}`,
        `إجمالي الفاتورة: ${formatCurrency(invoice.grandTotal, invoice.currency)}`,
        `المبلغ المدفوع: ${formatCurrency(invoice.amountPaid || 0, invoice.currency)}`,
        `الرصيد المستحق: ${formatCurrency(balance, invoice.currency)}`,
        `الحالة الحالية: ${invoice.status}`,
        invoice.notes ? `ملاحظات: ${invoice.notes}` : '',
        '',
        'للاستفسارات المالية يرجى التواصل عبر crm@flowlines.pro أو +967-773995695.',
      ]
        .filter(Boolean)
        .join('\n'),
    };
  }

  return {
    subject: `Commercial Invoice ${invoice.invoiceNumber} · FLOW LINES`,
    text: [
      `Dear ${invoice.recipientName}${invoice.recipientCompany ? ` (${invoice.recipientCompany})` : ''},`,
      '',
      `Please review Invoice ${invoice.invoiceNumber} issued by FLOW LINES.`,
      `Issue Date: ${invoice.issueDate} | Due Date: ${invoice.dueDate}`,
      `Total Amount: ${formatCurrency(invoice.grandTotal, invoice.currency)}`,
      `Amount Paid: ${formatCurrency(invoice.amountPaid || 0, invoice.currency)}`,
      `Balance Due: ${formatCurrency(balance, invoice.currency)}`,
      `Status: ${invoice.status}`,
      invoice.notes ? `Notes: ${invoice.notes}` : '',
      '',
      'For billing inquiries, contact crm@flowlines.pro or +967-773995695.',
    ]
      .filter(Boolean)
      .join('\n'),
  };
}

export function buildRfqEmail(params: {
  request: ProcurementRequest;
  supplierCompany: string;
  customNote?: string;
}): { subject: string; text: string } {
  const { request, supplierCompany, customNote } = params;
  return {
    subject: `Request for Quotation (RFQ) · ${request.referenceNumber} · FLOW LINES`,
    text: [
      `Dear ${supplierCompany} Team,`,
      '',
      `FLOW LINES Procurement Desk invites you to submit a commercial & technical quotation for requisition ${request.referenceNumber}.`,
      '',
      `Category: ${request.serviceId.replace(/_/g, ' ')}`,
      `Destination: ${request.deliveryLocation || `${request.city || ''}, ${request.country || ''}` || 'Aden, Yemen'}`,
      request.quantity ? `Quantity: ${request.quantity} ${request.unitOfMeasurement || 'Units'}` : '',
      request.requiredDeliveryDate ? `Target Delivery Date: ${request.requiredDeliveryDate}` : '',
      '',
      'Technical Specifications & Scope:',
      request.requirements,
      customNote ? `\nProcurement Officer Note:\n${customNote}` : '',
      '',
      'Please send your price schedule, lead time, and technical datasheets to crm@flowlines.pro quoting the reference number above.',
      'FLOW LINES Supply Solutions & Logistics Services | Khormaksar, Aden | +967-773995695',
    ]
      .filter(Boolean)
      .join('\n'),
  };
}

export const DEFAULT_HOSTINGER_SMTP_HOST = 'smtp.hostinger.com';
export const DEFAULT_HOSTINGER_SMTP_PORT = 465;
export const DEFAULT_HOSTINGER_SMTP_USER = 'hi@flowlines.pro';

export function detectEmailProviderStatus(env: Record<string, string | undefined>): EmailProviderStatus {
  const hostValid = !env.SMTP_HOST || !env.SMTP_HOST.startsWith('MY_');
  const userValid = !env.SMTP_USER || !env.SMTP_USER.startsWith('MY_');
  const hasSmtpPass = Boolean(env.SMTP_PASS && !env.SMTP_PASS.startsWith('MY_'));
  const hasSmtp = hostValid && userValid && hasSmtpPass;

  const hasResend = Boolean(env.RESEND_API_KEY && !env.RESEND_API_KEY.startsWith('MY_'));
  const hasWebhook = Boolean(env.EMAIL_WEBHOOK_URL && !env.EMAIL_WEBHOOK_URL.startsWith('MY_'));

  const provider: EmailProviderStatus['provider'] = hasSmtp
    ? 'smtp'
    : hasResend
    ? 'resend'
    : hasWebhook
    ? 'webhook'
    : 'none';

  const resolvedSmtpUser =
    env.SMTP_USER && !env.SMTP_USER.startsWith('MY_')
      ? env.SMTP_USER
      : DEFAULT_HOSTINGER_SMTP_USER;

  const defaultFrom = hasSmtp
    ? `FLOW LINES <${resolvedSmtpUser}>`
    : `FLOW LINES <${OFFICIAL_DEPARTMENT_EMAILS.procurement}>`;

  return {
    configured: hasSmtp || hasResend || hasWebhook,
    provider,
    fromAddress: env.EMAIL_FROM || defaultFrom,
    routingDirectory: {
      general: OFFICIAL_DEPARTMENT_EMAILS.general,
      procurement: OFFICIAL_DEPARTMENT_EMAILS.procurement,
      executive: OFFICIAL_DEPARTMENT_EMAILS.executive,
    },
  };
}
