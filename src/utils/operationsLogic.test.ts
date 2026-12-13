import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateDealProfitability,
  isSlaOverdue,
  isFollowUpDue,
  buildClientWhatsAppUrl,
  buildBlindSupplierRfqText,
  summarizeInvoicePayments,
  filterSuppliersList,
  calculateCustomerStatement,
  calculateNetCashflow,
  buildUnifiedPhonebookList,
  filterPhonebookContacts,
  buildOfficialLetterTemplate,
  buildCorrespondenceRegistry,
  buildDocumentVerificationUrl,
} from './operationsLogic';
import type {
  CustomerRecord,
  InvoiceRecord,
  OfficialLetterRecord,
  ProcurementRequest,
  PurchaseOrderRecord,
  QuotationRecord,
  SupplierRecord,
} from '../types';

test('calculateDealProfitability computes totalCost, netProfit, and marginPercent', () => {
  const result = calculateDealProfitability(10000, {
    supplierCost: 6200,
    freightCost: 800,
    customsCost: 350,
    otherCost: 150,
  });
  assert.equal(result.totalCost, 7500);
  assert.equal(result.netProfit, 2500);
  assert.equal(result.marginPercent, 25);
});

test('isSlaOverdue flags unreviewed New requests older than 24 hours', () => {
  const now = Date.parse('2026-12-12T12:00:00Z');
  assert.equal(
    isSlaOverdue({ status: 'New', archived: false, createdAt: '2026-12-11T10:00:00Z' }, now, 24),
    true
  );
  assert.equal(
    isSlaOverdue({ status: 'New', archived: false, createdAt: '2026-12-12T06:00:00Z' }, now, 24),
    false
  );
  assert.equal(
    isSlaOverdue({ status: 'Under Review', archived: false, createdAt: '2026-12-01T10:00:00Z' }, now, 24),
    false
  );
  assert.equal(
    isSlaOverdue({ status: 'New', archived: true, createdAt: '2026-12-01T10:00:00Z' }, now, 24),
    false
  );
});

test('isFollowUpDue detects past and today reminders', () => {
  const now = Date.parse('2026-12-12T10:00:00Z');
  assert.equal(isFollowUpDue('2026-12-11', now), true);
  assert.equal(isFollowUpDue('2026-12-12', now), true);
  assert.equal(isFollowUpDue('2026-12-15', now), false);
  assert.equal(isFollowUpDue(null, now), false);
});

test('buildClientWhatsAppUrl normalizes phone and embeds reference and tracking URL', () => {
  const url = buildClientWhatsAppUrl({
    phone: '+967-773-995-695',
    clientName: 'خالد',
    referenceNumber: 'FL-REQ-202612-1001',
    trackingUrl: 'https://flowlines.pro/?page=track&ref=FL-REQ-202612-1001',
    isAr: true,
  });
  assert.ok(url.startsWith('https://wa.me/967773995695?text='));
  assert.ok(decodeURIComponent(url).includes('FL-REQ-202612-1001'));
});

test('buildBlindSupplierRfqText generates technical RFQ without leaking client details', () => {
  const text = buildBlindSupplierRfqText({
    referenceNumber: 'FL-REQ-202612-9001',
    serviceTitle: 'أنظمة الطاقة الشمسية',
    requirements: '100 ألواح شمسية 550W',
    quantity: 100,
    unitOfMeasurement: 'Units',
    deliveryCity: 'Aden',
    deliveryCountry: 'Yemen',
    isAr: true,
  });
  assert.ok(text.includes('FL-REQ-202612-9001'));
  assert.ok(text.includes('100 ألواح شمسية 550W'));
  assert.ok(text.includes('Aden / Yemen'));
});

test('summarizeInvoicePayments recalculates paid amount, balance, and status', () => {
  const partial = summarizeInvoicePayments([{ amount: 1500 }, { amount: 500 }], 5000, 'Issued');
  assert.equal(partial.amountPaid, 2000);
  assert.equal(partial.remainingBalance, 3000);
  assert.equal(partial.recommendedStatus, 'Partially Paid');

  const full = summarizeInvoicePayments([{ amount: 2000 }, { amount: 3000 }], 5000, 'Partially Paid');
  assert.equal(full.amountPaid, 5000);
  assert.equal(full.remainingBalance, 0);
  assert.equal(full.recommendedStatus, 'Paid');
});

