import express, { Request, Response, NextFunction } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import { initializeApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { GoogleGenAI, Type } from '@google/genai';
import nodemailer from 'nodemailer';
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
  resolveEmailRouting,
  detectEmailProviderStatus,
  buildClientConfirmationEmail,
  buildQuotationEmail,
  buildInvoiceEmail,
  buildRfqEmail,
  DEFAULT_HOSTINGER_SMTP_HOST,
  DEFAULT_HOSTINGER_SMTP_PORT,
  DEFAULT_HOSTINGER_SMTP_USER,
  InquiryChannel,
} from './src/utils/emailRouter.ts';
import {
  SlidingWindowRateLimiter,
  extractClientIp,
  isHoneypotTriggered,
} from './src/utils/rateLimiter.ts';
import {
  BOOTSTRAP_ADMIN_EMAIL,
  parseAndValidateUpload,
  resolveSafeUploadPath,
  resolveUserRole,
  redactPublicRequest,
} from './src/utils/serverSecurity.ts';
import type { SupportedLanguage } from './src/utils/i18nData.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize Firebase Admin strictly with projectId (for verifyIdToken on Starter Tier)
const firebaseConfigPath = path.join(__dirname, 'firebase-applet-config.json');
let firebaseProjectId = process.env.GOOGLE_CLOUD_PROJECT || '';
if (fs.existsSync(firebaseConfigPath)) {
  try {
    const fbCfg = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf-8'));
    if (fbCfg.projectId) firebaseProjectId = fbCfg.projectId;
  } catch (err) {
    console.error('Failed to read firebase-applet-config.json:', err);
  }
}
const adminApp = getApps().length > 0
  ? getApp()
  : initializeApp(firebaseProjectId ? { projectId: firebaseProjectId } : undefined);
const adminAuth = getAuth(adminApp);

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
        createdAt: '2026-11-04T12:00:00Z',
      },
    ],
    users: [
      {
        id: 'owner-bootstrap',
        email: BOOTSTRAP_ADMIN_EMAIL,
        fullName: 'سليم العبسي — المدير التنفيذي (CEO)',
        role: 'admin',
        isActive: true,
      },
    ],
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

  // 3. Ensure bootstrapped owner account & upload array exist, and deactivate legacy demo placeholders
  if (!Array.isArray(state.uploads)) {
    state.uploads = [];
    dirty = true;
  }
  if (!Array.isArray(state.users)) {
    state.users = [];
    dirty = true;
  }
  const existingOwner = state.users.find((u) => u.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL);
  if (!existingOwner) {
    state.users.unshift({
      id: 'owner-bootstrap',
      email: BOOTSTRAP_ADMIN_EMAIL,
      fullName: 'سليم العبسي — المدير التنفيذي (CEO)',
      role: 'admin',
      isActive: true,
    });
    dirty = true;
  } else if (existingOwner.fullName === 'المدير التنفيذي — FLOW LINES') {
    existingOwner.fullName = 'سليم العبسي — المدير التنفيذي (CEO)';
    dirty = true;
  }
  // Deactivate legacy passwordless demo users if present
  for (const u of state.users) {
    if (
      (u.email === 'admin@flowlines.pro' || u.email === 'staff@flowlines.pro') &&
      u.isActive !== false
    ) {
      u.isActive = false;
      dirty = true;
    }
  }

  return dirty;
}

// Load or initialize DB
let db: DatabaseState;
try {
  if (fs.existsSync(DB_FILE)) {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    db = JSON.parse(raw);
    // Ensure all keys exist
    const initial = getInitialDatabase();
    db.services = db.services || initial.services;
    db.settings = db.settings || initial.settings;
    db.cmsContent = db.cmsContent || initial.cmsContent;
    db.requests = db.requests || initial.requests;
    db.requestActivity = db.requestActivity || initial.requestActivity;
    db.customers = db.customers || initial.customers;
    db.suppliers = db.suppliers || initial.suppliers;
    db.quotations = db.quotations || initial.quotations;
    db.invoices = db.invoices || initial.invoices;
    db.uploads = db.uploads || [];
    db.users = db.users || initial.users;
    db.homeModules = db.homeModules || initial.homeModules;
    db.contactMessages = db.contactMessages || initial.contactMessages;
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

function saveDb() {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to save database file:', err);
  }
}

const app = express();
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// -------------------------------------------------------------
// AUTHENTICATION & RBAC MIDDLEWARE (FIREBASE ID TOKEN)
// -------------------------------------------------------------
interface AuthenticatedRequest extends Request {
  authUser?: {
    uid: string;
    email: string;
    role: 'admin' | 'staff';
    fullName: string;
    id: string;
    authorized: boolean;
  };
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const tok = header.slice(7).trim();
  return tok || null;
}

async function requireStaffAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required. Please sign in with an authorized account.' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const resolved = resolveUserRole(decoded.email, decoded.email_verified, db.users);
    if (!resolved.authorized || !resolved.role) {
      res.status(403).json({
        error: 'Access denied. Your verified email is not listed in the authorized FLOW LINES directory.',
      });
      return;
    }

    req.authUser = {
      uid: decoded.uid,
      email: (decoded.email || '').toLowerCase(),
      role: resolved.role,
      fullName: resolved.fullName || decoded.name || decoded.email || 'Staff Member',
      id: resolved.id,
      authorized: true,
    };
    next();
  } catch (err) {
    res.status(401).json({ error: 'Invalid or expired authentication session.' });
  }
}

