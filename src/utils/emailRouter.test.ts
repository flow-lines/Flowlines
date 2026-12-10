import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getDepartmentEmail,
  resolveEmailRouting,
  detectEmailProviderStatus,
  buildClientConfirmationEmail,
  buildQuotationEmail,
  buildInvoiceEmail,
  buildRfqEmail,
  OFFICIAL_DEPARTMENT_EMAILS,
} from './emailRouter';

test('Routes each channel to its official flowlines.pro desk', () => {
  assert.equal(getDepartmentEmail('general'), OFFICIAL_DEPARTMENT_EMAILS.general);
  assert.equal(getDepartmentEmail('consultation'), 'info@flowlines.pro');
  assert.equal(getDepartmentEmail('procurement'), 'crm@flowlines.pro');
  assert.equal(getDepartmentEmail('supplier'), 'crm@flowlines.pro');
  assert.equal(getDepartmentEmail('executive'), 'ceo@flowlines.pro');
});

test('Generates localized confirmation subjects across all 5 languages', () => {
  const langs = ['ar', 'en', 'fr', 'de', 'zh'] as const;
  for (const lang of langs) {
    const decision = resolveEmailRouting('procurement', 'FL-REQ-202612-9001', lang);
    assert.equal(decision.recipient, 'crm@flowlines.pro');
    assert.ok(decision.subject.includes('FL-REQ-202612-9001'));
  }
});

test('Never falsely reports configured status when credentials are absent', () => {
  const unconfigured = detectEmailProviderStatus({});
  assert.equal(unconfigured.configured, false);
  assert.equal(unconfigured.provider, 'none');

  const placeholderEnv = detectEmailProviderStatus({ RESEND_API_KEY: 'MY_RESEND_API_KEY' });
  assert.equal(placeholderEnv.configured, false);

  const liveResend = detectEmailProviderStatus({ RESEND_API_KEY: 're_live_123456789' });
  assert.equal(liveResend.configured, true);
  assert.equal(liveResend.provider, 'resend');

  const placeholderSmtp = detectEmailProviderStatus({
    SMTP_HOST: 'MY_SMTP_HOST',
    SMTP_USER: 'crm@flowlines.pro',
    SMTP_PASS: 'secret',
  });
  assert.equal(placeholderSmtp.configured, false);

  const liveHostingerSmtp = detectEmailProviderStatus({
    SMTP_HOST: 'smtp.hostinger.com',
    SMTP_PORT: '465',
    SMTP_USER: 'crm@flowlines.pro',
    SMTP_PASS: 'app-mail-password',
  });
  assert.equal(liveHostingerSmtp.configured, true);
  assert.equal(liveHostingerSmtp.provider, 'smtp');
  assert.equal(liveHostingerSmtp.fromAddress, 'FLOW LINES <crm@flowlines.pro>');

  const passOnlyHostinger = detectEmailProviderStatus({
    SMTP_PASS: 'hostinger-hi-password',
  });
  assert.equal(passOnlyHostinger.configured, true);
  assert.equal(passOnlyHostinger.provider, 'smtp');
  assert.equal(passOnlyHostinger.fromAddress, 'FLOW LINES <hi@flowlines.pro>');
});

test('Builds client confirmation, quotation, invoice, and supplier RFQ emails cleanly', () => {
  const clientConf = buildClientConfirmationEmail({
    channel: 'procurement',
    referenceNumber: 'FL-REQ-202612-1111',
    recipientName: 'Ahmed',
    trackingUrl: 'https://flowlines.pro/?page=track&ref=FL-REQ-202612-1111',
    language: 'ar',
  });
  assert.ok(clientConf.subject.includes('FL-REQ-202612-1111'));
  assert.ok(clientConf.text.includes('https://flowlines.pro/?page=track&ref=FL-REQ-202612-1111'));

  const quoteMail = buildQuotationEmail({
    quotation: {
      id: 'q1',
      quoteNumber: 'FL-QT-202612-001',
      recipientName: 'Omar',
      recipientEmail: 'omar@example.com',
      currency: 'USD',
      taxRatePercent: 0,
      shippingCost: 100,
      subtotal: 1000,
      discountAmount: 0,
      taxAmount: 0,
      grandTotal: 1100,
      validUntil: '2027-01-01',
      termsAndConditions: 'Standard',
      paymentTerms: '50/50',
      status: 'Draft',
      items: [{ id: '1', description: 'Solar Panel', quantity: 10, unit: 'Units', unitPrice: 100, discountPercent: 0, lineTotal: 1000 }],
      createdAt: '2026-12-01',
      updatedAt: '2026-12-01',
    },
    language: 'en',
  });
  assert.ok(quoteMail.subject.includes('FL-QT-202612-001'));
  assert.ok(quoteMail.text.includes('1,100'));

  const invMail = buildInvoiceEmail({
    invoice: {
      id: 'i1',
      invoiceNumber: 'FL-INV-202612-001',
      recipientName: 'Omar',
      recipientEmail: 'omar@example.com',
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
      createdAt: '2026-12-01',
      updatedAt: '2026-12-01',
    },
    language: 'en',
  });
  assert.ok(invMail.text.includes('$600') || invMail.text.includes('600'));

  const rfq = buildRfqEmail({
    request: {
      id: 'r1',
      referenceNumber: 'FL-REQ-202612-2222',
      fullName: 'Client',
      email: 'c@example.com',
      phone: '+967',
      serviceId: 'solar_energy',
      requirements: '20kW off-grid system',
      status: 'New',
      attachments: [],
      createdAt: '2026-12-01',
      updatedAt: '2026-12-01',
    },
    supplierCompany: 'Atlas Solar',
  });
  assert.ok(rfq.subject.includes('FL-REQ-202612-2222'));
  assert.ok(rfq.text.includes('Atlas Solar'));
});
