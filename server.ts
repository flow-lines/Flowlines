import express, { Request, Response, NextFunction } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import { INITIAL_SERVICES, INITIAL_COMPANY_SETTINGS, INITIAL_CMS_CONTENT } from './src/data/initialData.ts';
import { INITIAL_MODULES_CONFIG } from './src/data/initialModules.ts';
import {
  generateReferenceNumber,
  validateRequestPayload,
  validateAttachment,
  calculateQuotationTotals,
  canTransitionRequestStatus,
  RequestStatus,
} from './src/utils/procurementLogic.ts';
import {
  SlidingWindowRateLimiter,
  extractClientIp,
  isHoneypotTriggered,
} from './src/utils/rateLimiter.ts';
import {
  parseAndValidateUpload,
  resolveSafeUploadPath,
  redactPublicRequest,
} from './src/utils/serverSecurity.ts';
import {
  AdminAuthRecord,
  validatePasswordStrength,
  hashPassword,
  verifyPasswordHash,
  computePasswordVersion,
  getEnvAdminPassword,
  verifyTimingSafeString,
  signAdminToken,
  verifyAdminToken,
} from './src/utils/adminAuth.ts';
import { SupabasePersistenceAdapter, SUPABASE_SETUP_SQL } from './src/utils/supabaseStore.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SESSION_SECRET =
  (process.env.SESSION_SECRET && !process.env.SESSION_SECRET.startsWith('MY_')
    ? process.env.SESSION_SECRET.trim()
    : '') || crypto.randomBytes(32).toString('hex');

const supabaseStore = new SupabasePersistenceAdapter(process.env);

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'database.json');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');

// Ensure data directories exist
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// In-Memory & On-Disk Relational Store
interface DatabaseState {
  services: any[];
  requests: any[];
  requestActivity: any[];
  customers: any[];
  suppliers: any[];
  quotations: any[];
  invoices: any[];
  uploads: {
    id: string;
    storedFileName: string;
    fileName: string;
    fileSize: number;
    fileType: string;
    uploadedAt: string;
  }[];
  settings: any;
  cmsContent: any;
  homeModules: any;
  contactMessages: any[];
  users: any[];
  adminAuth?: AdminAuthRecord | null;
}

function getInitialDatabase(): DatabaseState {
  return {
    services: INITIAL_SERVICES,
    settings: INITIAL_COMPANY_SETTINGS,
    cmsContent: INITIAL_CMS_CONTENT,
    homeModules: INITIAL_MODULES_CONFIG,
    uploads: [],
    contactMessages: [
      {
        id: 'msg-01',
        fullName: 'Eng. Salem Al-Nuaimi',
        email: 'salem.nuaimi@infraenergy.ae',
        phone: '+971 50 112 3344',
        subject: 'Inquiry regarding 50kW Three-Phase Inverter stock',
        message: 'We require immediate delivery of 8 units of 50kW hybrid inverters for our solar plant expansion in Fujairah.',
        serviceInterest: 'solar_energy',
        status: 'new',
        isRead: false,
        starred: false,
        archived: false,
        createdAt: '2026-11-04T12:00:00Z',
      },
    ],
    users: [
      {
        id: 'admin',
        email: 'admin@flowlines.pro',
        fullName: 'سليم العبسي — المدير التنفيذي (CEO)',
        role: 'admin',
        isActive: true,
      },
    ],
    adminAuth: null,
    customers: [
      {
        id: 'cust-01',
        companyName: 'Regional Aid Logistics Bureau',
        organizationType: 'humanitarian',
        contactName: 'Nadia Karim',
        email: 'n.karim@aidbureau.org',
        phone: '+971 50 234 5678',
        country: 'Jordan',
        city: 'Amman',
        address: 'Al-Madina Al-Munawwara St, Bldg 42',
        createdAt: '2026-10-28T09:15:00Z',
      },
      {
        id: 'cust-02',
        companyName: 'Trans-Gulf Contracting LLC',
        organizationType: 'commercial',
        contactName: 'Tariq Mansoor',
        email: 'tmansoor@tg-contracting.com',
        phone: '+971 55 987 6543',
        country: 'United Arab Emirates',
        city: 'Dubai',
        address: 'Al Quoz Industrial 3',
        createdAt: '2026-11-01T14:30:00Z',
      },
    ],
    requests: [
      {
        id: 'req-01',
        referenceNumber: 'FL-REQ-202611-1042',
        customerId: 'cust-01',
        fullName: 'Nadia Karim',
        email: 'n.karim@aidbureau.org',
        phone: '+971 50 234 5678',
        organization: 'Regional Aid Logistics Bureau',
        serviceId: 'solar_energy',
        requirements: 'Request for supply of 120 units of 450W Mono PERC solar panels, 6 hybrid inverters (10kW 48V), and 12 rack-mounted LiFePO4 batteries for remote healthcare clinic power.',
        country: 'Jordan',
        city: 'Amman',
        deliveryLocation: 'Mafraq Warehouse Hub',
        quantity: 120,
        unitOfMeasurement: 'Units',
        requiredDeliveryDate: '2026-12-15',
        estimatedBudget: 45000,
        additionalInstructions: 'Goods must include manufacturer test certificates and standard export sea-worthy wooden pallet packaging.',
        status: 'Quotation Preparation',
        assignedTo: 'user-staff-01',
        assignedToName: 'Procurement Specialist',
        internalNotes: 'Contacted supplier for LiFePO4 availability. ETA 18 days.',
        attachments: [
          {
            id: 'att-01',
            fileName: 'Solar_Clinic_Specs_Rev2.pdf',
            fileSize: 485000,
            fileType: 'application/pdf',
            uploadedAt: '2026-11-02T10:00:00Z',
          },
        ],
        createdAt: '2026-11-02T09:45:00Z',
        updatedAt: '2026-11-03T11:20:00Z',
      },
      {
        id: 'req-02',
        referenceNumber: 'FL-REQ-202611-2089',
        customerId: 'cust-02',
        fullName: 'Tariq Mansoor',
        email: 'tmansoor@tg-contracting.com',
        phone: '+971 55 987 6543',
        organization: 'Trans-Gulf Contracting LLC',
        serviceId: 'electrical_supplies',
        requirements: 'Procurement of 1,200 meters of 4x16mm² armored XLPE low-voltage copper power cables and 4 units of 250A Main Distribution Boards.',
        country: 'United Arab Emirates',
        city: 'Dubai',
        deliveryLocation: 'Dubai South Project Site 4',
        quantity: 1200,
        unitOfMeasurement: 'Meters',
        requiredDeliveryDate: '2026-11-25',
        estimatedBudget: 18000,
        additionalInstructions: 'Delivery required in two scheduled batches.',
        status: 'Under Review',
        assignedTo: 'user-admin-01',
        assignedToName: 'Operations Director',
        internalNotes: 'Verifying cable specifications with local distributor stock.',
        attachments: [],
        createdAt: '2026-11-03T15:10:00Z',
        updatedAt: '2026-11-03T16:00:00Z',
      },
    ],
    requestActivity: [
      {
        id: 'act-01',
        requestId: 'req-01',
        actorName: 'System Gateway',
        action: 'Request Received',
        previousStatus: null,
        newStatus: 'New',
        notes: 'Initial requisition submission via central procurement portal',
        createdAt: '2026-11-02T09:45:00Z',
      },
      {
        id: 'act-02',
        requestId: 'req-01',
        actorName: 'Operations Director',
        action: 'Status Change',
        previousStatus: 'New',
        newStatus: 'Under Review',
        notes: 'Requisition reviewed and acknowledged.',
        createdAt: '2026-11-02T11:15:00Z',
      },
      {
        id: 'act-03',
        requestId: 'req-01',
        actorName: 'Procurement Specialist',
        action: 'Status Change',
        previousStatus: 'Under Review',
        newStatus: 'Quotation Preparation',
        notes: 'Assigned to procurement desk for supplier line cost estimation.',
        createdAt: '2026-11-03T11:20:00Z',
      },
    ],
    suppliers: [
      {
        id: 'sup-01',
        referenceNumber: 'FL-SUP-202611-3012',
        companyName: 'Atlas Solar Technologies FZE',
        contactName: 'Hamid Al-Sayed',
        email: 'sales@atlas-solar.ae',
        phone: '+971 4 888 1234',
        country: 'United Arab Emirates',
        city: 'Sharjah',
        website: 'https://atlas-solar.example.com',
        businessCategories: ['solar_energy', 'electrical_supplies'],
        capabilitiesSummary: 'Authorized tier-1 PV module stockist and distributor of hybrid inverters with regional warehouse in Sharjah Free Zone.',
        status: 'Under Assessment',
        reviewNotes: 'Valid trade license and authorized distributor letter verified.',
        documents: [
          {
            id: 'supdoc-01',
            documentTitle: 'Commercial Registration & Trade License',
            fileName: 'Trade_License_Atlas.pdf',
            fileSize: 320000,
            uploadedAt: '2026-10-25T11:00:00Z',
          },
        ],
        createdAt: '2026-10-25T10:45:00Z',
        updatedAt: '2026-10-26T09:30:00Z',
      },
      {
        id: 'sup-02',
        referenceNumber: 'FL-SUP-202611-4091',
        companyName: 'Gulf Cold Chain Logistics Ltd',
        contactName: 'Sarah Jenkins',
        email: 'logistics@gulfcold.example.com',
        phone: '+971 4 333 7890',
        country: 'United Arab Emirates',
        city: 'Dubai',
        website: 'https://gulfcold.example.com',
        businessCategories: ['air_conditioning_refrigeration', 'land_transportation'],
        capabilitiesSummary: 'Fleet of 25 multi-temperature GPS-monitored refrigerated trailers operating between UAE, Saudi Arabia, and Oman.',
        status: 'Pending Review',
        reviewNotes: '',
        documents: [],
        createdAt: '2026-11-04T08:15:00Z',
        updatedAt: '2026-11-04T08:15:00Z',
      },
    ],
    quotations: [
      {
        id: 'qt-01',
        quoteNumber: 'FL-QT-202611-7014',
        requestId: 'req-01',
        customerId: 'cust-01',
        recipientName: 'Nadia Karim',
        recipientEmail: 'n.karim@aidbureau.org',
        recipientCompany: 'Regional Aid Logistics Bureau',
        currency: 'USD',
        taxRatePercent: 0,
        shippingCost: 2800,
        subtotal: 41200,
        discountAmount: 1200,
        taxAmount: 0,
        grandTotal: 42800,
        validUntil: '2026-12-05',
        termsAndConditions: '1. Prices are valid for 30 calendar days from issue date.\n2. Delivery lead time: 14-18 business days after formal LPO confirmation.\n3. Packing: Standard export wooden crates with moisture-barrier wrapping.\n4. Warranty: 10 years manufacturer warranty on solar PV modules, 3 years on inverters.',
        paymentTerms: '50% upon purchase order confirmation, 50% upon presentation of verified shipping documents and inspection certificates.',
        status: 'Draft',
        items: [
          {
            id: 'qti-01',
            description: 'Tier-1 Mono PERC 450W Photovoltaic Solar Panels',
            quantity: 120,
            unit: 'Modules',
            unitPrice: 160,
            discountPercent: 5,
            lineTotal: 18240,
          },
          {
            id: 'qti-02',
            description: 'Hybrid Three-Phase 10kW Solar Inverter with Monitoring System',
            quantity: 6,
            unit: 'Units',
            unitPrice: 1950,
            discountPercent: 0,
            lineTotal: 11700,
          },
          {
            id: 'qti-03',
            description: 'LiFePO4 5.12kWh Rack-Mounted Energy Storage Battery Modules',
            quantity: 12,
            unit: 'Units',
            unitPrice: 920,
            discountPercent: 0,
            lineTotal: 11040,
          },
        ],
        createdAt: '2026-11-03T14:00:00Z',
        updatedAt: '2026-11-03T16:30:00Z',
      },
    ],
    invoices: [
      {
        id: 'inv-01',
        invoiceNumber: 'FL-INV-202611-9021',
        quotationId: 'qt-01',
        customerId: 'cust-01',
        recipientName: 'Nadia Karim',
        recipientEmail: 'n.karim@aidbureau.org',
        recipientCompany: 'Regional Aid Logistics Bureau',
        currency: 'USD',
        subtotal: 40000,
        taxAmount: 0,
        shippingCost: 2800,
        grandTotal: 42800,
        amountPaid: 0,
        issueDate: '2026-11-03',
        dueDate: '2026-12-03',
        status: 'Draft',
        paymentReference: '',
        notes: 'Invoice will be formally issued upon customer acceptance of quotation FL-QT-202611-7014.',
        items: [
          {
            id: 'invi-01',
            description: 'Solar Energy Clinic Package (120 PV Panels, 6 Inverters, 12 Battery Modules)',
            quantity: 1,
            unit: 'Package',
            unitPrice: 40000,
            lineTotal: 40000,
          },
        ],
        createdAt: '2026-11-03T17:00:00Z',
        updatedAt: '2026-11-03T17:00:00Z',
      },
    ],
  };
}

