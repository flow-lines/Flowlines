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
import {
  calculateDealProfitability,
  calculateNetCashflow,
  isSlaOverdue,
  isFollowUpDue,
  summarizeInvoicePayments,
} from './src/utils/operationsLogic.ts';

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
  purchaseOrders: any[];
  catalogItems: any[];
  phonebookContacts: any[];
  officialLetters: any[];
  officeTasks: any[];
  shipments: any[];
  expenses: any[];
  companyVault: any[];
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
    purchaseOrders: [],
    catalogItems: [
      {
        id: 'cat-01',
        title: 'لوح طاقة شمسية 550W Mono PERC Tier-1',
        category: 'solar_energy',
        unit: 'لوح / Panel',
        defaultUnitPrice: 115,
        currency: 'USD',
        notes: 'ضمان أداء خطي 25 عاماً',
        createdAt: '2026-11-01T08:00:00Z',
      },
      {
        id: 'cat-02',
        title: 'إنفرتر هجين 10kW ثلاثي الطور (Hybrid Inverter)',
        category: 'solar_energy',
        unit: 'وحدة / Unit',
        defaultUnitPrice: 1450,
        currency: 'USD',
        notes: 'شامل الحماية والربط المتوازي',
        createdAt: '2026-11-01T08:00:00Z',
      },
      {
        id: 'cat-03',
        title: 'شحن وتخليص حاوية مبردة 40 قدم (Reefer 40ft HC)',
        category: 'sea_freight',
        unit: 'حاوية / Container',
        defaultUnitPrice: 3800,
        currency: 'USD',
        notes: 'شامل المناولة في ميناء عدن',
        createdAt: '2026-11-01T08:00:00Z',
      },
    ],
    phonebookContacts: [
      {
        id: 'pb-01',
        name: 'أ. خالد السقطري — مكتب التخليص السريع',
        organization: 'عدن للتخليص الجمركي والملاحة',
        category: 'customs_broker',
        phone: '+967 777 440 210',
        whatsapp: '+967777440210',
        email: 'customs@adenclearance.example',
        city: 'عدن — المعلا / المنطقة الحرة',
        country: 'Yemen',
        notes: 'مخلص جمركي معتمد لحاويات الطاقة الشمسية والمعدات الطبية في ميناء عدن.',
        favorite: true,
        source: 'manual',
        createdAt: '2026-11-01T09:00:00Z',
      },
    ],
    officialLetters: [
      {
        id: 'ltr-01',
        letterNumber: 'FL-LTR-202611-8801',
        templateType: 'intro',
        direction: 'outgoing',
        recipientName: 'Nadia Karim',
        recipientOrganization: 'Regional Aid Logistics Bureau',
        recipientEmail: 'n.karim@aidbureau.org',
        subject: 'خطاب تعريف واعتماد مورد — شركة فلو لاينز (FLOW LINES)',
        body: 'السادة / Regional Aid Logistics Bureau المحترمين،\nتحية طيبة وبعد،،،\n\nتهديكم شركة فلو لاينز لحلول الإمداد والخدمات اللوجستية (المقر الرئيسي: خور مكسر، عدن) أطيب التحيات، ويسعدنا تقديم ملف الاعتماد المؤسسي لدعم احتياجاتكم في التوريد والطاقة الشمسية والنقل اللوجستي المتكامل.\n\nوتفضلوا بقبول فائق الاحترام،،،',
        linkedRequestRef: 'FL-REQ-202611-1042',
        issueDate: '2026-11-03',
        status: 'Issued',
        attachment: null,
        createdAt: '2026-11-03T10:30:00Z',
        updatedAt: '2026-11-03T10:30:00Z',
      },
    ],
    officeTasks: [
      {
        id: 'tsk-01',
        title: 'متابعة اعتماد عرض السعر FL-QT-202611-7014 وتحديث جاهزية بطاريات الليثيوم',
        category: 'follow_up',
        priority: 'high',
        dueDate: '2026-11-12',
        linkedRef: 'FL-REQ-202611-1042',
        notes: 'تأكيد جدول الشحن النهائي مع المكتب الإقليمي.',
        completed: false,
        completedAt: null,
        createdAt: '2026-11-03T11:00:00Z',
      },
    ],
    shipments: [
      {
        id: 'shp-01',
        shipmentNumber: 'FL-SHP-202611-5011',
        requestId: 'req-01',
        requestRef: 'FL-REQ-202611-1042',
        clientName: 'Regional Aid Logistics Bureau',
        carrierName: 'MSC Maritime / Gulf Feeder',
        mode: 'sea',
        trackingCode: 'MSCU-8841209-AD',
        origin: 'Jebel Ali Port, UAE',
        destination: 'Aden Free Zone -> Mafraq Hub',
        stage: 'In Transit',
        etaDate: '2026-12-08',
        notes: '1x40ft HC Container with export wooden pallets & test certificates.',
        showOnClientTrack: true,
        updatedAt: '2026-11-04T09:00:00Z',
        createdAt: '2026-11-04T09:00:00Z',
      },
    ],
    expenses: [
      {
        id: 'exp-01',
        expenseNumber: 'FL-EXP-202611-3101',
        title: 'رسوم تصديق وتجهيز ملفات مناقصة وعينات فنية',
        category: 'office_hosting',
        amount: 185,
        currency: 'USD',
        expenseDate: '2026-11-03',
        linkedRequestRef: 'FL-REQ-202611-1042',
        vendorOrPayee: 'مكتب الخدمات الإدارية — خور مكسر',
        notes: 'مصروف تشغيل إداري قابل للمطابقة.',
        receiptAttachment: null,
        createdAt: '2026-11-03T13:00:00Z',
      },
    ],
    companyVault: [
      {
        id: 'vlt-01',
        title: 'بيانات القيد التجاري والتعريف الرسمي — فلو لاينز (عدن)',
        docCategory: 'registration',
        referenceCode: 'FL-CR-ADEN-2026',
        expiryDate: '2027-12-31',
        notes: 'ارفع هنا صورة السجل التجاري والبطاقة الضريبية الرسمية عند توفر النسخة الممسوحة.',
        attachment: null,
        createdAt: '2026-11-01T08:00:00Z',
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

  if (!Array.isArray(state.purchaseOrders)) {
    state.purchaseOrders = [];
    dirty = true;
  }
  if (!Array.isArray(state.catalogItems)) {
    state.catalogItems = getInitialDatabase().catalogItems;
    dirty = true;
  }
  if (!Array.isArray(state.phonebookContacts)) {
    state.phonebookContacts = getInitialDatabase().phonebookContacts;
    dirty = true;
  }
  if (!Array.isArray(state.officialLetters)) {
    state.officialLetters = getInitialDatabase().officialLetters;
    dirty = true;
  }
  if (!Array.isArray(state.officeTasks)) {
    state.officeTasks = getInitialDatabase().officeTasks;
    dirty = true;
  }
  if (!Array.isArray(state.shipments)) {
    state.shipments = getInitialDatabase().shipments;
    dirty = true;
  }
  if (!Array.isArray(state.expenses)) {
    state.expenses = getInitialDatabase().expenses;
    dirty = true;
  }
  if (!Array.isArray(state.companyVault)) {
    state.companyVault = getInitialDatabase().companyVault;
    dirty = true;
  }
  for (const inv of state.invoices || []) {
    if (!Array.isArray(inv.payments)) {
      inv.payments = [];
      dirty = true;
    }
  }
  if (state.settings) {
    if (state.settings.bankDetails === undefined) {
      state.settings.bankDetails = 'يتم تحديد بيانات التحويل البنكي / الحساب المعتمد لدى فلو لاينز عند إصدار أمر التعميد الرسمي.';
      dirty = true;
    }
    if (state.settings.officialSealText === undefined) {
      state.settings.officialSealText = 'FLOW LINES — ADEN HQ · OFFICIAL SEAL';
      dirty = true;
    }
    if (state.settings.commercialRegistration === undefined) {
      state.settings.commercialRegistration = '';
      dirty = true;
    }
    if (state.settings.taxId === undefined) {
      state.settings.taxId = '';
      dirty = true;
    }
    if (state.settings.websiteUrl === undefined) {
      state.settings.websiteUrl = 'https://flowlines.pro';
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
    purchaseOrders: target.purchaseOrders || initial.purchaseOrders,
    catalogItems: target.catalogItems || initial.catalogItems,
    phonebookContacts: target.phonebookContacts || initial.phonebookContacts,
    officialLetters: target.officialLetters || initial.officialLetters,
    officeTasks: target.officeTasks || initial.officeTasks,
    shipments: target.shipments || initial.shipments,
    expenses: target.expenses || initial.expenses,
    companyVault: target.companyVault || initial.companyVault,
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

async function sendTelegramNotification(messageText: string): Promise<{ sent: boolean; error?: string }> {
  const enabled = Boolean(db.settings?.telegramEnabled);
  const botToken =
    (process.env.TELEGRAM_BOT_TOKEN && !process.env.TELEGRAM_BOT_TOKEN.startsWith('MY_')
      ? process.env.TELEGRAM_BOT_TOKEN.trim()
      : '') || (db.settings?.telegramBotToken || '').trim();
  const chatId =
    (process.env.TELEGRAM_CHAT_ID && !process.env.TELEGRAM_CHAT_ID.startsWith('MY_')
      ? process.env.TELEGRAM_CHAT_ID.trim()
      : '') || (db.settings?.telegramChatId || '').trim();

  if (!enabled || !botToken || !chatId) {
    return { sent: false, error: 'Telegram alerts are disabled or missing credentials' };
  }

  try {
    const resp = await fetch(`https://api.telegram.org/bot${encodeURIComponent(botToken)}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: messageText,
        disable_web_page_preview: true,
      }),
    });
    const data: any = await resp.json().catch(() => ({}));
    if (!resp.ok || data.ok === false) {
      return { sent: false, error: data.description || `HTTP ${resp.status}` };
    }
    return { sent: true };
  } catch (err: any) {
    return { sent: false, error: err?.message || 'Telegram network failure' };
  }
}

function getPublicSafeSettings() {
  const raw = db.settings || {};
  const hasToken = Boolean(
    (process.env.TELEGRAM_BOT_TOKEN && !process.env.TELEGRAM_BOT_TOKEN.startsWith('MY_')) ||
      (typeof raw.telegramBotToken === 'string' && raw.telegramBotToken.trim().length > 0)
  );
  const { telegramBotToken: _secret, ...safe } = raw;
  return {
    ...safe,
    telegramBotTokenConfigured: hasToken,
  };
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
  const wantsInline = req.query.inline === '1';
  const isSafePreviewMime = (mime: string) =>
    mime.startsWith('image/') || mime === 'application/pdf';

  if (targetPath && fs.existsSync(targetPath)) {
    const mime = meta!.fileType || 'application/octet-stream';
    const disp = wantsInline && isSafePreviewMime(mime) ? 'inline' : 'attachment';
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Type', mime);
    res.setHeader('Content-Disposition', `${disp}; filename="${encodeURIComponent(meta!.fileName)}"`);
    res.send(fs.readFileSync(targetPath));
    return;
  }

  const cloudUpload = await supabaseStore.loadUpload(req.params.id);
  if (cloudUpload) {
    const disp = wantsInline && isSafePreviewMime(cloudUpload.fileType) ? 'inline' : 'attachment';
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Type', cloudUpload.fileType);
    res.setHeader('Content-Disposition', `${disp}; filename="${encodeURIComponent(cloudUpload.fileName)}"`);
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

app.put('/api/services/:id', requireAdminAuth, async (req: Request, res: Response) => {
  const idx = db.services.findIndex((s) => s.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Service category not found' });
    return;
  }
  const cur = db.services[idx];
  const body = req.body?.service || req.body || {};
  db.services[idx] = {
    ...cur,
    titleEn: typeof body.titleEn === 'string' && body.titleEn.trim() ? body.titleEn.trim() : cur.titleEn,
    titleAr: typeof body.titleAr === 'string' && body.titleAr.trim() ? body.titleAr.trim() : cur.titleAr,
    overviewEn: typeof body.overviewEn === 'string' ? body.overviewEn.trim() : cur.overviewEn,
    overviewAr: typeof body.overviewAr === 'string' ? body.overviewAr.trim() : cur.overviewAr,
    scopeEn: typeof body.scopeEn === 'string' ? body.scopeEn.trim() : cur.scopeEn,
    scopeAr: typeof body.scopeAr === 'string' ? body.scopeAr.trim() : cur.scopeAr,
    examplesEn: Array.isArray(body.examplesEn) ? body.examplesEn.filter(Boolean) : cur.examplesEn,
    examplesAr: Array.isArray(body.examplesAr) ? body.examplesAr.filter(Boolean) : cur.examplesAr,
  };
  await saveDbSync();
  res.json({ service: db.services[idx] });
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
  const linkedShipments = (db.shipments || []).filter(
    (s: any) => s.showOnClientTrack !== false && (s.requestId === request.id || s.requestRef === request.referenceNumber)
  );

  if (req.authUser?.authorized) {
    res.json({ request, activity, quotations, publicShipments: linkedShipments });
    return;
  }

  const redacted = redactPublicRequest(request, activity);
  const latestQuote = quotations[0];
  res.json({
    request: redacted,
    activity: redacted.activity,
    quotations: [],
    publicShipments: linkedShipments.map((s: any) => ({
      id: s.id,
      shipmentNumber: s.shipmentNumber,
      carrierName: s.carrierName,
      mode: s.mode,
      trackingCode: s.trackingCode,
      origin: s.origin,
      destination: s.destination,
      stage: s.stage,
      etaDate: s.etaDate,
      updatedAt: s.updatedAt,
    })),
    publicQuoteSummary: latestQuote
      ? {
          id: latestQuote.id,
          quoteNumber: latestQuote.quoteNumber,
          status: latestQuote.status,
          validUntil: latestQuote.validUntil,
          currency: latestQuote.currency,
          subtotal: latestQuote.subtotal,
          discountAmount: latestQuote.discountAmount,
          taxAmount: latestQuote.taxAmount,
          shippingCost: latestQuote.shippingCost,
          grandTotal: latestQuote.grandTotal,
          paymentTerms: latestQuote.paymentTerms,
          termsAndConditions: latestQuote.termsAndConditions,
          items: latestQuote.items || [],
        }
      : null,
  });
});

// Client interactive action on TrackPage: approve or request revision on linked quotation
app.post('/api/requests/:ref/client-response', rateLimitSubmissions, async (req: Request, res: Response) => {
  const reqItem = db.requests.find(
    (r) => r.referenceNumber === req.params.ref || r.id === req.params.ref
  );
  if (!reqItem) {
    res.status(404).json({ error: 'Requisition reference not found' });
    return;
  }

  const action = req.body?.action;
  const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 1000) : '';
  if (action !== 'Approved' && action !== 'Revision Requested') {
    res.status(400).json({ error: 'Action must be Approved or Revision Requested' });
    return;
  }

  const linkedQuotes = db.quotations.filter((q) => q.requestId === reqItem.id);
  const latestQuote = linkedQuotes[0];
  if (!latestQuote) {
    res.status(400).json({ error: 'No quotation is currently linked to this requisition' });
    return;
  }

  latestQuote.status = action;
  latestQuote.updatedAt = new Date().toISOString();

  const prevStatus = reqItem.status;
  if (action === 'Approved' && canTransitionRequestStatus(reqItem.status, 'Approved')) {
    reqItem.status = 'Approved';
  }

  reqItem.clientFeedback = {
    action,
    note,
    submittedAt: new Date().toISOString(),
  };
  reqItem.isRead = false;
  reqItem.archived = false;
  reqItem.updatedAt = new Date().toISOString();

  db.requestActivity.push({
    id: `act-${Date.now()}`,
    requestId: reqItem.id,
    actorName: `العميل (${reqItem.fullName})`,
    action: action === 'Approved' ? 'Client Approved Quotation' : 'Client Requested Revision',
    previousStatus: prevStatus,
    newStatus: reqItem.status,
    notes: note || `Client responded to quotation ${latestQuote.quoteNumber}: ${action}`,
    createdAt: new Date().toISOString(),
  });

  await saveDbSync();
  sendTelegramNotification(
    `🔔 رد عميل على عرض السعر (${latestQuote.quoteNumber})\nالمرجع: ${reqItem.referenceNumber}\nالعميل: ${reqItem.fullName}\nالقرار: ${
      action === 'Approved' ? 'موافقة وتعميد ✅' : 'طلب تعديل 📝'
    }${note ? `\nملاحظة العميل: ${note}` : ''}`
  ).catch(() => {});

  res.json({
    success: true,
    clientFeedback: reqItem.clientFeedback,
    quotationStatus: latestQuote.status,
    requestStatus: reqItem.status,
  });
});

// Client interactive upload on TrackPage (bank receipt / revised spec)
app.post('/api/requests/:ref/client-attachment', rateLimitSubmissions, async (req: Request, res: Response) => {
  const reqItem = db.requests.find(
    (r) => r.referenceNumber === req.params.ref || r.id === req.params.ref
  );
  if (!reqItem) {
    res.status(404).json({ error: 'Requisition reference not found' });
    return;
  }

  const uploadId = typeof req.body?.uploadId === 'string' ? req.body.uploadId.trim() : '';
  const docLabel = typeof req.body?.label === 'string' ? req.body.label.trim().slice(0, 120) : 'مستند مرفق من العميل';
  const uploadedMeta = db.uploads.find((u) => u.id === uploadId);
  if (!uploadedMeta) {
    res.status(400).json({ error: 'Valid uploaded file ID is required' });
    return;
  }

  reqItem.attachments = reqItem.attachments || [];
  reqItem.attachments.push({
    id: uploadedMeta.id,
    fileName: `${docLabel ? `[${docLabel}] ` : ''}${uploadedMeta.fileName}`,
    fileSize: uploadedMeta.fileSize,
    fileType: uploadedMeta.fileType,
    downloadUrl: `/api/uploads/${uploadedMeta.id}`,
    uploadedAt: uploadedMeta.uploadedAt,
  });
  reqItem.isRead = false;
  reqItem.archived = false;
  reqItem.updatedAt = new Date().toISOString();

  db.requestActivity.push({
    id: `act-${Date.now()}`,
    requestId: reqItem.id,
    actorName: `العميل (${reqItem.fullName})`,
    action: 'Client Uploaded Document',
    previousStatus: reqItem.status,
    newStatus: reqItem.status,
    notes: `${docLabel}: ${uploadedMeta.fileName}`,
    createdAt: new Date().toISOString(),
  });

  await saveDbSync();
  sendTelegramNotification(
    `📎 مرفق جديد من العميل\nالمرجع: ${reqItem.referenceNumber}\nالعميل: ${reqItem.fullName}\nالمستند: ${docLabel} (${uploadedMeta.fileName})`
  ).catch(() => {});

  res.status(201).json({ success: true, attachmentsCount: reqItem.attachments.length });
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
    sourceChannel: 'website',
    followUpAt: null,
    followUpNote: '',
    supplierQuotes: [],
    dealCosts: null,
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

  sendTelegramNotification(
    `📥 طلب توريد جديد في صندوق فلو لاينز\nالمرجع: ${referenceNumber}\nالعميل: ${newRequest.fullName}${
      newRequest.organization ? ` (${newRequest.organization})` : ''
    }\nالهاتف: ${newRequest.phone}\nالقطاع: ${newRequest.serviceId}\nالوصف: ${newRequest.requirements.slice(0, 160)}`
  ).catch(() => {});

  const emailNotice = buildInternalInboxConfirmation(referenceNumber, payload.language);

  res.status(201).json({
    success: true,
    referenceNumber,
    requestId: newRequest.id,
    request: newRequest,
    emailNotice,
  });
});

// Admin Manual Request Intake (WhatsApp / Phone / Direct)
app.post('/api/admin/requests', requireAdminAuth, async (req: Request, res: Response) => {
  const payload = req.body || {};
  const fullName = typeof payload.fullName === 'string' ? payload.fullName.trim() : '';
  const phone = typeof payload.phone === 'string' ? payload.phone.trim() : '';
  const email = typeof payload.email === 'string' && payload.email.trim() ? payload.email.trim() : `direct-${Date.now()}@flowlines.local`;
  const requirements = typeof payload.requirements === 'string' ? payload.requirements.trim() : '';
  const serviceId = payload.serviceId || 'solar_energy';
  const sourceChannel = ['whatsapp', 'phone', 'direct', 'website'].includes(payload.sourceChannel)
    ? payload.sourceChannel
    : 'whatsapp';

  if (!fullName || !phone || !requirements) {
    res.status(400).json({ error: 'الاسم ورقم الهاتف ووصف الطلب مطلوبة' });
    return;
  }

  let customer = db.customers.find(
    (c) =>
      (payload.email && c.email.toLowerCase() === email.toLowerCase()) ||
      (c.phone && c.phone.replace(/\D/g, '') === phone.replace(/\D/g, ''))
  );
  if (!customer) {
    customer = {
      id: `cust-${Date.now()}`,
      companyName: payload.organization?.trim() || fullName,
      organizationType: payload.organizationType || 'commercial',
      contactName: fullName,
      email,
      phone,
      country: payload.country || 'Yemen',
      city: payload.city || 'Aden',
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
    fullName,
    email,
    phone,
    organization: payload.organization ? String(payload.organization).trim() : '',
    serviceId,
    requirements,
    country: payload.country || 'Yemen',
    city: payload.city || 'Aden',
    deliveryLocation: payload.deliveryLocation || '',
    quantity: payload.quantity ? Number(payload.quantity) : null,
    unitOfMeasurement: payload.unitOfMeasurement || '',
    requiredDeliveryDate: payload.requiredDeliveryDate || null,
    estimatedBudget: payload.estimatedBudget ? Number(payload.estimatedBudget) : null,
    additionalInstructions: payload.additionalInstructions || '',
    status: 'New' as RequestStatus,
    assignedTo: 'admin',
    assignedToName: 'سليم العبسي — المدير التنفيذي (CEO)',
    internalNotes: payload.internalNotes || '',
    sourceChannel,
    followUpAt: payload.followUpAt || null,
    followUpNote: payload.followUpNote || '',
    supplierQuotes: [],
    dealCosts: null,
    isRead: true,
    starred: false,
    archived: false,
    attachments: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  db.requests.unshift(newRequest);
  db.requestActivity.push({
    id: `act-${Date.now()}`,
    requestId: newRequest.id,
    actorName: 'المدير التنفيذي',
    action: `Manual Intake (${sourceChannel})`,
    previousStatus: null,
    newStatus: 'New',
    notes: `Recorded manually via ${sourceChannel} channel.`,
    createdAt: new Date().toISOString(),
  });

  await saveDbSync();
  res.status(201).json({ success: true, request: newRequest });
});

app.patch('/api/requests/:id', requireAdminAuth, async (req: AuthenticatedRequest, res: Response) => {
  const request = db.requests.find((r) => r.id === req.params.id);
  if (!request) {
    res.status(404).json({ error: 'Requisition not found' });
    return;
  }

  const {
    status,
    internalNotes,
    isRead,
    starred,
    archived,
    followUpAt,
    followUpNote,
    supplierQuotes,
    dealCosts,
  } = req.body;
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

  if (internalNotes !== undefined) request.internalNotes = internalNotes;
  if (followUpAt !== undefined) request.followUpAt = followUpAt;
  if (followUpNote !== undefined) request.followUpNote = followUpNote;
  if (Array.isArray(supplierQuotes)) request.supplierQuotes = supplierQuotes;
  if (dealCosts !== undefined) request.dealCosts = dealCosts;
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
  sendTelegramNotification(
    `🏢 تسجيل مورد جديد (${referenceNumber})\nالشركة: ${supplier.companyName}\nالمسؤول: ${supplier.contactName}\nالمدينة/الدولة: ${supplier.city}, ${supplier.country}`
  ).catch(() => {});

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

  const { status, reviewNotes, isRead, starred, archived, rating, paymentTerms, leadTimeDays } = req.body;
  if (status) supplier.status = status;
  if (reviewNotes !== undefined) supplier.reviewNotes = reviewNotes;
  if (rating !== undefined) supplier.rating = Math.min(5, Math.max(0, Number(rating) || 0));
  if (paymentTerms !== undefined) supplier.paymentTerms = String(paymentTerms);
  if (leadTimeDays !== undefined) supplier.leadTimeDays = leadTimeDays === null || leadTimeDays === '' ? null : Number(leadTimeDays);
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

// Customers & Organizations (Full CRM 360 & Vault)
app.get('/api/customers', requireAdminAuth, (req: Request, res: Response) => {
  const customersWithCounts = db.customers.map((c) => {
    const emailLower = (c.email || '').toLowerCase();
    const companyLower = (c.companyName || '').toLowerCase();
    const customerRequests = db.requests.filter(
      (r) =>
        r.customerId === c.id ||
        (emailLower && (r.email || '').toLowerCase() === emailLower) ||
        (companyLower && (r.organization || '').toLowerCase() === companyLower)
    );
    return {
      ...c,
      requestCount: customerRequests.length,
      latestRequestDate: customerRequests[0]?.createdAt || c.createdAt,
    };
  });
  res.json({ customers: customersWithCounts });
});

app.post('/api/customers', requireAdminAuth, async (req: Request, res: Response) => {
  const p = req.body || {};
  const contactName = typeof p.contactName === 'string' ? p.contactName.trim() : '';
  const phone = typeof p.phone === 'string' ? p.phone.trim() : '';
  if (!contactName || !phone) {
    res.status(400).json({ error: 'اسم جهة الاتصال ورقم الهاتف مطلوبان' });
    return;
  }
  const customer = {
    id: `cust-${Date.now()}`,
    companyName: (p.companyName || '').trim() || contactName,
    organizationType: p.organizationType || 'commercial',
    contactName,
    email: (p.email || '').trim(),
    phone,
    country: (p.country || 'Yemen').trim(),
    city: (p.city || 'Aden').trim(),
    address: (p.address || '').trim(),
    commercialRegistration: (p.commercialRegistration || '').trim(),
    taxId: (p.taxId || '').trim(),
    authorizedPerson: (p.authorizedPerson || '').trim(),
    notes: (p.notes || '').trim(),
    documents: Array.isArray(p.documents) ? p.documents : [],
    starred: Boolean(p.starred),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  db.customers.unshift(customer);
  await saveDbSync();
  res.status(201).json({ success: true, customer });
});

app.patch('/api/customers/:id', requireAdminAuth, async (req: Request, res: Response) => {
  const customer = db.customers.find((c) => c.id === req.params.id);
  if (!customer) {
    res.status(404).json({ error: 'Customer not found' });
    return;
  }
  const p = req.body || {};
  const fields = [
    'companyName',
    'organizationType',
    'contactName',
    'email',
    'phone',
    'country',
    'city',
    'address',
    'commercialRegistration',
    'taxId',
    'authorizedPerson',
    'notes',
  ];
  for (const f of fields) {
    if (p[f] !== undefined) customer[f] = typeof p[f] === 'string' ? p[f].trim() : p[f];
  }
  if (typeof p.starred === 'boolean') customer.starred = p.starred;
  if (Array.isArray(p.documents)) customer.documents = p.documents;
  customer.updatedAt = new Date().toISOString();
  await saveDbSync();
  res.json({ success: true, customer });
});

app.delete('/api/customers/:id', requireAdminAuth, async (req: Request, res: Response) => {
  const before = db.customers.length;
  db.customers = db.customers.filter((c) => c.id !== req.params.id);
  if (db.customers.length !== before) {
    await saveDbSync();
  }
  res.json({ success: true });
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
    requestId: payload.requestId || null,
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
    payments: Array.isArray(payload.payments) ? payload.payments : [],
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

// Partial / Full Payment Receipt Vouchers on an Invoice
app.post('/api/invoices/:id/payments', requireAdminAuth, async (req: Request, res: Response) => {
  const invoice = db.invoices.find((i) => i.id === req.params.id);
  if (!invoice) {
    res.status(404).json({ error: 'Invoice not found' });
    return;
  }

  const amount = Number(req.body?.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    res.status(400).json({ error: 'Valid positive payment amount is required' });
    return;
  }

  invoice.payments = Array.isArray(invoice.payments) ? invoice.payments : [];
  const receipt = {
    id: `rcp-${Date.now()}`,
    receiptNumber: generateReferenceNumber('RCP'),
    amount: Math.round(amount * 100) / 100,
    method: String(req.body?.method || 'Bank Transfer'),
    reference: String(req.body?.reference || ''),
    paidAt: req.body?.paidAt || new Date().toISOString().split('T')[0],
    notes: String(req.body?.notes || ''),
  };
  invoice.payments.push(receipt);

  const summary = summarizeInvoicePayments(invoice.payments, invoice.grandTotal, invoice.status);
  invoice.amountPaid = summary.amountPaid;
  invoice.status = summary.recommendedStatus;
  if (receipt.reference) {
    invoice.paymentReference = receipt.reference;
  }
  invoice.updatedAt = new Date().toISOString();

  await saveDbSync();
  res.status(201).json({ success: true, invoice, receipt, summary });
});

// Supplier Purchase Orders (PO)
app.get('/api/purchase-orders', requireAdminAuth, (_req: Request, res: Response) => {
  res.json({ purchaseOrders: db.purchaseOrders || [] });
});

app.post('/api/purchase-orders', requireAdminAuth, async (req: Request, res: Response) => {
  const p = req.body || {};
  if (!p.supplierName || !Array.isArray(p.items) || p.items.length === 0) {
    res.status(400).json({ error: 'Supplier name and at least one line item are required' });
    return;
  }

  const items = p.items.map((it: any) => {
    const qty = Math.max(1, Number(it.quantity) || 1);
    const unitPrice = Math.max(0, Number(it.unitPrice) || 0);
    return {
      description: String(it.description || '').trim(),
      quantity: qty,
      unit: String(it.unit || 'Units'),
      unitPrice,
      lineTotal: Math.round(qty * unitPrice * 100) / 100,
    };
  });
  const totalAmount = Math.round(items.reduce((sum: number, it: any) => sum + it.lineTotal, 0) * 100) / 100;

  const po = {
    id: `po-${Date.now()}`,
    poNumber: generateReferenceNumber('PO'),
    requestId: p.requestId || null,
    requestRef: p.requestRef || null,
    supplierId: p.supplierId || null,
    supplierName: String(p.supplierName).trim(),
    supplierEmail: String(p.supplierEmail || '').trim(),
    supplierPhone: String(p.supplierPhone || '').trim(),
    currency: p.currency || 'USD',
    totalAmount,
    expectedDeliveryDate: p.expectedDeliveryDate || '',
    deliveryAddress: p.deliveryAddress || 'Khormaksar, Aden, Yemen',
    paymentTerms: p.paymentTerms || '50% Advance / 50% Upon Delivery',
    notes: p.notes || '',
    status: p.status || 'Issued',
    items,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  db.purchaseOrders = db.purchaseOrders || [];
  db.purchaseOrders.unshift(po);

  if (po.requestId) {
    const reqItem = db.requests.find((r) => r.id === po.requestId);
    if (reqItem) {
      const existingCosts = reqItem.dealCosts || { supplierCost: 0, freightCost: 0, customsCost: 0, otherCost: 0, currency: po.currency };
      reqItem.dealCosts = {
        ...existingCosts,
        supplierCost: totalAmount,
        currency: po.currency,
      };
      db.requestActivity.push({
        id: `act-${Date.now()}`,
        requestId: reqItem.id,
        actorName: 'المدير العام',
        action: 'Supplier PO Issued',
        previousStatus: reqItem.status,
        newStatus: reqItem.status,
        notes: `Purchase Order ${po.poNumber} issued to ${po.supplierName} (${po.currency} ${totalAmount.toLocaleString()}).`,
        createdAt: new Date().toISOString(),
      });
    }
  }

  await saveDbSync();
  res.status(201).json({ success: true, purchaseOrder: po });
});

app.patch('/api/purchase-orders/:id', requireAdminAuth, async (req: Request, res: Response) => {
  const po = (db.purchaseOrders || []).find((x: any) => x.id === req.params.id);
  if (!po) {
    res.status(404).json({ error: 'Purchase Order not found' });
    return;
  }
  const { status, notes, expectedDeliveryDate } = req.body || {};
  if (status) po.status = status;
  if (notes !== undefined) po.notes = notes;
  if (expectedDeliveryDate !== undefined) po.expectedDeliveryDate = expectedDeliveryDate;
  po.updatedAt = new Date().toISOString();
  await saveDbSync();
  res.json({ success: true, purchaseOrder: po });
});

app.delete('/api/purchase-orders/:id', requireAdminAuth, async (req: Request, res: Response) => {
  const before = (db.purchaseOrders || []).length;
  db.purchaseOrders = (db.purchaseOrders || []).filter((x: any) => x.id !== req.params.id);
  if (db.purchaseOrders.length !== before) {
    await saveDbSync();
  }
  res.json({ success: true });
});

// Catalog Item Presets Library
app.get('/api/catalog-items', requireAdminAuth, (_req: Request, res: Response) => {
  res.json({ items: db.catalogItems || [] });
});

app.post('/api/catalog-items', requireAdminAuth, async (req: Request, res: Response) => {
  const p = req.body || {};
  const title = typeof p.title === 'string' ? p.title.trim() : '';
  if (!title) {
    res.status(400).json({ error: 'Item title is required' });
    return;
  }
  const item = {
    id: `cat-${Date.now()}`,
    title,
    category: p.category || 'solar_energy',
    unit: p.unit || 'Units',
    defaultUnitPrice: Math.max(0, Number(p.defaultUnitPrice) || 0),
    currency: p.currency || 'USD',
    notes: p.notes || '',
    createdAt: new Date().toISOString(),
  };
  db.catalogItems = db.catalogItems || [];
  db.catalogItems.unshift(item);
  await saveDbSync();
  res.status(201).json({ success: true, item });
});

app.delete('/api/catalog-items/:id', requireAdminAuth, async (req: Request, res: Response) => {
  const before = (db.catalogItems || []).length;
  db.catalogItems = (db.catalogItems || []).filter((x: any) => x.id !== req.params.id);
  if (db.catalogItems.length !== before) {
    await saveDbSync();
  }
  res.json({ success: true });
});

// -------------------------------------------------------------
// VIRTUAL OFFICE ERP MODULES (PHONEBOOK, LETTERS, TASKS, SHIPMENTS, EXPENSES, VAULT, VERIFY)
// -------------------------------------------------------------

// 1. Unified Smart Phonebook (Manual Contacts)
app.get('/api/phonebook', requireAdminAuth, (_req: Request, res: Response) => {
  res.json({ contacts: db.phonebookContacts || [] });
});

app.post('/api/phonebook', requireAdminAuth, async (req: Request, res: Response) => {
  const p = req.body || {};
  const name = typeof p.name === 'string' ? p.name.trim() : '';
  const phone = typeof p.phone === 'string' ? p.phone.trim() : '';
  if (!name || !phone) {
    res.status(400).json({ error: 'الاسم ورقم الهاتف مطلوبان' });
    return;
  }
  const contact = {
    id: `pb-${Date.now()}`,
    name,
    organization: (p.organization || '').trim(),
    category: p.category || 'other',
    phone,
    whatsapp: (p.whatsapp || phone).trim(),
    email: (p.email || '').trim(),
    city: (p.city || '').trim(),
    country: (p.country || 'Yemen').trim(),
    notes: (p.notes || '').trim(),
    favorite: Boolean(p.favorite),
    source: 'manual',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  db.phonebookContacts = db.phonebookContacts || [];
  db.phonebookContacts.unshift(contact);
  await saveDbSync();
  res.status(201).json({ success: true, contact });
});

app.patch('/api/phonebook/:id', requireAdminAuth, async (req: Request, res: Response) => {
  const contact = (db.phonebookContacts || []).find((c: any) => c.id === req.params.id);
  if (!contact) {
    res.status(404).json({ error: 'Contact not found' });
    return;
  }
  const p = req.body || {};
  const fields = ['name', 'organization', 'category', 'phone', 'whatsapp', 'email', 'city', 'country', 'notes'];
  for (const f of fields) {
    if (p[f] !== undefined) contact[f] = typeof p[f] === 'string' ? p[f].trim() : p[f];
  }
  if (typeof p.favorite === 'boolean') contact.favorite = p.favorite;
  contact.updatedAt = new Date().toISOString();
  await saveDbSync();
  res.json({ success: true, contact });
});

app.delete('/api/phonebook/:id', requireAdminAuth, async (req: Request, res: Response) => {
  const before = (db.phonebookContacts || []).length;
  db.phonebookContacts = (db.phonebookContacts || []).filter((c: any) => c.id !== req.params.id);
  if (db.phonebookContacts.length !== before) {
    await saveDbSync();
  }
  res.json({ success: true });
});

// 2. Official Correspondence & Letters
app.get('/api/letters', requireAdminAuth, (_req: Request, res: Response) => {
  res.json({ letters: db.officialLetters || [] });
});

app.post('/api/letters', requireAdminAuth, async (req: Request, res: Response) => {
  const p = req.body || {};
  const recipientName = typeof p.recipientName === 'string' ? p.recipientName.trim() : '';
  const subject = typeof p.subject === 'string' ? p.subject.trim() : '';
  const body = typeof p.body === 'string' ? p.body.trim() : '';
  if (!recipientName || !subject || !body) {
    res.status(400).json({ error: 'اسم المستلم وعنوان الخطاب والنص مطلوبة' });
    return;
  }
  const letter = {
    id: `ltr-${Date.now()}`,
    letterNumber: generateReferenceNumber('LTR'),
    templateType: p.templateType || 'custom',
    direction: p.direction === 'incoming' ? 'incoming' : 'outgoing',
    recipientName,
    recipientOrganization: (p.recipientOrganization || '').trim(),
    recipientEmail: (p.recipientEmail || '').trim(),
    subject,
    body,
    linkedRequestRef: (p.linkedRequestRef || '').trim(),
    issueDate: p.issueDate || new Date().toISOString().split('T')[0],
    status: p.status || 'Issued',
    attachment: p.attachment || null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  db.officialLetters = db.officialLetters || [];
  db.officialLetters.unshift(letter);
  await saveDbSync();
  res.status(201).json({ success: true, letter });
});

app.patch('/api/letters/:id', requireAdminAuth, async (req: Request, res: Response) => {
  const letter = (db.officialLetters || []).find((l: any) => l.id === req.params.id);
  if (!letter) {
    res.status(404).json({ error: 'Letter not found' });
    return;
  }
  const p = req.body || {};
  const fields = ['recipientName', 'recipientOrganization', 'recipientEmail', 'subject', 'body', 'linkedRequestRef', 'issueDate', 'status'];
  for (const f of fields) {
    if (p[f] !== undefined) letter[f] = typeof p[f] === 'string' ? p[f].trim() : p[f];
  }
  if (p.attachment !== undefined) letter.attachment = p.attachment;
  letter.updatedAt = new Date().toISOString();
  await saveDbSync();
  res.json({ success: true, letter });
});

app.delete('/api/letters/:id', requireAdminAuth, async (req: Request, res: Response) => {
  const before = (db.officialLetters || []).length;
  db.officialLetters = (db.officialLetters || []).filter((l: any) => l.id !== req.params.id);
  if (db.officialLetters.length !== before) {
    await saveDbSync();
  }
  res.json({ success: true });
});

// 3. Daily Office Tasks
app.get('/api/tasks', requireAdminAuth, (_req: Request, res: Response) => {
  res.json({ tasks: db.officeTasks || [] });
});

app.post('/api/tasks', requireAdminAuth, async (req: Request, res: Response) => {
  const p = req.body || {};
  const title = typeof p.title === 'string' ? p.title.trim() : '';
  if (!title) {
    res.status(400).json({ error: 'عنوان المهمة مطلوب' });
    return;
  }
  const task = {
    id: `tsk-${Date.now()}`,
    title,
    category: p.category || 'follow_up',
    priority: ['high', 'medium', 'low'].includes(p.priority) ? p.priority : 'medium',
    dueDate: p.dueDate || '',
    linkedRef: (p.linkedRef || '').trim(),
    notes: (p.notes || '').trim(),
    completed: false,
    completedAt: null,
    createdAt: new Date().toISOString(),
  };
  db.officeTasks = db.officeTasks || [];
  db.officeTasks.unshift(task);
  await saveDbSync();
  res.status(201).json({ success: true, task });
});

app.patch('/api/tasks/:id', requireAdminAuth, async (req: Request, res: Response) => {
  const task = (db.officeTasks || []).find((t: any) => t.id === req.params.id);
  if (!task) {
    res.status(404).json({ error: 'Task not found' });
    return;
  }
  const p = req.body || {};
  if (p.title !== undefined) task.title = String(p.title).trim();
  if (p.category !== undefined) task.category = p.category;
  if (p.priority !== undefined) task.priority = p.priority;
  if (p.dueDate !== undefined) task.dueDate = p.dueDate;
  if (p.linkedRef !== undefined) task.linkedRef = String(p.linkedRef).trim();
  if (p.notes !== undefined) task.notes = String(p.notes).trim();
  if (typeof p.completed === 'boolean') {
    task.completed = p.completed;
    task.completedAt = p.completed ? new Date().toISOString() : null;
  }
  await saveDbSync();
  res.json({ success: true, task });
});

app.delete('/api/tasks/:id', requireAdminAuth, async (req: Request, res: Response) => {
  const before = (db.officeTasks || []).length;
  db.officeTasks = (db.officeTasks || []).filter((t: any) => t.id !== req.params.id);
  if (db.officeTasks.length !== before) {
    await saveDbSync();
  }
  res.json({ success: true });
});

// 4. Logistics & Customs Shipments Tracker
app.get('/api/shipments', requireAdminAuth, (_req: Request, res: Response) => {
  res.json({ shipments: db.shipments || [] });
});

app.post('/api/shipments', requireAdminAuth, async (req: Request, res: Response) => {
  const p = req.body || {};
  const carrierName = typeof p.carrierName === 'string' ? p.carrierName.trim() : '';
  const trackingCode = typeof p.trackingCode === 'string' ? p.trackingCode.trim() : '';
  if (!carrierName || !trackingCode) {
    res.status(400).json({ error: 'اسم الناقل ورقم البوليصة / التتبع مطلوبان' });
    return;
  }
  const reqRef = typeof p.requestRef === 'string' ? p.requestRef.trim() : '';
  const matchedReq = reqRef
    ? db.requests.find((r) => r.referenceNumber === reqRef || r.id === reqRef)
    : null;
  const shipment = {
    id: `shp-${Date.now()}`,
    shipmentNumber: generateReferenceNumber('SHP'),
    requestId: p.requestId || matchedReq?.id || null,
    requestRef: reqRef || matchedReq?.referenceNumber || null,
    clientName: (p.clientName || matchedReq?.organization || matchedReq?.fullName || '').trim(),
    carrierName,
    mode: ['sea', 'air', 'land'].includes(p.mode) ? p.mode : 'sea',
    trackingCode,
    origin: (p.origin || '').trim(),
    destination: (p.destination || 'Aden, Yemen').trim(),
    stage: p.stage || 'Booked',
    etaDate: p.etaDate || '',
    notes: (p.notes || '').trim(),
    showOnClientTrack: p.showOnClientTrack !== false,
    updatedAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
  };
  db.shipments = db.shipments || [];
  db.shipments.unshift(shipment);
  await saveDbSync();
  res.status(201).json({ success: true, shipment });
});

app.patch('/api/shipments/:id', requireAdminAuth, async (req: Request, res: Response) => {
  const shipment = (db.shipments || []).find((s: any) => s.id === req.params.id);
  if (!shipment) {
    res.status(404).json({ error: 'Shipment not found' });
    return;
  }
  const p = req.body || {};
  const fields = ['carrierName', 'mode', 'trackingCode', 'origin', 'destination', 'stage', 'etaDate', 'notes', 'clientName', 'requestRef'];
  for (const f of fields) {
    if (p[f] !== undefined) shipment[f] = typeof p[f] === 'string' ? p[f].trim() : p[f];
  }
  if (typeof p.showOnClientTrack === 'boolean') shipment.showOnClientTrack = p.showOnClientTrack;
  shipment.updatedAt = new Date().toISOString();
  await saveDbSync();
  res.json({ success: true, shipment });
});

app.delete('/api/shipments/:id', requireAdminAuth, async (req: Request, res: Response) => {
  const before = (db.shipments || []).length;
  db.shipments = (db.shipments || []).filter((s: any) => s.id !== req.params.id);
  if (db.shipments.length !== before) {
    await saveDbSync();
  }
  res.json({ success: true });
});

// 5. Company Operating Expenses Ledger
app.get('/api/expenses', requireAdminAuth, (_req: Request, res: Response) => {
  res.json({ expenses: db.expenses || [] });
});

app.post('/api/expenses', requireAdminAuth, async (req: Request, res: Response) => {
  const p = req.body || {};
  const title = typeof p.title === 'string' ? p.title.trim() : '';
  const amount = Number(p.amount);
  if (!title || !Number.isFinite(amount) || amount <= 0) {
    res.status(400).json({ error: 'وصف المصروف ومبلغ صحيح أكبر من صفر مطلوبان' });
    return;
  }
  const expense = {
    id: `exp-${Date.now()}`,
    expenseNumber: generateReferenceNumber('EXP'),
    title,
    category: p.category || 'other',
    amount: Math.round(amount * 100) / 100,
    currency: p.currency || 'USD',
    expenseDate: p.expenseDate || new Date().toISOString().split('T')[0],
    linkedRequestRef: (p.linkedRequestRef || '').trim(),
    vendorOrPayee: (p.vendorOrPayee || '').trim(),
    notes: (p.notes || '').trim(),
    receiptAttachment: p.receiptAttachment || null,
    createdAt: new Date().toISOString(),
  };
  db.expenses = db.expenses || [];
  db.expenses.unshift(expense);
  await saveDbSync();
  res.status(201).json({ success: true, expense });
});

app.delete('/api/expenses/:id', requireAdminAuth, async (req: Request, res: Response) => {
  const before = (db.expenses || []).length;
  db.expenses = (db.expenses || []).filter((e: any) => e.id !== req.params.id);
  if (db.expenses.length !== before) {
    await saveDbSync();
  }
  res.json({ success: true });
});

// 6. Company Legal Vault (Corporate Compliance Documents)
app.get('/api/company-vault', requireAdminAuth, (_req: Request, res: Response) => {
  res.json({ documents: db.companyVault || [] });
});

app.post('/api/company-vault', requireAdminAuth, async (req: Request, res: Response) => {
  const p = req.body || {};
  const title = typeof p.title === 'string' ? p.title.trim() : '';
  if (!title) {
    res.status(400).json({ error: 'عنوان المستند الرسمي مطلوب' });
    return;
  }
  const doc = {
    id: `vlt-${Date.now()}`,
    title,
    docCategory: p.docCategory || 'registration',
    referenceCode: (p.referenceCode || '').trim(),
    expiryDate: p.expiryDate || '',
    notes: (p.notes || '').trim(),
    attachment: p.attachment || null,
    createdAt: new Date().toISOString(),
  };
  db.companyVault = db.companyVault || [];
  db.companyVault.unshift(doc);
  await saveDbSync();
  res.status(201).json({ success: true, document: doc });
});

app.delete('/api/company-vault/:id', requireAdminAuth, async (req: Request, res: Response) => {
  const before = (db.companyVault || []).length;
  db.companyVault = (db.companyVault || []).filter((v: any) => v.id !== req.params.id);
  if (db.companyVault.length !== before) {
    await saveDbSync();
  }
  res.json({ success: true });
});

// 7. Public Document Authenticity Verification Portal (/api/verify/:doc)
function redactPartyDisplay(company?: string, person?: string): string {
  if (company && company.trim()) return company.trim();
  if (!person || !person.trim()) return 'Authorized Partner';
  const parts = person.trim().split(/\s+/);
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[1][0]}.`;
}

app.get('/api/verify/:doc', rateLimitSubmissions, (req: Request, res: Response) => {
  const code = decodeURIComponent(String(req.params.doc || '')).trim().toUpperCase();
  if (!code || code.length < 4) {
    res.status(400).json({ verified: false, error: 'Invalid document code' });
    return;
  }

  const companyName = db.settings?.companyName || 'FLOW LINES';
  const hqLocation = `${db.settings?.headquartersCity || 'Khormaksar, Aden'}, ${db.settings?.headquartersCountry || 'Yemen'}`;

  const q = (db.quotations || []).find((x: any) => String(x.quoteNumber || '').toUpperCase() === code);
  if (q) {
    res.json({
      verified: true,
      docNumber: q.quoteNumber,
      docType: 'quotation',
      titleAr: 'عرض سعر تجاري رسمي',
      titleEn: 'Official Commercial Quotation',
      partyDisplay: redactPartyDisplay(q.recipientCompany, q.recipientName),
      issueDate: String(q.createdAt || '').split('T')[0],
      validUntil: q.validUntil,
      status: q.status,
      amount: q.grandTotal,
      currency: q.currency,
      issuer: companyName,
      hqLocation,
    });
    return;
  }

  const inv = (db.invoices || []).find((x: any) => String(x.invoiceNumber || '').toUpperCase() === code);
  if (inv) {
    res.json({
      verified: true,
      docNumber: inv.invoiceNumber,
      docType: 'invoice',
      titleAr: 'فاتورة تجارية معتمدة',
      titleEn: 'Official Commercial Invoice',
      partyDisplay: redactPartyDisplay(inv.recipientCompany, inv.recipientName),
      issueDate: inv.issueDate || String(inv.createdAt || '').split('T')[0],
      dueDate: inv.dueDate,
      status: inv.status,
      amount: inv.grandTotal,
      currency: inv.currency,
      issuer: companyName,
      hqLocation,
    });
    return;
  }

  const po = (db.purchaseOrders || []).find((x: any) => String(x.poNumber || '').toUpperCase() === code);
  if (po) {
    res.json({
      verified: true,
      docNumber: po.poNumber,
      docType: 'purchase_order',
      titleAr: 'أمر شراء وتعميد رسمي',
      titleEn: 'Official Purchase Order (PO)',
      partyDisplay: redactPartyDisplay(po.supplierName),
      issueDate: String(po.createdAt || '').split('T')[0],
      status: po.status,
      amount: po.totalAmount,
      currency: po.currency,
      issuer: companyName,
      hqLocation,
    });
    return;
  }

  for (const invoice of db.invoices || []) {
    const rcp = (invoice.payments || []).find((p: any) => String(p.receiptNumber || '').toUpperCase() === code);
    if (rcp) {
      res.json({
        verified: true,
        docNumber: rcp.receiptNumber,
        docType: 'receipt',
        titleAr: 'سند قبض مالي معتمد',
        titleEn: 'Official Payment Receipt Voucher',
        partyDisplay: redactPartyDisplay(invoice.recipientCompany, invoice.recipientName),
        issueDate: rcp.paidAt || String(invoice.updatedAt || '').split('T')[0],
        status: `Linked to ${invoice.invoiceNumber}`,
        amount: rcp.amount,
        currency: invoice.currency,
        issuer: companyName,
        hqLocation,
      });
      return;
    }
  }

  const ltr = (db.officialLetters || []).find((x: any) => String(x.letterNumber || '').toUpperCase() === code);
  if (ltr) {
    res.json({
      verified: true,
      docNumber: ltr.letterNumber,
      docType: 'letter',
      titleAr: 'خطاب رسمي صادر ومختوم',
      titleEn: 'Official Corporate Letter',
      subject: ltr.subject,
      partyDisplay: redactPartyDisplay(ltr.recipientOrganization, ltr.recipientName),
      issueDate: ltr.issueDate || String(ltr.createdAt || '').split('T')[0],
      status: ltr.status,
      issuer: companyName,
      hqLocation,
    });
    return;
  }

  res.status(404).json({
    verified: false,
    error: 'Document reference not found in FLOW LINES official registry',
  });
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

  sendTelegramNotification(
    `✉️ رسالة تواصل جديدة في صندوق فلو لاينز\nالمرسل: ${newMessage.fullName}\nالموضوع: ${newMessage.subject}\nالبريد: ${newMessage.email}${
      newMessage.phone ? `\nالهاتف: ${newMessage.phone}` : ''
    }\nالرسالة: ${newMessage.message.slice(0, 160)}`
  ).catch(() => {});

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

// Company Settings (masking secret telegramBotToken on read)
app.get('/api/settings', (req: Request, res: Response) => {
  res.json({ settings: getPublicSafeSettings() });
});

app.put('/api/settings', requireAdminAuth, async (req: Request, res: Response) => {
  const { settings } = req.body;
  if (!settings) {
    res.status(400).json({ error: 'Settings payload required' });
    return;
  }
  const incoming = { ...settings };
  // Preserve existing token unless a new non-empty token is supplied or explicitly cleared
  if (!incoming.telegramBotToken && !incoming.clearTelegramToken) {
    incoming.telegramBotToken = db.settings?.telegramBotToken || '';
  }
  if (incoming.clearTelegramToken) {
    incoming.telegramBotToken = '';
    delete incoming.clearTelegramToken;
  }
  delete incoming.telegramBotTokenConfigured;

  db.settings = { ...db.settings, ...incoming };
  await saveDbSync();
  res.json({ success: true, settings: getPublicSafeSettings() });
});

app.post('/api/admin/test-telegram', requireAdminAuth, async (_req: Request, res: Response) => {
  const result = await sendTelegramNotification(
    `✅ اختبار تنبيهات فلو لاينز (FLOW LINES)\nتم ربط إشعارات صندوق الطلبات الداخلي بنجاح — عدن، اليمن.`
  );
  if (!result.sent) {
    res.status(400).json({ error: result.error || 'Failed to send test alert' });
    return;
  }
  res.json({ success: true });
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
  const totalInvoicedValue = db.invoices
    .filter((i) => i.status !== 'Cancelled')
    .reduce((acc, i) => acc + (Number(i.grandTotal) || 0), 0);
  const totalCollected = db.invoices
    .filter((i) => i.status !== 'Cancelled')
    .reduce((acc, i) => acc + (Number(i.amountPaid) || 0), 0);

  let totalDealCosts = 0;
  let totalDealsRevenue = 0;
  for (const r of db.requests) {
    if (r.dealCosts) {
      const linkedQuote = db.quotations.find((q) => q.requestId === r.id);
      const rev = linkedQuote?.grandTotal || 0;
      const pnl = calculateDealProfitability(rev, r.dealCosts);
      totalDealCosts += pnl.totalCost;
      totalDealsRevenue += rev;
    }
  }
  const purchaseOrdersTotal = (db.purchaseOrders || [])
    .filter((po: any) => po.status !== 'Cancelled')
    .reduce((acc: number, po: any) => acc + (Number(po.totalAmount) || 0), 0);

  const overdueCount = db.requests.filter((r) => isSlaOverdue(r)).length;
  const dueFollowUpsCount = db.requests.filter((r) => !r.archived && isFollowUpDue(r.followUpAt)).length;
  const openTasksCount = (db.officeTasks || []).filter((t: any) => !t.completed).length;
  const activeShipmentsCount = (db.shipments || []).filter((s: any) => s.stage !== 'Delivered').length;
  const cashflow = calculateNetCashflow({
    totalCollected,
    totalDealCosts,
    expenses: db.expenses || [],
  });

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
    totalInvoicedValue,
    totalCollected,
    totalDealCosts,
    netProfit: Math.round((totalDealsRevenue - totalDealCosts) * 100) / 100,
    totalOperatingExpenses: cashflow.totalOperatingExpenses,
    netCashflow: cashflow.netCashflow,
    openTasksCount,
    activeShipmentsCount,
    lettersCount: (db.officialLetters || []).length,
    phonebookCount: (db.phonebookContacts || []).length,
    purchaseOrdersCount: (db.purchaseOrders || []).length,
    purchaseOrdersTotal,
    overdueCount,
    dueFollowUpsCount,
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
      letters: (db.officialLetters || []).length,
      shipments: (db.shipments || []).length,
      tasks: (db.officeTasks || []).length,
      expenses: (db.expenses || []).length,
      phonebook: (db.phonebookContacts || []).length,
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
  const DEMO_PB_IDS = new Set(['pb-01']);
  const DEMO_LTR_IDS = new Set(['ltr-01']);
  const DEMO_TSK_IDS = new Set(['tsk-01']);
  const DEMO_SHP_IDS = new Set(['shp-01']);
  const DEMO_EXP_IDS = new Set(['exp-01']);

  if (mode === 'all_operations') {
    db.requests = [];
    db.requestActivity = [];
    db.customers = [];
    db.suppliers = [];
    db.quotations = [];
    db.invoices = [];
    db.purchaseOrders = [];
    db.contactMessages = [];
    db.phonebookContacts = [];
    db.officialLetters = [];
    db.officeTasks = [];
    db.shipments = [];
    db.expenses = [];
  } else {
    db.requests = db.requests.filter((r) => !DEMO_REQUEST_IDS.has(r.id));
    db.requestActivity = db.requestActivity.filter((a) => !DEMO_ACT_IDS.has(a.id) && !DEMO_REQUEST_IDS.has(a.requestId));
    db.customers = db.customers.filter((c) => !DEMO_CUSTOMER_IDS.has(c.id));
    db.suppliers = db.suppliers.filter((s) => !DEMO_SUPPLIER_IDS.has(s.id));
    db.quotations = db.quotations.filter((q) => !DEMO_QUOTE_IDS.has(q.id));
    db.invoices = db.invoices.filter((i) => !DEMO_INVOICE_IDS.has(i.id));
    db.contactMessages = db.contactMessages.filter((m) => !DEMO_MSG_IDS.has(m.id));
    db.phonebookContacts = (db.phonebookContacts || []).filter((c: any) => !DEMO_PB_IDS.has(c.id));
    db.officialLetters = (db.officialLetters || []).filter((l: any) => !DEMO_LTR_IDS.has(l.id));
    db.officeTasks = (db.officeTasks || []).filter((t: any) => !DEMO_TSK_IDS.has(t.id));
    db.shipments = (db.shipments || []).filter((s: any) => !DEMO_SHP_IDS.has(s.id));
    db.expenses = (db.expenses || []).filter((e: any) => !DEMO_EXP_IDS.has(e.id));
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
      purchaseOrders: (db.purchaseOrders || []).length,
      messages: db.contactMessages.length,
      letters: (db.officialLetters || []).length,
      shipments: (db.shipments || []).length,
      tasks: (db.officeTasks || []).length,
      expenses: (db.expenses || []).length,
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