function requireAdminRole(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.authUser || req.authUser.role !== 'admin') {
    res.status(403).json({ error: 'Administrator privileges are required for this operation.' });
    return;
  }
  next();
}

async function optionalStaffAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction) {
  const token = extractBearerToken(req);
  if (!token) {
    next();
    return;
  }
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const resolved = resolveUserRole(decoded.email, decoded.email_verified, db.users);
    if (resolved.authorized && resolved.role) {
      req.authUser = {
        uid: decoded.uid,
        email: (decoded.email || '').toLowerCase(),
        role: resolved.role,
        fullName: resolved.fullName || decoded.name || decoded.email || 'Staff Member',
        id: resolved.id,
        authorized: true,
      };
    }
  } catch {
    // Ignore invalid optional token for public views
  }
  next();
}

// -------------------------------------------------------------
// REST API ROUTES
// -------------------------------------------------------------

const uploadRateLimiter = new SlidingWindowRateLimiter(15 * 60 * 1000, 30);
const publicFormRateLimiter = new SlidingWindowRateLimiter(10 * 60 * 1000, 15);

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
        error: `Too many requests. Please try again in ${check.retryAfterSeconds} seconds.`,
      });
      return;
    }
    next();
  };
}

const rateLimitUploads = createRateLimitMiddleware(uploadRateLimiter, 'uploads');
const rateLimitSubmissions = createRateLimitMiddleware(publicFormRateLimiter, 'submissions');

async function sendRawEmail(params: {
  to: string;
  cc?: string;
  replyTo?: string;
  subject: string;
  text: string;
  meta?: Record<string, any>;
}): Promise<{ ok: boolean; error?: string }> {
  const status = detectEmailProviderStatus(process.env);
  if (!status.configured) return { ok: false, error: 'Email provider not configured' };

  try {
    if (status.provider === 'smtp' && process.env.SMTP_PASS) {
      const host =
        process.env.SMTP_HOST && !process.env.SMTP_HOST.startsWith('MY_')
          ? process.env.SMTP_HOST
          : DEFAULT_HOSTINGER_SMTP_HOST;
      const port = Number(process.env.SMTP_PORT) || DEFAULT_HOSTINGER_SMTP_PORT;
      const secure = process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : port === 465;
      const user =
        process.env.SMTP_USER && !process.env.SMTP_USER.startsWith('MY_')
          ? process.env.SMTP_USER
          : DEFAULT_HOSTINGER_SMTP_USER;

      const transporter = nodemailer.createTransport({
        host,
        port,
        secure,
        auth: {
          user,
          pass: process.env.SMTP_PASS,
        },
        connectionTimeout: 10000,
        greetingTimeout: 10000,
      });

      await transporter.sendMail({
        from: status.fromAddress,
        to: params.to,
        ...(params.cc ? { cc: params.cc } : {}),
        replyTo: params.replyTo || user,
        subject: params.subject,
        text: params.text,
      });
      return { ok: true };
    }

    if (status.provider === 'resend' && process.env.RESEND_API_KEY) {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: status.fromAddress,
          to: [params.to],
          ...(params.cc ? { cc: [params.cc] } : {}),
          reply_to: params.replyTo || status.fromAddress,
          subject: params.subject,
          text: params.text,
        }),
      });
      if (!response.ok) {
        const errBody = await response.text().catch(() => '');
        return { ok: false, error: `Resend HTTP ${response.status}: ${errBody}` };
      }
      return { ok: true };
    }

    if (status.provider === 'webhook' && process.env.EMAIL_WEBHOOK_URL) {
      const response = await fetch(process.env.EMAIL_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: status.fromAddress,
          to: params.to,
          ...(params.cc ? { cc: params.cc } : {}),
          replyTo: params.replyTo || status.fromAddress,
          subject: params.subject,
          text: params.text,
          ...(params.meta || {}),
        }),
      });
      if (!response.ok) {
        return { ok: false, error: `Webhook HTTP ${response.status}` };
      }
      return { ok: true };
    }
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Email dispatch error' };
  }

  return { ok: false, error: 'No email transport available' };
}

