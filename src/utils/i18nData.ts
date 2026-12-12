/**
 * Pure 5-Language Multilingual Corporate Profile Catalog for FLOW LINES (2027 Edition)
 * Strictly sourced verbatim from the 5 official PDF profiles:
 * English (en), Arabic (ar), French (fr), German (de), Chinese (zh).
 * Contains NO media/image binary imports so it executes cleanly in Node.js (server & unit tests).
 */

import type { ServiceCategoryId } from './procurementLogic';

export type SupportedLanguage = 'ar' | 'en' | 'fr' | 'de' | 'zh';

export const SUPPORTED_LANGUAGES: {
  code: SupportedLanguage;
  label: string;
  nativeName: string;
  dir: 'rtl' | 'ltr';
}[] = [
  { code: 'ar', label: 'AR', nativeName: 'العربية', dir: 'rtl' },
  { code: 'en', label: 'EN', nativeName: 'English', dir: 'ltr' },
  { code: 'fr', label: 'FR', nativeName: 'Français', dir: 'ltr' },
  { code: 'de', label: 'DE', nativeName: 'Deutsch', dir: 'ltr' },
  { code: 'zh', label: '中文', nativeName: '中文', dir: 'ltr' },
];

export const OFFICIAL_CONTACT = {
  companyName: 'FLOW LINES',
  phone: '+967-773995695',
  whatsappDigits: '967773995695',
  website: 'https://flowlines.pro',
  websiteDisplay: 'flowlines.pro',
  emails: {
    executive: 'ceo@flowlines.pro',
    crm: 'crm@flowlines.pro',
    general: 'info@flowlines.pro',
  },
  ceo: {
    ar: { name: 'سليم العبسي', title: 'المدير التنفيذي (CEO)' },
    en: { name: 'Saleem Alabsi', title: 'Chief Executive Officer (CEO)' },
    fr: { name: 'Saleem Alabsi', title: 'Directeur Général (CEO)' },
    de: { name: 'Saleem Alabsi', title: 'Geschäftsführer (CEO)' },
    zh: { name: 'Saleem Alabsi', title: '首席执行官 (CEO)' },
  } as Record<SupportedLanguage, { name: string; title: string }>,
  addressByLang: {
    ar: 'اليمن – عدن – خور مكسر',
    en: 'Khormaksar, Aden, Yemen',
    fr: 'Khormaksar, Aden, Yémen',
    de: 'Khormaksar, Aden, Jemen',
    zh: '也门 亚丁 霍尔马克萨尔',
  } as Record<SupportedLanguage, string>,
  countryByLang: {
    ar: 'اليمن',
    en: 'Yemen',
    fr: 'Yémen',
    de: 'Jemen',
    zh: '也门',
  } as Record<SupportedLanguage, string>,
  cityByLang: {
    ar: 'عدن – خور مكسر',
    en: 'Khormaksar, Aden',
    fr: 'Khormaksar, Aden',
    de: 'Khormaksar, Aden',
    zh: '亚丁 霍尔马克萨尔',
  } as Record<SupportedLanguage, string>,
};

export interface HeroHeadlineParts {
  line1: string;
  highlightLine2: string;
  line3: string;
  badge: string;
  introParagraph: string;
  ctaPrimary: string;
  ctaSecondary: string;
}

export const OFFICIAL_HERO_COPY: Record<SupportedLanguage, HeroHeadlineParts> = {
  en: {
    line1: 'Reliable Supply.',
    highlightLine2: 'Connected Logistics.',
    line3: 'Practical Solutions.',
    badge: 'Company Profile · 2027 Edition',
    introParagraph:
      'FLOW LINES is a commercial company specializing in supply solutions and logistics services. We support organizations, institutions, and businesses with structured access to essential materials, equipment, and operational freight services.',
    ctaPrimary: 'Request a Quote',
    ctaSecondary: 'Explore 12 Services',
  },
  ar: {
    line1: 'إمداد موثوق.',
    highlightLine2: 'لوجستيات متصلة.',
    line3: 'حلول عملية.',
    badge: 'ملف الشركة · إصدار 2027',
    introParagraph:
      'شركة تجارية متخصصة في حلول التوريد والخدمات اللوجستية. ندعم المنظمات والمؤسسات والشركات بالوصول المنظم إلى المواد الأساسية والمعدات وخدمات الشحن والتنسيق التشغيلي.',
    ctaPrimary: 'طلب تسعيرة رسمية',
    ctaSecondary: 'استعراض 12 خدمة',
  },
  fr: {
    line1: 'Approvisionnement fiable.',
    highlightLine2: 'Logistique connectée.',
    line3: 'Solutions pratiques.',
    badge: 'Profil d’entreprise · Édition 2027',
    introParagraph:
      'FLOW LINES est une société commerciale spécialisée dans les solutions d’approvisionnement et les services logistiques. Nous accompagnons les organisations, les institutions et les entreprises avec un accès structuré aux matériels et au fret.',
    ctaPrimary: 'Demander un devis',
    ctaSecondary: 'Explorer 12 services',
  },
  de: {
    line1: 'Verlässliche Lieferung.',
    highlightLine2: 'Vernetzte Logistik.',
    line3: 'Praktische Lösungen.',
    badge: 'Unternehmensprofil · Ausgabe 2027',
    introParagraph:
      'FLOW LINES ist ein Handelsunternehmen mit Fokus auf Beschaffung, Versorgungslösungen und Logistikdienstleistungen. Wir unterstützen Organisationen, Institutionen und Unternehmen mit strukturiertem Zugang zu Materialien, Ausrüstung und Fracht.',
    ctaPrimary: 'Angebot anfordern',
    ctaSecondary: '12 Bereiche entdecken',
  },
  zh: {
    line1: '可靠供应。',
    highlightLine2: '互联物流。',
    line3: '务实方案。',
    badge: '公司简介 · 2027版',
    introParagraph:
      'FLOW LINES 是一家专注于供应解决方案与物流服务的商业公司。我们为国际组织、机构与商业企业提供结构化渠道，保障核心物资、技术设备与多式联运的高效交付。',
    ctaPrimary: '申请正式报价',
    ctaSecondary: '浏览12大服务',
  },
};

export interface LocalizedSlide {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaText: string;
  ctaLink: string;
  metricLabel: string;
  metricValue: string;
  imagePath: string;
}

