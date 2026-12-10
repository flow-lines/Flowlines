import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {
  sanitizeFileName,
  resolveSafeUploadPath,
  parseAndValidateUpload,
  resolveUserRole,
  redactPublicRequest,
} from './serverSecurity';

test('sanitizeFileName strips path traversal and keeps safe characters', () => {
  assert.equal(sanitizeFileName('../../etc/passwd'), 'passwd');
  assert.equal(sanitizeFileName('BOQ Solar Project (2026).pdf'), 'BOQ_Solar_Project__2026_.pdf');
});

test('resolveSafeUploadPath blocks directory escape attempts', () => {
  const baseDir = '/tmp/flowlines-uploads';
  assert.equal(resolveSafeUploadPath(baseDir, '../secret.json'), null);
  assert.equal(resolveSafeUploadPath(baseDir, 'sub/file.pdf'), null);
  assert.equal(resolveSafeUploadPath(baseDir, 'file\0.pdf'), null);

  const validPath = resolveSafeUploadPath(baseDir, 'att-123-specs.pdf');
  assert.equal(validPath, path.resolve(baseDir, 'att-123-specs.pdf'));
});

test('parseAndValidateUpload rejects disallowed extensions and empty content', () => {
  const badExt = parseAndValidateUpload({
    fileName: 'malware.exe',
    contentBase64: Buffer.from('MZ').toString('base64'),
  });
  assert.equal(badExt.valid, false);

  const empty = parseAndValidateUpload({
    fileName: 'boq.pdf',
    contentBase64: '',
  });
  assert.equal(empty.valid, false);

  const good = parseAndValidateUpload({
    fileName: 'Clinic Specs.pdf',
    contentBase64: Buffer.from('%PDF-1.4 mock content').toString('base64'),
  });
  assert.equal(good.valid, true);
  assert.equal(good.safeName, 'Clinic_Specs.pdf');
  assert.ok(good.buffer && good.buffer.length > 0);
});

test('resolveUserRole enforces email_verified and authorizes owner/staff roster', () => {
  const roster = [
    { id: 'u1', email: 'buyer@flowlines.pro', fullName: 'Buyer Desk', role: 'staff' as const, isActive: true },
    { id: 'u2', email: 'inactive@flowlines.pro', fullName: 'Old Staff', role: 'admin' as const, isActive: false },
  ];

  // Unverified spoof attempt fails even for bootstrap email
  assert.equal(resolveUserRole('flowlines.pro@gmail.com', false, roster).authorized, false);

  // Verified owner succeeds as admin
  const owner = resolveUserRole('flowlines.pro@gmail.com', true, roster);
  assert.equal(owner.authorized, true);
  assert.equal(owner.role, 'admin');

  // Active staff succeeds as staff
  const staff = resolveUserRole('BUYER@flowlines.pro', true, roster);
  assert.equal(staff.authorized, true);
  assert.equal(staff.role, 'staff');

  // Inactive or unknown emails fail
  assert.equal(resolveUserRole('inactive@flowlines.pro', true, roster).authorized, false);
  assert.equal(resolveUserRole('stranger@gmail.com', true, roster).authorized, false);
});

test('redactPublicRequest strips client PII and internalNotes for public tracker', () => {
  const fullReq = {
    id: 'req-01',
    referenceNumber: 'FL-REQ-202611-1042',
    fullName: 'Nadia Karim',
    email: 'n.karim@aidbureau.org',
    phone: '+971 50 234 5678',
    organization: 'Regional Aid Logistics Bureau',
    serviceId: 'solar_energy',
    requirements: '120 solar panels',
    internalNotes: 'Margin 18% confidential supplier info',
    estimatedBudget: 45000,
    status: 'Quotation Preparation',
    attachments: [{ id: 'att-1', fileName: 'boq.pdf' }],
    createdAt: '2026-11-02T09:45:00Z',
    updatedAt: '2026-11-03T11:20:00Z',
  };

  const redacted = redactPublicRequest(fullReq, [
    { id: 'a1', actorName: 'Secret Staff', action: 'Status Change', newStatus: 'Under Review', notes: 'Reviewed', createdAt: '2026-11-02T10:00:00Z' },
  ]);

  assert.equal((redacted as any).email, undefined);
  assert.equal((redacted as any).phone, undefined);
  assert.equal((redacted as any).internalNotes, undefined);
  assert.equal((redacted as any).estimatedBudget, undefined);
  assert.equal(redacted.referenceNumber, 'FL-REQ-202611-1042');
  assert.equal(redacted.attachmentCount, 1);
  assert.equal((redacted.activity[0] as any).actorName, undefined);
});