async function dispatchTransactionalEmail(options: {
  channel: InquiryChannel;
  referenceNumber: string;
  recipientName?: string;
  language?: string;
  replyToEmail: string;
  summaryText: string;
}): Promise<{
  sent: boolean;
  clientAutoReplySent: boolean;
  configured: boolean;
  routedTo: string;
  subject: string;
  message: string;
}> {
  const status = detectEmailProviderStatus(process.env);
  const lang = (['ar', 'en', 'fr', 'de', 'zh'].includes(options.language || '')
    ? options.language
    : 'en') as SupportedLanguage;
  const routing = resolveEmailRouting(options.channel, options.referenceNumber, lang);

  if (!status.configured) {
    return {
      sent: false,
      clientAutoReplySent: false,
      configured: false,
      routedTo: routing.recipient,
      subject: routing.subject,
      message: `Email provider not configured; submission safely saved and queued for ${routing.recipient}.`,
    };
  }

  const primaryInbox =
    process.env.EMAIL_PRIMARY_INBOX && !process.env.EMAIL_PRIMARY_INBOX.startsWith('MY_')
      ? process.env.EMAIL_PRIMARY_INBOX
      : DEFAULT_HOSTINGER_SMTP_USER;

  const shouldCcPrimary =
    status.provider !== 'smtp' &&
    primaryInbox.toLowerCase() !== routing.recipient.toLowerCase();

  const internalRes = await sendRawEmail({
    to: routing.recipient,
    ...(shouldCcPrimary ? { cc: primaryInbox } : {}),
    replyTo: options.replyToEmail,
    subject: routing.subject,
    text: options.summaryText,
    meta: {
      referenceNumber: options.referenceNumber,
      channel: options.channel,
      language: lang,
      direction: 'internal_desk',
    },
  });

  let effectiveInternalRes = internalRes;
  let routedRecipient = routing.recipient;
  const fallbackInbox =
    status.provider === 'smtp'
      ? process.env.SMTP_USER && !process.env.SMTP_USER.startsWith('MY_')
        ? process.env.SMTP_USER
        : DEFAULT_HOSTINGER_SMTP_USER
      : undefined;

  if (!effectiveInternalRes.ok && fallbackInbox && fallbackInbox.toLowerCase() !== routing.recipient.toLowerCase()) {
    const fallbackAttempt = await sendRawEmail({
      to: fallbackInbox,
      replyTo: options.replyToEmail,
      subject: `[${routing.recipient}] ${routing.subject}`,
      text: options.summaryText,
      meta: {
        referenceNumber: options.referenceNumber,
        channel: options.channel,
        language: lang,
        direction: 'internal_desk_fallback',
      },
    });
    if (fallbackAttempt.ok) {
      effectiveInternalRes = fallbackAttempt;
      routedRecipient = fallbackInbox;
    }
  }

  let clientAutoReplySent = false;
  if (options.replyToEmail && /\S+@\S+\.\S+/.test(options.replyToEmail)) {
    const baseAppUrl = (process.env.APP_URL && !process.env.APP_URL.startsWith('MY_'))
      ? process.env.APP_URL.replace(/\/$/, '')
      : 'https://flowlines.pro';
    const trackingUrl = options.channel === 'procurement'
      ? `${baseAppUrl}/?page=track&ref=${encodeURIComponent(options.referenceNumber)}`
      : undefined;

    const autoReply = buildClientConfirmationEmail({
      channel: options.channel,
      referenceNumber: options.referenceNumber,
      recipientName: options.recipientName || 'Valued Client',
      trackingUrl,
      language: lang,
    });

    const replyRes = await sendRawEmail({
      to: options.replyToEmail,
      replyTo: routing.recipient,
      subject: autoReply.subject,
      text: autoReply.text,
      meta: {
        referenceNumber: options.referenceNumber,
        channel: options.channel,
        language: lang,
        direction: 'client_confirmation',
      },
    });
    clientAutoReplySent = replyRes.ok;
  }

  if (effectiveInternalRes.ok) {
    return {
      sent: true,
      clientAutoReplySent,
      configured: true,
      routedTo: routedRecipient,
      subject: routing.subject,
      message: clientAutoReplySent
        ? `Notification dispatched to ${routedRecipient} & confirmation sent to ${options.replyToEmail}.`
        : `Notification dispatched to ${routedRecipient}.`,
    };
  }

  console.error('Transactional email dispatch error:', internalRes.error);
  return {
    sent: false,
    clientAutoReplySent,
    configured: true,
    routedTo: routing.recipient,
    subject: routing.subject,
    message: `Delivery attempted to ${routing.recipient}; record safely saved in database.`,
  };
}

