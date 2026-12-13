import type { ServiceCategoryId } from './procurementLogic';
import type { SupplierQuoteEntry } from '../types';

export type ServiceFormProfile =
  | 'energy_hvac'
  | 'logistics'
  | 'supplies'
  | 'technical_service';

export interface AdaptiveFormSchema {
  profile: ServiceFormProfile;
  showEnergyArchitecture: boolean;
  showSystemCapacity: boolean;
  showBackupOrRoomSize: boolean;
  showOriginHub: boolean;
  showContainerMode: boolean;
  showWeightCbm: boolean;
  showIncoterm: boolean;
  showQuantityUnit: boolean;
  showStandardSpec: boolean;
  showWarrantyReq: boolean;
  showEngagementModel: boolean;
  showSiteCount: boolean;
}

export function getServiceFormProfile(serviceId: string): ServiceFormProfile {
  if (serviceId === 'solar_energy' || serviceId === 'air_conditioning_refrigeration') {
    return 'energy_hvac';
  }
  if (
    serviceId === 'air_freight' ||
    serviceId === 'sea_freight' ||
    serviceId === 'land_transportation'
  ) {
    return 'logistics';
  }
  if (serviceId === 'maintenance_installation' || serviceId === 'digital_systems') {
    return 'technical_service';
  }
  return 'supplies';
}

export function getAdaptiveFormSchema(serviceId: string): AdaptiveFormSchema {
  const profile = getServiceFormProfile(serviceId);
  if (profile === 'energy_hvac') {
    return {
      profile,
      showEnergyArchitecture: serviceId === 'solar_energy',
      showSystemCapacity: true,
      showBackupOrRoomSize: true,
      showOriginHub: false,
      showContainerMode: false,
      showWeightCbm: false,
      showIncoterm: false,
      showQuantityUnit: false,
      showStandardSpec: false,
      showWarrantyReq: false,
      showEngagementModel: false,
      showSiteCount: false,
    };
  }
  if (profile === 'logistics') {
    return {
      profile,
      showEnergyArchitecture: false,
      showSystemCapacity: false,
      showBackupOrRoomSize: false,
      showOriginHub: true,
      showContainerMode: true,
      showWeightCbm: true,
      showIncoterm: true,
      showQuantityUnit: false,
      showStandardSpec: false,
      showWarrantyReq: false,
      showEngagementModel: false,
      showSiteCount: false,
    };
  }
  if (profile === 'technical_service') {
    return {
      profile,
      showEnergyArchitecture: false,
      showSystemCapacity: false,
      showBackupOrRoomSize: false,
      showOriginHub: false,
      showContainerMode: false,
      showWeightCbm: false,
      showIncoterm: false,
      showQuantityUnit: false,
      showStandardSpec: true,
      showWarrantyReq: false,
      showEngagementModel: true,
      showSiteCount: true,
    };
  }
  return {
    profile: 'supplies',
    showEnergyArchitecture: false,
    showSystemCapacity: false,
    showBackupOrRoomSize: false,
    showOriginHub: false,
    showContainerMode: false,
    showWeightCbm: false,
    showIncoterm: false,
    showQuantityUnit: true,
    showStandardSpec: true,
    showWarrantyReq: true,
    showEngagementModel: false,
    showSiteCount: false,
  };
}

export interface ServiceMarketingAdvantage {
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
}

export interface ServiceSolutionPackage {
  code: string;
  nameAr: string;
  nameEn: string;
  targetAr: string;
  targetEn: string;
  specsAr: string;
  specsEn: string;
}

export interface ServiceFaqItem {
  qAr: string;
  qEn: string;
  aAr: string;
  aEn: string;
}

export interface ServiceMarketingProfile {
  serviceId: ServiceCategoryId;
  heroImageKey:
    | 'hero'
    | 'solar'
    | 'coldChain'
    | 'freight'
    | 'hvacTech'
    | 'suppliesFlatlay'
    | 'partnership'
    | 'electricalDigital';
  accentColor: string;
  heroBadgeAr: string;
  heroBadgeEn: string;
  headlineAr: string;
  headlineEn: string;
  subheadlineAr: string;
  subheadlineEn: string;
  turnaroundAr: string;
  turnaroundEn: string;
  warrantyOrComplianceAr: string;
  warrantyOrComplianceEn: string;
  ctaLabelAr: string;
  ctaLabelEn: string;
  advantages: ServiceMarketingAdvantage[];
  packages: ServiceSolutionPackage[];
  sectorsAr: string[];
  sectorsEn: string[];
  faqs: ServiceFaqItem[];
}