test('filterSuppliersList searches by city, name, and filters by category/status', () => {
  const sample: SupplierRecord[] = [
    {
      id: 's1',
      referenceNumber: 'FL-SUP-1',
      companyName: 'Aden Solar Hub',
      contactName: 'Ali',
      email: 'a@b.com',
      phone: '123',
      country: 'Yemen',
      city: 'Aden',
      businessCategories: ['solar_energy'],
      capabilitiesSummary: 'Inverters & Panels',
      status: 'Approved',
      documents: [],
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 's2',
      referenceNumber: 'FL-SUP-2',
      companyName: 'Gulf Cold Freight',
      contactName: 'Sara',
      email: 's@g.com',
      phone: '456',
      country: 'UAE',
      city: 'Dubai',
      businessCategories: ['sea_freight'],
      capabilitiesSummary: 'Reefer containers',
      status: 'Pending Review',
      documents: [],
      createdAt: '',
      updatedAt: '',
    },
  ];
  assert.equal(filterSuppliersList(sample, 'aden', 'all', 'all').length, 1);
  assert.equal(filterSuppliersList(sample, '', 'sea_freight', 'all').length, 1);
  assert.equal(filterSuppliersList(sample, '', 'all', 'Approved').length, 1);
});

test('calculateCustomerStatement sums customer invoices excluding cancelled', () => {
  const customer: CustomerRecord = {
    id: 'c1',
    companyName: 'Aid Bureau',
    organizationType: 'ngo',
    contactName: 'Nadia',
    email: 'n@aid.org',
    phone: '777',
    createdAt: '',
  };
  const invoices: InvoiceRecord[] = [
    {
      id: 'i1',
      invoiceNumber: 'FL-INV-1',
      customerId: 'c1',
      recipientName: 'Nadia',
      recipientEmail: 'n@aid.org',
      currency: 'USD',
      subtotal: 1000,
      taxAmount: 0,
      shippingCost: 0,
      grandTotal: 1000,
      amountPaid: 400,
      issueDate: '2026-12-01',
      dueDate: '2026-12-30',
      status: 'Partially Paid',
      items: [],
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'i2',
      invoiceNumber: 'FL-INV-2',
      customerId: 'c1',
      recipientName: 'Nadia',
      recipientEmail: 'n@aid.org',
      currency: 'USD',
      subtotal: 500,
      taxAmount: 0,
      shippingCost: 0,
      grandTotal: 500,
      amountPaid: 0,
      issueDate: '2026-12-02',
      dueDate: '2026-12-30',
      status: 'Cancelled',
      items: [],
      createdAt: '',
      updatedAt: '',
    },
  ];
  const st = calculateCustomerStatement(customer, invoices, [] as ProcurementRequest[]);
  assert.equal(st.customerInvoices.length, 1);
  assert.equal(st.totalBilled, 1000);
  assert.equal(st.totalPaid, 400);
  assert.equal(st.outstandingBalance, 600);
});

test('calculateNetCashflow subtracts deal costs and operating expenses from collected revenue', () => {
  const cf = calculateNetCashflow({
    totalCollected: 12000,
    totalDealCosts: 7000,
    expenses: [{ amount: 550 }, { amount: 250 }],
  });
  assert.equal(cf.totalOperatingExpenses, 800);
  assert.equal(cf.netCashflow, 4200);
});

test('buildUnifiedPhonebookList merges manual, customer, and supplier contacts with filtering', () => {
  const unified = buildUnifiedPhonebookList({
    manualContacts: [
      {
        id: 'pb-1',
        name: 'أحمد المخلص',
        organization: 'مكتب ميناء عدن للتخليص',
        category: 'customs_broker',
        phone: '+967770001122',
        city: 'Aden',
        favorite: true,
        createdAt: '',
      },
    ],
    customers: [
      {
        id: 'c1',
        companyName: 'Aid Org',
        organizationType: 'ngo',
        contactName: 'Nadia',
        email: 'n@aid.org',
        phone: '111',
        city: 'Amman',
        createdAt: '',
      },
    ],
    suppliers: [
      {
        id: 's1',
        referenceNumber: 'FL-SUP-1',
        companyName: 'Solar Hub',
        contactName: 'Tariq',
        email: 't@solar.com',
        phone: '222',
        country: 'Yemen',
        city: 'Aden',
        businessCategories: ['solar_energy'],
        capabilitiesSummary: 'PV',
        status: 'Approved',
        documents: [],
        createdAt: '',
        updatedAt: '',
      },
    ],
  });
  assert.equal(unified.length, 3);
  assert.equal(filterPhonebookContacts(unified, 'عدن', 'customs_broker').length, 1);
  assert.equal(filterPhonebookContacts(unified, '', 'favorites').length, 1);
});