// Health & System Info
app.get('/api/health', (req: Request, res: Response) => {
  const emailStatus = detectEmailProviderStatus(process.env);
  res.json({
    status: 'ok',
    system: 'FLOW LINES Supply Solutions & Logistics Platform',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    emailProviderConfigured: emailStatus.configured,
    emailProvider: emailStatus.provider,
  });
});

app.get('/api/email/status', requireStaffAuth, (_req: Request, res: Response) => {
  res.json(detectEmailProviderStatus(process.env));
});

// Binary File Uploads (Public intake -> Authenticated staff download)
app.post('/api/uploads', rateLimitUploads, (req: Request, res: Response) => {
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
    const meta = {
      id,
      storedFileName,
      fileName: parsed.safeName,
      fileSize: parsed.buffer.length,
      fileType: typeof req.body?.fileType === 'string' ? req.body.fileType : 'application/octet-stream',
      uploadedAt: new Date().toISOString(),
    };
    db.uploads.unshift(meta);
    saveDb();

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

app.get('/api/uploads/:id', requireStaffAuth, (req: Request, res: Response) => {
  const meta = db.uploads.find((u) => u.id === req.params.id);
  if (!meta) {
    res.status(404).json({ error: 'Uploaded binary file not found on server' });
    return;
  }

  const targetPath = resolveSafeUploadPath(UPLOADS_DIR, meta.storedFileName);
  if (!targetPath || !fs.existsSync(targetPath)) {
    res.status(404).json({ error: 'Attachment binary missing from storage directory' });
    return;
  }

  res.setHeader('Content-Type', meta.fileType || 'application/octet-stream');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${encodeURIComponent(meta.fileName)}"`
  );
  res.send(fs.readFileSync(targetPath));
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
app.get('/api/requests', requireStaffAuth, (req: Request, res: Response) => {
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

app.get('/api/requests/:id', optionalStaffAuth, (req: AuthenticatedRequest, res: Response) => {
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
    notes: 'Requisition recorded successfully in database with unique reference code.',
    createdAt: new Date().toISOString(),
  });

  saveDb();

  const emailNotice = await dispatchTransactionalEmail({
    channel: 'procurement',
    referenceNumber,
    recipientName: newRequest.fullName,
    language: payload.language,
    replyToEmail: newRequest.email,
    summaryText: [
      `Reference: ${referenceNumber}`,
      `Client: ${newRequest.fullName} (${newRequest.organization || 'Individual'})`,
      `Email: ${newRequest.email} | Phone: ${newRequest.phone}`,
      `Service Category: ${newRequest.serviceId}`,
      newRequest.deliveryLocation ? `Delivery Location: ${newRequest.deliveryLocation}` : '',
      newRequest.quantity ? `Quantity: ${newRequest.quantity} ${newRequest.unitOfMeasurement || ''}` : '',
      `Requirements: ${newRequest.requirements}`,
    ]
      .filter(Boolean)
      .join('\n'),
  });

  res.status(201).json({
    success: true,
    referenceNumber,
    requestId: newRequest.id,
    request: newRequest,
    emailNotice,
  });
});

app.patch('/api/requests/:id', requireStaffAuth, (req: AuthenticatedRequest, res: Response) => {
  const request = db.requests.find((r) => r.id === req.params.id);
  if (!request) {
    res.status(404).json({ error: 'Requisition not found' });
    return;
  }

  const { status, assignedTo, internalNotes } = req.body;
  const actorName = req.authUser?.fullName || req.body?.actorName || 'Administrative Staff';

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

  if (assignedTo !== undefined) {
    request.assignedTo = assignedTo;
    const user = db.users.find((u) => u.id === assignedTo || u.email === assignedTo);
    request.assignedToName = user ? user.fullName : 'Unassigned';

    db.requestActivity.push({
      id: `act-${Date.now()}`,
      requestId: request.id,
      actorName,
      action: 'Assignment Update',
      previousStatus: request.status,
      newStatus: request.status,
      notes: `Requisition assigned to ${request.assignedToName}.`,
      createdAt: new Date().toISOString(),
    });
  }

  if (internalNotes !== undefined) {
    request.internalNotes = internalNotes;
  }

  request.updatedAt = new Date().toISOString();
  saveDb();

  res.json({ success: true, request });
});

// Suppliers Registration & Management
app.get('/api/suppliers', requireStaffAuth, (req: Request, res: Response) => {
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

app.post('/api/requests/:id/rfq-dispatch', requireStaffAuth, async (req: AuthenticatedRequest, res: Response) => {
  const request = db.requests.find((r) => r.id === req.params.id);
  if (!request) {
    res.status(404).json({ error: 'Requisition not found' });
    return;
  }

  const supplierIds: string[] = Array.isArray(req.body?.supplierIds) ? req.body.supplierIds : [];
  const customNote = typeof req.body?.customNote === 'string' ? req.body.customNote.trim() : '';
  if (supplierIds.length === 0) {
    res.status(400).json({ error: 'Select at least one supplier to dispatch an RFQ.' });
    return;
  }

  const targetSuppliers = db.suppliers.filter((s) => supplierIds.includes(s.id) && s.email);
  if (targetSuppliers.length === 0) {
    res.status(404).json({ error: 'No valid suppliers matched selection.' });
    return;
  }

  const emailStatus = detectEmailProviderStatus(process.env);
  let sentCount = 0;
  for (const sup of targetSuppliers) {
    const mail = buildRfqEmail({
      request,
      supplierCompany: sup.companyName,
      customNote,
    });
    if (emailStatus.configured) {
      const result = await sendRawEmail({
        to: sup.email,
        replyTo: 'crm@flowlines.pro',
        subject: mail.subject,
        text: mail.text,
        meta: { type: 'rfq', referenceNumber: request.referenceNumber, supplierId: sup.id },
      });
      if (result.ok) sentCount += 1;
    }
  }

  const prevStatus = request.status;
  if (request.status === 'New' || request.status === 'Under Review') {
    request.status = 'Quotation Preparation';
  }
  request.updatedAt = new Date().toISOString();

  db.requestActivity.push({
    id: `act-${Date.now()}`,
    requestId: request.id,
    actorName: req.authUser?.fullName || 'Procurement Desk',
    action: 'RFQ Dispatched',
    previousStatus: prevStatus,
    newStatus: request.status,
    notes: `RFQ logged for ${targetSuppliers.map((s) => s.companyName).join(', ')} (${emailStatus.configured ? `${sentCount}/${targetSuppliers.length} sent` : 'queued — email secret pending'}).`,
    createdAt: new Date().toISOString(),
  });
  saveDb();

  res.json({
    success: true,
    request,
    dispatchedCount: targetSuppliers.length,
    sentCount,
    emailConfigured: emailStatus.configured,
    suppliers: targetSuppliers.map((s) => ({ id: s.id, companyName: s.companyName, email: s.email })),
  });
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
    documents,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  db.suppliers.unshift(supplier);
  saveDb();

  const emailNotice = await dispatchTransactionalEmail({
    channel: 'supplier',
    referenceNumber,
    recipientName: supplier.contactName,
    language: payload.language,
    replyToEmail: supplier.email,
    summaryText: [
      `Supplier Reference: ${referenceNumber}`,
      `Company: ${supplier.companyName} (${supplier.country})`,
      `Representative: ${supplier.contactName} | ${supplier.email} | ${supplier.phone}`,
      `Capabilities: ${supplier.capabilitiesSummary}`,
    ].join('\n'),
  });

  res.status(201).json({
    success: true,
    referenceNumber,
    supplier,
    emailNotice,
    message: 'Supplier registration received and logged for formal review.',
  });
});

app.patch('/api/suppliers/:id', requireStaffAuth, (req: Request, res: Response) => {
  const supplier = db.suppliers.find((s) => s.id === req.params.id);
  if (!supplier) {
    res.status(404).json({ error: 'Supplier not found' });
    return;
  }

  const { status, reviewNotes } = req.body;
  if (status) supplier.status = status;
  if (reviewNotes !== undefined) supplier.reviewNotes = reviewNotes;

  supplier.updatedAt = new Date().toISOString();
  saveDb();

  res.json({ success: true, supplier });
});

// Customers & Organizations
app.get('/api/customers', requireStaffAuth, (req: Request, res: Response) => {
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
app.get('/api/quotations', requireStaffAuth, (req: Request, res: Response) => {
  res.json({ quotations: db.quotations });
});

app.get('/api/quotations/:id', requireStaffAuth, (req: Request, res: Response) => {
  const quotation = db.quotations.find((q) => q.id === req.params.id || q.quoteNumber === req.params.id);
  if (!quotation) {
    res.status(404).json({ error: 'Quotation not found' });
    return;
  }
  res.json({ quotation });
});

app.post('/api/quotations', requireStaffAuth, (req: Request, res: Response) => {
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

  // If linked to request, update request status and record activity
  if (quote.requestId) {
    const reqItem = db.requests.find((r) => r.id === quote.requestId);
    if (reqItem && reqItem.status !== 'Quotation Sent') {
      reqItem.status = 'Quotation Preparation';
      db.requestActivity.push({
        id: `act-${Date.now()}`,
        requestId: reqItem.id,
        actorName: 'Quotation Engine',
        action: 'Quotation Generated',
        previousStatus: reqItem.status,
        newStatus: 'Quotation Preparation',
        notes: `Formal quotation ${quote.quoteNumber} prepared for amount ${quote.currency} ${quote.grandTotal.toLocaleString()}.`,
        createdAt: new Date().toISOString(),
      });
    }
  }

  saveDb();
  res.status(201).json({ success: true, quotation: quote });
});

app.patch('/api/quotations/:id', requireStaffAuth, (req: Request, res: Response) => {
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
  saveDb();

  res.json({ success: true, quotation: quote });
});

app.post('/api/quotations/:id/send-email', requireStaffAuth, async (req: AuthenticatedRequest, res: Response) => {
  const quote = db.quotations.find((q) => q.id === req.params.id);
  if (!quote) {
    res.status(404).json({ error: 'Quotation not found' });
    return;
  }

  const lang = req.body?.language === 'ar' ? 'ar' : 'en';
  const mail = buildQuotationEmail({ quotation: quote, language: lang });
  const emailStatus = detectEmailProviderStatus(process.env);
  let sent = false;

  if (emailStatus.configured) {
    const result = await sendRawEmail({
      to: quote.recipientEmail,
      replyTo: 'crm@flowlines.pro',
      subject: mail.subject,
      text: mail.text,
      meta: { type: 'quotation', quoteNumber: quote.quoteNumber },
    });
    sent = result.ok;
  }

  quote.status = 'Sent';
  quote.updatedAt = new Date().toISOString();

  if (quote.requestId) {
    const reqItem = db.requests.find((r) => r.id === quote.requestId);
    if (reqItem && canTransitionRequestStatus(reqItem.status, 'Quotation Sent')) {
      const prev = reqItem.status;
      reqItem.status = 'Quotation Sent';
      reqItem.updatedAt = new Date().toISOString();
      db.requestActivity.push({
        id: `act-${Date.now()}`,
        requestId: reqItem.id,
        actorName: req.authUser?.fullName || 'Operations Director',
        action: 'Quotation Sent',
        previousStatus: prev,
        newStatus: 'Quotation Sent',
        notes: `Quotation ${quote.quoteNumber} ${sent ? `emailed to ${quote.recipientEmail}` : 'marked as Sent (email secret pending)'}.`,
        createdAt: new Date().toISOString(),
      });
    }
  }

  saveDb();
  res.json({
    success: true,
    sent,
    emailConfigured: emailStatus.configured,
    quotation: quote,
  });
});

// Invoices
app.get('/api/invoices', requireStaffAuth, (req: Request, res: Response) => {
  res.json({ invoices: db.invoices });
});

app.post('/api/invoices', requireStaffAuth, (req: Request, res: Response) => {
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
  saveDb();
  res.status(201).json({ success: true, invoice });
});

app.patch('/api/invoices/:id', requireStaffAuth, (req: Request, res: Response) => {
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
  saveDb();
  res.json({ success: true, invoice });
});

app.post('/api/invoices/:id/send-email', requireStaffAuth, async (req: Request, res: Response) => {
  const invoice = db.invoices.find((i) => i.id === req.params.id);
  if (!invoice) {
    res.status(404).json({ error: 'Invoice not found' });
    return;
  }

  const lang = req.body?.language === 'ar' ? 'ar' : 'en';
  const mail = buildInvoiceEmail({ invoice, language: lang });
  const emailStatus = detectEmailProviderStatus(process.env);
  let sent = false;

  if (emailStatus.configured) {
    const result = await sendRawEmail({
      to: invoice.recipientEmail,
      replyTo: 'crm@flowlines.pro',
      subject: mail.subject,
      text: mail.text,
      meta: { type: 'invoice', invoiceNumber: invoice.invoiceNumber },
    });
    sent = result.ok;
  }

  if (invoice.status === 'Draft') {
    invoice.status = 'Issued';
    invoice.updatedAt = new Date().toISOString();
    saveDb();
  }

  res.json({
    success: true,
    sent,
    emailConfigured: emailStatus.configured,
    invoice,
  });
});

// CMS Website Content
app.get('/api/content', (req: Request, res: Response) => {
  res.json({ content: db.cmsContent });
});

app.put('/api/content', requireStaffAuth, (req: Request, res: Response) => {
  const { content } = req.body;
  if (!content) {
    res.status(400).json({ error: 'Content payload required' });
    return;
  }
  db.cmsContent = { ...db.cmsContent, ...content };
  saveDb();
  res.json({ success: true, content: db.cmsContent });
});

// Modular CMS Endpoints
app.get('/api/modules', (req: Request, res: Response) => {
  res.json({ modules: db.homeModules });
});

app.put('/api/modules', requireStaffAuth, (req: Request, res: Response) => {
  const { modules } = req.body;
  if (!modules) {
    res.status(400).json({ error: 'Modules payload required' });
    return;
  }
  db.homeModules = { ...db.homeModules, ...modules };
  saveDb();
  res.json({ success: true, modules: db.homeModules });
});

app.put('/api/modules/:id', requireStaffAuth, (req: Request, res: Response) => {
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

  saveDb();
  res.json({ success: true, module: db.homeModules[moduleId], order: db.homeModules.modulesOrder });
});

// Testimonials Endpoints (public strictly sees 'approved'; staff can query all)
app.get('/api/testimonials', optionalStaffAuth, (req: AuthenticatedRequest, res: Response) => {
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

app.post('/api/testimonials', rateLimitSubmissions, (req: Request, res: Response) => {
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
    status: 'pending', // Requires admin moderation
    createdAt: new Date().toISOString(),
  };

  if (!db.homeModules.testimonials_carousel) {
    db.homeModules.testimonials_carousel = INITIAL_MODULES_CONFIG.testimonials_carousel;
  }
  db.homeModules.testimonials_carousel.items.unshift(newTestimonial);
  saveDb();

  res.status(201).json({ success: true, testimonial: newTestimonial, message: 'Testimonial submitted for review' });
});

app.patch('/api/testimonials/:id', requireStaffAuth, (req: Request, res: Response) => {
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

  saveDb();
  res.json({ success: true, testimonial: target });
});

app.delete('/api/testimonials/:id', requireStaffAuth, (req: Request, res: Response) => {
  const id = req.params.id;
  if (db.homeModules?.testimonials_carousel?.items) {
    db.homeModules.testimonials_carousel.items = db.homeModules.testimonials_carousel.items.filter(
      (t: any) => t.id !== id
    );
    saveDb();
  }
  res.json({ success: true });
});

// Omnichannel Contact Messages
app.get('/api/contact-messages', requireStaffAuth, (req: Request, res: Response) => {
  res.json({ messages: db.contactMessages || [] });
});

app.post('/api/contact-messages', rateLimitSubmissions, async (req: Request, res: Response) => {
  const { fullName, email, phone, subject, message, serviceInterest, channel, language } = req.body;
  if (!fullName || !email || !message) {
    res.status(400).json({ error: 'Full name, email, and message content are required' });
    return;
  }

  const validChannel: InquiryChannel = ['general', 'procurement', 'supplier', 'executive', 'consultation'].includes(channel)
    ? channel
    : 'general';

  const msgId = `msg-${Date.now()}`;
  const emailNotice = await dispatchTransactionalEmail({
    channel: validChannel,
    referenceNumber: msgId.toUpperCase(),
    recipientName: String(fullName).trim(),
    language,
    replyToEmail: String(email).trim(),
    summaryText: [
      `Contact ID: ${msgId.toUpperCase()}`,
      `From: ${fullName} <${email}> (${phone || 'No phone'})`,
      `Subject: ${subject || 'General Operations Inquiry'}`,
      `Message:\n${message}`,
    ].join('\n'),
  });

  const newMessage = {
    id: msgId,
    fullName,
    email,
    phone: phone || '',
    subject: subject || 'General Operations Inquiry',
    message,
    serviceInterest: serviceInterest || 'General',
    routedTo: emailNotice.routedTo,
    status: 'new',
    createdAt: new Date().toISOString(),
  };

  db.contactMessages = db.contactMessages || [];
  db.contactMessages.unshift(newMessage);
  saveDb();

  res.status(201).json({ success: true, message: newMessage, emailNotice });
});

app.patch('/api/contact-messages/:id', requireStaffAuth, (req: Request, res: Response) => {
  const id = req.params.id;
  const { status } = req.body;
  const msg = (db.contactMessages || []).find((m: any) => m.id === id);

  if (!msg) {
    res.status(404).json({ error: 'Message not found' });
    return;
  }

  if (status) msg.status = status;
  saveDb();
  res.json({ success: true, message: msg });
});

// Live AI Content Generation Assistant (Gemini 4 Hydrogen via @google/genai)
app.post('/api/ai/generate-content', requireStaffAuth, async (req: Request, res: Response) => {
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

app.put('/api/settings', requireStaffAuth, requireAdminRole, (req: Request, res: Response) => {
  const { settings } = req.body;
  if (!settings) {
    res.status(400).json({ error: 'Settings payload required' });
    return;
  }
  db.settings = { ...db.settings, ...settings };
  saveDb();
  res.json({ success: true, settings: db.settings });
});

// Operational Statistics (computed directly from real database records)
app.get('/api/stats', requireStaffAuth, (req: Request, res: Response) => {
  const totalRequests = db.requests.length;
  const newRequests = db.requests.filter((r) => r.status === 'New').length;
  const activeRequests = db.requests.filter((r) => !['Completed', 'Cancelled', 'Rejected'].includes(r.status)).length;
  const quotationsCount = db.quotations.length;
  const suppliersCount = db.suppliers.length;
  const pendingSuppliers = db.suppliers.filter((s) => s.status === 'Pending Review').length;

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
    totalQuotedValue,
    statusBreakdown,
    serviceBreakdown,
  });
});

// Firebase Verified Identity & Staff Directory Endpoints
app.get('/api/auth/me', requireStaffAuth, (req: AuthenticatedRequest, res: Response) => {
  res.json({ user: req.authUser });
});

app.get('/api/auth/staff', requireStaffAuth, (_req: Request, res: Response) => {
  res.json({ staff: db.users });
});

app.post('/api/auth/staff', requireStaffAuth, requireAdminRole, (req: Request, res: Response) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : '';
  const role = req.body?.role === 'admin' ? 'admin' : 'staff';
  const isActive = req.body?.isActive !== false;

  if (!email || !/\S+@\S+\.\S+/.test(email)) {
    res.status(400).json({ error: 'Valid email address is required' });
    return;
  }
  if (!fullName || fullName.length < 2) {
    res.status(400).json({ error: 'Staff full name is required' });
    return;
  }
  if (email === BOOTSTRAP_ADMIN_EMAIL && (!isActive || role !== 'admin')) {
    res.status(400).json({ error: 'Cannot downgrade or deactivate the bootstrapped owner account' });
    return;
  }

  const existing = db.users.find((u) => u.email?.toLowerCase() === email);
  if (existing) {
    existing.fullName = fullName;
    existing.role = role;
    existing.isActive = isActive;
    saveDb();
    res.json({ success: true, member: existing, staff: db.users });
    return;
  }

  const member = {
    id: `user-${Date.now()}`,
    email,
    fullName,
    role,
    isActive,
  };
  db.users.push(member);
  saveDb();
  res.status(201).json({ success: true, member, staff: db.users });
});

app.delete('/api/auth/staff/:email', requireStaffAuth, requireAdminRole, (req: Request, res: Response) => {
  const email = decodeURIComponent(req.params.email || '').trim().toLowerCase();
  if (!email || email === BOOTSTRAP_ADMIN_EMAIL) {
    res.status(400).json({ error: 'Cannot delete the bootstrapped owner administrator account' });
    return;
  }
  db.users = db.users.filter((u) => u.email?.toLowerCase() !== email);
  saveDb();
  res.json({ success: true, staff: db.users });
});

// Cloud Hydration & Demo Data Cleanup (Authenticated Admin/Staff Operations)
app.post('/api/admin/hydrate-from-cloud', requireStaffAuth, (req: Request, res: Response) => {
  const { requests, suppliers, customers, quotations, invoices, contactMessages } = req.body || {};
  let mergedCount = 0;

  const mergeById = (existing: any[], incomingList: any[]) => {
    if (!Array.isArray(incomingList)) return existing;
    const map = new Map<string, any>();
    for (const item of existing) {
      if (item?.id) map.set(item.id, item);
    }
    for (const item of incomingList) {
      if (item?.id && !map.has(item.id)) {
        map.set(item.id, item);
        mergedCount += 1;
      }
    }
    return Array.from(map.values()).sort(
      (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
    );
  };

  db.requests = mergeById(db.requests, requests);
  db.suppliers = mergeById(db.suppliers, suppliers);
  db.customers = mergeById(db.customers, customers);
  db.quotations = mergeById(db.quotations, quotations);
  db.invoices = mergeById(db.invoices, invoices);
  db.contactMessages = mergeById(db.contactMessages, contactMessages);

  if (mergedCount > 0) saveDb();
  res.json({ success: true, mergedCount });
});

app.post('/api/admin/clear-demo-data', requireStaffAuth, requireAdminRole, (req: Request, res: Response) => {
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

  // Keep only non-owner real staff accounts
  db.users = db.users.filter((u) => u.isActive !== false);
  saveDb();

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