function isUnsplashUrl(val: unknown): boolean {
  return typeof val === 'string' && val.includes('images.unsplash.com');
}

function sanitizeAndMigrateDatabase(state: DatabaseState): boolean {
  let dirty = false;

  // 1. Migrate legacy placeholder HQ info to official Aden headquarters
  if (
    state.settings &&
    (state.settings.phone === '+971 4 000 0000' ||
      state.settings.headquartersCity === 'Dubai' ||
      state.settings.procurementEmail === 'procurement@flowlines.pro')
  ) {
    state.settings = { ...INITIAL_COMPANY_SETTINGS };
    dirty = true;
  }

  // 2. Clean homeModules from Unsplash links and sync Aden HQ in footer/contact/hero
  if (state.homeModules) {
    const m = state.homeModules;
    if (m.about_directorial && isUnsplashUrl(m.about_directorial.directorPhotoUrl)) {
      m.about_directorial.directorPhotoUrl = '';
      dirty = true;
    }
    if (
      m.about_directorial &&
      (m.about_directorial.directorNameEn === 'FLOW LINES Operations' ||
        m.about_directorial.directorNameEn === 'Eng. Mansoor Al-Hashemi' ||
        m.about_directorial.directorNameAr === 'إدارة عمليات فلو لاينز' ||
        m.about_directorial.directorNameAr === 'م. منصور الهاشمي' ||
        m.about_directorial.profilePdfUrl === '#')
    ) {
      m.about_directorial = { ...INITIAL_MODULES_CONFIG.about_directorial };
      dirty = true;
    }
    if (m.testimonials_carousel?.items) {
      for (const item of m.testimonials_carousel.items) {
        if (isUnsplashUrl(item.clientPhotoUrl)) {
          item.clientPhotoUrl = '';
          dirty = true;
        }
      }
    }
    if (m.brand_partners?.partners) {
      for (const p of m.brand_partners.partners) {
        if (isUnsplashUrl(p.logoUrl)) {
          p.logoUrl = '';
          dirty = true;
        }
      }
    }
    if (m.contact_omnichannel && (isUnsplashUrl(m.contact_omnichannel.bgImageUrl) || m.contact_omnichannel.directPhone === '+971 4 000 0000')) {
      m.contact_omnichannel = { ...INITIAL_MODULES_CONFIG.contact_omnichannel };
      dirty = true;
    }
    if (m.footer_module && (m.footer_module.phone === '+971 4 000 0000' || m.footer_module.headquartersAddressEn?.includes('Dubai'))) {
      m.footer_module = { ...INITIAL_MODULES_CONFIG.footer_module };
      dirty = true;
    }
    if (m.cinematic_slider?.slides && m.cinematic_slider.slides.length < 4) {
      m.cinematic_slider = { ...INITIAL_MODULES_CONFIG.cinematic_slider };
      dirty = true;
    }
    if (m.header_hero?.recommendedDimensions?.includes('Widescreen')) {
      m.header_hero = { ...INITIAL_MODULES_CONFIG.header_hero };
      dirty = true;
    }
    if (!m._placeholdersAudited && Array.isArray(m.modulesOrder)) {
      const hasOnlySeededTestimonials =
        (m.testimonials_carousel?.items || []).every((it: any) => ['test-01', 'test-02', 'test-03'].includes(it.id));
      const hasOnlySeededPartners =
        (m.brand_partners?.partners || []).every((p: any) => !p.logoUrl);
      m.modulesOrder = m.modulesOrder.map((entry: any) => {
        if (entry.id === 'testimonials_carousel' && hasOnlySeededTestimonials) {
          return { ...entry, enabled: false };
        }
        if (entry.id === 'brand_partners' && hasOnlySeededPartners) {
          return { ...entry, enabled: false };
        }
        return entry;
      });
      m._placeholdersAudited = true;
      dirty = true;
    }
  }

  // 3. Ensure inbox read/star flags and upload arrays exist cleanly
  if (!Array.isArray(state.uploads)) {
    state.uploads = [];
    dirty = true;
  }
  if (!Array.isArray(state.users)) {
    state.users = [];
    dirty = true;
  }
  for (const r of state.requests || []) {
    if (typeof r.isRead !== 'boolean') {
      r.isRead = r.status !== 'New';
      dirty = true;
    }
    if (typeof r.starred !== 'boolean') {
      r.starred = false;
      dirty = true;
    }
    if (typeof r.archived !== 'boolean') {
      r.archived = false;
      dirty = true;
    }
  }
  for (const s of state.suppliers || []) {
    if (typeof s.isRead !== 'boolean') {
      s.isRead = s.status !== 'Pending Review';
      dirty = true;
    }
    if (typeof s.starred !== 'boolean') {
      s.starred = false;
      dirty = true;
    }
    if (typeof s.archived !== 'boolean') {
      s.archived = false;
      dirty = true;
    }
  }
  for (const m of state.contactMessages || []) {
    if (typeof m.isRead !== 'boolean') {
      m.isRead = m.status !== 'new';
      dirty = true;
    }
    if (typeof m.starred !== 'boolean') {
      m.starred = false;
      dirty = true;
    }
    if (typeof m.archived !== 'boolean') {
      m.archived = false;
      dirty = true;
    }
  }

  return dirty;
}