export const OFFICIAL_SLIDES: Record<SupportedLanguage, LocalizedSlide[]> = {
  en: [
    {
      id: 'slide-01',
      eyebrow: '01 · Integrated Logistics',
      title: 'Multimodal Freight Transit Across Strategic Corridors',
      subtitle:
        'Air, sea, and overland cargo operations connecting international hubs directly to Aden and regional project sites with end-to-end documentation.',
      ctaText: 'Explore Freight Services',
      ctaLink: 'services:logistics',
      metricLabel: 'Freight Modes',
      metricValue: 'Air · Sea · Land',
      imagePath: '/src/assets/images/multimodal_freight_1793843609104.jpg',
    },
    {
      id: 'slide-02',
      eyebrow: '02 · Renewable Infrastructure',
      title: 'Turnkey Solar Energy & Field Power Systems',
      subtitle:
        'Tier-1 photovoltaic arrays, hybrid three-phase inverters, and energy storage installations built for clinics, institutions, and remote camps.',
      ctaText: 'View Solar Solutions',
      ctaLink: 'services:solar_energy',
      metricLabel: 'Compliance',
      metricValue: 'IEC / Tier-1 PV',
      imagePath: '/src/assets/images/solar_clean_energy_1793843608190.jpg',
    },
    {
      id: 'slide-03',
      eyebrow: '03 · HVAC & Cold Chain',
      title: 'Commercial Refrigeration & Technical Engineering',
      subtitle:
        'Modular cold rooms, vaccine refrigeration, commercial HVAC units, and certified preventive maintenance packages.',
      ctaText: 'Cold Chain & HVAC',
      ctaLink: 'services:air_conditioning_refrigeration',
      metricLabel: 'Temperature Range',
      metricValue: '-20°C to +8°C',
      imagePath: '/src/assets/images/hvac_tech_engineer_1795908993507.jpg',
    },
    {
      id: 'slide-04',
      eyebrow: '04 · Essential Commodities',
      title: 'Institutional Goods, Hygiene & Humanitarian Supplies',
      subtitle:
        'Structured bulk procurement for fortified food commodities, WASH disinfection products, and OEM institutional stationery.',
      ctaText: 'Submit Bill of Quantities',
      ctaLink: 'quote',
      metricLabel: 'Divisions',
      metricValue: '12 Core Lines',
      imagePath: '/src/assets/images/institutional_supplies_flatlay_1795908992364.jpg',
    },
  ],
  ar: [
    {
      id: 'slide-01',
      eyebrow: '01 · اللوجستيات المتكاملة',
      title: 'ممرات الشحن متعدد الوسائط عبر المسارات الاستراتيجية',
      subtitle:
        'تكامل احترافي للشحن الجوي والبحري والنقل البري المعتمد لربط الموانئ الدولية مباشرة بمواقع المشاريع في عدن والمنطقة.',
      ctaText: 'استعراض خدمات الشحن',
      ctaLink: 'services:logistics',
      metricLabel: 'وسائط الشحن',
      metricValue: 'جوي · بحري · بري',
      imagePath: '/src/assets/images/multimodal_freight_1793843609104.jpg',
    },
    {
      id: 'slide-02',
      eyebrow: '02 · البنية التحتية للطاقة',
      title: 'حلول الطاقة الشمسية المتكاملة للمواقع والمؤسسات',
      subtitle:
        'ألواح شمسية من الفئة الأولى، محولات هجينة ثلاثية الطور، وأنظمة تخزين طاقة مصممة للمستشفيات والمجمعات الميدانية.',
      ctaText: 'عرض حلول الطاقة الشمسية',
      ctaLink: 'services:solar_energy',
      metricLabel: 'المعيارية',
      metricValue: 'IEC / الفئة الأولى',
      imagePath: '/src/assets/images/solar_clean_energy_1793843608190.jpg',
    },
    {
      id: 'slide-03',
      eyebrow: '03 · التبريد والهندسة الفنية',
      title: 'التكييف التجاري وسلاسل التبريد والصيانة المعتمدة',
      subtitle:
        'غرف تبريد معيارية لحفظ الأدوية والأغذية، أنظمة تكييف مركزية، وحزم الصيانة والتركيب الكهروميكانيكية.',
      ctaText: 'استكشاف التبريد والصيانة',
      ctaLink: 'services:air_conditioning_refrigeration',
      metricLabel: 'نطاق التبريد',
      metricValue: '-20°C إلى +8°C',
      imagePath: '/src/assets/images/hvac_tech_engineer_1795908993507.jpg',
    },
    {
      id: 'slide-04',
      eyebrow: '04 · التوريدات الأساسية',
      title: 'المواد التموينية والقرطاسية ومستلزمات النظافة المؤسسية',
      subtitle:
        'توريد منظم وعالي الاعتمادية للسلع الغذائية الجافة، مواد التعقيم الصحي (WASH)، ومستلزمات الطباعة المكتبية.',
      ctaText: 'إرسال جدول الكميات',
      ctaLink: 'quote',
      metricLabel: 'المجالات المعتمدة',
      metricValue: '12 مجالاً تخصصياً',
      imagePath: '/src/assets/images/institutional_supplies_flatlay_1795908992364.jpg',
    },
  ],
  fr: [
    {
      id: 'slide-01',
      eyebrow: '01 · Logistique intégrée',
      title: 'Corridors de fret multimodal à travers les axes stratégiques',
      subtitle:
        'Fret aérien, expédition maritime FCL/LCL et transport terrestre coordonné avec documentation douanière complète vers Aden et la région.',
      ctaText: 'Explorer le fret',
      ctaLink: 'services:logistics',
      metricLabel: 'Modes de fret',
      metricValue: 'Air · Mer · Terre',
      imagePath: '/src/assets/images/multimodal_freight_1793843609104.jpg',
    },
    {
      id: 'slide-02',
      eyebrow: '02 · Énergie renouvelable',
      title: 'Solutions d’énergie solaire clés en main pour sites critiques',
      subtitle:
        'Modules photovoltaïques Tier-1, onduleurs hybrides triphasés et batteries de stockage pour cliniques et infrastructures.',
      ctaText: 'Voir le solaire',
      ctaLink: 'services:solar_energy',
      metricLabel: 'Conformité',
      metricValue: 'IEC / Tier-1 PV',
      imagePath: '/src/assets/images/solar_clean_energy_1793843608190.jpg',
    },
    {
      id: 'slide-03',
      eyebrow: '03 · CVC & Chaîne du froid',
      title: 'Réfrigération commerciale, CVC et maintenance technique',
      subtitle:
        'Chambres froides modulaires, réfrigération pharmaceutique, systèmes VRF et outillage d’installation certifié.',
      ctaText: 'Découvrir le froid & CVC',
      ctaLink: 'services:air_conditioning_refrigeration',
      metricLabel: 'Plage thermique',
      metricValue: '-20°C à +8°C',
      imagePath: '/src/assets/images/hvac_tech_engineer_1795908993507.jpg',
    },
    {
      id: 'slide-04',
      eyebrow: '04 · Fournitures essentielles',
      title: 'Approvisionnement institutionnel, hygiène et denrées',
      subtitle:
        'Fourniture en gros de denrées alimentaires, produits de désinfection et papeterie d’impression pour missions et entreprises.',
      ctaText: 'Soumettre un devis',
      ctaLink: 'quote',
      metricLabel: 'Domaines',
      metricValue: '12 pôles d’activité',
      imagePath: '/src/assets/images/institutional_supplies_flatlay_1795908992364.jpg',
    },
  ],
  de: [
    {
      id: 'slide-01',
      eyebrow: '01 · Integrierte Logistik',
      title: 'Multimodaler Frachtverkehr entlang strategischer Korridore',
      subtitle:
        'Abgestimmte Luft-, See- und Landfracht mit vollständiger Exportdokumentation direkt nach Aden und in regionale Projektgebiete.',
      ctaText: 'Frachtservices ansehen',
      ctaLink: 'services:logistics',
      metricLabel: 'Verkehrsträger',
      metricValue: 'Luft · See · Land',
      imagePath: '/src/assets/images/multimodal_freight_1793843609104.jpg',
    },
    {
      id: 'slide-02',
      eyebrow: '02 · Erneuerbare Energie',
      title: 'Schlüsselfertige Solarenergielösungen für kritische Anlagen',
      subtitle:
        'Tier-1-PV-Module, Hybrid-Wechselrichter und Speicherlösungen für Kliniken, Organisationen und netzferne Standorte.',
      ctaText: 'Solarlösungen ansehen',
      ctaLink: 'services:solar_energy',
      metricLabel: 'Standards',
      metricValue: 'IEC / Tier-1 PV',
      imagePath: '/src/assets/images/solar_clean_energy_1793843608190.jpg',
    },
    {
      id: 'slide-03',
      eyebrow: '03 · Klima- & Kältetechnik',
      title: 'Kühlketten-Infrastruktur, Klima & technische Wartung',
      subtitle:
        'Modulare Kühlräume, Impfstoffkühlung, gewerbliche Klimaanlagen und zertifizierte Wartungs- und Montagepakete.',
      ctaText: 'Kälte & Wartung',
      ctaLink: 'services:air_conditioning_refrigeration',
      metricLabel: 'Temperaturbereich',
      metricValue: '-20°C bis +8°C',
      imagePath: '/src/assets/images/hvac_tech_engineer_1795908993507.jpg',
    },
    {
      id: 'slide-04',
      eyebrow: '04 · Basisversorgung',
      title: 'Institutionelle Ausstattung, Hygiene & Lebensmittelversorgung',
      subtitle:
        'Strukturierte Großbeschaffung von Grundnahrungsmitteln, Desinfektionsmitteln sowie Büro- und Druckbedarf.',
      ctaText: 'Leistungsverzeichnis senden',
      ctaLink: 'quote',
      metricLabel: 'Bereiche',
      metricValue: '12 Leistungsfelder',
      imagePath: '/src/assets/images/institutional_supplies_flatlay_1795908992364.jpg',
    },
  ],
  zh: [
    {
      id: 'slide-01',
      eyebrow: '01 · 综合互联物流',
      title: '横跨战略走廊的多式联运货运网络',
      subtitle:
        '整合国际航空货运、海运整箱/拼箱与合规陆路运输，提供直达亚丁及区域项目现场的全程单证与清关协调。',
      ctaText: '探索货运方案',
      ctaLink: 'services:logistics',
      metricLabel: '运输方式',
      metricValue: '空运 · 海运 · 陆运',
      imagePath: '/src/assets/images/multimodal_freight_1793843609104.jpg',
    },
    {
      id: 'slide-02',
      eyebrow: '02 · 新能源基础设施',
      title: '离网光伏发电与关键站点储能系统',
      subtitle:
        '为野战医院、机构办公楼及偏远营地供应一线光伏组件、三相混合逆变器与磷酸铁锂储能系统。',
      ctaText: '查看太阳能方案',
      ctaLink: 'services:solar_energy',
      metricLabel: '技术标准',
      metricValue: 'IEC / Tier-1 光伏',
      imagePath: '/src/assets/images/solar_clean_energy_1793843608190.jpg',
    },
    {
      id: 'slide-03',
      eyebrow: '03 · 暖通与冷链工程',
      title: '商用空调、医疗冷库与机电安装维护',
      subtitle:
        '供应模块化步入式冷库、太阳能疫苗冰箱、多联机空调系统及成套专业机电检修工具。',
      ctaText: '冷链与技术设备',
      ctaLink: 'services:air_conditioning_refrigeration',
      metricLabel: '温控区间',
      metricValue: '-20°C 至 +8°C',
      imagePath: '/src/assets/images/hvac_tech_engineer_1795908993507.jpg',
    },
    {
      id: 'slide-04',
      eyebrow: '04 · 基础保障物资',
      title: '机构大宗补给、卫生消毒及办公印刷供应',
      subtitle:
        '为国际人道主义组织与企业批量供应营养食品包、水处理消毒剂与标准办公打印耗材。',
      ctaText: '提交采购清单',
      ctaLink: 'quote',
      metricLabel: '核心版块',
      metricValue: '12 大专业领域',
      imagePath: '/src/assets/images/institutional_supplies_flatlay_1795908992364.jpg',
    },
  ],
};

