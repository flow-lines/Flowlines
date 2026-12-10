import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateReferenceNumber,
  validateRequestPayload,
  validateAttachment,
  calculateQuotationTotals,
  canTransitionRequestStatus,
  APPROVED_SERVICE_CATEGORIES,
} from './procurementLogic';

test('generateReferenceNumber creates compliant FLOW LINES reference strings', () => {
  const reqRef = generateReferenceNumber('REQ', '1234');
  assert.match(reqRef, /^FL-REQ-\d{6}-1234$/);

  const qtRef = generateReferenceNumber('QT', '9999');
  assert.match(qtRef, /^FL-QT-\d{6}-9999$/);

  const supRef = generateReferenceNumber('SUP');
  assert.match(supRef, /^FL-SUP-\d{6}-\d{4}$/);
});

test('validateRequestPayload enforces required fields and valid services', () => {
  const invalid = validateRequestPayload({
    fullName: '',
    email: 'bad-email',
    phone: '',
    serviceId: 'unknown_service',
    requirements: 'too short',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.fullName);
  assert.ok(invalid.errors.email);
  assert.ok(invalid.errors.phone);
  assert.ok(invalid.errors.serviceId);
  assert.ok(invalid.errors.requirements);

  const valid = validateRequestPayload({
    fullName: 'Sara Al-Mansoor',
    email: 'procurement@acme-relief.org',
    phone: '+971 50 123 4567',
    serviceId: 'solar_energy',
    requirements: 'Request for 100 hybrid 5kW solar inverters with technical data sheets.',
  });
  assert.equal(valid.valid, true);
  assert.equal(Object.keys(valid.errors).length, 0);
});

test('validateAttachment rejects disallowed extensions and oversized files', () => {
  const exeFile = validateAttachment({ name: 'malware.exe', size: 1024 });
  assert.equal(exeFile.valid, false);
  assert.match(exeFile.error || '', /File extension \.exe is not allowed/);

  const oversized = validateAttachment({ name: 'specs.pdf', size: 20 * 1024 * 1024 });
  assert.equal(oversized.valid, false);
  assert.match(oversized.error || '', /exceeds the 15MB limit/);

  const validPdf = validateAttachment({ name: 'bill_of_quantities.xlsx', size: 500 * 1024 });
  assert.equal(validPdf.valid, true);
});

test('calculateQuotationTotals correctly computes subtotals, line discounts, taxes, and shipping', () => {
  const items = [
    { description: 'Solar Panels 450W', quantity: 10, unitPrice: 150, discountPercent: 10 }, // 1500 - 150 = 1350
    { description: 'Mounting Racks', quantity: 5, unitPrice: 80, discountPercent: 0 }, // 400
  ];
  // Subtotal = 1900
  // Discount = 150
  // Net subtotal = 1750
  // Tax (5%) = 87.5
  // Shipping = 100
  // Grand total = 1750 + 87.5 + 100 = 1937.5

  const result = calculateQuotationTotals(items, 5, 100);
  assert.equal(result.subtotal, 1900);
  assert.equal(result.totalDiscount, 150);
  assert.equal(result.netSubtotal, 1750);
  assert.equal(result.taxAmount, 87.5);
  assert.equal(result.shippingCost, 100);
  assert.equal(result.grandTotal, 1937.5);
});

test('canTransitionRequestStatus validates proper procurement workflow progression', () => {
  assert.equal(canTransitionRequestStatus('New', 'Under Review'), true);
  assert.equal(canTransitionRequestStatus('New', 'Completed'), false);
  assert.equal(canTransitionRequestStatus('Under Review', 'Quotation Preparation'), true);
  assert.equal(canTransitionRequestStatus('Quotation Preparation', 'Quotation Sent'), true);
  assert.equal(canTransitionRequestStatus('Quotation Sent', 'Approved'), true);
  assert.equal(canTransitionRequestStatus('Approved', 'In Progress'), true);
  assert.equal(canTransitionRequestStatus('In Progress', 'Completed'), true);
});

test('APPROVED_SERVICE_CATEGORIES contains all 12 official categories', () => {
  assert.equal(APPROVED_SERVICE_CATEGORIES.length, 12);
});