export const SERVICE_MARKETING_DATA: Record<ServiceCategoryId, ServiceMarketingProfile> = {
  solar_energy: {
    serviceId: 'solar_energy',
    heroImageKey: 'solar',
    accentColor: '#F57C00',
    heroBadgeAr: 'قطاع الطاقة المستدامة · 01',
    heroBadgeEn: 'Renewable Power Systems · 01',
    headlineAr: 'منظومات طاقة شمسية صناعية وميدانية تعمل دون انقطاع',
    headlineEn: 'Engineered Solar & Battery Storage for Mission-Critical Operations',
    subheadlineAr:
      'نصمم ونورّد منظومات الطاقة الشمسية والبطاريات الليثيوم ومضخات الآبار للمستشفيات، المزارع، والمجمعات التجارية بأعلى كفاءة تشغيل وضمان مصنعي موثق.',
    subheadlineEn:
      'Turnkey photovoltaic arrays, hybrid three-phase inverters, LiFePO4 battery banks, and deep-well solar pumping packages with Tier-1 OEM warranties.',
    turnaroundAr: 'تسعير هندسي خلال 24 ساعة',
    turnaroundEn: 'Engineering Quote in 24h',
    warrantyOrComplianceAr: 'ألواح Tier-1 + ضمان مصنعي 10-25 سنة',
    warrantyOrComplianceEn: 'Tier-1 Panels · 10-25 Year Warranty',
    ctaLabelAr: 'اطلب دراسة وتسعيرة طاقة شمسية',
    ctaLabelEn: 'Request Solar Engineering Quote',
    advantages: [
      {
        titleAr: 'دراسة أحمال هندسية قبل التوريد',
        titleEn: 'Pre-Supply Load Sizing Study',
        descAr: 'تحليل الاستهلاك النهاري والليلي بدقة لتفادي الهدر وضمان استقرار الفولتية للمعدات الحساسة.',
        descEn: 'Accurate peak and backup load modeling before procurement to protect sensitive equipment.',
      },
      {
        titleAr: 'مكونات أصلية من الفئة الأولى (Tier-1)',
        titleEn: 'Certified Tier-1 Components',
        descAr: 'ألواح Mono PERC عالية التحمل للحرارة وإنفرترات هجينة موثوقة مع بطاريات LiFePO4 طويلة العمر.',
        descEn: 'High-temperature Mono PERC modules, industrial hybrid inverters, and deep-cycle LiFePO4 racks.',
      },
      {
        titleAr: 'تشغيل مستقل خارج الشبكة (Off-Grid)',
        titleEn: 'Reliable Off-Grid Autonomy',
        descAr: 'تشغيل المرافق النائية ومضخات المياه وغرف التبريد على مدار الساعة وتخفيض فاتورة الديزل بنسبة تصل إلى 80%.',
        descEn: '24/7 operation for clinics, agricultural boreholes, and telecom towers—slashing diesel reliance.',
      },
      {
        titleAr: 'توريد متكامل مع ملحقات الحماية',
        titleEn: 'Complete BOS & Surge Protection',
        descAr: 'شامل الكابلات المعتمدة، قواطع DC، الحماية من الصواعق، وهياكل التثبيت المقاومة للرياح.',
        descEn: 'Includes UV-rated DC cabling, SPD surge arrestors, breakers, and galvanized mounting hardware.',
      },
    ],
    packages: [
      {
        code: 'SOL-COMPACT',
        nameAr: 'باقة المكاتب والمراكز الصحية (10–20 kWp)',
        nameEn: 'Clinic & Office Hybrid Kit (10–20 kWp)',
        targetAr: 'للمكاتب الإدارية والعيادات',
        targetEn: 'For clinics & field offices',
        specsAr: 'إنفرتر هجين + بطاريات ليثيوم 20–40 kWh + لوحة حماية متكاملة.',
        specsEn: 'Hybrid inverter + 20–40 kWh LiFePO4 storage + complete AC/DC protection.',
      },
      {
        code: 'SOL-AGRI',
        nameAr: 'منظومة ضخ مياه الآبار الزراعية',
        nameEn: 'Solar Borehole Pumping Package',
        targetAr: 'للمزارع ومشاريع المياه',
        targetEn: 'For farms & community water',
        specsAr: 'ألواح عالية القدرة + إنفرتر ضخ MPPT + مستشعرات جفاف الآبار.',
        specsEn: 'High-wattage PV array + MPPT VFD pump controller + dry-run protection.',
      },
      {
        code: 'SOL-IND',
        nameAr: 'محطات طاقة ثلاثية الطور للمجمعات (50+ kWp)',
        nameEn: 'Industrial 3-Phase Microgrid (50+ kWp)',
        targetAr: 'للمستودعات والمستشفيات والمصانع',
        targetEn: 'For warehouses & hospitals',
        specsAr: 'ربط متزامن مع المولدات + تخزين مركزي قابل للتوسعة + مراقبة ذكية.',
        specsEn: 'Generator sync + scalable BESS racks + remote telemetry monitoring.',
      },
    ],
    sectorsAr: ['المنظمات الإنسانية والطبية', 'المشاريع الزراعية والآبار', 'المصانع والمستودعات', 'أبراج الاتصالات والمباني الإدارية'],
    sectorsEn: ['Humanitarian & Field Clinics', 'Agricultural Irrigation', 'Commercial Warehouses', 'Telecom & Administrative Hubs'],
    faqs: [
      {
        qAr: 'هل توفر فلو لاينز حساب القدرة إذا لم يكن لدي مخطط فني جاهز؟',
        qEn: 'Can FLOW LINES size the system if I only know my appliances?',
        aAr: 'نعم، يكفي تزويدنا بقائمة الأجهزة أو فواتير الكهرباء وساعات التشغيل في النموذج أدناه ليقوم مهندسونا باحتساب المنظومة المناسبة مجاناً.',
        aEn: 'Yes. Share your daily equipment list or operating hours below and our engineering desk prepares a complete sizing proposal.',
      },
      {
        qAr: 'ما نوع البطاريات الموصى به في المناخ الحار مثل عدن؟',
        qEn: 'Which battery chemistry performs best in high ambient temperatures?',
        aAr: 'نوصي ونورّد بطاريات LiFePO4 المزودة بنظام إدارة ذكي (BMS) لتحمل درجات الحرارة المرتفعة وتقديم أكثر من 6000 دورة شحن.',
        aEn: 'We supply industrial LiFePO4 rack batteries with active BMS thermal protection rated for 6,000+ cycles.',
      },
      {
        qAr: 'هل يشمل العرض التوريد إلى الموقع خارج عدن؟',
        qEn: 'Do you deliver across governorates outside Aden?',
        aAr: 'نعم، يتولى أسطولنا اللوجستي التوصيل الآمن والمغلف إلى كافة المحافظات وفق جدول تسليم محدد.',
        aEn: 'Yes, our logistics desk handles insured inland transport directly to your project site.',
      },
    ],
  },

  air_conditioning_refrigeration: {
    serviceId: 'air_conditioning_refrigeration',
    heroImageKey: 'hvacTech',
    accentColor: '#00A4E4',
    heroBadgeAr: 'التكييف وسلاسل التبريد · 02',
    heroBadgeEn: 'HVAC & Cold Chain · 02',
    headlineAr: 'أنظمة تكييف تجارية وغرف تبريد تحفظ حساسيتك الحرارية بدقة',
    headlineEn: 'Heavy-Duty HVAC & Certified Cold-Chain Refrigeration Systems',
    subheadlineAr:
      'توريد وحدات التكييف المركزية والمنفصلة وغرف التبريد المعيارية وثلاجات حفظ اللقاحات المصممة للعمل بكفاءة في الأجواء المدارية القاسية.',
    subheadlineEn:
      'Tropical-rated VRF and split air conditioning, modular walk-in cold rooms, and solar direct-drive medical vaccine refrigeration.',
    turnaroundAr: 'تجهيز فني خلال 24-48 ساعة',
    turnaroundEn: 'Technical Spec Quote in 24-48h',
    warrantyOrComplianceAr: 'مطابقة تبريد طبي WHO PQS / استوائي T3',
    warrantyOrComplianceEn: 'Tropical T3 & WHO PQS Cold Chain Options',
    ctaLabelAr: 'اطلب تسعيرة تكييف أو غرفة تبريد',
    ctaLabelEn: 'Request HVAC / Cold-Room Quote',
    advantages: [
      {
        titleAr: 'ضواغط استوائية فئة T3 عالية التحمل',
        titleEn: 'T3 Tropical-Rated Compressors',
        descAr: 'وحدات مصممة للعمل بثبات في درجات حرارة محيطة تتجاوز 50° مئوية دون توقف.',
        descEn: 'Engineered to maintain rated cooling capacity above 50°C ambient heat.',
      },
      {
        titleAr: 'سلاسل تبريد طبية وغذائية دقيقة',
        titleEn: 'Precision Medical & Food Cold Rooms',
        descAr: 'ألواح عزل بولي يوريثان عالية الكثافة مع مسجلات حرارة رقمية وتنبيهات فورية.',
        descEn: 'High-density PU insulated panels with digital temperature telemetry and alarms.',
      },
      {
        titleAr: 'ثلاجات لقاحات تعمل بالطاقة الشمسية مباشرة',
        titleEn: 'Solar Direct-Drive Vaccine Units',
        descAr: 'حفظ آمن للأدوية واللقاحات في المناطق التي تفتقر للكهرباء المستقرة.',
        descEn: 'Battery-free or hybrid solar refrigeration safeguarding sensitive biologics off-grid.',
      },
      {
        titleAr: 'توفير قطع الغيار وغازات التبريد المعتمدة',
        titleEn: 'OEM Spares & Refrigerant Support',
        descAr: 'توريد الضواغط البديلة، الفلاتر، وأنابيب النحاس المعزولة لضمان استمرارية التشغيل.',
        descEn: 'Readily available spare compressors, insulated copper lines, and eco refrigerants.',
      },
    ],
    packages: [
      {
        code: 'HVAC-VRF',
        nameAr: 'تكييف المجمعات والمباني الإدارية (Split / VRF)',
        nameEn: 'Institutional Split & VRF Cooling Package',
        targetAr: 'للمقرات والمستشفيات والمدارس',
        targetEn: 'For offices, clinics & campuses',
        specsAr: 'وحدات إنفرتر موفرة للطاقة بضواغط T3 وملحقات التركيب النحاسية.',
        specsEn: 'Inverter T3-rated systems with full insulated copper piping kits.',
      },
      {
        code: 'COLD-ROOM',
        nameAr: 'غرف تبريد وتجميد معيارية (Walk-in)',
        nameEn: 'Modular Walk-In Chiller / Freezer Room',
        targetAr: 'لمستودعات الأغذية والأدوية',
        targetEn: 'For pharma & food warehouses',
        specsAr: 'درجات تبريد +2°C إلى -20°C مع أبواب محكمة ولوحة تحكم رقمية.',
        specsEn: '+2°C to -20°C controlled storage with sealed doors and control panel.',
      },
      {
        code: 'SDD-PHARMA',
        nameAr: 'ثلاجات تبريد اللقاحات بالطاقة الشمسية',
        nameEn: 'Solar Direct-Drive Pharma Cold Unit',
        targetAr: 'للمراكز الصحية الميدانية',
        targetEn: 'For rural health centers',
        specsAr: 'ثبات حراري 2°C–8°C مع مخزون ألواح شمسية وتشغيل آلي.',
        specsEn: 'Validated 2°C–8°C holdover with dedicated solar PV array.',
      },
    ],
    sectorsAr: ['المخازن الدوائية والمستشفيات', 'مستودعات المواد الغذائية', 'غرف الخوادم ومراكز البيانات', 'المقرات الإدارية والفندقية'],
    sectorsEn: ['Hospitals & Vaccine Hubs', 'Perishable Food Storage', 'Server & Telecom Rooms', 'Institutional Complexes'],
    faqs: [
      {
        qAr: 'ما المعلومات التي أحتاج ذكرها عند طلب غرفة تبريد؟',
        qEn: 'What dimensions or details help you quote a cold room faster?',
        aAr: 'أبعاد الغرفة التقريبية (الطول × العرض × الارتفاع)، نوع المواد المخزنة، ودرجة الحرارة المطلوبة (+4° أم تجميد -18°).',
        aEn: 'Share approximate room dimensions (L×W×H), product type, and target temperature range (+4°C chill or -18°C freeze).',
      },
      {
        qAr: 'هل تتوفر وحدات تكييف تعمل على منظومات الطاقة الشمسية؟',
        qEn: 'Do you supply DC or inverter HVAC compatible with solar power?',
        aAr: 'نعم، نوفر وحدات إنفرتر منخفضة تيار البدء لتعمل بسلاسة على الأنظمة الهجينة والشمسية.',
        aEn: 'Yes, we supply low-inrush inverter air conditioners engineered for hybrid solar microgrids.',
      },
      {
        qAr: 'هل تشملون أنابيب النحاس والقواعد عند التوريد؟',
        qEn: 'Are installation piping and brackets included?',
        aAr: 'يمكن تضمين كامل أطقم التركيب (نحاس، عزل حراري، حوامل مجلفنة، كابلات) ضمن نفس العرض عند الطلب.',
        aEn: 'Complete installation kits (copper lines, insulation, brackets, drain lines) can be bundled upon request.',
      },
    ],
  },

  electrical_supplies: {
    serviceId: 'electrical_supplies',
    heroImageKey: 'electricalDigital',
    accentColor: '#00A4E4',
    heroBadgeAr: 'التجهيزات الكهربائية · 03',
    heroBadgeEn: 'Electrical Infrastructure · 03',
    headlineAr: 'كابلات ولوحات توزيع وقواطع كهربائية مطابقة للمواصفات الدولية',
    headlineEn: 'Certified Power Cables, Switchgear & Circuit Protection Supplies',
    subheadlineAr:
      'نؤمن احتياجات المشاريع والمباني وشبكات التوزيع من الكابلات النحاسية المسلحة، المحولات، اللوحات الرئيسية والفرعية، وأنظمة التأريض والسلامة.',
    subheadlineEn:
      'Low and medium voltage XLPE copper cables, MDB switchgear, MCCB protection breakers, transformers, and earthing systems ready for project dispatch.',
    turnaroundAr: 'تسعير قوائم الكميات خلال 24 ساعة',
    turnaroundEn: 'BOQ Pricing within 24h',
    warrantyOrComplianceAr: 'مطابقة معايير IEC / BS القياسية',
    warrantyOrComplianceEn: 'IEC / BS Certified Electrical Specs',
    ctaLabelAr: 'ارفع كشف المواد الكهربائية للتسعير',
    ctaLabelEn: 'Submit Electrical BOQ for Quote',
    advantages: [
      {
        titleAr: 'مطابقة هندسية لجدول الكميات (BOQ)',
        titleEn: 'Exact BOQ Technical Compliance',
        descAr: 'توريد دقيق وفق مقاطع الكابلات والأمبير ومستوى الحماية IP المطلوب في مخططات المشروع.',
        descEn: 'Strict adherence to cable cross-sections, breaking capacities (kA), and IP enclosure ratings.',
      },
      {
        titleAr: 'تجميع وتجهيز لوحات التوزيع الرئيسية',
        titleEn: 'Custom MDB & Distribution Panels',
        descAr: 'تجهيز لوحات القواطع الرئيسية والفرعية ولوحات التحويل الأوتوماتيكي ATS بمكونات موثوقة.',
        descEn: 'Custom-configured Main Distribution Boards and ATS changeover panels.',
      },
      {
        titleAr: 'جاهزية لتجهيز المقاولين والمناقصات',
        titleEn: 'Tender & Contractor Ready Supply',
        descAr: 'تجميع كامل المواد الكهربائية في شحنة موحدة مع شهادات المنشأ والمواصفات الفنية.',
        descEn: 'Consolidated multi-item project dispatch with datasheets and inspection certificates.',
      },
      {
        titleAr: 'حلول تأريض وحماية من الصواعق',
        titleEn: 'Earthing & Surge Protection Kits',
        descAr: 'قضبان تأريض نحاسية وموانع صواعق لحماية الأجهزة والمولدات في المواقع الميدانية.',
        descEn: 'Copper earth rods, bonding clamps, and SPDs protecting field generators and IT equipment.',
      },
    ],
    packages: [
      {
        code: 'ELC-CABLES',
        nameAr: 'كابلات الجهد المنخفض والمتوسط المسلحة',
        nameEn: 'Armored XLPE Copper Cable Lots',
        targetAr: 'لمشاريع البنية التحتية والمقاولات',
        targetEn: 'For grid & facility wiring',
        specsAr: 'كابلات نحاس نقي متعدد الموصلات مع عزل XLPE وتسليح فولاذي مجلفن.',
        specsEn: 'Pure electrolytic copper multi-core armored cables built to IEC 60502.',
      },
      {
        code: 'ELC-PANEL',
        nameAr: 'لوحات التوزيع والتحويل التلقائي (MDB / ATS)',
        nameEn: 'MDB Switchgear & ATS Changeover Panels',
        targetAr: 'للمستشفيات والمباني والمصانع',
        targetEn: 'For buildings & industrial compounds',
        specsAr: 'حماية MCCB/MCB متدرجة مع قياس رقمي للجهد والتيار.',
        specsEn: 'Graded MCCB/MCB protection with digital phase metering and interlocks.',
      },
      {
        code: 'ELC-LIGHT',
        nameAr: 'أنظمة الإنارة الصناعية والطرقية والـ LED',
        nameEn: 'Industrial & Street LED Lighting Packages',
        targetAr: 'للمستودعات والموانئ والشوارع',
        targetEn: 'For yards, streets & warehouses',
        specsAr: 'كشافات مقاومة للعوامل الجوية IP66 ذات عمر تشغيلي يتجاوز 50,000 ساعة.',
        specsEn: 'Weatherproof IP66 high-lumen LED fixtures rated for 50,000+ hours.',
      },
    ],
    sectorsAr: ['شركات المقاولات والإنشاءات', 'مشاريع إعادة تأهيل البنية التحتية', 'المجمعات الصناعية والتجارية', 'المؤسسات والمرافق الحكومية'],
    sectorsEn: ['EPC & Electrical Contractors', 'Municipal Infrastructure Projects', 'Industrial Compounds', 'Institutional Facilities'],
    faqs: [
      {
        qAr: 'هل يمكن إرسال ملف Excel أو PDF لجدول الكميات الكهربائي مباشرة؟',
        qEn: 'Can I upload an Excel or PDF electrical BOQ directly?',
        aAr: 'نعم، يدعم النموذج أدناه إرفاق ملفات جداول الكميات والمخططات لتسعير كل بند على حدة.',
        aEn: 'Yes, attach your Excel/PDF BOQ directly in the request form below for line-by-line quotation.',
      },
      {
        qAr: 'هل توفرون لوحات تحويل تلقائي (ATS) بين الشبكة والمولد والطاقة الشمسية؟',
        qEn: 'Do you supply ATS changeover boards for generator and solar integration?',
        aAr: 'نعم، نوفر لوحات ATS بقدرات أمبير مختلفة حسب قدرة المولدات والأحمال.',
        aEn: 'Yes, we configure and supply ATS panels matched to your generator and inverter kVA.',
      },
      {
        qAr: 'هل الكابلات مضمونة المقاس النحاسي الكامل؟',
        qEn: 'Are cable gauge and copper purity verified?',
        aAr: 'نلتزم بتوريد كابلات مطابقة لمواصفات IEC مع إرفاق ورقة البيانات الفنية (Datasheet).',
        aEn: 'All cables comply with IEC standards with full manufacturer technical datasheets.',
      },
    ],
  },

  maintenance_installation: {
    serviceId: 'maintenance_installation',
    heroImageKey: 'hvacTech',
    accentColor: '#00A4E4',
    heroBadgeAr: 'الصيانة والتركيب الفني · 04',
    heroBadgeEn: 'Maintenance & Installation · 04',
    headlineAr: 'تجهيز فرق الصيانة وعقود التركيب بأدوات وقطع غيار موثوقة',
    headlineEn: 'Electro-Mechanical Tooling, Spare Kits & Installation Support',
    subheadlineAr:
      'نجهز الفرق الهندسية والمرافق الحيوية بأطقم الصيانة الكهروميكانيكية، أجهزة القياس والمعايرة، وباقات قطع الغيار الوقائية ومعدات السلامة المهنية.',
    subheadlineEn:
      'Equipping field engineers and facilities with professional electro-mechanical toolsets, thermal diagnostic meters, preventive overhaul spares, and PPE.',
    turnaroundAr: 'استجابة فنية وعرض خلال 24 ساعة',
    turnaroundEn: 'Technical Response in 24h',
    warrantyOrComplianceAr: 'أدوات احترافية + قطع غيار أصلية',
    warrantyOrComplianceEn: 'Certified Industrial Tooling & OEM Spares',
    ctaLabelAr: 'اطلب باقة صيانة أو تركيب لمرفقك',
    ctaLabelEn: 'Request Maintenance / Tooling Quote',
    advantages: [
      {
        titleAr: 'باقات صيانة وقائية متكاملة للمرافق',
        titleEn: 'Complete Facility Overhaul Kits',
        descAr: 'توفير كافة الفلاتر والزيوت والأحزمة والقطع الاستهلاكية الدورية في جدول واحد.',
        descEn: 'Consolidated filters, belts, seals, and wear spares matched to your equipment maintenance cycle.',
      },
      {
        titleAr: 'أجهزة فحص ومعايرة دقيقة',
        titleEn: 'Precision Diagnostic Instruments',
        descAr: 'أجهزة قياس رقمية، كاميرات تصوير حراري، ومختبرات فحص التمديدات.',
        descEn: 'Calibrated digital multimeters, clamp meters, insulation testers, and thermal imagers.',
      },
      {
        titleAr: 'تجهيز كامل لفرق التركيب الميداني',
        titleEn: 'Field Crew Turnkey Toolboxes',
        descAr: 'حقائب أدوات كهربائية وميكانيكية ومعدات السلامة والوقاية الشخصية PPE.',
        descEn: 'Heavy-duty electrical/mechanical toolboxes and full PPE kits ready for technician deployment.',
      },
      {
        titleAr: 'دعم عقود التشغيل السنوية (SLA)',
        titleEn: 'Scheduled Annual Supply Agreements',
        descAr: 'إمكانية جدولة توريد دورية للمستشفيات والمجمعات لضمان عدم توقف أي منظومة.',
        descEn: 'Scheduled quarterly or monthly replenishment contracts preventing facility downtime.',
      },
    ],
    packages: [
      {
        code: 'MNT-CREW',
        nameAr: 'حقائب وأطقم فرق الصيانة الميدانية',
        nameEn: 'Technician Field Tool & PPE Kits',
        targetAr: 'لمشاريع الصيانة والتدريب المهني',
        targetEn: 'For technical teams & NGO training',
        specsAr: 'مفاتيح، عدد كهربائية معزولة 1000V، أجهزة قياس، وخوذ وأحذية سلامة.',
        specsEn: '1000V insulated tools, mechanical wrenches, diagnostic meters, and full PPE.',
      },
      {
        code: 'MNT-GEN',
        nameAr: 'قطع الغيار الدورية للمولدات والمعدات',
        nameEn: 'Generator & HVAC Preventive Spares',
        targetAr: 'للمستشفيات والمجمعات والمحطات',
        targetEn: 'For standby power & cooling assets',
        specsAr: 'فلاتر أصلية، شواحن بطاريات، حساسات حرارة وضغط، وأحزمة نقل.',
        specsEn: 'OEM filter packs, battery chargers, relays, sensors, and drive belts.',
      },
      {
        code: 'MNT-SLA',
        nameAr: 'توريد وتركيب وتشغيل أنظمة المرافق',
        nameEn: 'Site Installation & Commissioning Scope',
        targetAr: 'للمنشآت التجارية والحكومية',
        targetEn: 'For commercial & institutional sites',
        specsAr: 'توريد المواد + إشراف التركيب + فحص التشغيل النهائي.',
        specsEn: 'Hardware supply + installation supervision + full commissioning handover.',
      },
    ],
    sectorsAr: ['إدارات المرافق والصيانة', 'مقاولو التركيبات الكهروميكانيكية', 'برامج التدريب المهني والتمكين', 'المستشفيات ومراكز الخدمات'],
    sectorsEn: ['Facility Management Teams', 'MEP Installation Contractors', 'Vocational Training Programs', 'Hospitals & Service Hubs'],
    faqs: [
      {
        qAr: 'هل يمكنكم توفير قطع غيار حسب رقم الطراز (Part Number)؟',
        qEn: 'Can you source spare parts using exact OEM part numbers?',
        aAr: 'نعم، أدرج رقم الطراز أو الموديل في وصف الطلب أدناه وسيتولى فريقنا تأمينه من الموزعين المعتمدين.',
        aEn: 'Yes, include your equipment model or OEM part numbers below and our sourcing desk locates verified replacements.',
      },
      {
        qAr: 'هل تتوفر عقود توريد دورية لمستلزمات الصيانة؟',
        qEn: 'Do you support scheduled recurring maintenance supply contracts?',
        aAr: 'نعم، ندعم التوريد المجدول الشهري والربع سنوي بأسعار مثبتة للمنشآت والمجمعات.',
        aEn: 'Yes, we establish recurring quarterly or monthly supply frameworks with locked commercial pricing.',
      },
      {
        qAr: 'هل تغطي التجهيزات متطلبات الحماية من الجهد الكهربائي العالي؟',
        qEn: 'Are electrical toolsets insulated for high-voltage safety?',
        aAr: 'جميع حقائب الأدوات الكهربائية لدينا معتمدة بعزل حتى 1000V ومطابقة لمعايير السلامة الدولية.',
        aEn: 'Our electrical kits meet VDE / 1000V insulation standards with certified safety gear.',
      },
    ],
  },

  electronic_devices: {
    serviceId: 'electronic_devices',
    heroImageKey: 'electricalDigital',
    accentColor: '#1EB25A',
    heroBadgeAr: 'الأجهزة والمعدات الإلكترونية · 05',
    heroBadgeEn: 'Enterprise Electronics & IT · 05',
    headlineAr: 'حواسيب مؤسسية وأجهزة ميدانية وأنظمة UPS وكاميرات مراقبة عالية الاعتمادية',
    headlineEn: 'Enterprise Computing, Rugged Field Tablets, UPS & Surveillance Hardware',
    subheadlineAr:
      'نورّد أجهزة اللابتوب والمكتبيات، التابلت الميداني المقاوم للصدمات، أنظمة الحماية المستمرة بالطاقة UPS، ومنظومات المراقبة والأمان المؤسسية.',
    subheadlineEn:
      'Business laptops, GPS ruggedized field tablets, double-conversion online UPS racks, IP CCTV arrays, and biometric access terminals.',
    turnaroundAr: 'عرض أسعار مفصل خلال 24 ساعة',
    turnaroundEn: 'Commercial Offer in 24h',
    warrantyOrComplianceAr: 'أجهزة أصلية مغلفة بضمان الوكيل',
    warrantyOrComplianceEn: 'Factory-Sealed OEM Enterprise Warranty',
    ctaLabelAr: 'اطلب عرض أسعار للأجهزة الإلكترونية',
    ctaLabelEn: 'Request IT & Electronics Quote',
    advantages: [
      {
        titleAr: 'مواصفات متطابقة لفرق المسح والميدان',
        titleEn: 'Rugged Gear Built for Field Teams',
        descAr: 'أجهزة لوحية مقاومة للماء والغبار IP67 مزودة ببطاريات طويلة العمر ودعم GPS.',
        descEn: 'IP67 shock-resistant tablets with extended batteries and accurate GPS for field surveys.',
      },
      {
        titleAr: 'حماية الطاقة المستمرة Online UPS',
        titleEn: 'Double-Conversion UPS Protection',
        descAr: 'تأمين الخوادم والأجهزة المخبرية ضد انقطاعات وتذبذبات التيار الكهربائي.',
        descEn: 'Clean zero-transfer power backup from 1kVA desktop units to 20kVA rack UPS systems.',
      },
      {
        titleAr: 'تجهيز كامل للمكاتب والغرف الإدارية',
        titleEn: 'End-to-End Office IT Provisioning',
        descAr: 'حواسيب محمولة، شاشات، طابعات ليزرية شبكية، وأجهزة حضور وانصراف بالبصمة.',
        descEn: 'Standardized laptops, workstations, network printers, and access control terminals.',
      },
      {
        titleAr: 'منظومات مراقبة مرئية عالية الدقة',
        titleEn: 'Enterprise IP CCTV & NVR Security',
        descAr: 'كاميرات ليلية متطورة وأجهزة تسجيل NVR بسعات تخزين طويلة للمقرات والمستودعات.',
        descEn: 'Night-vision PoE IP cameras and redundant NVR storage for warehouse perimeter safety.',
      },
    ],
    packages: [
      {
        code: 'IT-OFFICE',
        nameAr: 'باقة تجهيز مقرات الشركات والمنظمات',
        nameEn: 'Corporate & NGO Office Workstation Kit',
        targetAr: 'للمكاتب الإدارية الجديدة',
        targetEn: 'For new administrative offices',
        specsAr: 'لابتوبات أعمال (i5/i7) + طابعات شبكية متعددة المهام + UPS مكتبي.',
        specsEn: 'Business laptops (i5/i7) + multifunction network printers + desk UPS.',
      },
      {
        code: 'IT-FIELD',
        nameAr: 'حزم الأجهزة اللوحية لفرق المسح الميداني',
        nameEn: 'Field Survey Rugged Tablet Bundle',
        targetAr: 'لفرق التقييم والتسجيل الإنساني',
        targetEn: 'For humanitarian M&E teams',
        specsAr: 'أجهزة لوحية 4G/GPS + أغطية حماية + شواحن متعددة المنافذ.',
        specsEn: 'LTE/GPS field tablets + protective rugged cases + multi-port chargers.',
      },
      {
        code: 'IT-SEC',
        nameAr: 'باقة كاميرات المراقبة والتحكم بالدخول',
        nameEn: 'Warehouse CCTV & Access Control Kit',
        targetAr: 'للمستودعات والمجمعات التجارية',
        targetEn: 'For warehouses & compounds',
        specsAr: '8–32 كاميرا IP خارجية وداخلية + جهاز NVR + هاردات مراقبة مخصصة.',
        specsEn: '8–32 outdoor/indoor IP cameras + NVR + surveillance-grade storage drives.',
      },
    ],
    sectorsAr: ['المكاتب الإقليمية للمنظمات', 'الشركات والمؤسسات التجارية', 'مراكز البيانات والمستشفيات', 'المستودعات والموانئ'],
    sectorsEn: ['NGO & UN Regional Offices', 'Commercial Enterprises', 'Hospitals & Laboratories', 'Warehouses & Logistics Yards'],
    faqs: [
      {
        qAr: 'هل توفرون كميات كبيرة بنفس المواصفة واللون للمناقصات؟',
        qEn: 'Can you supply uniform bulk quantities for tender specifications?',
        aAr: 'نعم، نوفر كميات مؤسسية متجانسة المواصفات مع إثبات المنشأ والأرقام التسلسلية.',
        aEn: 'Yes, we fulfill bulk uniform hardware orders complete with serial manifests and OEM documentation.',
      },
      {
        qAr: 'هل تتوفر خيارات شحن جوي سريع للأجهزة الحساسة؟',
        qEn: 'Can urgent IT deliveries be expedited via air freight?',
        aAr: 'نعم، بفضل التكامل مع قسم الشحن الجوي لدينا يمكن شحن التجهيزات العاجلة خلال أيام معدودة.',
        aEn: 'Yes, our integrated air cargo desk prioritizes urgent enterprise electronics shipments.',
      },
      {
        qAr: 'هل تشملون وحدات UPS متوافقة مع التردد الكهربائي المحلي؟',
        qEn: 'Are UPS units configured for local voltage and frequency?',
        aAr: 'نعم، كافة وحدات UPS الموردة مضبوطة لتناسب أنظمة 220V-240V / 50-60Hz بفعالية عالية.',
        aEn: 'Yes, all UPS systems match local 220–240V / 50–60Hz grid tolerances.',
      },
    ],
  },

  digital_systems: {
    serviceId: 'digital_systems',
    heroImageKey: 'electricalDigital',
    accentColor: '#00A4E4',
    heroBadgeAr: 'الأنظمة الرقمية والاتصالات الذكية · 06',
    heroBadgeEn: 'Digital & Smart Infrastructure · 06',
    headlineAr: 'بنية شبكات متقدمة واتصال فضائي وحلول مراقبة ذكية لمواقعكم',
    headlineEn: 'Enterprise Networking, Satellite Connectivity & Smart IoT Telemetry',
    subheadlineAr:
      'نؤمن البنية التحتية الرقمية للمؤسسات: موزعات الشبكات المدارة PoE، محطات الإنترنت الفضائي للمواقع النائية، وأنظمة مراقبة الحرارة والطاقة عن بعد.',
    subheadlineEn:
      'Managed PoE+ network switches, enterprise Wi-Fi 6 coverage, portable VSAT satellite terminals, and automated cold-storage IoT telemetry.',
    turnaroundAr: 'تصميم وعرض فني خلال 24-48 ساعة',
    turnaroundEn: 'Architecture Quote in 24-48h',
    warrantyOrComplianceAr: 'أجهزة شبكات مؤسسية أصلية معتمدة',
    warrantyOrComplianceEn: 'Enterprise-Grade Certified Hardware',
    ctaLabelAr: 'اطلب عرض تجهيز الأنظمة الرقمية',
    ctaLabelEn: 'Request Digital Systems Quote',
    advantages: [
      {
        titleAr: 'ربط شبكي مستقر للمباني والمخيمات',
        titleEn: 'High-Density Campus & Compound Wi-Fi',
        descAr: 'نقاط وصول داخلية وخارجية بعيدة المدى تتحمل مئات المستخدمين المتزامنين.',
        descEn: 'Indoor/outdoor Wi-Fi 6 access points and managed PoE switches built for dense teams.',
      },
      {
        titleAr: 'اتصال فضائي موثوق في المواقع المعزولة',
        titleEn: 'Remote Satellite Connectivity',
        descAr: 'حلول اتصال VSAT ومحطات محمولة تضمن استمرار عمل البعثات الميدانية أينما كانت.',
        descEn: 'Portable and fixed satellite terminals keeping remote field missions connected.',
      },
      {
        titleAr: 'مراقبة ذكية لدرجات الحرارة والطاقة',
        titleEn: 'Automated IoT Sensors & Alerts',
        descAr: 'تسجيل تلقائي لحرارة مستودعات الأدوية والأغذية وتقارير فورية لاستهلاك الطاقة.',
        descEn: 'Continuous temperature/humidity logging for pharma storage and digital energy metering.',
      },
      {
        titleAr: 'كابينات خوادم وكابلات Cat6/Fiber',
        titleEn: 'Structured Cabling & Server Racks',
        descAr: 'توفير كافة الخزائن الشبكية (Racks) وباتش بانلز وكابلات الألياف الضوئية والـ Cat6.',
        descEn: 'Complete 19-inch racks, patch panels, fiber transceivers, and shielded Cat6 cabling.',
      },
    ],
    packages: [
      {
        code: 'DIG-NET',
        nameAr: 'بنية الشبكات السلكية واللاسلكية للمقرات',
        nameEn: 'Office Network & Wi-Fi 6 Core Kit',
        targetAr: 'للمكاتب والمؤسسات التعليمية والصحية',
        targetEn: 'For offices, campuses & clinics',
        specsAr: 'جدار حماية Firewall + سويتش PoE 24-48 منفذ + نقاط وصول داخلية + كبينة 12U.',
        specsEn: 'Gateway firewall + 24/48-port PoE+ switch + Wi-Fi 6 APs + 12U rack.',
      },
      {
        code: 'DIG-IOT',
        nameAr: 'منظومة استشعار ومراقبة مستودعات التبريد',
        nameEn: 'Warehouse Cold-Chain IoT Telemetry Kit',
        targetAr: 'لمخازن اللقاحات والأغذية الحساسة',
        targetEn: 'For pharma & perishable warehouses',
        specsAr: 'بوابة مراقبة مركزية + مستشعرات لاسلكية دقيقة + سجل تقارير امتثال آلي.',
        specsEn: 'Central sensor gateway + calibrated probes + automated compliance logs.',
      },
      {
        code: 'DIG-SAT',
        nameAr: 'محطات اتصال فضائي متنقلة للفرق الميدانية',
        nameEn: 'Mobile Field Satellite Comms Kit',
        targetAr: 'للبعثات الإغاثية والمواقع النائية',
        targetEn: 'For emergency & remote operations',
        specsAr: 'محطة استقبال مدمجة + راوتر مقاوم للعوامل الجوية + حقيبة نقل صلبة.',
        specsEn: 'Compact terminal + weather-rated router + rugged transit case.',
      },
    ],
    sectorsAr: ['المنظمات الدولية والبعثات الميدانية', 'المستودعات الدوائية ومراكز التبريد', 'البنوك والشركات والمؤسسات', 'الجامعات والمجمعات التعليمية'],
    sectorsEn: ['International Field Missions', 'Pharmaceutical Cold Warehouses', 'Financial & Commercial Hubs', 'Educational Campuses'],
    faqs: [
      {
        qAr: 'هل يمكن تصميم الشبكة بناءً على عدد الموظفين ومساحة المبنى فقط؟',
        qEn: 'Can you recommend network gear from staff count and floor size alone?',
        aAr: 'نعم، اذكر عدد المستخدمين وعدد الطوابق في النموذج وسيعد فريقنا قائمة الأجهزة المناسبة.',
        aEn: 'Yes. Share staff count and building floors below and our desk will recommend a complete hardware BOM.',
      },
      {
        qAr: 'هل مستشعرات الحرارة تحتفظ بالبيانات إذا انقطع الإنترنت؟',
        qEn: 'Do IoT warehouse loggers retain records during internet outages?',
        aAr: 'نعم، تتوفر وحدات مزودة بذاكرة تخزين محلية لضمان عدم فقدان أي قراءة حرارية.',
        aEn: 'Yes, onboard buffer memory stores continuous readings locally until connectivity resumes.',
      },
      {
        qAr: 'هل توفرون كابلات الشبكة والباتش كوردز مع الأجهزة؟',
        qEn: 'Are Cat6 cables, keystones, and patch cords bundled?',
        aAr: 'نعم، نوفر الحزمة الكاملة من الأجهزة وكابلات الربط وخزائن الحماية في طلب واحد.',
        aEn: 'Yes, switches, APs, racks, and structured cabling rolls can all be bundled cleanly.',
      },
    ],
  },

  stationery_printing: {
    serviceId: 'stationery_printing',
    heroImageKey: 'suppliesFlatlay',
    accentColor: '#1EB25A',
    heroBadgeAr: 'القرطاسية والمطبوعات المؤسسية · 07',
    heroBadgeEn: 'Stationery & Print Supplies · 07',
    headlineAr: 'ورق تصوير وأحبار أصلية ومطبوعات مؤسسية بالجملة للمكاتب والحملات',
    headlineEn: 'Bulk Copy Paper, OEM Toners & Institutional Archival Stationery',
    subheadlineAr:
      'تأمين الاحتياج المستمر للمؤسسات والمدارس وحملات التوثيق من ورق A4 عالي الجودة، أحبار الليزر الأصلية، صناديق الأرشفة، والمطبوعات المرقمة.',
    subheadlineEn:
      'High-volume 80gsm FSC copy paper pallets, original OEM laser cartridges, reinforced archival storage, and custom-serialized official forms.',
    turnaroundAr: 'تسعير الجملة خلال 12-24 ساعة',
    turnaroundEn: 'Wholesale Quote in 12-24h',
    warrantyOrComplianceAr: 'أحبار أصلية 100% + ورق عالي النعومة 80gsm',
    warrantyOrComplianceEn: '100% Genuine OEM Toners & 80gsm Paper',
    ctaLabelAr: 'اطلب تسعيرة قرطاسية ومطبوعات',
    ctaLabelEn: 'Request Stationery Bulk Quote',
    advantages: [
      {
        titleAr: 'جودة ورق تمنع انحشار الطابعات',
        titleEn: 'Jam-Free 80gsm High-Brightness Paper',
        descAr: 'ورق A4/A3 مقصوص بالليزر بنسبة رطوبة مثالية يضمن سرعة الطباعة دون أعطال.',
        descEn: 'Precision-cut FSC paper engineered for high-speed institutional copiers without jamming.',
      },
      {
        titleAr: 'أحبار وخرطوشات أصلية OEM مضمونة',
        titleEn: 'Genuine OEM Printer Consumables',
        descAr: 'توريد أحبار HP وCanon وBrother وKyocera الأصلية لإطالة عمر الطابعات المؤسسية.',
        descEn: 'Original HP, Canon, Brother, and Kyocera cartridges preserving printer warranties.',
      },
      {
        titleAr: 'أطقم مكتبية مجهزة حسب طلب المؤسسة',
        titleEn: 'Pre-Packed Administrative Kits',
        descAr: 'تجهيز وتغليف حقائب أو صناديق قرطاسية مخصصة لورش التدريب ومراكز التسجيل.',
        descEn: 'Custom-bundled notebooks, pens, folders, and lanyards packed per trainee or office.',
      },
      {
        titleAr: 'مطبوعات مرقمة وسندات رسمية مؤمنة',
        titleEn: 'Serialized Vouchers & Forms',
        descAr: 'طباعة وتجهيز القسائم وسجلات التوزيع والملفات الرسمية بشعار الجهة وأرقام تسلسلية.',
        descEn: 'Custom-branded distribution vouchers, NCR receipt books, and watermarked documents.',
      },
    ],
    packages: [
      {
        code: 'STN-BULK',
        nameAr: 'توريد ورق التصوير والأحبار الشهري',
        nameEn: 'Office Paper & OEM Toner Supply',
        targetAr: 'للشركات والمصارف والجامعات',
        targetEn: 'For corporate offices & universities',
        specsAr: 'كراتين أو منصات ورق A4 (80gsm) + أحبار ليزر أصلية مطابقة لطرازاتكم.',
        specsEn: 'Boxes or pallets of 80gsm A4/A3 paper + model-matched genuine toners.',
      },
      {
        code: 'STN-ARCH',
        nameAr: 'حزمة الأرشفة والتنظيم الإداري',
        nameEn: 'Archival Filing & Document Box Pack',
        targetAr: 'للأقسام المالية والإدارية',
        targetEn: 'For finance & admin archives',
        specsAr: 'ملفات بوكس فايل صلبة، صناديق أرشفة مقواة، قواطع ملونة وأختام.',
        specsEn: 'Heavy-duty lever arch files, reinforced archive boxes, dividers & stamps.',
      },
      {
        code: 'STN-KIT',
        nameAr: 'حقائب القرطاسية لحملات التدريب والتعليم',
        nameEn: 'Training & School Stationery Kits',
        targetAr: 'للمنظمات وبرامج التعليم والتدريب',
        targetEn: 'For NGO workshops & schools',
        specsAr: 'حزم فردية مغلفة (دفاتر، أقلام، حافظة مستندات، أدوات مكتبية).',
        specsEn: 'Individually packed trainee or student kits ready for instant distribution.',
      },
    ],
    sectorsAr: ['المنظمات الإنسانية وبرامج التعليم', 'المكاتب الإدارية والبنوك', 'المدارس والجامعات ومراكز التدريب', 'الإدارات الحكومية'],
    sectorsEn: ['NGO Education & Training Programs', 'Corporate Offices & Banks', 'Schools & Universities', 'Government Ministries'],
    faqs: [
      {
        qAr: 'ما الحد الأدنى لطلبات ورق التصوير والقرطاسية؟',
        qEn: 'Is there a minimum quantity for wholesale stationery pricing?',
        aAr: 'يمكننا التسعير بدءاً من 20 كرتون ورق أو كشف مكتبي متكامل وحتى التوريد بالمنصات والحاويات.',
        aEn: 'Wholesale pricing starts from 20 paper cartons or a consolidated office kit up to full pallet/container loads.',
      },
      {
        qAr: 'هل يمكن طباعة شعار جهتنا على الدفاتر والحقائب؟',
        qEn: 'Can you customize notebooks, folders, or vouchers with our logo?',
        aAr: 'نعم، نوفر خدمة الطباعة المخصصة والترقيم التسلسلي وفق دليل الهوية الخاص بكم.',
        aEn: 'Yes, custom branding, serial numbering, and multi-part NCR forms are available on request.',
      },
      {
        qAr: 'كيف نضمن أن الأحبار أصلية وليست مقلدة؟',
        qEn: 'How do you guarantee original OEM toner cartridges?',
        aAr: 'تُسلّم كافة الأحبار مختومة بأختام المصنع الأصلية وأرقام التحقق التسلسلية.',
        aEn: 'All OEM consumables arrive factory-sealed with verifiable manufacturer security labels.',
      },
    ],
  },

  food_supplies: {
    serviceId: 'food_supplies',
    heroImageKey: 'suppliesFlatlay',
    accentColor: '#1EB25A',
    heroBadgeAr: 'المواد الغذائية والتموينية · 08',
    heroBadgeEn: 'Food Commodities & Rations · 08',
    headlineAr: 'سلال غذائية ومواد تموينية بالجملة جاهزة للتوزيع والتخزين الآمن',
    headlineEn: 'Bulk Staple Commodities & Certified Humanitarian Food Parcels',
    subheadlineAr:
      'نورّد الحبوب والدقيق المدعم وزيوت الطعام والمعلبات ونجهز السلال الغذائية العائلية وفق المعايير الصحية وتواريخ الصلاحية المعتمدة للتدخلات الإنسانية وتموين المواقع.',
    subheadlineEn:
      'Fortified grains, cooking oils, pulses, canned proteins, and custom-packed family food baskets conforming to strict shelf-life and quality checks.',
    turnaroundAr: 'تسعير وتوافر مخزون خلال 12-24 ساعة',
    turnaroundEn: 'Stock & Pricing Confirmation in 12-24h',
    warrantyOrComplianceAr: 'صلاحية طازجة + مطابقة الفحص الغذائي',
    warrantyOrComplianceEn: 'Fresh Production Dates · Food Safety Compliant',
    ctaLabelAr: 'اطلب عرض أسعار للمواد الغذائية / السلال',
    ctaLabelEn: 'Request Food Commodities Quote',
    advantages: [
      {
        titleAr: 'تجهيز وتغليف السلال الغذائية حسب المواصفة',
        titleEn: 'Custom-Kitted Family Food Parcels',
        descAr: 'تجميع وتغليف السلال بأوزان ومكونات محددة مع طباعة شعار المنظمة على الكراتين.',
        descEn: 'Pre-packed food baskets tailored to your exact nutritional BOM and carton labeling.',
      },
      {
        titleAr: 'التزام صارم بتواريخ الإنتاج والصلاحية',
        titleEn: 'Strict Shelf-Life & Freshness Control',
        descAr: 'توريد أصناف بإنتاج حديث وصلاحية لا تقل عن 75-85% من العمر الافتراضي.',
        descEn: 'Guaranteed recent manufacturing dates meeting institutional shelf-life thresholds.',
      },
      {
        titleAr: 'فحص ومعاينة قبل التحميل والتوزيع',
        titleEn: 'Pre-Dispatch Quality & Weight Inspection',
        descAr: 'التأكد من سلامة العبوات والأوزان الصافية ومطابقة البيانات الغذائية قبل الشحن.',
        descEn: 'Weight verification, packaging integrity checks, and batch documentation prior to dispatch.',
      },
      {
        titleAr: 'قدرة تعبئة وشحن سريع للطوارئ',
        titleEn: 'Rapid Emergency Buffer Mobilization',
        descAr: 'أسطول نقل بري ومستودعات تجهيز جاهزة لتحريك القوافل الغذائية في وقت قياسي.',
        descEn: 'Ready warehouse kitting and overland trucks for rapid crisis-relief mobilization.',
      },
    ],
    packages: [
      {
        code: 'FOOD-PARCEL',
        nameAr: 'السلة الغذائية العائلية المتكاملة (50–75 كجم)',
        nameEn: 'Standard Family Food Basket (50–75 kg)',
        targetAr: 'لمشاريع الأمن الغذائي والإغاثة',
        targetEn: 'For humanitarian food security',
        specsAr: 'دقيق، أرز، زيت طعام، سكر، عدس/فاصوليا، صلصة وتونة في طرد موحد متين.',
        specsEn: 'Flour, rice, cooking oil, sugar, pulses, tomato paste & canned tuna in reinforced pack.',
      },
      {
        code: 'FOOD-BULK',
        nameAr: 'الحبوب والزيوت التموينية بالأطنان',
        nameEn: 'Wholesale Bulk Grain & Oil Lots',
        targetAr: 'للمخزون الاستراتيجي والمطابخ المركزية',
        targetEn: 'For camp catering & buffer stocks',
        specsAr: 'أكياس 25/50 كجم وصفائح زيوت نباتية مكررة بجودة درجة أولى.',
        specsEn: '25/50 kg grain bags and sealed refined vegetable oil jerricans/tins.',
      },
      {
        code: 'FOOD-RTU',
        nameAr: 'حصص الطوارئ سريعة التوزيع',
        nameEn: 'Ready-to-Eat Emergency Ration Packs',
        targetAr: 'للاستجابة السريعة ومراكز الإيواء',
        targetEn: 'For rapid shelter response',
        specsAr: 'معلبات غنية بالبروتين وبسكويت مدعم ومياه معبأة سهلة التوزيع الفوري.',
        specsEn: 'High-protein canned goods, fortified biscuits, and portable rations.',
      },
    ],
    sectorsAr: ['برامج الغذاء والمنظمات الإغاثية', 'مطابخ المخيمات ومواقع العمل النائية', 'المستشفيات والمجمعات السكنية', 'المخزون الاستراتيجي للطوارئ'],
    sectorsEn: ['Humanitarian Food Programs', 'Workforce & Camp Catering', 'Hospital & Institutional Kitchens', 'Emergency Relief Reserves'],
    faqs: [
      {
        qAr: 'هل يمكنكم تعديل مكونات السلة الغذائية لتناسب معيار منظمتنا؟',
        qEn: 'Can we customize the exact items and weights inside each food parcel?',
        aAr: 'بالتأكيد، تُجهز السلال وتُغلف حسب قائمة المكونات والأوزان التي تحددونها في العرض.',
        aEn: 'Yes, every parcel is assembled strictly according to your approved commodity list and gram/kg weights.',
      },
      {
        qAr: 'هل تُرفق شهادات الصلاحية والبيانات الصحية مع التوريد؟',
        qEn: 'Are batch expiry dates and health certificates provided?',
        aAr: 'نعم، نوفر بيان دفعات الإنتاج وتواريخ الانتهاء وفحوصات السلامة المعتمدة مع التسليم.',
        aEn: 'Yes, full batch manufacturing/expiry manifests and inspection certificates accompany delivery.',
      },
      {
        qAr: 'هل تشملون التوصيل المباشر إلى نقاط التوزيع في المحافظات؟',
        qEn: 'Can you deliver directly to distribution centers across governorates?',
        aAr: 'نعم، تتولى إدارة النقل لدينا إيصال الشحنات إلى المستودع أو نقاط التسليم المتفق عليها.',
        aEn: 'Yes, we arrange direct truckload delivery to your designated warehouse or distribution hub.',
      },
    ],
  },

  cleaning_disinfection: {
    serviceId: 'cleaning_disinfection',
    heroImageKey: 'suppliesFlatlay',
    accentColor: '#1EB25A',
    heroBadgeAr: 'النظافة والتعقيم والإصحاح · 09',
    heroBadgeEn: 'WASH, Hygiene & Disinfection · 09',
    headlineAr: 'مواد تعقيم طبية وحقائب نظافة ومستلزمات إصحاح بيئي بمعايير معتمدة',
    headlineEn: 'Hospital Disinfectants, Water Purification & Standardized WASH Hygiene Kits',
    subheadlineAr:
      'نوفر احتياجات المستشفيات، مشاريع المياه والإصحاح (WASH)، والمنشآت التجارية من المطهرات المركزة، أقراص تنقية المياه، وحقائب النظافة الشخصية والعائلية.',
    subheadlineEn:
      'Medical-grade surface disinfectants, NaDCC water purification tablets, waste containment supplies, and ready-to-distribute family hygiene kits.',
    turnaroundAr: 'تسعير فوري خلال 24 ساعة',
    turnaroundEn: 'Rapid Offer within 24h',
    warrantyOrComplianceAr: 'مطابقة معايير WASH والسلامة الصحية',
    warrantyOrComplianceEn: 'WASH & Clinical Infection-Control Standards',
    ctaLabelAr: 'اطلب عرض أسعار التعقيم وحقائب النظافة',
    ctaLabelEn: 'Request WASH & Hygiene Quote',
    advantages: [
      {
        titleAr: 'تركيبات معتمدة لمكافحة العدوى',
        titleEn: 'Clinical-Grade Sanitization Efficacy',
        descAr: 'مطهرات أسطح وأرضيات ومعقمات أيدي فعالة ومزودة ببطاقات بيانات السلامة MSDS.',
        descEn: 'Certified hospital disinfectants and sanitizers supplied with full MSDS safety datasheets.',
      },
      {
        titleAr: 'تعبئة احترافية لحقائب النظافة (WASH Kits)',
        titleEn: 'Ready-Packed WASH Hygiene Kits',
        descAr: 'تجهيز الحقائب العائلية والشخصية في حاويات أو جرادل محكمة الإغلاق وسهلة الحمل.',
        descEn: 'Family hygiene kits kitted in durable jerrycans/buckets ready for rapid field distribution.',
      },
      {
        titleAr: 'حلول تنقية ومعالجة مياه الشرب',
        titleEn: 'Safe Water Treatment Reagents',
        descAr: 'أقراص كلور فوارة NaDCC ومركبات تعقيم الخزانات والشبكات.',
        descEn: 'Effervescent NaDCC tablets and chlorine dosing agents safeguarding community water supply.',
      },
      {
        titleAr: 'أكياس نفايات طبية ومستلزمات وقاية',
        titleEn: 'Biohazard Waste & PPE Compliance',
        descAr: 'أكياس ملونة عالية السماكة للنفايات السريرية مع قفازات وكمامات وبدلات وقاية.',
        descEn: 'Color-coded heavy-gauge clinical waste bags alongside gloves, masks, and protective gowns.',
      },
    ],
    packages: [
      {
        code: 'HYG-FAMILY',
        nameAr: 'حقيبة النظافة العائلية (WASH Hygiene Kit)',
        nameEn: 'Standard Family WASH Hygiene Kit',
        targetAr: 'لمشاريع الإصحاح والنازحين',
        targetEn: 'For WASH & humanitarian missions',
        specsAr: 'جركن مياه، صابون، شامبو، مسحوق غسيل، معجون وفرش أسنان، ومستلزمات العناية.',
        specsEn: 'Collapsible/rigid jerrycans, soap bars, detergent, oral care & sanitary essentials.',
      },
      {
        code: 'HYG-CLINIC',
        nameAr: 'حزمة التعقيم الطبي للمستشفيات والمراكز',
        nameEn: 'Clinical Infection Prevention Bundle',
        targetAr: 'للمستشفيات والعيادات والمختبرات',
        targetEn: 'For hospitals & laboratories',
        specsAr: 'محاليل كلور مركزة، معقم كحولي 70%، موزعات جدارية، وأكياس نفايات طبية.',
        specsEn: 'Surface virucides, 70% alcohol hand rubs, wall dispensers & biohazard bags.',
      },
      {
        code: 'HYG-WATER',
        nameAr: 'مستلزمات معالجة وتعقيم المياه',
        nameEn: 'Drinking Water Purification Package',
        targetAr: 'للمشاريع المجتمعية ومخيمات الإيواء',
        targetEn: 'For community & camp water safety',
        specsAr: 'أقراص NaDCC متعددة الجرعات وأجهزة فحص نسبة الكلور الحر.',
        specsEn: 'NaDCC water purification tablets paired with pool/chlorine residual test kits.',
      },
    ],
    sectorsAr: ['منظمات وبرامج المياه والإصحاح WASH', 'المستشفيات والمختبرات الطبية', 'المباني الإدارية والفنادق والمدارس', 'مراكز الإيواء والمخيمات الميدانية'],
    sectorsEn: ['WASH Humanitarian Missions', 'Clinics & Medical Facilities', 'Offices, Hotels & Schools', 'Community Relief Camps'],
    faqs: [
      {
        qAr: 'هل توفرون عينات فنية قبل اعتماد الكميات الكبيرة؟',
        qEn: 'Can sample kits or datasheets be reviewed prior to bulk award?',
        aAr: 'نعم، نوفر بطاقات البيانات الفنية MSDS وعينات للمعاينة الميدانية عند الحاجة.',
        aEn: 'Yes, MSDS documentation and physical verification samples are provided for tender evaluation.',
      },
      {
        qAr: 'هل يمكن تخصيص مكونات حقيبة النظافة (رجالية / نسائية / عائلية)؟',
        qEn: 'Can you assemble gender-specific or dignity hygiene kits?',
        aAr: 'نعم، ننفذ حقائب النظافة العائلية وحقائب الكرامة (Dignity Kits) بمحتويات مخصصة بالكامل.',
        aEn: 'Yes, we assemble custom family, dignity, and institutional hygiene kits to order.',
      },
      {
        qAr: 'ما مدى سرعة تسليم طلبات الطوارئ؟',
        qEn: 'How quickly can urgent hygiene stockpiles be dispatched?',
        aAr: 'يتوفر مخزون أساسي قابل للتحريك السريع خلال 48–72 ساعة للمهام العاجلة.',
        aEn: 'Core stocks can be mobilized within 48–72 hours for urgent WASH interventions.',
      },
    ],
  },

  air_freight: {
    serviceId: 'air_freight',
    heroImageKey: 'freight',
    accentColor: '#1351B4',
    heroBadgeAr: 'خدمات الشحن الجوي الدولي · 10',
    heroBadgeEn: 'International Air Cargo · 10',
    headlineAr: 'شحن جوي دولي سريع ومبرد للشحنات الحساسة والمستعجلة',
    headlineEn: 'Priority Air Freight, Pharma Cold-Chain & Emergency Cargo Charters',
    subheadlineAr:
      'ننسق الشحن الجوي المجمع والسريع والرحلات العارضة من المراكز العالمية إلى عدن والمطارات الإقليمية مع مناولة جمركية دقيقة وتتبع خطوة بخطوة.',
    subheadlineEn:
      'Scheduled consolidated air cargo, dedicated emergency charters, temperature-controlled pharmaceutical flights, and airport customs clearance.',
    turnaroundAr: 'حجز مسارات وعرض سعر خلال 6-12 ساعة',
    turnaroundEn: 'Air Routing & Rate Quote in 6-12h',
    warrantyOrComplianceAr: 'مطابقة شحن IATA + تتبع بوليصة AWB حي',
    warrantyOrComplianceEn: 'IATA Compliant · Live AWB Milestone Tracking',
    ctaLabelAr: 'احسب واحجز مسار الشحن الجوي',
    ctaLabelEn: 'Request Air Freight Routing Quote',
    advantages: [
      {
        titleAr: 'أولوية قصوى للشحنات الطبية والإغاثية',
        titleEn: 'Priority Medical & Relief Uplift',
        descAr: 'نقل اللقاحات والأجهزة الحساسة ضمن سلاسل تبريد مراقبة حرارياً من الباب إلى المطار.',
        descEn: 'Active/passive temperature-controlled air uplifts safeguarding urgent pharma & lab gear.',
      },
      {
        titleAr: 'مرونة الشحن المجمع أو الطائرات العارضة',
        titleEn: 'Consolidated or Full Charter Options',
        descAr: 'خيارات اقتصادية للطرود المتوسطة، أو استئجار رحلات خاصة للشحنات الكبيرة الطارئة.',
        descEn: 'Cost-efficient air consolidation alongside part/full charter aircraft for mass emergencies.',
      },
      {
        titleAr: 'إجراءات جمركية وتخليص فوري في المطار',
        titleEn: 'Seamless Airport Clearance & Delivery',
        descAr: 'متابعة التراخيص والتخليص الجمركي فور وصول الرحلة لضمان عدم تكدس الشحنات.',
        descEn: 'Pre-alert document checks and rapid tarmac-to-warehouse clearance upon arrival.',
      },
      {
        titleAr: 'معالجة البضائع المصنفة (Dangerous Goods)',
        titleEn: 'Certified IATA DG Handling',
        descAr: 'ترتيب نقل البطاريات الليثيوم والمواد المخبرية وفق اشتراطات السلامة الجوية الدولية.',
        descEn: 'Compliant packing and declaration for lithium batteries and regulated lab reagents.',
      },
    ],
    packages: [
      {
        code: 'AIR-EXP',
        nameAr: 'الشحن الجوي التجاري السريع (Express / Priority)',
        nameEn: 'Priority Commercial Air Cargo',
        targetAr: 'لقطع الغيار والأجهزة والمستندات الثقيلة',
        targetEn: 'For urgent spares & enterprise IT',
        specsAr: 'ترانزيت سريع خلال 3–6 أيام عمل من الصين وأوروبا والخليج.',
        specsEn: '3–6 day transit from China, Europe & GCC hubs with AWB tracking.',
      },
      {
        code: 'AIR-PHARMA',
        nameAr: 'الشحن الجوي المبرد للأدوية والمخبرية',
        nameEn: 'Temperature-Controlled Pharma Air',
        targetAr: 'للأدوية واللقاحات والمختبرات',
        targetEn: 'For medical & diagnostic cargo',
        specsAr: 'حاويات تبريد 2°C–8°C + مراقبة مستمرة عبر مسجل حرارة.',
        specsEn: 'Validated 2°C–8°C cool packaging with continuous data loggers.',
      },
      {
        code: 'AIR-CHR',
        nameAr: 'تنسيق رحلات الشحن العارضة (Charter)',
        nameEn: 'Dedicated Emergency Cargo Charter',
        targetAr: 'لاستجابات الطوارئ للمنظمات',
        targetEn: 'For mass humanitarian interventions',
        specsAr: 'تنسيق موافقات الهبوط والمناولة الأرضية والنقل الميداني.',
        specsEn: 'Overflight permits, ramp handling & immediate convoy dispatch.',
      },
    ],
    sectorsAr: ['المنظمات الإنسانية والطوارئ', 'شركات الأدوية والمستشفيات', 'شركات الطاقة والاتصالات', 'الشركات التجارية ذات الطلب المستعجل'],
    sectorsEn: ['Emergency Relief Agencies', 'Pharma & Clinical Networks', 'Energy & Telecom Operators', 'Time-Critical Enterprises'],
    faqs: [
      {
        qAr: 'ما الوزن الأدنى أو الأبعاد المطلوبة لعرض الشحن الجوي؟',
        qEn: 'What cargo details do you need for an accurate air freight rate?',
        aAr: 'بلد/مطار المنشأ، الوزن الإجمالي (كجم)، الأبعاد التقريبية أو حجم CBM، وطبيعة البضاعة (عادية/بطاريات/مبردة).',
        aEn: 'Origin airport/city, gross weight (kg), dimensions/CBM, and whether goods contain batteries or require cooling.',
      },
      {
        qAr: 'هل تتولون الاستلام من مصنع المورد في الصين أو دبي؟',
        qEn: 'Do you handle supplier pickup at factory (EXW)?',
        aAr: 'نعم، يمكننا استلام الشحنة من باب المصنع (EXW) وحتى التسليم النهائي بعد التخليص (DDP).',
        aEn: 'Yes, we arrange ex-works factory pickup through export clearance and final destination delivery.',
      },
      {
        qAr: 'كيف أتابع شحنتي الجوية بعد الإقلاع؟',
        qEn: 'How do clients track ongoing air shipments?',
        aAr: 'نوفر تحديثات فورية برقم البوليصة AWB عبر بوابة تتبع فلو لاينز ومشاركة رابط حي.',
        aEn: 'Track live milestones inside the FLOW LINES tracking portal synced with your AWB reference.',
      },
    ],
  },

  sea_freight: {
    serviceId: 'sea_freight',
    heroImageKey: 'freight',
    accentColor: '#1351B4',
    heroBadgeAr: 'خدمات الشحن البحري للحاويات · 11',
    heroBadgeEn: 'Ocean Freight & Containers · 11',
    headlineAr: 'نقل بحري موثوق للحاويات الكاملة والمجمعة من الموانئ العالمية إلى عدن والمنطقة',
    headlineEn: 'Reliable FCL, LCL & Reefer Ocean Freight with Port Clearance',
    subheadlineAr:
      'حلول الشحن البحري للحاويات 20 و40 قدم، الشحن المجزأ LCL، والحاويات المبردة والشحن السائب من آسيا وأوروبا والخليج إلى ميناء عدن والموانئ الإقليمية.',
    subheadlineEn:
      'Competitive container bookings (20ft, 40ft HC, Reefer), consolidated LCL lines, breakbulk machinery shipping, and customs brokerage at port.',
    turnaroundAr: 'تسعير خطوط الملاحة خلال 12-24 ساعة',
    turnaroundEn: 'Ocean Rate Comparison in 12-24h',
    warrantyOrComplianceAr: 'تعامل مع كبرى الخطوط الملاحية + تخليص ميناء عدن',
    warrantyOrComplianceEn: 'Major Ocean Carriers · Aden Port Customs Desk',
    ctaLabelAr: 'اطلب تسعيرة شحن بحري للحاويات',
    ctaLabelEn: 'Request Sea Freight Quote',
    advantages: [
      {
        titleAr: 'أسعار تنافسية للحاويات الكاملة FCL والمجزأة LCL',
        titleEn: 'Optimized FCL & LCL Costing',
        descAr: 'حجوزات مباشرة مع خطوط الملاحة لتقليل رسوم الأرضيات (Demurrage) وضمان المساحة.',
        descEn: 'Direct carrier space allocations minimizing port storage and demurrage exposure.',
      },
      {
        titleAr: 'فريق تخليص جمركي متخصص في الموانئ',
        titleEn: 'Dedicated Port Customs Brokerage',
        descAr: 'إنهاء إجراءات المعاينة والإفراج الجمركي في ميناء عدن بكفاءة وسرعة عالية.',
        descEn: 'Streamlined port clearance, customs inspection handling, and gate-out logistics.',
      },
      {
        titleAr: 'حاويات مبردة (Reefer) ومعدات ثقيلة (Ro-Ro / OOG)',
        titleEn: 'Reefer & Oversized Breakbulk Cargo',
        descAr: 'نقل المركبات، المولدات، الحفارات، والمواد الغذائية المبردة بأقصى درجات الأمان.',
        descEn: 'Specialized logistics for refrigerated commodities, fleet vehicles, and heavy machinery.',
      },
      {
        titleAr: 'من ميناء التحميل وحتى باب مستودعك',
        titleEn: 'Port-to-Door Inland Haulage',
        descAr: 'تنسيق مباشر لسحب الحاويات عبر شاحنات النقل البري فور الإفراج نحو وجهتها النهائية.',
        descEn: 'Immediate container drayage and overland forwarding from port gate to project site.',
      },
    ],
    packages: [
      {
        code: 'SEA-FCL',
        nameAr: 'شحن حاويات كاملة (20ft / 40ft HC)',
        nameEn: 'Full Container Load (20ft / 40ft HC)',
        targetAr: 'للتجار والمستوردين والمشاريع الكبيرة',
        targetEn: 'For bulk commercial & project cargo',
        specsAr: 'حاوية مغلقة مخصصة لشحنتك من ميناء المنشأ مع أفضل فترات السماح (Free Time).',
        specsEn: 'Dedicated sealed container with negotiated free detention/demurrage days.',
      },
      {
        code: 'SEA-LCL',
        nameAr: 'الشحن البحري المجمع للشحنات المتوسطة (LCL)',
        nameEn: 'Consolidated Sea Cargo (LCL by CBM)',
        targetAr: 'للشحنات من 2 إلى 15 متر مكعب',
        targetEn: 'For 2–15 CBM partial shipments',
        specsAr: 'ادفع فقط مقابل الحجم الفعلي بالـ CBM مع تخليص مشترك موفر للتكلفة.',
        specsEn: 'Pay strictly per cubic meter (CBM) without booking a full container.',
      },
      {
        code: 'SEA-REEFER',
        nameAr: 'الحاويات المبردة والبضائع الثقيلة',
        nameEn: 'Reefer & Breakbulk Project Cargo',
        targetAr: 'للأغذية والأدوية والمعدات الثقيلة',
        targetEn: 'For cold chain & heavy machinery',
        specsAr: 'مراقبة درجة التبريد طوال الرحلة أو ترتيب الشحن المفتوح Flat-Rack / Ro-Ro.',
        specsEn: 'Monitored reefer settings or Flat-Rack/Ro-Ro handling for out-of-gauge assets.',
      },
    ],
    sectorsAr: ['المستوردون والشركات التجارية', 'مشاريع الطاقة والمقاولات الثقيلة', 'المنظمات الدولية وبرامج الإمداد', 'موزعو المواد الغذائية والمعدات'],
    sectorsEn: ['Commercial Importers', 'Energy & EPC Projects', 'Humanitarian Supply Chains', 'Food & Equipment Distributors'],
    faqs: [
      {
        qAr: 'ما الفرق بين شحن FCL وشحن LCL أيهما أوفر لشحنتي؟',
        qEn: 'Should I book FCL or LCL for my cargo volume?',
        aAr: 'إذا كان حجم البضاعة أقل من 14 CBM فالشحن المجمع LCL غالباً أوفر، أما فوق ذلك فحاوية 20 قدم كاملة تصبح أكثر اقتصادية وأماناً.',
        aEn: 'Below ~14 CBM, LCL is usually more economical; above 14 CBM, a dedicated 20ft FCL container offers lower unit cost and faster release.',
      },
      {
        qAr: 'هل تنجزون التخليص الجمركي داخل ميناء عدن؟',
        qEn: 'Do you handle full customs clearance at Aden Port?',
        aAr: 'نعم، لدينا فريق ومخلصون معتمدون في ميناء عدن لإنهاء الفسح وسحب الحاوية.',
        aEn: 'Yes, our licensed customs clearing team manages port release and container haulage.',
      },
      {
        qAr: 'ما المستندات المطلوبة للشحن والتخليص البحري؟',
        qEn: 'What shipping documents are required for ocean customs clearance?',
        aAr: 'الفاتورة التجارية، قائمة التعبئة (Packing List)، بوليصة الشحن (BL)، وشهادة المنشأ المصدقة.',
        aEn: 'Commercial Invoice, Packing List, Original/Telex Bill of Lading (BL), and Certificate of Origin.',
      },
    ],
  },

  land_transportation: {
    serviceId: 'land_transportation',
    heroImageKey: 'hero',
    accentColor: '#1351B4',
    heroBadgeAr: 'النقل البري واللوجستيات الميدانية · 12',
    heroBadgeEn: 'Overland Trucking & Distribution · 12',
    headlineAr: 'أسطول نقل بري آمن يربط الموانئ والمنافذ بجميع المحافظات والوجهات',
    headlineEn: 'Cross-Border & Domestic Trucking, Container Haulage & Last-Mile Fleet',
    subheadlineAr:
      'ننظم عمليات النقل البري للشحنات التجارية والإنسانية، سحب الحاويات من الموانئ، الشاحنات المبردة والمقطورات الثقيلة مع متابعة أمنية وتشغيلية على مدار الساعة.',
    subheadlineEn:
      'Dedicated flatbed, box-van, reefer trucks, and low-bed heavy haulers connecting Aden Port and regional land borders safely to every governorate.',
    turnaroundAr: 'جدولة شاحنة وعرض سعر خلال 6-12 ساعة',
    turnaroundEn: 'Fleet Dispatch & Quote in 6-12h',
    warrantyOrComplianceAr: 'تتبع شحنات حي + تغليف ومطابقة استلام POD',
    warrantyOrComplianceEn: 'Live Milestone Tracking · Signed POD Handover',
    ctaLabelAr: 'احجز شاحنة أو خط نقل بري الآن',
    ctaLabelEn: 'Request Land Transport Quote',
    advantages: [
      {
        titleAr: 'تنوع أسطول الشاحنات حسب طبيعة الحمولة',
        titleEn: 'Matched Fleet for Any Cargo Profile',
        descAr: 'تريلات سحب حاويات، شاحنات مغلقة، مبردات، ولو-بيد (Low-Bed) لنقل الآليات الثقيلة.',
        descEn: 'Container chassis, closed box trucks, refrigerated vans, and heavy low-bed trailers.',
      },
      {
        titleAr: 'متابعة أمنية وإدارية لمسار الرحلة',
        titleEn: 'Monitored Route & Checkpoint Coordination',
        descAr: 'إشراف عملياتي مستمر وتسهيل إجراءات التصاريح والعبور بين المنافذ والمحافظات.',
        descEn: 'Continuous dispatch oversight managing transit permits and checkpoint documentation.',
      },
      {
        titleAr: 'نقل بري عابر للحدود عبر المنافذ البرية',
        titleEn: 'Cross-Border GCC & Regional Corridors',
        descAr: 'تنسيق النقل من دول الخليج عبر المنافذ البرية وصولاً لمخازنكم الداخلية.',
        descEn: 'Seamless overland corridors from regional GCC hubs through border clearance to site.',
      },
      {
        titleAr: 'إثبات استلام رسمي (POD) عند الوصول',
        titleEn: 'Verified Proof of Delivery (POD)',
        descAr: 'توثيق تسليم الكميات والمناولة بختم المستلم وإرساله لإدارة العميل فوراً.',
        descEn: 'Signed and stamped delivery manifests uploaded promptly upon warehouse arrival.',
      },
    ],
    packages: [
      {
        code: 'LND-CONT',
        nameAr: 'نقل وسحب الحاويات من الموانئ (20ft / 40ft)',
        nameEn: 'Port Container Haulage (20ft / 40ft)',
        targetAr: 'من ميناء عدن إلى كافة المحافظات',
        targetEn: 'Aden Port to inland warehouses',
        specsAr: 'شاحنات تريلا مجهزة بأقفال حاويات آمنة وتسليم مباشر لباب المستودع.',
        specsEn: 'Twist-lock container chassis with direct door delivery and return coordination.',
      },
      {
        code: 'LND-DIST',
        nameAr: 'توزيع الشحنات الإغاثية والغذائية',
        nameEn: 'Multi-Drop Distribution Convoys',
        targetAr: 'للمنظمات وشركات التوزيع',
        targetEn: 'For NGOs & FMCG distributors',
        specsAr: 'شاحنات مغلقة أو بغطاء مشمع محكم التثبيت مع جدولة نقاط تفريغ متعددة.',
        specsEn: 'Covered weather-sealed trucks with scheduled multi-point drop-offs.',
      },
      {
        code: 'LND-HEAVY',
        nameAr: 'النقل الثقيل للمولدات والمعدات الهندسية',
        nameEn: 'Heavy Low-Bed & Crane Logistics',
        targetAr: 'لمحطات الطاقة والمقاولين',
        targetEn: 'For power plants & EPC projects',
        specsAr: 'مقطورات منخفضة السطح لحمولات 30–70 طن مع ترتيب الرافعات عند التنزيل.',
        specsEn: 'Low-bed trailers rated 30–70 tons with optional offloading crane coordination.',
      },
    ],
    sectorsAr: ['قوافل الإغاثة والمساعدات الإنسانية', 'الشركات التجارية ومستودعات الجملة', 'مشاريع الطاقة والمقاولات', 'خطوط الاستيراد من دول الجوار'],
    sectorsEn: ['Humanitarian Relief Convoys', 'Wholesale Commercial Warehouses', 'Power & Construction Projects', 'Cross-Border Importers'],
    faqs: [
      {
        qAr: 'ما المدن والمحافظات التي يغطيها النقل البري؟',
        qEn: 'Which destinations does FLOW LINES overland trucking cover?',
        aAr: 'نغطي عدن وجميع المحافظات اليمنية إضافة لخطوط الشحن البري القادمة من السعودية والإمارات وعمان.',
        aEn: 'We cover Aden and all domestic governorates plus cross-border corridors from Saudi Arabia, UAE, and Oman.',
      },
      {
        qAr: 'هل توفرون شاحنات مبردة للنقل الداخلي؟',
        qEn: 'Are temperature-controlled reefer trucks available for inland routes?',
        aAr: 'نعم، نوفر شاحنات مبردة ومجهزة للحفاظ على درجة الحرارة طوال مسار النقل البري.',
        aEn: 'Yes, calibrated reefer trucks keep pharmaceuticals and food commodities chilled end-to-end.',
      },
      {
        qAr: 'كم يستغرق توفير شاحنة بعد تأكيد الطلب؟',
        qEn: 'How fast can a truck be dispatched after order confirmation?',
        aAr: 'عادة خلال 12 إلى 24 ساعة في عدن والمحافظات الرئيسية، مع إتاحة المتابعة الحية عبر المنصة.',
        aEn: 'Typically within 12–24 hours from major hubs, complete with live shipment milestone tracking.',
      },
    ],
  },
};

export function getServiceMarketingData(serviceId: string): ServiceMarketingProfile {
  if (serviceId in SERVICE_MARKETING_DATA) {
    return SERVICE_MARKETING_DATA[serviceId as ServiceCategoryId];
  }
  return SERVICE_MARKETING_DATA.solar_energy;
}

export function getLowestSupplierBid(quotes: SupplierQuoteEntry[] | undefined): SupplierQuoteEntry | null {
  if (!quotes || quotes.length === 0) return null;
  return quotes.reduce((best, cur) =>
    Number(cur.quotedCost) < Number(best.quotedCost) ? cur : best
  );
}
