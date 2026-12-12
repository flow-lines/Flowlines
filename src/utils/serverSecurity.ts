import path from 'node:path';
import { validateAttachment, MAX_FILE_SIZE_BYTES } from './procurementLogic';

export const BOOTSTRAP_ADMIN_EMAIL = 'flowlines.pro@gmail.com';

export interface StaffDirectoryEntry {
  id: string;
  email: string;
  fullName: string;
  role: 'admin' | 'staff';
  isActive: boolean;
}

/**
 * Strips path separators and unsafe characters from an uploaded file name.
 */
export function sanitizeFileName(rawName: string): string {
  const base = path.basename(String(rawName || 'attachment').trim());
  const cleaned = base.replace(/[^a-zA-Z0-9._\-\u0600-\u06FF]/g, '_');
  return cleaned.slice(0, 120) || 'attachment.bin';
}

/**
 * Safely resolves an uploaded file path inside baseDir, blocking path traversal.
 */
export function resolveSafeUploadPath(baseDir: string, storedFileName: string): string | null {
  if (!storedFileName || typeof storedFileName !== 'string') return null;
  if (storedFileName.includes('\0') || storedFileName.includes('..') || storedFileName.includes('/') || storedFileName.includes('\\')) {
    return null;
  }
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(resolvedBase, storedFileName);
  if (!resolvedTarget.startsWith(resolvedBase + path.sep)) {
    return null;
  }
  return resolvedTarget;
}

/**
 * Validates and decodes a base64 upload payload against size & extension policy.
 */
export function parseAndValidateUpload(payload: {
  fileName?: string;
  fileType?: string;
  contentBase64?: string;
}): { valid: boolean; error?: string; buffer?: Buffer; safeName?: string } {
  const safeName = sanitizeFileName(payload.fileName || '');
  if (!payload.contentBase64 || typeof payload.contentBase64 !== 'string') {
    return { valid: false, error: 'File binary content is required' };
  }

  // Strip optional data URI prefix
  const cleanB64 = payload.contentBase64.replace(/^data:[^;]+;base64,/, '').trim();
  if (!cleanB64) {
    return { valid: false, error: 'File content is empty' };
  }

  const buffer = Buffer.from(cleanB64, 'base64');
  if (buffer.length === 0) {
    return { valid: false, error: 'Decoded file is empty' };
  }
  if (buffer.length > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: `File size exceeds the ${Math.round(MAX_FILE_SIZE_BYTES / (1024 * 1024))}MB limit`,
    };
  }

  const extCheck = validateAttachment({ name: safeName, size: buffer.length });
  if (!extCheck.valid) {
    return { valid: false, error: extCheck.error };
  }

  return { valid: true, buffer, safeName };
}

/**
 * Resolves institutional access role strictly requiring email verification.
 */
export function resolveUserRole(
  email: string | undefined | null,
  emailVerified: boolean | undefined,
  users: StaffDirectoryEntry[]
): { authorized: boolean; role: 'admin' | 'staff' | null; fullName: string; id: string } {
  if (!email || !emailVerified) {
    return { authorized: false, role: null, fullName: '', id: '' };
  }
  const normalized = email.trim().toLowerCase();

  if (normalized === BOOTSTRAP_ADMIN_EMAIL) {
    return {
      authorized: true,
      role: 'admin',
      fullName: 'سليم العبسي — المدير التنفيذي (CEO)',
      id: 'owner-bootstrap',
    };
  }

  const matched = (users || []).find(
    (u) => u.email && u.email.trim().toLowerCase() === normalized && u.isActive !== false
  );
  if (!matched) {
    return { authorized: false, role: null, fullName: '', id: '' };
  }

  return {
    authorized: true,
    role: matched.role === 'admin' ? 'admin' : 'staff',
    fullName: matched.fullName || normalized,
    id: matched.id || normalized,
  };
}

/**
 * Redacts private PII and internal operational fields from public requisition tracking responses.
 */
export function redactPublicRequest(request: any, activity: any[] = []) {
  return {
    id: request.id,
    referenceNumber: request.referenceNumber,
    serviceId: request.serviceId,
    status: request.status,
    fullName: request.organization
      ? request.organization
      : `${String(request.fullName || 'Client').split(' ')[0]} ***`,
    organization: request.organization || '',
    requirements: request.requirements,
    createdAt: request.createdAt,
    updatedAt: request.updatedAt,
    attachmentCount: Array.isArray(request.attachments) ? request.attachments.length : 0,
    activity: (activity || []).map((act) => ({
      id: act.id,
      action: act.action,
      newStatus: act.newStatus,
      notes: act.action === 'Status Change' || act.action === 'Request Submitted' || act.action === 'Request Received'
        ? act.notes
        : 'Procurement workflow milestone updated.',
      createdAt: act.createdAt,
    })),
  };
}