export interface TickerBadgeItem {
  id: string;
  tag: string;
  text: string;
  link?: string;
}

export const OFFICIAL_TICKER_ITEMS: Record<SupportedLanguage, TickerBadgeItem[]> = {
  en: [
    { id: 't1', tag: 'PROFILE 2027', text: 'Reliable Supply. Connected Logistics. Practical Solutions.', link: 'about' },
    { id: 't2', tag: 'HEADQUARTERS', text: 'Khormaksar, Aden, Yemen · +967-773995695 · info@flowlines.pro', link: 'contact' },
    { id: 't3', tag: '12 DIVISIONS', text: 'Solar Energy · HVAC & Cold Chain · Electrical · Digital Systems · Freight Corridors', link: 'services' },
    { id: 't4', tag: 'PROCUREMENT', text: 'Structured 7-Step Execution from Request Intake to Verified Delivery', link: 'workflow' },
  ],
  ar: [
    { id: 't1', tag: 'ملف 2027', text: 'إمداد موثوق. لوجستيات متصلة. حلول عملية.', link: 'about' },
    { id: 't2', tag: 'المقر الرئيسي', text: 'اليمن – عدن – خور مكسر · +967-773995695 · info@flowlines.pro', link: 'contact' },
    { id: 't3', tag: '12 مجالاً', text: 'الطاقة الشمسية · التكييف والتبريد · الكهرباء · الأنظمة الرقمية · الشحن الجوي والبحري والبري', link: 'services' },
    { id: 't4', tag: 'منهجية العمل', text: 'تنفيذ منظم في 7 خطوات من استلام الطلب وحتى التسليم والمتابعة', link: 'workflow' },
  ],
  fr: [
    { id: 't1', tag: 'PROFIL 2027', text: 'Approvisionnement fiable. Logistique connectée. Solutions pratiques.', link: 'about' },
    { id: 't2', tag: 'SIÈGE SOCIAL', text: 'Khormaksar, Aden, Yémen · +967-773995695 · info@flowlines.pro', link: 'contact' },
    { id: 't3', tag: '12 PÔLES', text: 'Solaire · Climatisation · Électricité · Systèmes numériques · Fret aérien, maritime & terrestre', link: 'services' },
    { id: 't4', tag: 'MÉTHODE', text: 'Processus structuré en 7 étapes de la réception à la livraison', link: 'workflow' },
  ],
  de: [
    { id: 't1', tag: 'PROFIL 2027', text: 'Verlässliche Lieferung. Vernetzte Logistik. Praktische Lösungen.', link: 'about' },
    { id: 't2', tag: 'HAUPTSITZ', text: 'Khormaksar, Aden, Jemen · +967-773995695 · info@flowlines.pro', link: 'contact' },
    { id: 't3', tag: '12 BEREICHE', text: 'Solarenergie · Klima & Kälte · Elektrotechnik · Digitale Systeme · Luft-, See- & Landfracht', link: 'services' },
    { id: 't4', tag: 'PROZESS', text: 'Strukturierter 7-Schritte-Ablauf von der Anfrage bis zur Auslieferung', link: 'workflow' },
  ],
  zh: [
    { id: 't1', tag: '2027简介', text: '可靠供应。互联物流。务实方案。', link: 'about' },
    { id: 't2', tag: '总部坐标', text: '也门 亚丁 霍尔马克萨尔 · +967-773995695 · info@flowlines.pro', link: 'contact' },
    { id: 't3', tag: '12大板块', text: '太阳能 · 暖通制冷 · 电气耗材 · 智能系统 · 空运/海运/陆运走廊', link: 'services' },
    { id: 't4', tag: '执行标准', text: '从需求受理到合规交付的七步标准化采购与物流流程', link: 'workflow' },
  ],
};

export interface AboutProfileCopy {
  sectionKicker: string;
  whoWeAreHeading: string;
  quoteStatement: string;
  bodyCopy: string;
  guidesHeading: string;
  visionLabel: string;
  visionText: string;
  missionLabel: string;
  missionText: string;
  pillarsHeading: string;
  pillars: { num: string; title: string; desc: string; color: string }[];
}

