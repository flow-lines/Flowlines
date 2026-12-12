import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validatePasswordStrength,
  hashPassword,
  verifyPasswordHash,
  computePasswordVersion,
  getEnvAdminPassword,
  signAdminToken,
  verifyAdminToken,
} from './adminAuth';

test('validatePasswordStrength enforces minimum 6 chars and rejects short passwords', () => {
  assert.equal(validatePasswordStrength('12345').valid, false);
  assert.equal(validatePasswordStrength('   ').valid, false);
  assert.equal(validatePasswordStrength('Fl@2026').valid, true);
});

test('hashPassword produces unique salted scrypt hashes verified safely', () => {
  const h1 = hashPassword('FlowLines#99');
  const h2 = hashPassword('FlowLines#99');
  assert.notEqual(h1, h2);
  assert.equal(verifyPasswordHash('FlowLines#99', h1), true);
  assert.equal(verifyPasswordHash('FlowLines#99', h2), true);
  assert.equal(verifyPasswordHash('WrongPass', h1), false);
  assert.equal(verifyPasswordHash('FlowLines#99', 'invalid-format'), false);
});

test('getEnvAdminPassword ignores empty and placeholder MY_ values', () => {
  assert.equal(getEnvAdminPassword({}), null);
  assert.equal(getEnvAdminPassword({ ADMIN_PASSWORD: '   ' }), null);
  assert.equal(getEnvAdminPassword({ ADMIN_PASSWORD: 'MY_ADMIN_PASSWORD' }), null);
  assert.equal(getEnvAdminPassword({ ADMIN_PASSWORD: 'SuperSecret99' }), 'SuperSecret99');
});

test('signAdminToken and verifyAdminToken enforce signature, expiry, and password rotation', () => {
  const secret = 'test-hmac-secret-32-bytes-minimum!!';
  const ver1 = computePasswordVersion('hash-v1');
  const ver2 = computePasswordVersion('hash-v2');
  const now = 1_700_000_000_000;

  const token = signAdminToken(ver1, secret, 60_000, now);
  assert.equal(verifyAdminToken(token, secret, ver1, now + 5_000).valid, true);

  // Tampered token rejected
  assert.equal(verifyAdminToken(`${token}x`, secret, ver1, now + 5_000).valid, false);

  // Expired token rejected
  assert.equal(verifyAdminToken(token, secret, ver1, now + 61_000).reason, 'expired');

  // Password change rotates ver -> invalidates old session immediately
  assert.equal(verifyAdminToken(token, secret, ver2, now + 5_000).reason, 'password_rotated');
});
