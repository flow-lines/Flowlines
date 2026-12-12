import crypto from 'node:crypto';

export interface AdminAuthRecord {
  passwordHash: string;
  pwdVersion: string;
  updatedAt: string;
}

const SCRYPT_KEYLEN = 64;
const DEFAULT_TOKEN_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

export function validatePasswordStrength(password: string): { valid: boolean; error?: string } {
  if (typeof password !== 'string') {
    return { valid: false, error: 'كلمة المرور مطلوبة.' };
  }
  const trimmed = password.trim();
  if (trimmed.length < 6) {
    return { valid: false, error: 'يجب أن تتكون كلمة المرور من 6 أحرف أو أرقام على الأقل.' };
  }
  if (trimmed.length > 128) {
    return { valid: false, error: 'كلمة المرور طويلة جداً (الحد الأقصى 128 حرفاً).' };
  }
  return { valid: true };
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPasswordHash(password: string, storedHash: string): boolean {
  if (!password || !storedHash || typeof storedHash !== 'string') return false;
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function computePasswordVersion(secretMaterial: string): string {
  return crypto.createHash('sha256').update(secretMaterial).digest('hex').slice(0, 16);
}

export function getEnvAdminPassword(env: Record<string, string | undefined>): string | null {
  const raw = env.ADMIN_PASSWORD;
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith('MY_')) return null;
  return trimmed;
}

export function verifyTimingSafeString(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export interface SignedTokenPayload {
  sub: 'admin';
  ver: string;
  iat: number;
  exp: number;
}

export function signAdminToken(
  pwdVersion: string,
  secret: string,
  ttlMs: number = DEFAULT_TOKEN_TTL_MS,
  nowMs: number = Date.now()
): string {
  const payload: SignedTokenPayload = {
    sub: 'admin',
    ver: pwdVersion,
    iat: nowMs,
    exp: nowMs + ttlMs,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payloadB64).digest('base64url');
  return `${payloadB64}.${sig}`;
}

export function verifyAdminToken(
  token: string,
  secret: string,
  expectedPwdVersion: string,
  nowMs: number = Date.now()
): { valid: boolean; reason?: string } {
  if (!token || typeof token !== 'string' || !expectedPwdVersion) {
    return { valid: false, reason: 'missing_token' };
  }
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) {
    return { valid: false, reason: 'malformed_token' };
  }
  const payloadB64 = token.slice(0, dotIdx);
  const sigB64 = token.slice(dotIdx + 1);
  if (!payloadB64 || !sigB64) {
    return { valid: false, reason: 'malformed_token' };
  }

  const expectedSig = crypto.createHmac('sha256', secret).update(payloadB64).digest('base64url');
  if (!verifyTimingSafeString(sigB64, expectedSig)) {
    return { valid: false, reason: 'invalid_signature' };
  }

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as SignedTokenPayload;
    if (parsed.sub !== 'admin') {
      return { valid: false, reason: 'invalid_subject' };
    }
    if (typeof parsed.exp !== 'number' || parsed.exp <= nowMs) {
      return { valid: false, reason: 'expired' };
    }
    if (parsed.ver !== expectedPwdVersion) {
      return { valid: false, reason: 'password_rotated' };
    }
    return { valid: true };
  } catch {
    return { valid: false, reason: 'invalid_payload' };
  }
}
