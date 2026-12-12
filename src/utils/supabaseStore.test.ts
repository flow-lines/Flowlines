import test from 'node:test';
import assert from 'node:assert/strict';
import { SupabasePersistenceAdapter } from './supabaseStore';

test('SupabasePersistenceAdapter accepts new SUPABASE_SECRET_KEY (sb_secret_...)', () => {
  const adapter = new SupabasePersistenceAdapter({
    SUPABASE_URL: 'https://example-project.supabase.co',
    SUPABASE_SECRET_KEY: 'sb_secret_demo_key_123456',
  });
  const status = adapter.getStatus();
  assert.equal(status.configured, true);
  assert.equal(status.projectHost, 'example-project.supabase.co');
  assert.equal(status.lastError, null);
});

test('SupabasePersistenceAdapter still accepts legacy SUPABASE_SERVICE_ROLE_KEY as fallback', () => {
  const adapter = new SupabasePersistenceAdapter({
    SUPABASE_URL: 'https://example-project.supabase.co',
    SUPABASE_SERVICE_ROLE_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.legacy',
  });
  const status = adapter.getStatus();
  assert.equal(status.configured, true);
  assert.equal(status.lastError, null);
});

test('SupabasePersistenceAdapter rejects sb_publishable_ key with a helpful error', () => {
  const adapter = new SupabasePersistenceAdapter({
    SUPABASE_URL: 'https://example-project.supabase.co',
    SUPABASE_SECRET_KEY: 'sb_publishable_demo_key_123',
  });
  const status = adapter.getStatus();
  assert.equal(status.configured, false);
  assert.match(status.lastError || '', /Secret key/i);
});

test('SupabasePersistenceAdapter ignores MY_ placeholder env values', () => {
  const adapter = new SupabasePersistenceAdapter({
    SUPABASE_URL: 'MY_SUPABASE_URL',
    SUPABASE_SECRET_KEY: 'MY_SUPABASE_SECRET_KEY',
  });
  const status = adapter.getStatus();
  assert.equal(status.configured, false);
  assert.equal(status.projectHost, null);
});