export const OFFICIAL_ABOUT_COPY: Record<SupportedLanguage, AboutProfileCopy> = {
  en: {
    sectionKicker: '01 · Who We Are',
    whoWeAreHeading: 'Practical Supply & Connected Logistics Partner',
    quoteStatement:
      'A commercial company specializing in supply solutions and logistics services built around real client needs, operational discipline, and timely fulfillment.',
    bodyCopy:
      'We support organizations, institutions, and businesses by providing structured access to essential materials, equipment, and freight coordination across regional and international routes.',
    guidesHeading: 'What Guides Our Work?',
    visionLabel: 'Vision',
    visionText:
      'To be a dependable and recognized partner in supply and logistics services by consistently delivering practical solutions and reliable execution.',
    missionLabel: 'Mission',
    missionText:
      'To simplify sourcing, supply, and freight coordination for organizations and businesses through organized services, clear communication, and commitment to timely fulfillment.',
    pillarsHeading: 'Our Core Principles',
    pillars: [
      { num: '01', title: 'Reliability', desc: 'Following through on commitments with consistency and care.', color: '#1351B4' },
      { num: '02', title: 'Practicality', desc: 'Focusing on workable solutions suited to real requirements.', color: '#00A4E4' },
      { num: '03', title: 'Responsiveness', desc: 'Understanding client needs quickly and coordinating effectively.', color: '#F57C00' },
      { num: '04', title: 'Flexibility', desc: 'Adapting to diverse client sectors and changing operational conditions.', color: '#1EB25A' },
    ],
  },
  ar: {
    sectionKicker: '01 · من نحن',
    whoWeAreHeading: 'شريك عملي لحلول الإمداد والخدمات اللوجستية',
    quoteStatement:
      'شركة تجارية متخصصة في حلول التوريد والخدمات اللوجستية، مبنية على تلبية الاحتياجات الفعلية للعملاء، الانضباط التشغيلي، والالتزام بالتنفيذ.',
    bodyCopy:
      'ندعم المنظمات والمؤسسات والشركات من خلال توفير قنوات منظمة للمواد الأساسية والمعدات الفنية وتنسيق عمليات الشحن محلياً ودولياً.',
    guidesHeading: 'ما الذي يوجه عملنا؟',
    visionLabel: 'الرؤية',
    visionText:
      'أن نكون شريكاً موثوقاً ومعتمداً في خدمات التوريد واللوجستيات من خلال تقديم حلول عملية وتنفيذ منضبط بشكل مستمر.',
    missionLabel: 'الرسالة',
    missionText:
      'تسهيل عمليات التوريد والتسعير وتنسيق الشحن للمنظمات والشركات عبر خدمات منظمة وتواصل واضح والتزام بمواعيد التسليم.',
    pillarsHeading: 'مبادئنا الأساسية',
    pillars: [
      { num: '01', title: 'الموثوقية', desc: 'الوفاء بالالتزامات باستمرارية وعناية ودقة في التنفيذ.', color: '#1351B4' },
      { num: '02', title: 'العملية', desc: 'التركيز على حلول قابلة للتطبيق تلائم المتطلبات الواقعية.', color: '#00A4E4' },
      { num: '03', title: 'الاستجابة السريعة', desc: 'فهم احتياجات العملاء بسرعة والتنسيق معهم بفعالية.', color: '#F57C00' },
      { num: '04', title: 'المرونة', desc: 'التكيف مع تنوع قطاعات العملاء والظروف التشغيلية المتغيرة.', color: '#1EB25A' },
    ],
  },
  fr: {
    sectionKicker: '01 · Qui sommes-nous',
    whoWeAreHeading: 'Partenaire d’approvisionnement et de logistique connectée',
    quoteStatement:
      'Une société commerciale spécialisée dans les solutions d’approvisionnement et la logistique, axée sur les besoins réels des clients et la rigueur d’exécution.',
    bodyCopy:
      'Nous accompagnons les organisations, institutions et entreprises par un accès structuré aux fournitures essentielles, aux équipements techniques et au fret international.',
    guidesHeading: 'Ce qui guide notre action',
    visionLabel: 'Vision',
    visionText:
      'Être un partenaire fiable et reconnu dans les services d’approvisionnement et de logistique grâce à des solutions pratiques et une exécution rigoureuse.',
    missionLabel: 'Mission',
    missionText:
      'Simplifier le sourcing, la fourniture et la coordination du fret grâce à des services organisés, une communication claire et le respect des délais.',
    pillarsHeading: 'Nos principes fondamentaux',
    pillars: [
      { num: '01', title: 'Fiabilité', desc: 'Respecter nos engagements avec constance et rigueur.', color: '#1351B4' },
      { num: '02', title: 'Pragmatisme', desc: 'Privilégier des solutions concrètes adaptées aux besoins réels.', color: '#00A4E4' },
      { num: '03', title: 'Réactivité', desc: 'Comprendre rapidement les demandes et coordonner efficacement.', color: '#F57C00' },
      { num: '04', title: 'Flexibilité', desc: 'S’adapter aux différents secteurs et contraintes de terrain.', color: '#1EB25A' },
    ],
  },
  de: {
    sectionKicker: '01 · Wer wir sind',
    whoWeAreHeading: 'Partner für verlässliche Beschaffung & vernetzte Logistik',
    quoteStatement:
      'Ein spezialisiertes Handelsunternehmen für Versorgungslösungen und Logistik, ausgerichtet auf reale Kundenanforderungen, operative Disziplin und Termintreue.',
    bodyCopy:
      'Wir unterstützen Organisationen, Behörden und Unternehmen mit strukturiertem Zugang zu Materialien, technischer Ausrüstung und abgestimmten Frachtlösungen.',
    guidesHeading: 'Was unsere Arbeit leitet',
    visionLabel: 'Vision',
    visionText:
      'Ein verlässlicher und anerkannter Partner in Beschaffung und Logistik zu sein – durch praxisnahe Lösungen und konstante Ausführungsqualität.',
    missionLabel: 'Mission',
    missionText:
      'Beschaffung, Lieferung und Frachtkoordination durch strukturierte Abläufe, klare Kommunikation und termingerechte Umsetzung zu vereinfachen.',
    pillarsHeading: 'Unsere Kernprinzipien',
    pillars: [
      { num: '01', title: 'Verlässlichkeit', desc: 'Zusagen konsequent und sorgfältig einhalten.', color: '#1351B4' },
      { num: '02', title: 'Praxisnähe', desc: 'Fokus auf umsetzbare Lösungen für echte Anforderungen.', color: '#00A4E4' },
      { num: '03', title: 'Reaktionsschnelle', desc: 'Kundenbedarfe rasch erfassen und gezielt koordinieren.', color: '#F57C00' },
      { num: '04', title: 'Flexibilität', desc: 'Anpassungsfähig für vielfältige Branchen und Einsatzbedingungen.', color: '#1EB25A' },
    ],
  },
  zh: {
    sectionKicker: '01 · 关于我们',
    whoWeAreHeading: '务实的供应链与互联物流合作伙伴',
    quoteStatement:
      '专注于供应解决方案与物流服务的商业公司，围绕客户真实需求、严谨运营纪律与按时交付构建服务能力。',
    bodyCopy:
      '我们通过结构化的采购渠道与端到端货运协调，为国际组织、公共机构与商业企业稳定提供关键物资与专业设备。',
    guidesHeading: '指导我们工作的准则',
    visionLabel: '公司愿景',
    visionText: '通过持续提供务实解决方案与可靠执行，成为备受认可的供应与物流合作伙伴。',
    missionLabel: '公司使命',
    missionText: '以规范的服务流程、清晰的沟通机制与准时交付承诺，简化机构与企业的采购、供应及货运协调工作。',
    pillarsHeading: '核心价值观',
    pillars: [
      { num: '01', title: '可靠性', desc: '始终如一、严谨负责地兑现每一项交付承诺。', color: '#1351B4' },
      { num: '02', title: '务实性', desc: '聚焦切合实际现场要求的可行采购与物流方案。', color: '#00A4E4' },
      { num: '03', title: '快速响应', desc: '迅速把握客户需求并高效统筹资源对接。', color: '#F57C00' },
      { num: '04', title: '灵活性', desc: '灵活适应不同行业部门与多变的现场运营条件。', color: '#1EB25A' },
    ],
  },
};