function hydrateMissingDefaults(target: Partial<DatabaseState>): DatabaseState {
  const initial = getInitialDatabase();
  return {
    services: target.services || initial.services,
    settings: target.settings || initial.settings,
    cmsContent: target.cmsContent || initial.cmsContent,
    requests: target.requests || initial.requests,
    requestActivity: target.requestActivity || initial.requestActivity,
    customers: target.customers || initial.customers,
    suppliers: target.suppliers || initial.suppliers,
    quotations: target.quotations || initial.quotations,
    invoices: target.invoices || initial.invoices,
    uploads: target.uploads || [],
    users: target.users || initial.users,
    homeModules: target.homeModules || initial.homeModules,
    contactMessages: target.contactMessages || initial.contactMessages,
    adminAuth: target.adminAuth ?? null,
  };
}

// Load local file DB immediately as synchronous baseline; Supabase hydrates on startup
let db: DatabaseState;
try {
  if (fs.existsSync(DB_FILE)) {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    db = hydrateMissingDefaults(JSON.parse(raw));
    if (sanitizeAndMigrateDatabase(db)) {
      fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
    }
  } else {
    db = getInitialDatabase();
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
  }
} catch (err) {
  console.error('Error loading database, resetting to default:', err);
  db = getInitialDatabase();
}

function writeLocalDb() {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to save database file:', err);
  }
}

function saveDb() {
  writeLocalDb();
  if (supabaseStore.getStatus().configured) {
    supabaseStore.saveState(db).catch((err) => {
      console.error('Background Supabase sync failed:', err);
    });
  }
}

async function saveDbSync() {
  writeLocalDb();
  if (supabaseStore.getStatus().configured) {
    await supabaseStore.saveState(db);
  }
}

const app = express();
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// -------------------------------------------------------------
// SINGLE-ADMIN PASSWORD AUTHENTICATION MIDDLEWARE
// -------------------------------------------------------------
interface AuthenticatedRequest extends Request {
  authUser?: {
    id: string;
    fullName: string;
    role: 'admin';
    authorized: boolean;
  };
}

function getEffectivePasswordState(): {
  configured: boolean;
  envLocked: boolean;
  envPassword: string | null;
  pwdVersion: string;
} {
  const envPassword = getEnvAdminPassword(process.env);
  if (envPassword) {
    return {
      configured: true,
      envLocked: true,
      envPassword,
      pwdVersion: computePasswordVersion(`env:${envPassword}`),
    };
  }
  if (db.adminAuth?.passwordHash && db.adminAuth?.pwdVersion) {
    return {
      configured: true,
      envLocked: false,
      envPassword: null,
      pwdVersion: db.adminAuth.pwdVersion,
    };
  }
  return {
    configured: false,
    envLocked: false,
    envPassword: null,
    pwdVersion: '',
  };
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const tok = header.slice(7).trim();
  return tok || null;
}

function verifyBearerSession(req: Request): boolean {
  const token = extractBearerToken(req);
  if (!token) return false;
  const state = getEffectivePasswordState();
  if (!state.configured || !state.pwdVersion) return false;
  return verifyAdminToken(token, SESSION_SECRET, state.pwdVersion).valid;
}

function requireAdminAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!verifyBearerSession(req)) {
    res.status(401).json({ error: 'جلسة الدخول غير صالحة أو منتهية. يرجى إدخال كلمة مرور لوحة التحكم.' });
    return;
  }
  req.authUser = {
    id: 'admin',
    fullName: 'سليم العبسي — المدير التنفيذي (CEO)',
    role: 'admin',
    authorized: true,
  };
  next();
}

function optionalAdminAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction) {
  if (verifyBearerSession(req)) {
    req.authUser = {
      id: 'admin',
      fullName: 'سليم العبسي — المدير التنفيذي (CEO)',
      role: 'admin',
      authorized: true,
    };
  }
  next();
}

// -------------------------------------------------------------
// REST API ROUTES
// -------------------------------------------------------------

const uploadRateLimiter = new SlidingWindowRateLimiter(15 * 60 * 1000, 30);
const publicFormRateLimiter = new SlidingWindowRateLimiter(10 * 60 * 1000, 15);
const authRateLimiter = new SlidingWindowRateLimiter(10 * 60 * 1000, 15);

function createRateLimitMiddleware(limiter: SlidingWindowRateLimiter, bucketName: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (isHoneypotTriggered(req.body)) {
      res.status(400).json({ error: 'Invalid automated submission rejected.' });
      return;
    }
    const clientIp = extractClientIp(req.headers as Record<string, string | string[] | undefined>, req.ip);
    const check = limiter.check(`${clientIp}:${bucketName}`);
    if (!check.allowed) {
      res.setHeader('Retry-After', String(check.retryAfterSeconds));
      res.status(429).json({
        error: `عدد كبير جداً من المحاولات. يرجى الانتظار ${check.retryAfterSeconds} ثانية والمحاولة مجدداً.`,
      });
      return;
    }
    next();
  };
}

const rateLimitUploads = createRateLimitMiddleware(uploadRateLimiter, 'uploads');
const rateLimitSubmissions = createRateLimitMiddleware(publicFormRateLimiter, 'submissions');
const rateLimitAuth = createRateLimitMiddleware(authRateLimiter, 'admin_auth');

function buildInternalInboxConfirmation(referenceNumber: string, language?: string) {
  const isAr = language === 'ar';
  return {
    sent: false,
    internalInbox: true,
    configured: true,
    routedTo: isAr ? 'صندوق الطلبات الداخلي' : 'Internal Requests Inbox',
    subject: referenceNumber,
    message: isAr
      ? 'تم استلام وحفظ طلبك بنجاح في صندوق الطلبات الداخلي للشركة وسيتم مراجعته فوراً.'
      : 'Your submission has been recorded directly inside the FLOW LINES Internal Requests Inbox.',
  };
}

// Health & System Info
app.get('/api/health', (req: Request, res: Response) => {
  const sbStatus = supabaseStore.getStatus();
  res.json({
    status: 'ok',
    system: 'FLOW LINES Supply Solutions & Logistics Platform',
    version: '2.0.0',
    timestamp: new Date().toISOString(),
    storageMode: sbStatus.configured ? 'supabase' : 'local',
    supabaseConfigured: sbStatus.configured,
    supabaseConnected: sbStatus.connected,
  });
});

