import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  serverTimestamp,
  query,
  limit,
} from 'firebase/firestore';
import { db, auth, OperationType, handleFirestoreError } from '../firebase';
import { StaffDirectoryEntry } from '../utils/serverSecurity';

export type SiteConfigDocId = 'homeModules' | 'settings' | 'cmsContent';

export async function fetchPublicSiteConfig<T = any>(docId: SiteConfigDocId): Promise<T | null> {
  const path = `siteConfig/${docId}`;
  try {
    const snap = await getDoc(doc(db, 'siteConfig', docId));
    if (snap.exists()) {
      const data = snap.data();
      return (data?.payload as T) || null;
    }
    return null;
  } catch (err) {
    console.warn(`Public Firestore fetch fallback (${path}):`, err);
    return null;
  }
}

export async function savePublicSiteConfig(
  docId: SiteConfigDocId,
  payload: Record<string, any>
): Promise<void> {
  if (!auth.currentUser) return;
  const path = `siteConfig/${docId}`;
  try {
    await setDoc(doc(db, 'siteConfig', docId), {
      docType: docId,
      payload,
      updatedBy: auth.currentUser.email || 'admin',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function ensureAdminRegistration(uid: string, email: string, fullName: string) {
  const path = `admins/${uid}`;
  try {
    const existing = await getDoc(doc(db, 'admins', uid));
    if (!existing.exists()) {
      await setDoc(doc(db, 'admins', uid), {
        uid,
        email: email.toLowerCase(),
        fullName: fullName || 'Operations Director',
        role: 'admin',
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    // Non-owner users are expected to fail creating /admins/{uid}; log cleanly without breaking non-admin flows
    console.debug(`Admin profile check (${path}):`, err);
  }
}

export async function listFirestoreStaff(): Promise<StaffDirectoryEntry[]> {
  if (!auth.currentUser) return [];
  try {
    const snap = await getDocs(query(collection(db, 'staff'), limit(100)));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        email: String(data.email || d.id),
        fullName: String(data.fullName || data.email || d.id),
        role: data.role === 'admin' ? 'admin' : 'staff',
        isActive: data.isActive !== false,
      };
    });
  } catch {
    return [];
  }
}

export async function upsertFirestoreStaff(entry: {
  email: string;
  fullName: string;
  role: 'admin' | 'staff';
  isActive: boolean;
}): Promise<void> {
  if (!auth.currentUser) return;
  const cleanEmail = entry.email.trim().toLowerCase();
  const path = `staff/${cleanEmail}`;
  try {
    const existing = await getDoc(doc(db, 'staff', cleanEmail));
    const createdAtValue = existing.exists() ? existing.data().createdAt : serverTimestamp();
    await setDoc(doc(db, 'staff', cleanEmail), {
      id: cleanEmail,
      email: cleanEmail,
      fullName: entry.fullName.trim(),
      role: entry.role,
      isActive: entry.isActive,
      addedBy: auth.currentUser.email || 'admin',
      createdAt: createdAtValue,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteFirestoreStaff(email: string): Promise<void> {
  if (!auth.currentUser) return;
  const cleanEmail = email.trim().toLowerCase();
  const path = `staff/${cleanEmail}`;
  try {
    await deleteDoc(doc(db, 'staff', cleanEmail));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncRecordToFirestore(
  collectionName: 'requests' | 'suppliers' | 'customers' | 'quotations' | 'invoices' | 'contactMessages',
  id: string,
  data: Record<string, any>
): Promise<void> {
  if (!auth.currentUser || !id) return;
  const path = `${collectionName}/${id}`;
  try {
    const cleaned = Object.fromEntries(
      Object.entries(data).filter(([, v]) => v !== undefined)
    );
    if (['requests', 'suppliers', 'quotations', 'invoices'].includes(collectionName)) {
      cleaned.updatedAt = serverTimestamp();
    }
    await setDoc(doc(db, collectionName, id), cleaned, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncSnapshotToFirestore(snapshot: {
  requests?: any[];
  suppliers?: any[];
  customers?: any[];
  quotations?: any[];
  invoices?: any[];
  contactMessages?: any[];
}) {
  if (!auth.currentUser) return;
  const tasks: Promise<void>[] = [];
  for (const r of (snapshot.requests || []).slice(0, 25)) {
    tasks.push(syncRecordToFirestore('requests', r.id, r));
  }
  for (const s of (snapshot.suppliers || []).slice(0, 25)) {
    tasks.push(syncRecordToFirestore('suppliers', s.id, s));
  }
  for (const c of (snapshot.customers || []).slice(0, 25)) {
    const { requestCount: _rc, latestRequestDate: _lrd, ...custDoc } = c;
    tasks.push(syncRecordToFirestore('customers', c.id, custDoc));
  }
  for (const q of (snapshot.quotations || []).slice(0, 25)) {
    tasks.push(syncRecordToFirestore('quotations', q.id, q));
  }
  for (const i of (snapshot.invoices || []).slice(0, 25)) {
    tasks.push(syncRecordToFirestore('invoices', i.id, i));
  }
  for (const m of (snapshot.contactMessages || []).slice(0, 25)) {
    tasks.push(syncRecordToFirestore('contactMessages', m.id, m));
  }
  await Promise.allSettled(tasks);
}

function normalizeFirestoreDoc(id: string, raw: Record<string, any>) {
  const out: Record<string, any> = { id, ...raw };
  if (raw.updatedAt && typeof raw.updatedAt.toDate === 'function') {
    out.updatedAt = raw.updatedAt.toDate().toISOString();
  }
  if (raw.createdAt && typeof raw.createdAt.toDate === 'function') {
    out.createdAt = raw.createdAt.toDate().toISOString();
  }
  return out;
}

export async function pullCloudOperationsSnapshot(): Promise<{
  requests: any[];
  suppliers: any[];
  customers: any[];
  quotations: any[];
  invoices: any[];
  contactMessages: any[];
}> {
  if (!auth.currentUser) {
    return { requests: [], suppliers: [], customers: [], quotations: [], invoices: [], contactMessages: [] };
  }

  const fetchCol = async (colName: string) => {
    try {
      const snap = await getDocs(query(collection(db, colName), limit(200)));
      return snap.docs.map((d) => normalizeFirestoreDoc(d.id, d.data()));
    } catch {
      return [];
    }
  };

  const [requests, suppliers, customers, quotations, invoices, contactMessages] = await Promise.all([
    fetchCol('requests'),
    fetchCol('suppliers'),
    fetchCol('customers'),
    fetchCol('quotations'),
    fetchCol('invoices'),
    fetchCol('contactMessages'),
  ]);

  return { requests, suppliers, customers, quotations, invoices, contactMessages };
}

export async function purgeFirestoreIds(
  targets: Partial<Record<'requests' | 'suppliers' | 'customers' | 'quotations' | 'invoices' | 'contactMessages', string[]>>
): Promise<void> {
  if (!auth.currentUser) return;
  const tasks: Promise<void>[] = [];
  for (const [col, ids] of Object.entries(targets)) {
    for (const id of ids || []) {
      tasks.push(deleteDoc(doc(db, col, id)).catch(() => {}));
    }
  }
  await Promise.allSettled(tasks);
}
