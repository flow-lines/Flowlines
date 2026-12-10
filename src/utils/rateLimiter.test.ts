import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SlidingWindowRateLimiter,
  extractClientIp,
  isHoneypotTriggered,
} from './rateLimiter';

test('SlidingWindowRateLimiter enforces limit within window and resets after expiry', () => {
  const limiter = new SlidingWindowRateLimiter(10_000, 3);
  const start = 1_000_000;

  assert.equal(limiter.check('1.2.3.4:/api/requests', start).allowed, true);
  assert.equal(limiter.check('1.2.3.4:/api/requests', start + 1000).allowed, true);
  assert.equal(limiter.check('1.2.3.4:/api/requests', start + 2000).remaining, 0);

  const blocked = limiter.check('1.2.3.4:/api/requests', start + 3000);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSeconds >= 1);

  // Separate client IP has its own quota
  assert.equal(limiter.check('5.6.7.8:/api/requests', start + 3000).allowed, true);

  // Window slides past start
  assert.equal(limiter.check('1.2.3.4:/api/requests', start + 11_000).allowed, true);
});

test('extractClientIp parses x-forwarded-for cleanly', () => {
  assert.equal(
    extractClientIp({ 'x-forwarded-for': '203.0.113.5, 10.0.0.1' }, '127.0.0.1'),
    '203.0.113.5'
  );
  assert.equal(extractClientIp({}, '192.168.1.10'), '192.168.1.10');
});

test('isHoneypotTriggered catches filled hidden trap fields and passes empty ones', () => {
  assert.equal(isHoneypotTriggered({ fullName: 'Client' }), false);
  assert.equal(isHoneypotTriggered({ _hp_field: '' }), false);
  assert.equal(isHoneypotTriggered({ _hp_field: 'http://spam.example' }), true);
  assert.equal(isHoneypotTriggered({ _hp_website: 'bot-value' }), true);
});