// Binary File Uploads (Public intake -> Authenticated admin download, backed up to Supabase when configured)
app.post('/api/uploads', rateLimitUploads, async (req: Request, res: Response) => {
  const parsed = parseAndValidateUpload({
    fileName: req.body?.fileName,
    fileType: req.body?.fileType,
    contentBase64: req.body?.contentBase64,
  });

  if (!parsed.valid || !parsed.buffer || !parsed.safeName) {
    res.status(400).json({ error: parsed.error || 'Invalid file upload' });
    return;
  }

  const id = `upl-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  const storedFileName = `${id}_${parsed.safeName}`;
  const targetPath = resolveSafeUploadPath(UPLOADS_DIR, storedFileName);
  if (!targetPath) {
    res.status(400).json({ error: 'Invalid upload file path' });
    return;
  }

  try {
    fs.writeFileSync(targetPath, parsed.buffer);
    const fileType = typeof req.body?.fileType === 'string' ? req.body.fileType : 'application/octet-stream';
    const meta = {
      id,
      storedFileName,
      fileName: parsed.safeName,
      fileSize: parsed.buffer.length,
      fileType,
      uploadedAt: new Date().toISOString(),
    };
    db.uploads.unshift(meta);
    await supabaseStore.saveUpload({
      id: meta.id,
      storedFileName: meta.storedFileName,
      fileName: meta.fileName,
      fileType: meta.fileType,
      fileSize: meta.fileSize,
      buffer: parsed.buffer,
    });
    await saveDbSync();

    res.status(201).json({
      success: true,
      id: meta.id,
      fileName: meta.fileName,
      fileSize: meta.fileSize,
      fileType: meta.fileType,
      uploadedAt: meta.uploadedAt,
      downloadUrl: `/api/uploads/${meta.id}`,
    });
  } catch (err) {
    console.error('Upload write failure:', err);
    res.status(500).json({ error: 'Failed to store uploaded file on server' });
  }
});

app.get('/api/uploads/:id', requireAdminAuth, async (req: Request, res: Response) => {
  const meta = db.uploads.find((u) => u.id === req.params.id);
  const targetPath = meta ? resolveSafeUploadPath(UPLOADS_DIR, meta.storedFileName) : null;

  if (targetPath && fs.existsSync(targetPath)) {
    res.setHeader('Content-Type', meta!.fileType || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(meta!.fileName)}"`);
    res.send(fs.readFileSync(targetPath));
    return;
  }

  const cloudUpload = await supabaseStore.loadUpload(req.params.id);
  if (cloudUpload) {
    res.setHeader('Content-Type', cloudUpload.fileType);
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(cloudUpload.fileName)}"`);
    res.send(cloudUpload.buffer);
    return;
  }

  res.status(404).json({ error: 'Attachment binary not found on server or cloud storage' });
});

// Services Catalog
app.get('/api/services', (req: Request, res: Response) => {
  res.json({ services: db.services });
});

app.get('/api/services/:id', (req: Request, res: Response) => {
  const service = db.services.find((s) => s.id === req.params.id);
  if (!service) {
    res.status(404).json({ error: 'Service category not found' });
    return;
  }
  res.json({ service });
});

// Central Procurement Requests
app.get('/api/requests', requireAdminAuth, (req: Request, res: Response) => {
  const { status, service, search } = req.query;
  let results = [...db.requests];

  if (status && status !== 'all') {
    results = results.filter((r) => r.status.toLowerCase() === String(status).toLowerCase());
  }
  if (service && service !== 'all') {
    results = results.filter((r) => r.serviceId === service);
  }
  if (search) {
    const q = String(search).toLowerCase();
    results = results.filter(
      (r) =>
        r.referenceNumber.toLowerCase().includes(q) ||
        r.fullName.toLowerCase().includes(q) ||
        (r.organization && r.organization.toLowerCase().includes(q)) ||
        r.email.toLowerCase().includes(q) ||
        r.requirements.toLowerCase().includes(q)
    );
  }

  // Sort newest first
  results.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  res.json({ requests: results });
});

app.get('/api/requests/:id', optionalAdminAuth, (req: AuthenticatedRequest, res: Response) => {
  const request = db.requests.find((r) => r.id === req.params.id || r.referenceNumber === req.params.id);
  if (!request) {
    res.status(404).json({ error: 'Requisition not found' });
    return;
  }
  const activity = db.requestActivity.filter((a) => a.requestId === request.id);
  const quotations = db.quotations.filter((q) => q.requestId === request.id);

  if (req.authUser?.authorized) {
    res.json({ request, activity, quotations });
    return;
  }

  const redacted = redactPublicRequest(request, activity);
  const latestQuote = quotations[0];
  res.json({
    request: redacted,
    activity: redacted.activity,
    quotations: [],
    publicQuoteSummary: latestQuote
      ? {
          quoteNumber: latestQuote.quoteNumber,
          status: latestQuote.status,
          validUntil: latestQuote.validUntil,
          currency: latestQuote.currency,
          grandTotal: latestQuote.grandTotal,
        }
      : null,
  });
});