test('buildOfficialLetterTemplate & buildCorrespondenceRegistry & QR URL produce valid outputs', () => {
  const tpl = buildOfficialLetterTemplate({
    templateType: 'authorization',
    recipientOrganization: 'شركة الملاحة البحرية',
    linkedRequestRef: 'FL-REQ-202612-001',
    isAr: true,
  });
  assert.ok(tpl.subject.includes('FL-REQ-202612-001'));
  assert.ok(tpl.body.includes('شركة الملاحة البحرية'));

  const outbox = buildCorrespondenceRegistry({
    quotations: [{ id: 'q1', quoteNumber: 'FL-QT-1', recipientName: 'A', recipientEmail: 'a@b.c', currency: 'USD', taxRatePercent: 0, shippingCost: 0, subtotal: 10, discountAmount: 0, taxAmount: 0, grandTotal: 10, validUntil: '', termsAndConditions: '', paymentTerms: '', status: 'Sent', items: [], createdAt: '2026-12-01T00:00:00Z', updatedAt: '' } as QuotationRecord],
    purchaseOrders: [{ id: 'p1', poNumber: 'FL-PO-1', supplierName: 'B', currency: 'USD', totalAmount: 5, status: 'Issued', items: [], createdAt: '2026-12-02T00:00:00Z', updatedAt: '' } as PurchaseOrderRecord],
    invoices: [],
    letters: [{ id: 'l1', letterNumber: 'FL-LTR-1', templateType: 'intro', direction: 'outgoing', recipientName: 'C', subject: 'Intro', body: 'Hello', issueDate: '2026-12-03', status: 'Issued', createdAt: '2026-12-03T00:00:00Z', updatedAt: '' } as OfficialLetterRecord],
  });
  assert.equal(outbox.length, 3);
  assert.equal(outbox[0].docNumber, 'FL-LTR-1');
  assert.equal(buildDocumentVerificationUrl('FL-QT-202611-7014', 'https://flowlines.pro'), 'https://flowlines.pro/?page=verify&doc=FL-QT-202611-7014');
});

import {
  runGlobalAdminSearch,
  collectAdminAlerts,
  buildDocumentWhatsAppUrl,
} from './operationsLogic';

test('runGlobalAdminSearch finds matching entities across requests, customers, invoices, and letters', () => {
  const hits = runGlobalAdminSearch('aden', {
    requests: [
      {
        id: 'r1',
        referenceNumber: 'FL-REQ-99',
        fullName: 'Tariq',
        email: 't@x.com',
        phone: '123',
        city: 'Aden',
        serviceId: 'solar_energy',
        requirements: '50kW PV array',
        status: 'New',
        attachments: [],
        createdAt: '',
        updatedAt: '',
      } as ProcurementRequest,
    ],
    customers: [
      {
        id: 'c1',
        companyName: 'Aden Port Corp',
        organizationType: 'government',
        contactName: 'Faisal',
        email: 'f@port.ye',
        phone: '777',
        createdAt: '',
      } as CustomerRecord,
    ],
    suppliers: [],
    quotations: [],
    invoices: [],
    purchaseOrders: [],
    letters: [],
  });
  assert.equal(hits.length, 2);
  assert.equal(hits[0].targetTab, 'inbox');
  assert.equal(hits[1].targetTab, 'customers');
});

test('collectAdminAlerts surfaces SLA overdue requests, overdue invoices, and expiring vault docs', () => {
  const now = Date.parse('2026-12-12T12:00:00Z');
  const alerts = collectAdminAlerts({
    requests: [{ id: 'r1', status: 'New', archived: false, createdAt: '2026-12-10T00:00:00Z' }],
    invoices: [{ id: 'i1', invoiceNumber: 'FL-INV-1', status: 'Issued', dueDate: '2026-12-01', grandTotal: 1000, amountPaid: 0 }],
    vaultDocs: [{ id: 'v1', title: 'CR', expiryDate: '2026-12-25' }],
    nowMs: now,
  });
  assert.equal(alerts.length, 3);
  assert.ok(alerts.some((a) => a.id === 'alert-sla'));
  assert.ok(alerts.some((a) => a.id === 'alert-invoices'));
  assert.ok(alerts.some((a) => a.id === 'alert-vault'));

  const wa = buildDocumentWhatsAppUrl({
    phone: '+967 773 995 695',
    docNumber: 'FL-QT-2026-10',
    docKind: 'quotation',
    recipientName: 'محمد',
    amountFormatted: '$2,500.00',
    verifyUrl: 'https://flowlines.pro/?page=verify&doc=FL-QT-2026-10',
    isAr: true,
  });
  assert.ok(wa.startsWith('https://wa.me/967773995695?text='));
  assert.ok(decodeURIComponent(wa).includes('FL-QT-2026-10'));
});