export interface LocalizedServiceMeta {
  title: string;
  shortDesc: string;
}

export const OFFICIAL_SERVICES_I18N: Record<
  ServiceCategoryId,
  Record<SupportedLanguage, LocalizedServiceMeta>
> = {
  solar_energy: {
    en: {
      title: 'Solar Energy Solutions',
      shortDesc: 'PV panels, hybrid inverters, LiFePO4 battery racks & off-grid power components.',
    },
    ar: {
      title: 'حلول الطاقة الشمسية',
      shortDesc: 'ألواح شمسية من الفئة الأولى، محولات هجينة، بطاريات تخزين وأنظمة ضخ شمسي.',
    },
    fr: {
      title: 'Solutions d’énergie solaire',
      shortDesc: 'Panneaux photovoltaïques, onduleurs hybrides, batteries et systèmes autonomes.',
    },
    de: {
      title: 'Solarenergielösungen',
      shortDesc: 'PV-Module, Hybrid-Wechselrichter, Batteriespeicher und netzferne Energiesysteme.',
    },
    zh: {
      title: '太阳能解决方案',
      shortDesc: '光伏组件、混合逆变器、磷酸铁锂储能系统及太阳能水泵设备。',
    },
  },
  air_conditioning_refrigeration: {
    en: {
      title: 'Air Conditioning & Refrigeration',
      shortDesc: 'Commercial VRF HVAC units, modular cold rooms & pharmaceutical refrigeration.',
    },
    ar: {
      title: 'التكييف والتبريد',
      shortDesc: 'أنظمة التكييف التجاري و VRF، غرف التبريد المعيارية، وثلاجات اللقاحات.',
    },
    fr: {
      title: 'Climatisation & réfrigération',
      shortDesc: 'Systèmes CVC commerciaux, chambres froides et unités de chaîne du froid.',
    },
    de: {
      title: 'Klima- & Kältetechnik',
      shortDesc: 'Gewerbliche Klimaanlagen, modulare Kühlräume und Pharmakühlung.',
    },
    zh: {
      title: '空调与制冷',
      shortDesc: '商用VRF多联机空调、模块化冷库及医疗冷链保存设备。',
    },
  },
  electrical_supplies: {
    en: {
      title: 'Electrical Materials & Supplies',
      shortDesc: 'Armored cables, distribution boards, circuit breakers & grounding hardware.',
    },
    ar: {
      title: 'المواد والمستلزمات الكهربائية',
      shortDesc: 'كابلات الجهد المنخفض والمتوسط، لوحات التوزيع الرئيسية، القواطع والمحولات.',
    },
    fr: {
      title: 'Matériel & fournitures électriques',
      shortDesc: 'Câbles armés, tableaux de distribution, disjoncteurs et mise à la terre.',
    },
    de: {
      title: 'Elektromaterial & Zubehör',
      shortDesc: 'Energiekabel, Verteilerschränke, Schutzschalter und Erdungstechnik.',
    },
    zh: {
      title: '电气材料与用品',
      shortDesc: '铠装电力电缆、配电柜、工业断路器、变压器与接地防雷器材。',
    },
  },
  maintenance_installation: {
    en: {
      title: 'Maintenance & Installation',
      shortDesc: 'Technical tooling kits, calibration meters, fasteners & scheduled spare parts.',
    },
    ar: {
      title: 'الصيانة والتركيب',
      shortDesc: 'حقائب الأدوات الفنية، أجهزة القياس والمعايرة، قطع الغيار ومعدات السلامة.',
    },
    fr: {
      title: 'Maintenance & installation',
      shortDesc: 'Outillage électromécanique, appareils de mesure et kits de maintenance.',
    },
    de: {
      title: 'Wartung & Installation',
      shortDesc: 'Profi-Werkzeugsätze, Messgeräte, Ersatzteilpakete und Montagematerial.',
    },
    zh: {
      title: '维护与安装',
      shortDesc: '机电检修工具包、数字检测仪器、设备维保备件及现场安全防护装备。',
    },
  },
  electronic_devices: {
    en: {
      title: 'Electronic Devices & Equipment',
      shortDesc: 'Enterprise workstations, rugged field tablets, UPS systems & field radios.',
    },
    ar: {
      title: 'الأجهزة والمعدات الإلكترونية',
      shortDesc: 'حواسيب مؤسسية، أجهزة لوحية ميدانية، أنظمة UPS وأجهزة اتصال لاسلكية.',
    },
    fr: {
      title: 'Appareils & équipements électroniques',
      shortDesc: 'Postes informatiques, tablettes durcies, onduleurs UPS et radios.',
    },
    de: {
      title: 'Elektronische Geräte & Ausrüstung',
      shortDesc: 'Workstations, robuste Feld-Tablets, USV-Anlagen und Funktechnik.',
    },
    zh: {
      title: '电子设备与器材',
      shortDesc: '企业级计算终端、三防外业平板、在线式UPS电源及无线通信对讲设备。',
    },
  },
  digital_systems: {
    en: {
      title: 'Digital Systems & Smart Solutions',
      shortDesc: 'Managed network switches, VSAT terminals, IoT cold sensors & smart meters.',
    },
    ar: {
      title: 'الأنظمة الرقمية والحلول الذكية',
      shortDesc: 'موزعات الشبكات المدارة، محطات VSAT الفضائية، ومستشعرات القياس الذكية.',
    },
    fr: {
      title: 'Systèmes numériques & solutions intelligentes',
      shortDesc: 'Commutateurs réseau, terminaux VSAT, capteurs IoT et télémétrie.',
    },
    de: {
      title: 'Digitale Systeme & intelligente Lösungen',
      shortDesc: 'Netzwerkinfrastruktur, VSAT-Terminals, IoT-Sensoren und Smart Metering.',
    },
    zh: {
      title: '数字系统与智能解决方案',
      shortDesc: '企业级交换机、VSAT卫星终端、冷链物联网传感网关与智能电表。',
    },
  },
  stationery_printing: {
    en: {
      title: 'Stationery & Printing Supplies',
      shortDesc: 'Bulk copy paper pallets, OEM toner cartridges, archiving & official vouchers.',
    },
    ar: {
      title: 'القرطاسية ومستلزمات الطباعة',
      shortDesc: 'ورق التصوير بالجملة، أحبار الطباعة الأصلية، صناديق الأرشفة والمطبوعات.',
    },
    fr: {
      title: 'Papeterie & fournitures d’impression',
      shortDesc: 'Ramettes A4/A3 en gros, toners OEM, boîtes d’archives et formulaires.',
    },
    de: {
      title: 'Büro- & Druckbedarf',
      shortDesc: 'Kopierpapier-Paletten, Original-Toner, Archivboxen und Behördendrucke.',
    },
    zh: {
      title: '文具与打印耗材',
      shortDesc: '大宗A4复印纸、原厂激光硒鼓碳粉、档案保存盒及机构定制办公套件。',
    },
  },
  food_supplies: {
    en: {
      title: 'Food Supplies',
      shortDesc: 'Bulk dry grains, fortified flour, cooking oils, legumes & emergency food baskets.',
    },
    ar: {
      title: 'المواد الغذائية والتموينية',
      shortDesc: 'الحبوب الأساسية والدقيق المدعم، الزيوت النباتية، المعلبات وسلال التموين.',
    },
    fr: {
      title: 'Denrées alimentaires & approvisionnement',
      shortDesc: 'Céréales, farine enrichie, huiles végétales et colis alimentaires.',
    },
    de: {
      title: 'Lebensmittel & Verpflegung',
      shortDesc: 'Grundnahrungsmittel in Großgebinden, Speiseöle und Notfallrationen.',
    },
    zh: {
      title: '食品与补给物资',
      shortDesc: '大宗谷物面粉、精炼食用油、干豆类、高蛋白罐头及标准人道主义食品包。',
    },
  },
  cleaning_disinfection: {
    en: {
      title: 'Cleaning & Disinfection Supplies',
      shortDesc: 'NaDCC water purification, hospital disinfectants & WASH hygiene kits.',
    },
    ar: {
      title: 'مستلزمات النظافة والتعقيم',
      shortDesc: 'أقراص تنقية المياه، مطهرات المستشفيات، وحقائب النظافة والإصحاح WASH.',
    },
    fr: {
      title: 'Produits de nettoyage & de désinfection',
      shortDesc: 'Comprimés NaDCC, désinfectants hospitaliers et kits d’hygiène WASH.',
    },
    de: {
      title: 'Reinigungs- & Desinfektionsbedarf',
      shortDesc: 'Wasseraufbereitung, Flächendesinfektion und WASH-Hygienepakete.',
    },
    zh: {
      title: '清洁与消毒用品',
      shortDesc: 'NaDCC饮用水净化片、医用级表面消毒液、环保垃圾袋与家庭卫生套装。',
    },
  },
  air_freight: {
    en: {
      title: 'Air Freight Services',
      shortDesc: 'Scheduled air cargo, relief charters, pharma cold air freight & customs.',
    },
    ar: {
      title: 'خدمات الشحن الجوي',
      shortDesc: 'الشحن الجوي المجدول، رحلات الإغاثة العارضة، الشحن المبرد والتخليص.',
    },
    fr: {
      title: 'Fret aérien',
      shortDesc: 'Fret régulier, vols charters humanitaires et dédouanement aéroportuaire.',
    },
    de: {
      title: 'Luftfracht',
      shortDesc: 'Linienluftfracht, Hilfscharter, gekühlte Pharmafracht und Zollabfertigung.',
    },
    zh: {
      title: '空运服务',
      shortDesc: '国际定期航空货运、应急救援包机、医药温控空运与空港清关转运。',
    },
  },
  sea_freight: {
    en: {
      title: 'Sea Freight Services',
      shortDesc: '20ft/40ft FCL & reefer containers, LCL consolidation, breakbulk & port clearance.',
    },
    ar: {
      title: 'خدمات الشحن البحري',
      shortDesc: 'الحاويات الكاملة والمبردة، الشحن المجمع LCL، البضائع الثقيلة والتخليص المينائي.',
    },
    fr: {
      title: 'Fret maritime',
      shortDesc: 'Conteneurs FCL/Reefer, groupage LCL, colis lourds et transit portuaire.',
    },
    de: {
      title: 'Seefracht',
      shortDesc: '20ft/40ft FCL- & Kühlcontainer, LCL-Sammelgut und Hafenabfertigung.',
    },
    zh: {
      title: '海运服务',
      shortDesc: '20尺/40尺干货与冷链整箱、拼箱集运、重大件散杂货运输及港口清关。',
    },
  },
  land_transportation: {
    en: {
      title: 'Land Transportation & Freight',
      shortDesc: 'Overland FTL/LTL linehaul, low-bed heavy haulage & last-mile delivery.',
    },
    ar: {
      title: 'النقل البري وخدمات الشحن',
      shortDesc: 'الشاحنات الثقيلة والمقطورات المبردة، اللوبد، والتوصيل للمواقع النهائية.',
    },
    fr: {
      title: 'Transport terrestre & fret',
      shortDesc: 'Camions FTL/LTL, porte-chars engins lourds et livraison du dernier kilomètre.',
    },
    de: {
      title: 'Landtransport & Frachtservices',
      shortDesc: 'FTL/LTL-Straßentransporte, Tieflader und Feinverteilung bis ins Projektgebiet.',
    },
    zh: {
      title: '陆运与货运服务',
      shortDesc: '整车/零担公路干线、重型低平板拖车、温控厢式运输与末端站点配送。',
    },
  },
};

