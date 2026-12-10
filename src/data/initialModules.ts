import { HomeModulesRegistry } from '../types/modules';

export const INITIAL_MODULES_CONFIG: HomeModulesRegistry = {
  modulesOrder: [
    { id: 'header_hero', enabled: true, order: 1 },
    { id: 'cinematic_slider', enabled: true, order: 2 },
    { id: 'ticker_marquee', enabled: true, order: 3 },
    { id: 'about_directorial', enabled: true, order: 4 },
    { id: 'services_carousel', enabled: true, order: 5 },
    { id: 'featured_promotions', enabled: true, order: 6 },
    { id: 'testimonials_carousel', enabled: false, order: 7 },
    { id: 'brand_partners', enabled: false, order: 8 },
    { id: 'blog_feed', enabled: true, order: 9 },
    { id: 'faq_accordion', enabled: true, order: 10 },
    { id: 'contact_omnichannel', enabled: true, order: 11 },
    { id: 'footer_module', enabled: true, order: 12 },
  ],

  header_hero: {
    logoUrl: '/assets/aistudio/20261210_100622______6a343978.png',
    facilityNameEn: 'FLOW LINES',
    facilityNameAr: 'فلو لاينز',
    sloganEn: 'Reliable Supply. Connected Logistics. Practical Solutions.',
    sloganAr: 'إمداد موثوق. لوجستيات متصلة. حلول عملية.',
    mainTitleEn: 'Reliable Supply. Connected Logistics. Practical Solutions.',
    mainTitleAr: 'إمداد موثوق. لوجستيات متصلة. حلول عملية.',
    subtitleEn:
      'FLOW LINES is a commercial company specializing in supply solutions and logistics services—supporting organizations, institutions, and businesses with structured access to materials, technical equipment, and freight coordination.',
    subtitleAr:
      'شركة تجارية متخصصة في حلول التوريد والخدمات اللوجستية، تدعم المنظمات والمؤسسات والشركات بالوصول المنظم إلى المواد الأساسية والمعدات وخدمات الشحن.',
    bgImageUrl: '/src/assets/images/hero_global_logistics_1793843606919.jpg',
    recommendedDimensions: '1920x1080 px (Desktop) / 1080x1920 px (Mobile)',
    enableCollapsingOnScroll: true,
  },

  cinematic_slider: {
    aspectRatio: 'responsive',
    autoplayDurationMs: 6500,
    slides: [
      {
        id: 'slide-01',
        titleEn: 'Multimodal Freight Transit Across Strategic Corridors',
        titleAr: 'ممرات الشحن متعدد الوسائط عبر المسارات الاستراتيجية',
        subtitleEn:
          'Air, sea, and overland cargo operations connecting international hubs directly to Aden and regional project sites.',
        subtitleAr:
          'تكامل احترافي للشحن الجوي والبحري والنقل البري المعتمد لربط الموانئ الدولية مباشرة بمواقع المشاريع في عدن والمنطقة.',
        bgImageUrl: '/src/assets/images/multimodal_freight_1793843609104.jpg',
        ctaTextEn: 'Explore Freight Services',
        ctaTextAr: 'استعراض خدمات الشحن',
        ctaLink: 'services:logistics',
      },
      {
        id: 'slide-02',
        titleEn: 'Turnkey Solar Energy & Field Power Systems',
        titleAr: 'حلول الطاقة الشمسية المتكاملة للمواقع والمؤسسات',
        subtitleEn:
          'Tier-1 photovoltaic panels, hybrid inverters, and energy storage installations built for clinics, institutions, and remote camps.',
        subtitleAr:
          'ألواح شمسية من الفئة الأولى، محولات هجينة ثلاثية الطور، وأنظمة تخزين طاقة مصممة للمستشفيات والمجمعات الميدانية.',
        bgImageUrl: '/src/assets/images/solar_clean_energy_1793843608190.jpg',
        ctaTextEn: 'View Solar Solutions',
        ctaTextAr: 'عرض حلول الطاقة الشمسية',
        ctaLink: 'services:solar_energy',
      },
      {
        id: 'slide-03',
        titleEn: 'Commercial Refrigeration, HVAC & Technical Engineering',
        titleAr: 'التكييف التجاري وسلاسل التبريد والصيانة المعتمدة',
        subtitleEn:
          'Modular cold rooms, vaccine refrigeration, commercial HVAC units, and certified preventive maintenance packages.',
        subtitleAr:
          'غرف تبريد معيارية لحفظ الأدوية والأغذية، أنظمة تكييف مركزية، وحزم الصيانة والتركيب الكهروميكانيكية.',
        bgImageUrl: '/src/assets/images/hvac_tech_engineer_1795908993507.jpg',
        ctaTextEn: 'Cold Chain & HVAC',
        ctaTextAr: 'استكشاف التبريد والصيانة',
        ctaLink: 'services:air_conditioning_refrigeration',
      },
      {
        id: 'slide-04',
        titleEn: 'Institutional Goods, Hygiene & Humanitarian Supplies',
        titleAr: 'المواد التموينية والقرطاسية ومستلزمات النظافة المؤسسية',
        subtitleEn:
          'Structured bulk procurement for fortified food commodities, WASH disinfection products, and OEM institutional stationery.',
        subtitleAr:
          'توريد منظم وعالي الاعتمادية للسلع الغذائية الجافة، مواد التعقيم الصحي (WASH)، ومستلزمات الطباعة المكتبية.',
        bgImageUrl: '/src/assets/images/institutional_supplies_flatlay_1795908992364.jpg',
        ctaTextEn: 'Submit Bill of Quantities',
        ctaTextAr: 'إرسال جدول الكميات',
        ctaLink: 'quote',
      },
    ],
  },

  ticker_marquee: {
    speedSeconds: 34,
    direction: 'ltr',
    items: [
      {
        id: 'tick-01',
        textEn: 'FLOW LINES Profile 2027 · Reliable Supply. Connected Logistics. Practical Solutions.',
        textAr: 'ملف فلو لاينز 2027 · إمداد موثوق. لوجستيات متصلة. حلول عملية.',
        category: 'marketing',
        link: 'about',
      },
      {
        id: 'tick-02',
        textEn: 'Headquarters: Khormaksar, Aden, Yemen · +967-773995695 · info@flowlines.pro',
        textAr: 'المقر الرئيسي: اليمن – عدن – خور مكسر · +967-773995695 · info@flowlines.pro',
        category: 'announcement',
        link: 'contact',
      },
      {
        id: 'tick-03',
        textEn: '12 Approved Divisions: Solar Energy · HVAC · Electrical · Digital Systems · Air, Sea & Land Freight',
        textAr: '12 مجالاً معتمداً: الطاقة الشمسية · التكييف · الكهرباء · الأنظمة الرقمية · الشحن الجوي والبحري والبري',
        category: 'news',
        link: 'services',
      },
      {
        id: 'tick-04',
        textEn: '7-Step Execution Protocol from Request Intake to Verified Delivery',
        textAr: 'منهجية العمل في 7 خطوات: من استلام الطلب وحتى التسليم والمتابعة',
        category: 'general',
        link: 'workflow',
      },
    ],
  },

  about_directorial: {
    headingEn: 'Who We Are & What Guides Our Work',
    headingAr: 'من نحن وما الذي يوجه عملنا',
    directorNameEn: 'FLOW LINES Operations',
    directorNameAr: 'إدارة عمليات فلو لاينز',
    directorTitleEn: 'Khormaksar, Aden, Yemen',
    directorTitleAr: 'خور مكسر، عدن، الجمهورية اليمنية',
    directorPhotoUrl: '',
    directorStatementEn:
      'A commercial company specializing in supply solutions and logistics services built around real client needs, operational discipline, and timely fulfillment.',
    directorStatementAr:
      'شركة تجارية متخصصة في حلول التوريد والخدمات اللوجستية، مبنية على تلبية الاحتياجات الفعلية للعملاء، الانضباط التشغيلي، والالتزام بالتنفيذ.',
    profilePdfUrl: '/assets/aistudio/FLOWLINES_EN_PROFILE_b793f112.pdf',
    accordionItems: [
      {
        id: 'goal',
        titleEn: '01 · Reliability',
        titleAr: '01 · الموثوقية',
        contentEn: 'Following through on commitments with consistency and care.',
        contentAr: 'الوفاء بالالتزامات باستمرارية وعناية ودقة في التنفيذ.',
      },
      {
        id: 'vision',
        titleEn: 'Vision & Practicality',
        titleAr: 'الرؤية والعملية',
        contentEn:
          'To be a dependable and recognized partner in supply and logistics services by consistently delivering practical solutions suited to real requirements.',
        contentAr:
          'أن نكون شريكاً موثوقاً ومعتمداً في خدمات التوريد واللوجستيات من خلال تقديم حلول عملية تلائم المتطلبات الواقعية.',
      },
      {
        id: 'mission',
        titleEn: 'Mission & Responsiveness',
        titleAr: 'الرسالة والاستجابة السريعة',
        contentEn:
          'To simplify sourcing, supply, and freight coordination for organizations and businesses through organized services, clear communication, and timely fulfillment.',
        contentAr:
          'تسهيل عمليات التوريد والتسعير وتنسيق الشحن للمنظمات والشركات عبر خدمات منظمة وتواصل واضح واستجابة سريعة.',
      },
      {
        id: 'task',
        titleEn: '04 · Flexibility',
        titleAr: '04 · المرونة التشغيلية',
        contentEn:
          'Adapting seamlessly to diverse client sectors—from humanitarian field agencies to public utilities and private enterprises.',
        contentAr:
          'التكيف المرن مع تنوع قطاعات العملاء من المنظمات الإنسانية والهيئات الحكومية وحتى الشركات التجارية.',
      },
    ],
  },

  services_carousel: {
    headingEn: '12 Core Divisions · Supply & Logistics Capabilities',
    headingAr: 'اثنا عشر مجالاً تشغيلياً · قدرات التوريد والخدمات اللوجستية',
    subheadingEn:
      'Explore all twelve approved FLOW LINES capabilities across energy, technical systems, institutional supplies, and freight corridors.',
    subheadingAr:
      'استعرض مجالات التوريد والخدمات اللوجستية الـ 12 المعتمدة مع إمكانية طلب تسعيرة مباشرة لأي مجال.',
    showCustomServiceCard: true,
    customServiceTitleEn: 'Special Sourcing & Custom Requirements (BOQ Desk)',
    customServiceTitleAr: 'مكتب التوريد الخاص والمواصفات المخصصة (BOQ)',
    customServiceDescEn:
      'Have specialized tender bills of quantities or multi-category logistics packages? Submit directly to our technical sourcing desk.',
    customServiceDescAr:
      'هل لديك جداول كميات خاصة بمناقصات أو حزم توريد متعددة الفئات؟ أرسل متطلباتك مباشرة إلى مكتب التسعير الفني.',
  },

  testimonials_carousel: {
    headingEn: 'Client Confidence & Institutional Endorsements',
    headingAr: 'ثقة العملاء وتقييمات إدارات المشتريات',
    subheadingEn: 'Feedback from procurement coordinators, engineering managers, and field operations teams.',
    subheadingAr: 'شهادات موثقة من منسقي المشتريات ومديري المشاريع وفرق العمليات الميدانية.',
    displayStyle: 'rating_photo_text',
    allowPublicSubmissions: true,
    items: [
      {
        id: 'test-01',
        clientName: 'Dr. Tariq Al-Badr',
        clientRole: 'Regional Procurement Lead',
        clientCompany: 'Humanitarian Health Initiative',
        clientPhotoUrl: '',
        rating: 5,
        commentEn:
          'FLOW LINES coordinated a 40-unit solar direct-drive vaccine cold room setup for remote clinics. Technical compliance documentation and lead-time adherence were exemplary.',
        commentAr:
          'أدارت فلو لاينز توريد 40 وحدة تبريد وحفظ لقاحات بالطاقة الشمسية لمراكزنا الميدانية. كان التوثيق الفني والالتزام بالجداول الزمنية على أعلى مستويات الاحترافية.',
        status: 'approved',
        createdAt: '2026-10-18T10:00:00Z',
      },
      {
        id: 'test-02',
        clientName: 'Eng. Khalid Al-Otaibi',
        clientRole: 'Senior Projects Manager',
        clientCompany: 'InfraPower Contracting',
        clientPhotoUrl: '',
        rating: 5,
        commentEn:
          'Itemized commercial quotations and rapid delivery of armored copper power cables prevented weeks of project downtime.',
        commentAr:
          'وضوح عروض الأسعار وسرعة توريد كابلات الجهد المنخفض المسلحة جنبت موقعنا الإنشائي أي توقف في الجدول الزمني.',
        status: 'approved',
        createdAt: '2026-10-24T14:30:00Z',
      },
      {
        id: 'test-03',
        clientName: 'Elena Rostova',
        clientRole: 'Supply Chain Coordinator',
        clientCompany: 'Global Development Forum',
        clientPhotoUrl: '',
        rating: 5,
        commentEn:
          'From port customs clearance in Aden to warehouse handover, the transparent tracking and audit documentation met every donor standard.',
        commentAr:
          'من التخليص الجمركي في ميناء عدن وحتى التسليم في مستودعاتنا المركزية، كانت تقارير التتبع والتوثيق متوافقة تماماً مع معايير التدقيق.',
        status: 'approved',
        createdAt: '2026-11-01T09:15:00Z',
      },
    ],
  },

  brand_partners: {
    headingEn: 'Trusted Supply Network & Carrier Alliances',
    headingAr: 'شبكة الموردين المعتمدين وشركاء النقل',
    colorMode: 'color',
    cardStyle: 'logo_with_name',
    autoScrollSpeed: 30,
    partners: [
      {
        id: 'bp-01',
        name: 'Tier-1 Solar PV Manufacturers',
        logoUrl: '',
        subtitle: 'Renewable Infrastructure',
      },
      {
        id: 'bp-02',
        name: 'Certified Electrical Switchgear',
        logoUrl: '',
        subtitle: 'Power Distribution',
      },
      {
        id: 'bp-03',
        name: 'Commercial HVAC & Cold Chain',
        logoUrl: '',
        subtitle: 'Climate & Refrigeration',
      },
      {
        id: 'bp-04',
        name: 'Scheduled Air Freight Carriers',
        logoUrl: '',
        subtitle: 'Rapid Air Logistics',
      },
      {
        id: 'bp-05',
        name: 'Global Ocean Container Lines',
        logoUrl: '',
        subtitle: 'Maritime FCL / LCL',
      },
      {
        id: 'bp-06',
        name: 'Enterprise IT & Network Vendors',
        logoUrl: '',
        subtitle: 'Digital Solutions',
      },
    ],
  },

  featured_promotions: {
    headingEn: 'Turnkey Procurement Packages & Operational Solutions',
    headingAr: 'حزم التوريد المتكاملة والحلول التشغيلية الجاهزة',
    layoutMode: 'triple_split',
    items: [
      {
        id: 'promo-01',
        titleEn: 'Off-Grid Solar PV & Storage Bundles',
        titleAr: 'باقات الطاقة الشمسية والتخزين المستقلة',
        subtitleEn:
          'Engineered solar panels, three-phase hybrid inverters, and LiFePO4 battery racks ready for facility deployment.',
        subtitleAr:
          'ألواح شمسية معتمدة، محولات هجينة ثلاثية الطور، وبنوك بطاريات ليثيوم مجهزة للتشغيل الميداني الفوري.',
        bgImageUrl: '/src/assets/images/solar_clean_energy_1793843608190.jpg',
        ctaTextEn: 'Request Solar Quote',
        ctaTextAr: 'طلب تسعيرة الطاقة',
        ctaLink: 'quote:solar_energy',
        badgeEn: 'SOLAR SOLUTIONS',
        badgeAr: 'حلول الطاقة الشمسية',
      },
      {
        id: 'promo-02',
        titleEn: 'HVAC & Pharmaceutical Cold-Chain Systems',
        titleAr: 'أنظمة التكييف التجاري وسلاسل التبريد',
        subtitleEn:
          'Walk-in cold rooms (-20°C to +8°C), VRF systems, and precision cooling supported by certified maintenance tooling.',
        subtitleAr:
          'غرف تبريد معيارية، وحدات VRF، وأنظمة حفظ اللقاحات مدعومة بباقات التركيب والصيانة الفنية.',
        bgImageUrl: '/src/assets/images/hvac_tech_engineer_1795908993507.jpg',
        ctaTextEn: 'Inquire HVAC & Cold Chain',
        ctaTextAr: 'استفسار التبريد والتكييف',
        ctaLink: 'quote:air_conditioning_refrigeration',
        badgeEn: 'CLIMATE & COLD CHAIN',
        badgeAr: 'التكييف والتبريد',
      },
      {
        id: 'promo-03',
        titleEn: 'Multimodal Air, Sea & Overland Freight',
        titleAr: 'خدمات الشحن الجوي والبحري والنقل البري',
        subtitleEn:
          'Integrated FCL/LCL ocean containers, rapid air charters, and bonded overland transport to final delivery compounds.',
        subtitleAr:
          'حاويات بحرية، شحن جوي عاجل، وأساطيل نقل بري مؤمنة من موانئ الوصول وحتى مواقع المشاريع النهائية.',
        bgImageUrl: '/src/assets/images/multimodal_freight_1793843609104.jpg',
        ctaTextEn: 'Coordinate Freight',
        ctaTextAr: 'تنسيق الشحن',
        ctaLink: 'quote:land_transportation',
        badgeEn: 'FREIGHT CORRIDORS',
        badgeAr: 'ممرات الشحن المتصلة',
      },
    ],
  },

  blog_feed: {
    headingEn: 'Operational Briefings & Technical Guides',
    headingAr: 'نشرات العمليات والأدلة الفنية للتوريد',
    subheadingEn: 'Practical procurement guidance, infrastructure standards, and logistics best practices.',
    subheadingAr: 'إرشادات عملية للمواصفات الفنية ومعايير الجودة وسلاسل الشحن الموثوقة.',
    displayLimit: 5,
    layoutStyle: 'carousel',
    showCategoryFilters: true,
    posts: [
      {
        id: 'blog-01',
        titleEn: 'Specifying Off-Grid LiFePO4 Solar Systems for Field Facilities',
        titleAr: 'دليل المواصفات الفنية لأنظمة الطاقة الشمسية المستقلة للمرافق الحيوية',
        category: 'energy',
        author: 'FLOW LINES Engineering Desk',
        publishDate: '2026-11-01',
        readTimeMinutes: 5,
        imageUrl: '/src/assets/images/solar_clean_energy_1793843608190.jpg',
        summaryEn:
          'Key selection criteria for PV module certification, inverter sizing, and battery thermal protection in hot climates.',
        summaryAr:
          'معايير اختيار الألواح المعتمدة وقدرات المحولات وبروتوكولات حماية البطاريات في البيئات عالية الحرارة.',
        contentEn: 'Reliable energy generation is essential for institutional and medical continuity...',
        contentAr: 'يمثل استقرار الطاقة الركيزة الأساسية لاستمرارية عمل المنشآت الميدانية والطبية...',
        featured: true,
      },
      {
        id: 'blog-02',
        titleEn: 'Cold-Chain Integrity & HVAC Maintenance in High-Ambient Regions',
        titleAr: 'ضمان سلامة سلاسل التبريد وصيانة أنظمة التكييف في المناطق الحارة',
        category: 'cold_chain',
        author: 'Technical Operations Office',
        publishDate: '2026-10-27',
        readTimeMinutes: 4,
        imageUrl: '/src/assets/images/cold_chain_pharma_1793843609191.jpg',
        summaryEn:
          'Preventive maintenance intervals, backup condensing capacity, and digital telemetry alerts for critical stock.',
        summaryAr:
          'برامج الصيانة الوقائية، وحدات التكثيف الاحتياطية، وتقنيات المراقبة الحرارية المستمرة للمستودعات.',
        contentEn: 'Consistent thermal envelopes require proactive service packages and certified spare parts...',
        contentAr: 'يتطلب الحفاظ على درجات التبريد الحرجة خطط صيانة وقائية وقطع غيار معتمدة...',
        featured: true,
      },
      {
        id: 'blog-03',
        titleEn: 'Electrical Infrastructure & Smart Telemetry Standards',
        titleAr: 'معايير تجهيز البنية الكهربائية والأنظمة الرقمية الذكية للمؤسسات',
        category: 'supply',
        author: 'Procurement & Standards Team',
        publishDate: '2026-10-20',
        readTimeMinutes: 6,
        imageUrl: '/src/assets/images/electrical_digital_systems_1795908993520.jpg',
        summaryEn:
          'Aligning armored cabling, MCCB protection boards, and enterprise networking hardware with institutional tenders.',
        summaryAr:
          'مواءمة الكابلات المسلحة ولوحات التوزيع الكهربائية وأجهزة الشبكات مع شروط المناقصات المؤسسية.',
        contentEn: 'Clear technical specifications eliminate tender ambiguity and accelerate sourcing...',
        contentAr: 'تساعد المواصفات الفنية الواضحة في تسريع دراسة خيارات التوريد وضمان التطابق الكامل...',
        featured: true,
      },
    ],
  },

  faq_accordion: {
    headingEn: 'Frequently Asked Questions',
    headingAr: 'الأسئلة الشائعة وإرشادات التعامل',
    subheadingEn: 'Practical answers regarding quotation intake, lead times, and institutional documentation.',
    subheadingAr: 'إجابات واضحة حول استقبال الطلبات، التحقق الفني، والتنسيق اللوجستي.',
    items: [
      {
        id: 'faq-01',
        category: 'procurement',
        questionEn: 'How does FLOW LINES review a new supply or logistics request?',
        questionAr: 'كيف تعالج فلو لاينز طلبات التوريد والخدمات اللوجستية الجديدة؟',
        answerEn:
          'Every submission follows our seven-step workflow: Request Intake, Specification Review, Clarification & Verification, Supply Options Assessment, Quotation Preparation, Coordination & Movement, and Delivery & Follow-up.',
        answerAr:
          'يخضع كل طلب لدورة العمل المكونة من 7 خطوات: استلام الطلب، مراجعة المواصفات، الاستيضاح والتدقيق، دراسة خيارات التوريد، إعداد عرض السعر، التنسيق والتحريك، ثم التسليم والمتابعة.',
      },
      {
        id: 'faq-02',
        category: 'logistics',
        questionEn: 'Which freight modes can be combined for deliveries to Yemen and regional sites?',
        questionAr: 'ما هي وسائط الشحن التي تنسقها فلو لاينز نحو عدن والمناطق الإقليمية؟',
        answerEn:
          'We coordinate Air Freight, Sea Freight (FCL/LCL/Reefer), and Land Transportation, handling port clearance and final warehouse delivery.',
        answerAr:
          'ننسق الشحن الجوي والبحري (حاويات كاملة ومجمعة ومبردة) والنقل البري بما يشمل التخليص المينائي والتوصيل النهائي.',
      },
      {
        id: 'faq-03',
        category: 'quality',
        questionEn: 'Can institutions submit custom Bills of Quantities (BOQ) or framework requests?',
        questionAr: 'هل يمكن للمؤسسات إرسال جداول كميات (BOQ) مخصصة أو طلبات متعددة الفئات؟',
        answerEn:
          'Yes. You can attach PDF, Excel, or Word BOQ files directly in our Quote Portal or contact crm@flowlines.pro for direct desk coordination.',
        answerAr:
          'نعم، يمكنكم إرفاق ملفات جداول الكميات عبر بوابة طلب التسعيرة أو مراسلتنا مباشرة على crm@flowlines.pro للتنسيق.',
      },
    ],
  },

  contact_omnichannel: {
    headingEn: 'Connect with FLOW LINES Operations',
    headingAr: 'التواصل المباشر مع عمليات فلو لاينز',
    subheadingEn: 'Khormaksar, Aden, Yemen · Official email desks & direct telephone coordination.',
    subheadingAr: 'اليمن – عدن – خور مكسر · القنوات البريدية المعتمدة والهاتف المباشر.',
    whatsappNumber: '+967773995695',
    whatsappMessage: 'Hello FLOW LINES Operations, I have a procurement or logistics inquiry.',
    messengerUsername: 'flowlines.pro',
    directPhone: '+967-773995695',
    officialEmail: 'info@flowlines.pro',
    liveChatEnabled: true,
    bgImageUrl: '/src/assets/images/partnership_supply_handshake_1795908992570.jpg',
  },

  footer_module: {
    logoUrl: '/assets/aistudio/20261210_100622______6a343978.png',
    facilityNameEn: 'FLOW LINES',
    facilityNameAr: 'فلو لاينز',
    sloganEn: 'Reliable Supply. Connected Logistics. Practical Solutions.',
    sloganAr: 'إمداد موثوق. لوجستيات متصلة. حلول عملية.',
    descriptionEn:
      'A commercial company specializing in supply solutions and logistics services for international organizations, government institutions, NGOs, and commercial businesses.',
    descriptionAr:
      'شركة تجارية متخصصة في حلول التوريد والخدمات اللوجستية للمنظمات الدولية والجهات الحكومية والشركات والقطاع الخاص.',
    phone: '+967-773995695',
    generalEmail: 'info@flowlines.pro',
    procurementEmail: 'crm@flowlines.pro',
    websiteUrl: 'https://flowlines.pro',
    headquartersAddressEn: 'Khormaksar, Aden, Yemen',
    headquartersAddressAr: 'اليمن – عدن – خور مكسر',
    branches: [
      {
        cityEn: 'Khormaksar, Aden',
        cityAr: 'عدن – خور مكسر',
        countryEn: 'Yemen (HQ)',
        countryAr: 'اليمن (المقر الرئيسي)',
      },
    ],
    socialLinks: {},
    copyrightTextEn: '© 2027 FLOW LINES. All rights reserved. Supply Solutions & Logistics Services.',
    copyrightTextAr: '© 2027 فلو لاينز. جميع الحقوق محفوظة. حلول الإمداد والخدمات اللوجستية.',
    poweredByTextEn: 'flowlines.pro · ceo@flowlines.pro · crm@flowlines.pro · info@flowlines.pro',
    poweredByTextAr: 'flowlines.pro · ceo@flowlines.pro · crm@flowlines.pro · info@flowlines.pro',
  },
};