app.post('/api/requests', rateLimitSubmissions, async (req: Request, res: Response) => {
  const payload = req.body;
  const validation = validateRequestPayload(payload);

  if (!validation.valid) {
    res.status(400).json({ error: 'Validation failed', errors: validation.errors });
    return;
  }

  // Handle attachments (preserving real uploaded file IDs)
  const attachments: any[] = [];
  if (Array.isArray(payload.attachments)) {
    for (const att of payload.attachments) {
      const attValidation = validateAttachment(att);
      if (!attValidation.valid) {
        res.status(400).json({ error: attValidation.error });
        return;
      }
      const uploadedMeta = att.id ? db.uploads.find((u) => u.id === att.id) : null;
      const attId = uploadedMeta?.id || att.id || `att-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
      attachments.push({
        id: attId,
        fileName: uploadedMeta?.fileName || att.name,
        fileSize: uploadedMeta?.fileSize || att.size,
        fileType: uploadedMeta?.fileType || att.type || 'application/octet-stream',
        downloadUrl: uploadedMeta ? `/api/uploads/${uploadedMeta.id}` : att.downloadUrl,
        uploadedAt: uploadedMeta?.uploadedAt || new Date().toISOString(),
      });
    }
  }

  // Create or link customer
  let customer = db.customers.find((c) => c.email.toLowerCase() === payload.email.trim().toLowerCase());
  if (!customer) {
    customer = {
      id: `cust-${Date.now()}`,
      companyName: payload.organization || payload.fullName,
      organizationType: payload.organizationType || 'commercial',
      contactName: payload.fullName,
      email: payload.email.trim(),
      phone: payload.phone.trim(),
      country: payload.country || '',
      city: payload.city || '',
      address: payload.deliveryLocation || '',
      createdAt: new Date().toISOString(),
    };
    db.customers.push(customer);
  }

  const referenceNumber = generateReferenceNumber('REQ');
  const newRequest = {
    id: `req-${Date.now()}`,
    referenceNumber,
    customerId: customer.id,
    fullName: payload.fullName.trim(),
    email: payload.email.trim(),
    phone: payload.phone.trim(),
    organization: payload.organization ? payload.organization.trim() : '',
    serviceId: payload.serviceId,
    requirements: payload.requirements.trim(),
    country: payload.country || '',
    city: payload.city || '',
    deliveryLocation: payload.deliveryLocation || '',
    quantity: payload.quantity ? Number(payload.quantity) : null,
    unitOfMeasurement: payload.unitOfMeasurement || '',
    requiredDeliveryDate: payload.requiredDeliveryDate || null,
    estimatedBudget: payload.estimatedBudget ? Number(payload.estimatedBudget) : null,
    additionalInstructions: payload.additionalInstructions || '',
    status: 'New' as RequestStatus,
    assignedTo: null,
    assignedToName: 'Unassigned',
    internalNotes: '',
    isRead: false,
    starred: false,
    archived: false,
    attachments,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  db.requests.unshift(newRequest);

  // Record initial audit activity
  db.requestActivity.push({
    id: `act-${Date.now()}`,
    requestId: newRequest.id,
    actorName: 'Client Requisition Portal',
    action: 'Request Submitted',
    previousStatus: null,
    newStatus: 'New',
    notes: 'Requisition recorded directly in FLOW LINES Internal Requests Inbox.',
    createdAt: new Date().toISOString(),
  });

  await saveDbSync();

  const emailNotice = buildInternalInboxConfirmation(referenceNumber, payload.language);

  res.status(201).json({
    success: true,
    referenceNumber,
    requestId: newRequest.id,
    request: newRequest,
    emailNotice,
  });
});

app.patch('/api/requests/:id', requireAdminAuth, async (req: AuthenticatedRequest, res: Response) => {
  const request = db.requests.find((r) => r.id === req.params.id);
  if (!request) {
    res.status(404).json({ error: 'Requisition not found' });
    return;
  }

  const { status, internalNotes, isRead, starred, archived } = req.body;
  const actorName = req.authUser?.fullName || 'المدير العام';

  if (status && status !== request.status) {
    if (!canTransitionRequestStatus(request.status, status)) {
      res.status(400).json({
        error: `Cannot transition status from ${request.status} to ${status} under standard procurement protocol`,
      });
      return;
    }

    const prev = request.status;
    request.status = status;

    db.requestActivity.push({
      id: `act-${Date.now()}`,
      requestId: request.id,
      actorName,
      action: 'Status Change',
      previousStatus: prev,
      newStatus: status,
      notes: internalNotes || `Status updated from ${prev} to ${status}.`,
      createdAt: new Date().toISOString(),
    });
  }

  if (internalNotes !== undefined) {
    request.internalNotes = internalNotes;
  }
  if (typeof isRead === 'boolean') request.isRead = isRead;
  if (typeof starred === 'boolean') request.starred = starred;
  if (typeof archived === 'boolean') request.archived = archived;

  request.updatedAt = new Date().toISOString();
  await saveDbSync();

  res.json({ success: true, request });
});

app.delete('/api/requests/:id', requireAdminAuth, async (req: Request, res: Response) => {
  const before = db.requests.length;
  db.requests = db.requests.filter((r) => r.id !== req.params.id);
  db.requestActivity = db.requestActivity.filter((a) => a.requestId !== req.params.id);
  if (db.requests.length !== before) {
    await saveDbSync();
  }
  res.json({ success: true });
});

// Suppliers Registration & Management
app.get('/api/suppliers', requireAdminAuth, (req: Request, res: Response) => {
  const { status, search } = req.query;
  let results = [...db.suppliers];

  if (status && status !== 'all') {
    results = results.filter((s) => s.status.toLowerCase() === String(status).toLowerCase());
  }
  if (search) {
    const q = String(search).toLowerCase();
    results = results.filter(
      (s) =>
        s.companyName.toLowerCase().includes(q) ||
        s.referenceNumber.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.country.toLowerCase().includes(q)
    );
  }

  results.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  res.json({ suppliers: results });
});

app.post('/api/suppliers', rateLimitSubmissions, async (req: Request, res: Response) => {
  const payload = req.body;

  if (!payload.companyName || payload.companyName.trim().length < 2) {
    res.status(400).json({ error: 'Company Name is required' });
    return;
  }
  if (!payload.contactName || !payload.email || !payload.phone) {
    res.status(400).json({ error: 'Contact name, email, and phone number are required' });
    return;
  }
  if (!payload.capabilitiesSummary || payload.capabilitiesSummary.trim().length < 15) {
    res.status(400).json({ error: 'Comprehensive summary of supply/logistics capabilities is required' });
    return;
  }

  const referenceNumber = generateReferenceNumber('SUP');
  const documents: any[] = [];
  if (Array.isArray(payload.documents)) {
    for (const doc of payload.documents) {
      const uploadedMeta = doc.id ? db.uploads.find((u) => u.id === doc.id) : null;
      const docId = uploadedMeta?.id || doc.id || `supdoc-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
      documents.push({
        id: docId,
        documentTitle: doc.title || uploadedMeta?.fileName || doc.name,
        fileName: uploadedMeta?.fileName || doc.name,
        fileSize: uploadedMeta?.fileSize || doc.size || 0,
        downloadUrl: uploadedMeta ? `/api/uploads/${uploadedMeta.id}` : doc.downloadUrl,
        uploadedAt: uploadedMeta?.uploadedAt || new Date().toISOString(),
      });
    }
  }

  const supplier = {
    id: `sup-${Date.now()}`,
    referenceNumber,
    companyName: payload.companyName.trim(),
    contactName: payload.contactName.trim(),
    email: payload.email.trim(),
    phone: payload.phone.trim(),
    country: payload.country || 'Not specified',
    city: payload.city || 'Not specified',
    website: payload.website || '',
    businessCategories: Array.isArray(payload.businessCategories) ? payload.businessCategories : [],
    capabilitiesSummary: payload.capabilitiesSummary.trim(),
    status: 'Pending Review',
    reviewNotes: '',
    isRead: false,
    starred: false,
    archived: false,
    documents,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  db.suppliers.unshift(supplier);
  await saveDbSync();

  const emailNotice = buildInternalInboxConfirmation(referenceNumber, payload.language);

  res.status(201).json({
    success: true,
    referenceNumber,
    supplier,
    emailNotice,
    message: 'Supplier registration received and recorded inside the Internal Inbox.',
  });
});

app.patch('/api/suppliers/:id', requireAdminAuth, async (req: Request, res: Response) => {
  const supplier = db.suppliers.find((s) => s.id === req.params.id);
  if (!supplier) {
    res.status(404).json({ error: 'Supplier not found' });
    return;
  }

  const { status, reviewNotes, isRead, starred, archived } = req.body;
  if (status) supplier.status = status;
  if (reviewNotes !== undefined) supplier.reviewNotes = reviewNotes;
  if (typeof isRead === 'boolean') supplier.isRead = isRead;
  if (typeof starred === 'boolean') supplier.starred = starred;
  if (typeof archived === 'boolean') supplier.archived = archived;

  supplier.updatedAt = new Date().toISOString();
  await saveDbSync();

  res.json({ success: true, supplier });
});

app.delete('/api/suppliers/:id', requireAdminAuth, async (req: Request, res: Response) => {
  const before = db.suppliers.length;
  db.suppliers = db.suppliers.filter((s) => s.id !== req.params.id);
  if (db.suppliers.length !== before) {
    await saveDbSync();
  }
  res.json({ success: true });
});

// Customers & Organizations
app.get('/api/customers', requireAdminAuth, (req: Request, res: Response) => {
  const customersWithCounts = db.customers.map((c) => {
    const customerRequests = db.requests.filter((r) => r.customerId === c.id || r.email.toLowerCase() === c.email.toLowerCase());
    return {
      ...c,
      requestCount: customerRequests.length,
      latestRequestDate: customerRequests[0]?.createdAt || c.createdAt,
    };
  });
  res.json({ customers: customersWithCounts });
});

// Quotations
app.get('/api/quotations', requireAdminAuth, (req: Request, res: Response) => {
  res.json({ quotations: db.quotations });
});

app.get('/api/quotations/:id', requireAdminAuth, (req: Request, res: Response) => {
  const quotation = db.quotations.find((q) => q.id === req.params.id || q.quoteNumber === req.params.id);
  if (!quotation) {
    res.status(404).json({ error: 'Quotation not found' });
    return;
  }
  res.json({ quotation });
});

app.post('/api/quotations', requireAdminAuth, async (req: Request, res: Response) => {
  const payload = req.body;

  if (!payload.recipientName || !payload.recipientEmail) {
    res.status(400).json({ error: 'Recipient name and email are required' });
    return;
  }
  if (!Array.isArray(payload.items) || payload.items.length === 0) {
    res.status(400).json({ error: 'At least one line item is required' });
    return;
  }

  const totals = calculateQuotationTotals(
    payload.items,
    Number(payload.taxRatePercent) || 0,
    Number(payload.shippingCost) || 0
  );

  const quoteNumber = generateReferenceNumber('QT');
  const quote = {
    id: `qt-${Date.now()}`,
    quoteNumber,
    requestId: payload.requestId || null,
    customerId: payload.customerId || null,
    recipientName: payload.recipientName.trim(),
    recipientEmail: payload.recipientEmail.trim(),
    recipientCompany: payload.recipientCompany || '',
    currency: payload.currency || 'USD',
    taxRatePercent: Number(payload.taxRatePercent) || 0,
    shippingCost: totals.shippingCost,
    subtotal: totals.subtotal,
    discountAmount: totals.totalDiscount,
    taxAmount: totals.taxAmount,
    grandTotal: totals.grandTotal,
    validUntil: payload.validUntil || new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
    termsAndConditions: payload.termsAndConditions || 'Standard 30-day quotation validity subject to stock availability and written confirmation.',
    paymentTerms: payload.paymentTerms || 'Bank transfer as specified in purchase contract.',
    status: payload.status || 'Draft',
    items: payload.items.map((it: any, idx: number) => ({
      id: `qti-${Date.now()}-${idx}`,
      description: it.description,
      quantity: Number(it.quantity) || 1,
      unit: it.unit || 'Units',
      unitPrice: Number(it.unitPrice) || 0,
      discountPercent: Number(it.discountPercent) || 0,
      lineTotal: Math.round(((Number(it.quantity) || 1) * (Number(it.unitPrice) || 0) * (1 - (Number(it.discountPercent) || 0) / 100)) * 100) / 100,
    })),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  db.quotations.unshift(quote);

  if (quote.requestId) {
    const reqItem = db.requests.find((r) => r.id === quote.requestId);
    if (reqItem && reqItem.status !== 'Quotation Sent') {
      const prev = reqItem.status;
      reqItem.status = 'Quotation Preparation';
      reqItem.isRead = true;
      db.requestActivity.push({
        id: `act-${Date.now()}`,
        requestId: reqItem.id,
        actorName: 'المدير العام',
        action: 'Quotation Generated',
        previousStatus: prev,
        newStatus: 'Quotation Preparation',
        notes: `Formal quotation ${quote.quoteNumber} prepared for amount ${quote.currency} ${quote.grandTotal.toLocaleString()}.`,
        createdAt: new Date().toISOString(),
      });
    }
  }

  await saveDbSync();
  res.status(201).json({ success: true, quotation: quote });
});

app.patch('/api/quotations/:id', requireAdminAuth, async (req: Request, res: Response) => {
  const quote = db.quotations.find((q) => q.id === req.params.id);
  if (!quote) {
    res.status(404).json({ error: 'Quotation not found' });
    return;
  }

  const { status, termsAndConditions, paymentTerms } = req.body;
  if (status) quote.status = status;
  if (termsAndConditions !== undefined) quote.termsAndConditions = termsAndConditions;
  if (paymentTerms !== undefined) quote.paymentTerms = paymentTerms;

  quote.updatedAt = new Date().toISOString();

  if (status === 'Sent' && quote.requestId) {
    const reqItem = db.requests.find((r) => r.id === quote.requestId);
    if (reqItem && canTransitionRequestStatus(reqItem.status, 'Quotation Sent')) {
      const prev = reqItem.status;
      reqItem.status = 'Quotation Sent';
      reqItem.updatedAt = new Date().toISOString();
      db.requestActivity.push({
        id: `act-${Date.now()}`,
        requestId: reqItem.id,
        actorName: 'المدير العام',
        action: 'Quotation Sent',
        previousStatus: prev,
        newStatus: 'Quotation Sent',
        notes: `Quotation ${quote.quoteNumber} marked as Sent.`,
        createdAt: new Date().toISOString(),
      });
    }
  }

  await saveDbSync();

  res.json({ success: true, quotation: quote });
});

// Invoices
app.get('/api/invoices', requireAdminAuth, (req: Request, res: Response) => {
  res.json({ invoices: db.invoices });
});

app.post('/api/invoices', requireAdminAuth, async (req: Request, res: Response) => {
  const payload = req.body;
  if (!payload.recipientName || !payload.recipientEmail) {
    res.status(400).json({ error: 'Recipient details required' });
    return;
  }

  const invoiceNumber = generateReferenceNumber('INV');
  const invoice = {
    id: `inv-${Date.now()}`,
    invoiceNumber,
    quotationId: payload.quotationId || null,
    customerId: payload.customerId || null,
    recipientName: payload.recipientName,
    recipientEmail: payload.recipientEmail,
    recipientCompany: payload.recipientCompany || '',
    currency: payload.currency || 'USD',
    subtotal: Number(payload.subtotal) || 0,
    taxAmount: Number(payload.taxAmount) || 0,
    shippingCost: Number(payload.shippingCost) || 0,
    grandTotal: Number(payload.grandTotal) || 0,
    amountPaid: Number(payload.amountPaid) || 0,
    issueDate: payload.issueDate || new Date().toISOString().split('T')[0],
    dueDate: payload.dueDate || new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
    status: payload.status || 'Issued',
    paymentReference: payload.paymentReference || '',
    notes: payload.notes || '',
    items: payload.items || [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  db.invoices.unshift(invoice);
  await saveDbSync();
  res.status(201).json({ success: true, invoice });
});

app.patch('/api/invoices/:id', requireAdminAuth, async (req: Request, res: Response) => {
  const invoice = db.invoices.find((i) => i.id === req.params.id);
  if (!invoice) {
    res.status(404).json({ error: 'Invoice not found' });
    return;
  }

  const { status, amountPaid, paymentReference, notes } = req.body;
  if (status) invoice.status = status;
  if (amountPaid !== undefined) invoice.amountPaid = Number(amountPaid);
  if (paymentReference !== undefined) invoice.paymentReference = paymentReference;
  if (notes !== undefined) invoice.notes = notes;

  invoice.updatedAt = new Date().toISOString();
  await saveDbSync();
  res.json({ success: true, invoice });
});

// CMS Website Content
app.get('/api/content', (req: Request, res: Response) => {
  res.json({ content: db.cmsContent });
});

app.put('/api/content', requireAdminAuth, async (req: Request, res: Response) => {
  const { content } = req.body;
  if (!content) {
    res.status(400).json({ error: 'Content payload required' });
    return;
  }
  db.cmsContent = { ...db.cmsContent, ...content };
  await saveDbSync();
  res.json({ success: true, content: db.cmsContent });
});

// Modular CMS Endpoints
app.get('/api/modules', (req: Request, res: Response) => {
  res.json({ modules: db.homeModules });
});

app.put('/api/modules', requireAdminAuth, async (req: Request, res: Response) => {
  const { modules } = req.body;
  if (!modules) {
    res.status(400).json({ error: 'Modules payload required' });
    return;
  }
  db.homeModules = { ...db.homeModules, ...modules };
  await saveDbSync();
  res.json({ success: true, modules: db.homeModules });
});

app.put('/api/modules/:id', requireAdminAuth, async (req: Request, res: Response) => {
  const moduleId = req.params.id;
  const { settings, enabled, order } = req.body;

  if (settings && db.homeModules[moduleId]) {
    db.homeModules[moduleId] = { ...db.homeModules[moduleId], ...settings };
  }

  if (enabled !== undefined || order !== undefined) {
    db.homeModules.modulesOrder = db.homeModules.modulesOrder.map((m: any) => {
      if (m.id === moduleId) {
        return {
          ...m,
          enabled: enabled !== undefined ? enabled : m.enabled,
          order: order !== undefined ? order : m.order,
        };
      }
      return m;
    });
  }

  await saveDbSync();
  res.json({ success: true, module: db.homeModules[moduleId], order: db.homeModules.modulesOrder });
});

// Testimonials Endpoints (public strictly sees 'approved'; admin can query all)
app.get('/api/testimonials', optionalAdminAuth, (req: AuthenticatedRequest, res: Response) => {
  const { status } = req.query;
  const allItems = db.homeModules?.testimonials_carousel?.items || [];
  if (!req.authUser?.authorized) {
    res.json({ testimonials: allItems.filter((t: any) => t.status === 'approved') });
    return;
  }
  if (status) {
    res.json({ testimonials: allItems.filter((t: any) => t.status === status) });
  } else {
    res.json({ testimonials: allItems });
  }
});

app.post('/api/testimonials', rateLimitSubmissions, async (req: Request, res: Response) => {
  const { clientName, clientRole, clientCompany, rating, commentEn, commentAr } = req.body;
  if (!clientName || !rating || (!commentEn && !commentAr)) {
    res.status(400).json({ error: 'Name, rating, and feedback text required' });
    return;
  }

  const newTestimonial = {
    id: `test-${Date.now()}`,
    clientName,
    clientRole: clientRole || 'Client / Procurement Officer',
    clientCompany: clientCompany || '',
    clientPhotoUrl: '',
    rating: Number(rating) || 5,
    commentEn: commentEn || commentAr,
    commentAr: commentAr || commentEn,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };

  if (!db.homeModules.testimonials_carousel) {
    db.homeModules.testimonials_carousel = INITIAL_MODULES_CONFIG.testimonials_carousel;
  }
  db.homeModules.testimonials_carousel.items.unshift(newTestimonial);
  await saveDbSync();

  res.status(201).json({ success: true, testimonial: newTestimonial, message: 'Testimonial submitted for review' });
});

app.patch('/api/testimonials/:id', requireAdminAuth, async (req: Request, res: Response) => {
  const id = req.params.id;
  const { status, rating, commentEn, commentAr } = req.body;
  const items = db.homeModules?.testimonials_carousel?.items || [];
  const target = items.find((t: any) => t.id === id);

  if (!target) {
    res.status(404).json({ error: 'Testimonial not found' });
    return;
  }

  if (status) target.status = status;
  if (rating !== undefined) target.rating = Number(rating);
  if (commentEn !== undefined) target.commentEn = commentEn;
  if (commentAr !== undefined) target.commentAr = commentAr;

  await saveDbSync();
  res.json({ success: true, testimonial: target });
});

app.delete('/api/testimonials/:id', requireAdminAuth, async (req: Request, res: Response) => {
  const id = req.params.id;
  if (db.homeModules?.testimonials_carousel?.items) {
    db.homeModules.testimonials_carousel.items = db.homeModules.testimonials_carousel.items.filter(
      (t: any) => t.id !== id
    );
    await saveDbSync();
  }
  res.json({ success: true });
});

// Omnichannel Contact Messages -> Internal Inbox
app.get('/api/contact-messages', requireAdminAuth, (req: Request, res: Response) => {
  res.json({ messages: db.contactMessages || [] });
});

app.post('/api/contact-messages', rateLimitSubmissions, async (req: Request, res: Response) => {
  const { fullName, email, phone, subject, message, serviceInterest, language } = req.body;
  if (!fullName || !email || !message) {
    res.status(400).json({ error: 'Full name, email, and message content are required' });
    return;
  }

  const msgId = `msg-${Date.now()}`;
  const emailNotice = buildInternalInboxConfirmation(msgId.toUpperCase(), language);

  const newMessage = {
    id: msgId,
    fullName: String(fullName).trim(),
    email: String(email).trim(),
    phone: phone ? String(phone).trim() : '',
    subject: subject ? String(subject).trim() : 'General Operations Inquiry',
    message: String(message).trim(),
    serviceInterest: serviceInterest || 'General',
    routedTo: emailNotice.routedTo,
    status: 'new',
    isRead: false,
    starred: false,
    archived: false,
    internalNotes: '',
    createdAt: new Date().toISOString(),
  };

  db.contactMessages = db.contactMessages || [];
  db.contactMessages.unshift(newMessage);
  await saveDbSync();

  res.status(201).json({ success: true, message: newMessage, emailNotice });
});

app.patch('/api/contact-messages/:id', requireAdminAuth, async (req: Request, res: Response) => {
  const id = req.params.id;
  const { status, isRead, starred, archived, internalNotes } = req.body;
  const msg = (db.contactMessages || []).find((m: any) => m.id === id);

  if (!msg) {
    res.status(404).json({ error: 'Message not found' });
    return;
  }

  if (status) msg.status = status;
  if (typeof isRead === 'boolean') msg.isRead = isRead;
  if (typeof starred === 'boolean') msg.starred = starred;
  if (typeof archived === 'boolean') msg.archived = archived;
  if (internalNotes !== undefined) msg.internalNotes = internalNotes;

  await saveDbSync();
  res.json({ success: true, message: msg });
});

app.delete('/api/contact-messages/:id', requireAdminAuth, async (req: Request, res: Response) => {
  const before = (db.contactMessages || []).length;
  db.contactMessages = (db.contactMessages || []).filter((m: any) => m.id !== req.params.id);
  if (db.contactMessages.length !== before) {
    await saveDbSync();
  }
  res.json({ success: true });
});

// Live AI Content Generation Assistant (Gemini 4 Hydrogen via @google/genai)
app.post('/api/ai/generate-content', requireAdminAuth, async (req: Request, res: Response) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured in Environment Secrets. Configure it to enable live AI generation.',
    });
    return;
  }

  const { prompt, type, language } = req.body;
  const contentCategory = typeof type === 'string' && type ? type : 'hero';
  const contextText = typeof prompt === 'string' && prompt.trim() ? prompt.trim() : 'Enterprise supply solutions, solar power, and multimodal logistics';

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const systemInstruction = `You are the corporate brand copywriter for FLOW LINES Supply Solutions & Logistics Services (Aden, Yemen · www.flowlines.pro). Write disciplined, credible institutional procurement and logistics copy in both English and Modern Standard Arabic, plus a clean photorealistic commercial photography prompt (no text in image). Requested content type: ${contentCategory}. UI preference language: ${language || 'ar'}.`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Generate ${contentCategory} copy and visual prompt for FLOW LINES focusing on: ${contextText}`,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            resultEn: { type: Type.STRING, description: 'Refined English corporate headline or copy' },
            resultAr: { type: Type.STRING, description: 'Refined Arabic corporate headline or copy' },
            suggestedImagePrompt: { type: Type.STRING, description: 'Photorealistic editorial visual prompt in English with no embedded text' },
          },
          required: ['resultEn', 'resultAr', 'suggestedImagePrompt'],
        },
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    res.json({
      success: true,
      resultEn: parsed.resultEn || '',
      resultAr: parsed.resultAr || '',
      suggestedImagePrompt: parsed.suggestedImagePrompt || '',
    });
  } catch (err: any) {
    console.error('Gemini AI generation error:', err);
    res.status(500).json({ error: err?.message || 'AI content generation failed' });
  }
});

// Company Settings
app.get('/api/settings', (req: Request, res: Response) => {
  res.json({ settings: db.settings });
});

app.put('/api/settings', requireAdminAuth, async (req: Request, res: Response) => {
  const { settings } = req.body;
  if (!settings) {
    res.status(400).json({ error: 'Settings payload required' });
    return;
  }
  db.settings = { ...db.settings, ...settings };
  await saveDbSync();
  res.json({ success: true, settings: db.settings });
});

// Operational Statistics (computed directly from real database records)
app.get('/api/stats', requireAdminAuth, (req: Request, res: Response) => {
  const totalRequests = db.requests.length;
  const newRequests = db.requests.filter((r) => r.status === 'New').length;
  const activeRequests = db.requests.filter((r) => !['Completed', 'Cancelled', 'Rejected'].includes(r.status)).length;
  const quotationsCount = db.quotations.length;
  const suppliersCount = db.suppliers.length;
  const pendingSuppliers = db.suppliers.filter((s) => s.status === 'Pending Review').length;
  const unreadInboxCount =
    db.requests.filter((r) => r.isRead === false && !r.archived).length +
    db.suppliers.filter((s) => s.isRead === false && !s.archived).length +
    (db.contactMessages || []).filter((m) => m.isRead === false && !m.archived).length;

  const totalQuotedValue = db.quotations.reduce((acc, q) => acc + (q.grandTotal || 0), 0);

  const statusBreakdown = db.requests.reduce((acc: Record<string, number>, r) => {
    acc[r.status] = (acc[r.status] || 0) + 1;
    return acc;
  }, {});

  const serviceBreakdown = db.requests.reduce((acc: Record<string, number>, r) => {
    acc[r.serviceId] = (acc[r.serviceId] || 0) + 1;
    return acc;
  }, {});

  res.json({
    totalRequests,
    newRequests,
    activeRequests,
    quotationsCount,
    suppliersCount,
    pendingSuppliers,
    unreadInboxCount,
    totalQuotedValue,
    statusBreakdown,
    serviceBreakdown,
  });
});

// -------------------------------------------------------------
// SINGLE-ADMIN PASSWORD AUTHENTICATION ROUTES
// -------------------------------------------------------------
app.get('/api/auth/status', (req: Request, res: Response) => {
  const state = getEffectivePasswordState();
  const authenticated = verifyBearerSession(req);
  res.json({
    needsSetup: !state.configured,
    envLocked: state.envLocked,
    authenticated,
    user: authenticated
      ? {
          id: 'admin',
          fullName: 'سليم العبسي — المدير التنفيذي (CEO)',
          role: 'admin',
        }
      : null,
  });
});

app.post('/api/auth/setup', rateLimitAuth, async (req: Request, res: Response) => {
  const state = getEffectivePasswordState();
  if (state.configured) {
    res.status(409).json({
      error: 'تم إعداد كلمة المرور مسبقاً. يرجى تسجيل الدخول أو تغييرها من داخل لوحة التحكم.',
    });
    return;
  }

  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const check = validatePasswordStrength(password);
  if (!check.valid) {
    res.status(400).json({ error: check.error || 'كلمة المرور غير صالحة.' });
    return;
  }

  const passwordHash = hashPassword(password);
  const pwdVersion = computePasswordVersion(passwordHash);
  db.adminAuth = {
    passwordHash,
    pwdVersion,
    updatedAt: new Date().toISOString(),
  };
  await saveDbSync();

  const token = signAdminToken(pwdVersion, SESSION_SECRET);
  res.status(201).json({
    success: true,
    token,
    envLocked: false,
    user: {
      id: 'admin',
      fullName: 'سليم العبسي — المدير التنفيذي (CEO)',
      role: 'admin',
    },
  });
});

app.post('/api/auth/login', rateLimitAuth, (req: Request, res: Response) => {
  const state = getEffectivePasswordState();
  if (!state.configured) {
    res.status(400).json({
      error: 'لم يتم تعيين كلمة مرور بعد. يرجى إنشاء كلمة مرور لوحة التحكم أولاً.',
      needsSetup: true,
    });
    return;
  }

  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!password) {
    res.status(400).json({ error: 'يرجى إدخال كلمة المرور.' });
    return;
  }

  let valid = false;
  if (state.envPassword) {
    valid = verifyTimingSafeString(password, state.envPassword);
  } else if (db.adminAuth?.passwordHash) {
    valid = verifyPasswordHash(password, db.adminAuth.passwordHash);
  }

  if (!valid) {
    res.status(401).json({ error: 'كلمة المرور غير صحيحة. يرجى التحقق والمحاولة مجدداً.' });
    return;
  }

  const token = signAdminToken(state.pwdVersion, SESSION_SECRET);
  res.json({
    success: true,
    token,
    envLocked: state.envLocked,
    user: {
      id: 'admin',
      fullName: 'سليم العبسي — المدير التنفيذي (CEO)',
      role: 'admin',
    },
  });
});

app.get('/api/auth/me', requireAdminAuth, (req: AuthenticatedRequest, res: Response) => {
  const state = getEffectivePasswordState();
  res.json({ user: req.authUser, envLocked: state.envLocked });
});

app.post('/api/auth/change-password', requireAdminAuth, async (req: Request, res: Response) => {
  const state = getEffectivePasswordState();
  if (state.envLocked) {
    res.status(400).json({
      error:
        'كلمة المرور مقفلة حالياً بواسطة متغير البيئة ADMIN_PASSWORD في الاستضافة. احذف ADMIN_PASSWORD من إعدادات البيئة لتفعيل تغييرها مباشرة من هنا.',
    });
    return;
  }

  const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
  const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

  if (!db.adminAuth?.passwordHash || !verifyPasswordHash(currentPassword, db.adminAuth.passwordHash)) {
    res.status(401).json({ error: 'كلمة المرور الحالية غير صحيحة.' });
    return;
  }

  const check = validatePasswordStrength(newPassword);
  if (!check.valid) {
    res.status(400).json({ error: check.error || 'كلمة المرور الجديدة غير صالحة.' });
    return;
  }

  const passwordHash = hashPassword(newPassword);
  const pwdVersion = computePasswordVersion(passwordHash);
  db.adminAuth = {
    passwordHash,
    pwdVersion,
    updatedAt: new Date().toISOString(),
  };
  await saveDbSync();

  const token = signAdminToken(pwdVersion, SESSION_SECRET);
  res.json({
    success: true,
    token,
    message: 'تم تحديث كلمة مرور لوحة التحكم بنجاح.',
  });
});

app.post('/api/auth/logout', (_req: Request, res: Response) => {
  res.json({ success: true });
});

// Storage & Supabase Status + Demo Cleanup
app.get('/api/admin/storage-status', requireAdminAuth, async (_req: Request, res: Response) => {
  // Perform a lightweight check if configured but not yet confirmed connected
  if (supabaseStore.getStatus().configured && !supabaseStore.getStatus().tablesReady) {
    await supabaseStore.loadState();
  }
  res.json({
    supabase: supabaseStore.getStatus(),
    setupSql: SUPABASE_SETUP_SQL,
    counts: {
      requests: db.requests.length,
      customers: db.customers.length,
      suppliers: db.suppliers.length,
      quotations: db.quotations.length,
      invoices: db.invoices.length,
      messages: db.contactMessages.length,
    },
  });
});

app.post('/api/admin/clear-demo-data', requireAdminAuth, async (req: Request, res: Response) => {
  const mode = req.body?.mode === 'all_operations' ? 'all_operations' : 'demo_only';
  const DEMO_REQUEST_IDS = new Set(['req-01', 'req-02']);
  const DEMO_CUSTOMER_IDS = new Set(['cust-01', 'cust-02']);
  const DEMO_SUPPLIER_IDS = new Set(['sup-01', 'sup-02']);
  const DEMO_QUOTE_IDS = new Set(['qt-01']);
  const DEMO_INVOICE_IDS = new Set(['inv-01']);
  const DEMO_MSG_IDS = new Set(['msg-01']);
  const DEMO_ACT_IDS = new Set(['act-01', 'act-02', 'act-03']);

  if (mode === 'all_operations') {
    db.requests = [];
    db.requestActivity = [];
    db.customers = [];
    db.suppliers = [];
    db.quotations = [];
    db.invoices = [];
    db.contactMessages = [];
  } else {
    db.requests = db.requests.filter((r) => !DEMO_REQUEST_IDS.has(r.id));
    db.requestActivity = db.requestActivity.filter((a) => !DEMO_ACT_IDS.has(a.id) && !DEMO_REQUEST_IDS.has(a.requestId));
    db.customers = db.customers.filter((c) => !DEMO_CUSTOMER_IDS.has(c.id));
    db.suppliers = db.suppliers.filter((s) => !DEMO_SUPPLIER_IDS.has(s.id));
    db.quotations = db.quotations.filter((q) => !DEMO_QUOTE_IDS.has(q.id));
    db.invoices = db.invoices.filter((i) => !DEMO_INVOICE_IDS.has(i.id));
    db.contactMessages = db.contactMessages.filter((m) => !DEMO_MSG_IDS.has(m.id));
  }

  await saveDbSync();

  res.json({
    success: true,
    mode,
    counts: {
      requests: db.requests.length,
      customers: db.customers.length,
      suppliers: db.suppliers.length,
      quotations: db.quotations.length,
      invoices: db.invoices.length,
      messages: db.contactMessages.length,
    },
  });
});

// -------------------------------------------------------------
// VITE DEV SERVER INTEGRATION
// -------------------------------------------------------------
async function startServer() {
  // Hydrate persistent state from Supabase if configured
  if (supabaseStore.getStatus().configured) {
    const cloudState = await supabaseStore.loadState<Partial<DatabaseState>>();
    if (cloudState) {
      db = hydrateMissingDefaults(cloudState);
      if (sanitizeAndMigrateDatabase(db)) {
        writeLocalDb();
        await supabaseStore.saveState(db);
      } else {
        writeLocalDb();
      }
      console.log('Hydrated FLOW LINES platform state from Supabase cloud storage.');
    } else if (supabaseStore.getStatus().tablesReady) {
      await supabaseStore.saveState(db);
      console.log('Seeded initial FLOW LINES state into Supabase cloud storage.');
    } else {
      console.warn('Supabase configured but tables not ready yet:', supabaseStore.getStatus().lastError);
    }
  }

  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FLOW LINES Enterprise Platform server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