export interface LocalizedSectorItem {
  id: string;
  num: string;
  title: string;
  desc: string;
  color: string;
}

export const OFFICIAL_SECTORS: Record<SupportedLanguage, LocalizedSectorItem[]> = {
  en: [
    {
      id: 'intl_humanitarian',
      num: '01',
      title: 'International & Humanitarian Organizations',
      desc: 'Supporting field missions, medical logistics, fortified rations, and compliant audit documentation.',
      color: '#1351B4',
    },
    {
      id: 'ngo',
      num: '02',
      title: 'Non-Governmental Organizations',
      desc: 'Coordinating WASH kits, renewable power setups, and reliable multi-governorate delivery.',
      color: '#00A4E4',
    },
    {
      id: 'government',
      num: '03',
      title: 'Government Entities & Public Institutions',
      desc: 'Electrical infrastructure parts, administrative consumables, HVAC installations, and utility tooling.',
      color: '#1EB25A',
    },
    {
      id: 'commercial',
      num: '04',
      title: 'Companies & Commercial Institutions',
      desc: 'Corporate B2B supply contracts, industrial refrigeration, IT hardware, and freight corridors.',
      color: '#F5B400',
    },
    {
      id: 'smb_individual',
      num: '05',
      title: 'Small Businesses & Individuals',
      desc: 'Direct access to practical equipment sourcing, solar packages, and structured parcel cargo.',
      color: '#E52521',
    },
  ],
  ar: [
    {
      id: 'intl_humanitarian',
      num: '01',
      title: 'المنظمات الدولية والإنسانية',
      desc: 'دعم البعثات الميدانية بالإمدادات الطارئة والأغذية والمستلزمات الطبية مع التوثيق المعتمد.',
      color: '#1351B4',
    },
    {
      id: 'ngo',
      num: '02',
      title: 'المنظمات غير الحكومية',
      desc: 'تأمين حزم المياه والإصحاح WASH والطاقة المتجددة والتوصيل الموثوق عبر المحافظات.',
      color: '#00A4E4',
    },
    {
      id: 'government',
      num: '03',
      title: 'الجهات الحكومية والمؤسسات العامة',
      desc: 'توريد المواد الكهربائية والمكتبية وتجهيزات التكييف وصيانة المرافق الخدمية العامة.',
      color: '#1EB25A',
    },
    {
      id: 'commercial',
      num: '04',
      title: 'الشركات والمؤسسات التجارية',
      desc: 'عقود التوريد التجارية، أنظمة التبريد الصناعي، الأجهزة الإلكترونية وخدمات الشحن المتصلة.',
      color: '#F5B400',
    },
    {
      id: 'smb_individual',
      num: '05',
      title: 'المشاريع الصغيرة والأفراد',
      desc: 'توفير قنوات عملية لطلب المعدات وحزم الطاقة الشمسية وخدمات الشحن المنظمة.',
      color: '#E52521',
    },
  ],
  fr: [
    {
      id: 'intl_humanitarian',
      num: '01',
      title: 'Organisations internationales & humanitaires',
      desc: 'Appui aux missions de terrain, fournitures médicales et conformité documentaire stricte.',
      color: '#1351B4',
    },
    {
      id: 'ngo',
      num: '02',
      title: 'Organisations non gouvernementales',
      desc: 'Coordination des kits WASH, équipements solaires et livraisons régionales fiables.',
      color: '#00A4E4',
    },
    {
      id: 'government',
      num: '03',
      title: 'Entités publiques & institutions gouvernementales',
      desc: 'Matériel électrique, fournitures administratives, CVC et outillage de maintenance publique.',
      color: '#1EB25A',
    },
    {
      id: 'commercial',
      num: '04',
      title: 'Entreprises & organisations commerciales',
      desc: 'Contrats B2B, réfrigération commerciale, équipements informatiques et fret multimodal.',
      color: '#F5B400',
    },
    {
      id: 'smb_individual',
      num: '05',
      title: 'Petites entreprises & particuliers',
      desc: 'Accès direct aux équipements techniques, kits solaires et solutions d’expédition.',
      color: '#E52521',
    },
  ],
  de: [
    {
      id: 'intl_humanitarian',
      num: '01',
      title: 'Internationale & humanitäre Organisationen',
      desc: 'Unterstützung von Hilfsmissionen mit medizinischer Logistik und prüffähiger Dokumentation.',
      color: '#1351B4',
    },
    {
      id: 'ngo',
      num: '02',
      title: 'Nichtregierungsorganisationen',
      desc: 'Bereitstellung von WASH-Paketen, Solaranlagen und verlässlicher Auslieferung im Einsatzgebiet.',
      color: '#00A4E4',
    },
    {
      id: 'government',
      num: '03',
      title: 'Behörden & öffentliche Einrichtungen',
      desc: 'Elektromaterial für Kommunen, Bürobedarf, Klimatechnik und Instandhaltungsausrüstung.',
      color: '#1EB25A',
    },
    {
      id: 'commercial',
      num: '04',
      title: 'Unternehmen & Handelsorganisationen',
      desc: 'B2B-Lieferverträge, Gewerbekühlung, IT-Hardware und internationale Frachtabwicklung.',
      color: '#F5B400',
    },
    {
      id: 'smb_individual',
      num: '05',
      title: 'Kleinunternehmen & Privatkunden',
      desc: 'Direkter Zugang zu technischer Ausrüstung, Solarpaketen und strukturierten Frachtdiensten.',
      color: '#E52521',
    },
  ],
  zh: [
    {
      id: 'intl_humanitarian',
      num: '01',
      title: '国际与人道主义组织',
      desc: '为前线救援、医疗冷链与标准食品援助项目提供严格合规的采购与审计单证支持。',
      color: '#1351B4',
    },
    {
      id: 'ngo',
      num: '02',
      title: '非政府组织',
      desc: '协调WASH卫生包、新能源微电网物资及跨区域可靠陆路配送。',
      color: '#00A4E4',
    },
    {
      id: 'government',
      num: '03',
      title: '政府机构与公共事业单位',
      desc: '供应市政配电材料、行政办公耗材、商用空调及基础设施运维工具包。',
      color: '#1EB25A',
    },
    {
      id: 'commercial',
      num: '04',
      title: '企业与商业机构',
      desc: '承接企业级B2B供应链协议、商超冷库系统、IT设备及海空陆多式联运。',
      color: '#F5B400',
    },
    {
      id: 'smb_individual',
      num: '05',
      title: '小型企业与个人客户',
      desc: '提供透明便捷的设备选型采购、离网太阳能套装及标准化货运服务。',
      color: '#E52521',
    },
  ],
};

export interface LocalizedWorkflowStep {
  step: string;
  title: string;
  desc: string;
  color: string;
}

export const OFFICIAL_WORKFLOW_STEPS: Record<SupportedLanguage, LocalizedWorkflowStep[]> = {
  en: [
    { step: '01', title: 'Request Intake', desc: 'Receiving client inquiries, technical specifications, quantities, and delivery targets.', color: '#E52521' },
    { step: '02', title: 'Specification Review', desc: 'Verifying product compatibility, safety standards, and regulatory compliance.', color: '#F57C00' },
    { step: '03', title: 'Clarification & Verification', desc: 'Direct consultation to resolve ambiguities and confirm operational constraints.', color: '#F5B400' },
    { step: '04', title: 'Supply Options Assessment', desc: 'Evaluating verified manufacturers, real stock availability, and optimal transit routes.', color: '#1EB25A' },
    { step: '05', title: 'Quotation Preparation', desc: 'Issuing clear, itemized commercial pricing, freight terms, and realistic lead times.', color: '#00A4E4' },
    { step: '06', title: 'Coordination & Movement', desc: 'Managing inspection, packaging, customs clearance, and multimodal transport execution.', color: '#1351B4' },
    { step: '07', title: 'Delivery & Follow-up', desc: 'Signed handover verification at final destination with post-delivery audit records.', color: '#6D28D9' },
  ],
  ar: [
    { step: '01', title: 'استلام الطلب', desc: 'استقبال طلب العميل والمواصفات الفنية والكميات ومواقع التسليم المستهدفة.', color: '#E52521' },
    { step: '02', title: 'مراجعة المواصفات', desc: 'فحص التوافق الفني ومعايير الجودة والسلامة ومتطلبات الامتثال.', color: '#F57C00' },
    { step: '03', title: 'الاستيضاح والتدقيق', desc: 'التواصل المباشر مع الجهة الطالبة لحسم أي تفاصيل فنية أو بدائل معتمدة.', color: '#F5B400' },
    { step: '04', title: 'دراسة خيارات التوريد', desc: 'تقييم المصادر والمخزون الفعلي ومسارات الشحن الأكثر جدوى وتكلفة.', color: '#1EB25A' },
    { step: '05', title: 'إعداد عرض السعر', desc: 'إصدار عرض أسعار تفصيلي شفاف يوضح تكاليف الوحدات ومواعيد التسليم الواقعية.', color: '#00A4E4' },
    { step: '06', title: 'التنسيق والتحريك', desc: 'إدارة الفحص النوعي، التعبئة، التخليص الجمركي، وتسيير الشحنات حتى الوجهة.', color: '#1351B4' },
    { step: '07', title: 'التسليم والمتابعة', desc: 'توثيق الاستلام النهائي بموجب محاضر معتمدة والأرشفة الإدارية الكاملة.', color: '#6D28D9' },
  ],
  fr: [
    { step: '01', title: 'Réception de la demande', desc: 'Collecte des spécifications techniques, quantités et destinations cibles.', color: '#E52521' },
    { step: '02', title: 'Examen des spécifications', desc: 'Analyse de conformité technique et des exigences réglementaires applicables.', color: '#F57C00' },
    { step: '03', title: 'Clarification & vérification', desc: 'Échanges directs pour lever toute ambiguïté technique ou logistique.', color: '#F5B400' },
    { step: '04', title: 'Évaluation des options d’approvisionnement', desc: 'Sélection des fabricants vérifiés, disponibilité des stocks et corridors optimaux.', color: '#1EB25A' },
    { step: '05', title: 'Préparation du devis', desc: 'Émission d’une offre commerciale détaillée avec délais réalistes et Incoterms.', color: '#00A4E4' },
    { step: '06', title: 'Coordination & exécution', desc: 'Contrôle qualité, emballage export, dédouanement et acheminement multimodal.', color: '#1351B4' },
    { step: '07', title: 'Livraison & suivi', desc: 'Remise officielle contre accusé de réception signé et archivage d’audit.', color: '#6D28D9' },
  ],
  de: [
    { step: '01', title: 'Anfrageannahme', desc: 'Aufnahme von Kundenanfragen, technischen Spezifikationen, Mengen und Zielorten.', color: '#E52521' },
    { step: '02', title: 'Prüfung der Spezifikationen', desc: 'Überprüfung auf technische Kompatibilität, Qualität und Normkonformität.', color: '#F57C00' },
    { step: '03', title: 'Klärung & Verifizierung', desc: 'Direkte Abstimmung zur Klärung offener technischer oder logistischer Details.', color: '#F5B400' },
    { step: '04', title: 'Bewertung der Lieferoptionen', desc: 'Prüfung verifizierter Bezugsquellen, Verfügbarkeiten und optimaler Transportwege.', color: '#1EB25A' },
    { step: '05', title: 'Angebotserstellung', desc: 'Transparente kaufmännische Kalkulation mit realistischen Lieferfristen.', color: '#00A4E4' },
    { step: '06', title: 'Koordination & Abwicklung', desc: 'Inspektion, Exportverpackung, Zollabfertigung und Transportdurchführung.', color: '#1351B4' },
    { step: '07', title: 'Lieferung & Nachverfolgung', desc: 'Dokumentierte Übergabe vor Ort mit unterzeichnetem Lieferschein und Nachbetreuung.', color: '#6D28D9' },
  ],
  zh: [
    { step: '01', title: '接收需求', desc: '通过采购门户受理客户询盘、技术规格参数、数量与目标交付地点。', color: '#E52521' },
    { step: '02', title: '审核规格', desc: '核验产品技术指标兼容性、安全规范与行业合规资质要求。', color: '#F57C00' },
    { step: '03', title: '澄清与核实', desc: '与需求方直接沟通，消除技术歧义并确认现场交付约束条件。', color: '#F5B400' },
    { step: '04', title: '评估供应方案', desc: '核实认证厂商现货库存、生产交期以及最优海空陆联运通道。', color: '#1EB25A' },
    { step: '05', title: '编制报价', desc: '出具分项透明的正式商业报价单，明确单价、国际贸易术语与交货期。', color: '#00A4E4' },
    { step: '06', title: '协调与执行', desc: '统筹装船前检验、出口防护包装、报关清关及全程多式联运发运。', color: '#1351B4' },
    { step: '07', title: '交付与跟进', desc: '完成最终站点签收核验，归档完整交付证明与后期技术回访。', color: '#6D28D9' },
  ],
};

export interface CooperationPrinciple {
  num: string;
  title: string;
  desc: string;
}

export const OFFICIAL_COOPERATION_PRINCIPLES: Record<SupportedLanguage, CooperationPrinciple[]> = {
  en: [
    { num: '01', title: 'Operational Discipline', desc: 'Structured execution from intake to handover.' },
    { num: '02', title: 'Clear Communication', desc: 'Accurate specifications, status updates, and direct coordination.' },
    { num: '03', title: 'Quality Compliance', desc: 'Verified technical standards and export documentation.' },
    { num: '04', title: 'Realistic Timelines', desc: 'Honest lead-time commitments backed by carrier capacity.' },
    { num: '05', title: 'Long-Term Partnership', desc: 'Building enduring commercial and humanitarian supply bridges.' },
  ],
  ar: [
    { num: '01', title: 'الانضباط التشغيلي', desc: 'تنفيذ منظم وموثق بدءاً من استلام الطلب وحتى محضر التسليم.' },
    { num: '02', title: 'وضوح التواصل', desc: 'تحديد دقيق للمواصفات وتحديثات مستمرة وتنسيق مباشر.' },
    { num: '03', title: 'الامتثال للجودة', desc: 'التحقق من المعايير الفنية والوثائق الرسمية قبل الشحن.' },
    { num: '04', title: 'مواعيد واقعية', desc: 'جداول تسليم صادقة ومبنية على القدرات الفعلية للشحن.' },
    { num: '05', title: 'شراكة طويلة الأمد', desc: 'بناء علاقات مستدامة مع الموردين والمؤسسات على الثقة.' },
  ],
  fr: [
    { num: '01', title: 'Discipline opérationnelle', desc: 'Exécution structurée de la prise en charge jusqu’à la livraison.' },
    { num: '02', title: 'Communication claire', desc: 'Spécifications précises, suivis réguliers et coordination directe.' },
    { num: '03', title: 'Conformité qualité', desc: 'Normes techniques vérifiées et documentation complète.' },
    { num: '04', title: 'Délais réalistes', desc: 'Engagements de livraison réalistes appuyés sur les capacités réelles.' },
    { num: '05', title: 'Partenariat durable', desc: 'Construction de relations commerciales et logistiques pérennes.' },
  ],
  de: [
    { num: '01', title: 'Operative Disziplin', desc: 'Strukturierte Abwicklung von der Anfrage bis zur Übergabe.' },
    { num: '02', title: 'Klare Kommunikation', desc: 'Präzise Spezifikationen, Status-Updates und direkte Abstimmung.' },
    { num: '03', title: 'Qualitätskonformität', desc: 'Geprüfte technische Standards und lückenlose Exportdokumente.' },
    { num: '04', title: 'Realistische Zeitpläne', desc: 'Verlässliche Terminzusagen auf Basis realer Transportkapazitäten.' },
    { num: '05', title: 'Langfristige Partnerschaft', desc: 'Aufbau tragfähiger Handels- und Logistikbeziehungen.' },
  ],
  zh: [
    { num: '01', title: '运营严谨', desc: '从需求受理到签收归档的全流程规范执行。', },
    { num: '02', title: '沟通清晰', desc: '技术规格明确、节点进度透明、项目专员直接对接。', },
    { num: '03', title: '质量合规', desc: '严格核验技术标准、出厂检验证明与清关合规单据。', },
    { num: '04', title: '交期务实', desc: '基于真实仓位与运力做出诚实可信的交付时间承诺。', },
    { num: '05', title: '长期共赢', desc: '致力于与认证厂商及采购机构建立稳固的长期合作桥梁。', },
  ],
};

export function getServiceTitle(
  id: ServiceCategoryId | string,
  lang: SupportedLanguage,
  fallbackEn?: string,
  fallbackAr?: string
): string {
  const entry = (OFFICIAL_SERVICES_I18N as Record<string, Record<SupportedLanguage, LocalizedServiceMeta>>)[id];
  if (entry && entry[lang]) return entry[lang].title;
  return lang === 'ar' ? fallbackAr || fallbackEn || id : fallbackEn || fallbackAr || id;
}

export function getServiceShortDesc(
  id: ServiceCategoryId | string,
  lang: SupportedLanguage,
  fallbackEn?: string,
  fallbackAr?: string
): string {
  const entry = (OFFICIAL_SERVICES_I18N as Record<string, Record<SupportedLanguage, LocalizedServiceMeta>>)[id];
  if (entry && entry[lang]) return entry[lang].shortDesc;
  return lang === 'ar' ? fallbackAr || fallbackEn || '' : fallbackEn || fallbackAr || '';
}
