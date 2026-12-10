import React, { useState, useEffect } from 'react';
import { HomeModulesRegistry, ModuleId } from '../../types/modules';
import { INITIAL_MODULES_CONFIG } from '../../data/initialModules';
import { useAuth } from '../../context/AuthContext';
import { fetchPublicSiteConfig, savePublicSiteConfig } from '../../services/firestoreSync';
import {
  Save,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Sparkles,
  Layers,
  Sliders,
  Type,
  User,
  Package,
  Award,
  Grid,
  BookOpen,
  HelpCircle,
  Phone,
  Layout,
  Plus,
  Trash2,
  CheckCircle2,
  RefreshCw,
  ExternalLink,
  MessageSquare,
  Star,
  Upload,
  Globe,
} from 'lucide-react';

interface HomePageCustomizerProps {
  onNotification: (msg: string) => void;
  onPreviewHome?: () => void;
  adminLang?: 'ar' | 'en';
}

const IMAGE_PRESETS = [
  { label: 'اللوجستيات العالمية | Global Logistics', url: '/src/assets/images/hero_global_logistics_1793843606919.jpg' },
  { label: 'الشحن متعدد الوسائط | Multimodal Freight', url: '/src/assets/images/multimodal_freight_1793843609104.jpg' },
  { label: 'الطاقة الشمسية | Solar Energy', url: '/src/assets/images/solar_clean_energy_1793843608190.jpg' },
  { label: 'التكييف وسلاسل التبريد | HVAC & Cold Chain', url: '/src/assets/images/hvac_tech_engineer_1795908993507.jpg' },
  { label: 'التوريد المؤسسي | Institutional Supplies', url: '/src/assets/images/institutional_supplies_flatlay_1795908992364.jpg' },
  { label: 'الشعار الرسمي | Official Logo', url: '/assets/aistudio/20261210_100622______6a343978.png' },
];

export const HomePageCustomizer: React.FC<HomePageCustomizerProps> = ({
  onNotification,
  onPreviewHome,
  adminLang = 'ar',
}) => {
  const { getAuthHeaders } = useAuth();
  const language = adminLang;
  const isRtl = adminLang === 'ar';
  const [config, setConfig] = useState<HomeModulesRegistry>(INITIAL_MODULES_CONFIG);
  const [activeModuleId, setActiveModuleId] = useState<ModuleId>('header_hero');
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleImageFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    onLoaded: (dataUrl: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1500000) {
      onNotification(
        isRtl
          ? 'حجم الصورة يجب ألا يتجاوز 1.5 ميجابايت.'
          : 'Image size must be under 1.5 MB.'
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onLoaded(reader.result);
        onNotification(isRtl ? 'تم تحميل الصورة بنجاح — تذكر الضغط على حفظ.' : 'Image loaded — remember to Save.');
      }
    };
    reader.readAsDataURL(file);
  };

  // AI Content Generator helper state
  const [showAiModal, setShowAiModal] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiType, setAiType] = useState('hero');
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<{ en: string; ar: string; img?: string } | null>(null);

  const fetchModules = async () => {
    setLoading(true);
    try {
      const cloudModules = await fetchPublicSiteConfig<HomeModulesRegistry>('homeModules');
      if (cloudModules && cloudModules.modulesOrder) {
        setConfig(cloudModules);
        setLoading(false);
        return;
      }
      const res = await fetch('/api/modules');
      if (res.ok) {
        const data = await res.json();
        if (data.modules && data.modules.modulesOrder) {
          setConfig(data.modules);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchModules();
  }, []);

  const saveAll = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/modules', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ modules: config }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to save modules');
      }
      await savePublicSiteConfig('homeModules', config);
      onNotification(
        isRtl
          ? 'تم حفظ إعدادات وترتيب موديولات الصفحة الرئيسية بنجاح في قاعدة البيانات السحابية.'
          : 'Homepage module configuration saved to cloud database successfully.'
      );
    } catch (err: any) {
      console.error(err);
      onNotification(
        isRtl
          ? `خطأ أثناء الحفظ: ${err?.message || 'تحقق من الصلاحيات'}`
          : `Error saving module configuration: ${err?.message || 'Permission error'}`
      );
    } finally {
      setSaving(false);
    }
  };

  // Reordering helpers
  const moveModule = (index: number, direction: 'up' | 'down') => {
    const list = [...config.modulesOrder];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= list.length) return;

    const temp = list[index];
    list[index] = list[targetIndex];
    list[targetIndex] = temp;

    // re-assign sequential order numbers
    const updated = list.map((item, idx) => ({ ...item, order: idx + 1 }));
    setConfig({ ...config, modulesOrder: updated });
  };

  const toggleModuleVisibility = (id: ModuleId) => {
    const updated = config.modulesOrder.map((item) =>
      item.id === id ? { ...item, enabled: !item.enabled } : item
    );
    setConfig({ ...config, modulesOrder: updated });
  };

  const runAiGenerator = async () => {
    setAiGenerating(true);
    setAiError(null);
    setAiResult(null);
    try {
      const res = await fetch('/api/ai/generate-content', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ prompt: aiPrompt, type: aiType, language }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || (isRtl ? 'تعذر توليد المحتوى عبر Gemini.' : 'AI generation failed.'));
      }
      setAiResult({
        en: data.resultEn,
        ar: data.resultAr,
        img: data.suggestedImagePrompt,
      });
    } catch (err: any) {
      setAiError(err?.message || 'AI request error');
    } finally {
      setAiGenerating(false);
    }
  };

  const sortedModules = [...config.modulesOrder].sort((a, b) => a.order - b.order);

  const MODULE_METADATA: Record<
    ModuleId,
    { titleEn: string; titleAr: string; icon: React.ReactNode; desc: string }
  > = {
    header_hero: {
      titleEn: '1. Header & Collapsing Hero',
      titleAr: '١. الهيدر والهيرو القابل للطي',
      icon: <Layout className="w-4 h-4 text-[#2877B8]" />,
      desc: 'Top expansive hero with logo, titles, and auto-transformation to sticky navbar on scroll.',
    },
    cinematic_slider: {
      titleEn: '2. Cinematic Vertical/Responsive Slider',
      titleAr: '٢. السلايدر السينمائي التفاعلي',
      icon: <Sliders className="w-4 h-4 text-[#149D96]" />,
      desc: 'Mobile-first vertical cinematic slideshow with time progress bar and arrow controls.',
    },
    ticker_marquee: {
      titleEn: '3. Categorized Ticker Marquee',
      titleAr: '٣. الشريط النصي المتحرك والتصنيفات',
      icon: <Type className="w-4 h-4 text-[#D99A3B]" />,
      desc: 'Continuous moving announcement strip with categorized icons (news, offers, slogans).',
    },
    about_directorial: {
      titleEn: '4. About Us & Directorial Card',
      titleAr: '٤. من نحن وكلمة الإدارة التنفيذية',
      icon: <User className="w-4 h-4 text-purple-400" />,
      desc: 'Director photo, executive quote, Goal/Vision/Mission accordion, and downloadable PDF profile.',
    },
    services_carousel: {
      titleEn: '5. Services & Card #13 Requisitions',
      titleAr: '٥. خدماتنا والبطاقة رقم ١٣ المخصصة',
      icon: <Package className="w-4 h-4 text-sky-400" />,
      desc: 'Interactive 12 services carousel plus Card #13 for special custom sourcing and BOQ intake.',
    },
    featured_promotions: {
      titleEn: '6. Featured Promotions & Corridors',
      titleAr: '٦. العروض المميزة وباقات التوريد',
      icon: <Grid className="w-4 h-4 text-amber-400" />,
      desc: 'Configurable promotion layouts (triple split, quad grid, double) with direct CTA links.',
    },
    testimonials_carousel: {
      titleEn: '7. Testimonials & Public Submissions',
      titleAr: '٧. شهادات التقدير وآراء العملاء',
      icon: <Award className="w-4 h-4 text-emerald-400" />,
      desc: 'Customer feedback carousel with star ratings and a submission form requiring admin approval.',
    },
    brand_partners: {
      titleEn: '8. Brand Partners & Clients Carousel',
      titleAr: '٨. العلامات التجارية وشركاء النجاح',
      icon: <Award className="w-4 h-4 text-indigo-400" />,
      desc: 'Smooth sliding brand logos with color/grayscale modes and optional ratings.',
    },
    blog_feed: {
      titleEn: '9. Blog & Technical Knowledge Feed',
      titleAr: '٩. المدونة والدراسات الفنية',
      icon: <BookOpen className="w-4 h-4 text-blue-400" />,
      desc: 'Articles feed with category filters and in-app reader modal for procurement studies.',
    },
    faq_accordion: {
      titleEn: '10. FAQ & Knowledge Base',
      titleAr: '١٠. الأسئلة الشائعة والأجوبة',
      icon: <HelpCircle className="w-4 h-4 text-teal-400" />,
      desc: 'Categorized accordion addressing bills of quantities, Incoterms, and inspection protocols.',
    },
    contact_omnichannel: {
      titleEn: '11. Omnichannel Contact Desk',
      titleAr: '١١. قنوات التواصل ومكتب العمليات',
      icon: <Phone className="w-4 h-4 text-rose-400" />,
      desc: 'WhatsApp Business, Messenger, direct phone, and direct database message dispatch form.',
    },
    footer_module: {
      titleEn: '12. Global Enterprise Footer',
      titleAr: '١٢. الفوتر الشامل والشبكات الاجتماعية',
      icon: <Layers className="w-4 h-4 text-slate-400" />,
      desc: 'Full corporate coordinates, regional hubs, social networks, legal pages, and copyright.',
    },
  };

  return (
    <div className="space-y-6 text-xs text-[#17212B] dark:text-[#E3E8ED]">
      {/* Top Banner with Save and AI Generator Button */}
      <div className="p-4 sm:p-6 rounded-xl bg-white dark:bg-[#17283D] border border-[#E3E8ED] dark:border-[#243A56] flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-wider text-[#149D96] font-bold">
            {isRtl ? 'منظومة إدارة المحتوى الشاملة للموديولات' : 'Enterprise Modular CMS Architecture'}
          </span>
          <h2 className="text-lg sm:text-xl font-bold text-[#101C2C] dark:text-white mt-0.5">
            {isRtl ? 'تخصيص الصفحة الرئيسية (Home Page Customizer)' : 'Homepage Layout & Content Customizer'}
          </h2>
          <p className="text-slate-500 dark:text-slate-400 text-xs">
            {isRtl
              ? 'تحكم في ترتيب وإظهار وتفاصيل جميع موديولات الصفحة الرئيسية الـ 12 مع الحفظ المباشر.'
              : 'Reorder, toggle visibility, and customize rich content across all 12 modules.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onPreviewHome && (
            <button
              type="button"
              onClick={onPreviewHome}
              className="px-3.5 py-2 rounded-lg bg-slate-100 dark:bg-[#101C2C] hover:bg-slate-200 dark:hover:bg-[#101C2C]/80 text-[#101C2C] dark:text-white border border-[#E3E8ED] dark:border-[#243A56] font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Globe className="w-4 h-4 text-[#2877B8]" />
              <span>{isRtl ? 'عرض التعديلات على الرئيسية' : 'View Live Homepage'}</span>
            </button>
          )}

          <button
            onClick={() => setShowAiModal(true)}
            className="px-3.5 py-2 rounded-lg bg-[#149D96]/15 hover:bg-[#149D96]/25 text-[#149D96] dark:text-[#5EEAD4] border border-[#149D96]/40 font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            <span>{isRtl ? 'مساعد الذكاء الاصطناعي للمحتوى' : 'AI Content Assistant'}</span>
          </button>

          <button
            onClick={saveAll}
            disabled={saving}
            className="px-5 py-2 rounded-lg bg-[#2877B8] hover:bg-[#1F649E] text-white font-semibold flex items-center gap-2 cursor-pointer transition-all shadow-md active:scale-98"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? (isRtl ? 'جارٍ الحفظ...' : 'Saving...') : isRtl ? 'حفظ كافة التغييرات' : 'Save All Changes'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Modules Reordering & Visibility Manager */}
        <div className="lg:col-span-4 p-4 rounded-xl bg-white dark:bg-[#17283D] border border-[#E3E8ED] dark:border-[#243A56] shadow-xs space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-[#E3E8ED] dark:border-[#243A56]">
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700 dark:text-slate-300">
              {isRtl ? 'ترتيب وحالة الموديولات' : 'Module Sequence & Visibility'}
            </h3>
            <span className="font-mono text-[11px] text-slate-400">
              12 {isRtl ? 'موديول' : 'Modules'}
            </span>
          </div>

          <div className="space-y-2">
            {sortedModules.map((item, index) => {
              const meta = MODULE_METADATA[item.id];
              const isSelected = activeModuleId === item.id;

              return (
                <div
                  key={item.id}
                  onClick={() => setActiveModuleId(item.id)}
                  className={`p-2.5 rounded-lg border flex items-center justify-between gap-2 cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-[#2877B8]/10 dark:bg-[#2877B8]/20 border-[#2877B8] shadow-xs'
                      : 'bg-slate-50 dark:bg-[#101C2C] border-[#E3E8ED] dark:border-[#243A56] hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2.5 truncate">
                    <span className="font-mono text-[11px] font-bold text-slate-400">
                      0{index + 1}
                    </span>
                    {meta?.icon}
                    <span className="font-semibold truncate">
                      {language === 'ar' ? meta?.titleAr : meta?.titleEn}
                    </span>
                  </div>

                  {/* Actions: Visibility Toggle & Up/Down Arrows */}
                  <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => toggleModuleVisibility(item.id)}
                      className={`p-1 rounded cursor-pointer ${
                        item.enabled ? 'text-emerald-500 hover:bg-emerald-500/10' : 'text-slate-400 hover:bg-slate-400/10'
                      }`}
                      title={item.enabled ? 'Enabled' : 'Hidden'}
                    >
                      {item.enabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    </button>

                    <button
                      disabled={index === 0}
                      onClick={() => moveModule(index, 'up')}
                      className="p-1 rounded text-slate-400 hover:text-black dark:hover:text-white disabled:opacity-30 cursor-pointer"
                      title="Move Up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>

                    <button
                      disabled={index === sortedModules.length - 1}
                      onClick={() => moveModule(index, 'down')}
                      className="p-1 rounded text-slate-400 hover:text-black dark:hover:text-white disabled:opacity-30 cursor-pointer"
                      title="Move Down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Detailed Controls for the Selected Active Module */}
        <div className="lg:col-span-8 p-6 rounded-xl bg-white dark:bg-[#17283D] border border-[#E3E8ED] dark:border-[#243A56] shadow-xs space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-[#E3E8ED] dark:border-[#243A56]">
            <div>
              <span className="font-mono text-[11px] text-[#2877B8] font-bold uppercase">
                {isRtl ? 'تحرير محتوى الموديول النشط' : 'Editing Active Module'}
              </span>
              <h3 className="text-base font-bold text-[#101C2C] dark:text-white mt-0.5">
                {language === 'ar' ? MODULE_METADATA[activeModuleId]?.titleAr : MODULE_METADATA[activeModuleId]?.titleEn}
              </h3>
            </div>
            <span className="text-[11px] text-slate-400 font-mono">
              ID: {activeModuleId}
            </span>
          </div>

          {/* 1. HEADER & HERO MODULE CONTROLS */}
          {activeModuleId === 'header_hero' && (
            <div className="space-y-4">
              <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/30 text-[11px] text-blue-700 dark:text-blue-300">
                <strong>{isRtl ? 'المقاسات الموصى بها لصورة الخلفية:' : 'Recommended Dimensions:'}</strong>{' '}
                {config.header_hero.recommendedDimensions}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium mb-1">{isRtl ? 'رابط الشعار الرسمي أو رفع ملف' : 'Logo Asset URL or Upload'}</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={config.header_hero.logoUrl}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          header_hero: { ...config.header_hero, logoUrl: e.target.value },
                        })
                      }
                      className="flex-1 px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                    />
                    <label className="px-2.5 py-2 rounded bg-slate-100 dark:bg-[#101C2C] border border-[#E3E8ED] dark:border-[#243A56] cursor-pointer flex items-center gap-1 shrink-0 hover:border-[#2877B8]">
                      <Upload className="w-3.5 h-3.5 text-[#2877B8]" />
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          handleImageFileUpload(e, (dataUrl) =>
                            setConfig((prev) => ({
                              ...prev,
                              header_hero: { ...prev.header_hero, logoUrl: dataUrl },
                            }))
                          )
                        }
                      />
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block font-medium mb-1">{isRtl ? 'رابط صورة الخلفية للهيرو أو رفع ملف' : 'Hero Background URL or Upload'}</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={config.header_hero.bgImageUrl}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          header_hero: { ...config.header_hero, bgImageUrl: e.target.value },
                        })
                      }
                      className="flex-1 px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                    />
                    <label className="px-2.5 py-2 rounded bg-slate-100 dark:bg-[#101C2C] border border-[#E3E8ED] dark:border-[#243A56] cursor-pointer flex items-center gap-1 shrink-0 hover:border-[#2877B8]">
                      <Upload className="w-3.5 h-3.5 text-[#149D96]" />
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          handleImageFileUpload(e, (dataUrl) =>
                            setConfig((prev) => ({
                              ...prev,
                              header_hero: { ...prev.header_hero, bgImageUrl: dataUrl },
                            }))
                          )
                        }
                      />
                    </label>
                  </div>
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {IMAGE_PRESETS.slice(0, 5).map((preset) => (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() =>
                          setConfig({
                            ...config,
                            header_hero: { ...config.header_hero, bgImageUrl: preset.url },
                          })
                        }
                        className="px-1.5 py-0.5 text-[10px] rounded bg-slate-100 dark:bg-[#101C2C] border border-[#E3E8ED] dark:border-[#243A56] hover:border-[#2877B8] cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <label className="inline-flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={config.header_hero.enableCollapsingOnScroll !== false}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      header_hero: { ...config.header_hero, enableCollapsingOnScroll: e.target.checked },
                    })
                  }
                />
                <span className="font-medium">
                  {isRtl ? 'تفعيل تحول الهيدر إلى شريط علوي ثابت عند التمرير لأسفل' : 'Collapse hero into sticky navbar on scroll'}
                </span>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium mb-1">{isRtl ? 'اسم المنشأة (إنجليزي)' : 'Facility Name (EN)'}</label>
                  <input
                    type="text"
                    value={config.header_hero.facilityNameEn}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        header_hero: { ...config.header_hero, facilityNameEn: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                  />
                </div>

                <div>
                  <label className="block font-medium mb-1">{isRtl ? 'اسم المنشأة (عربي)' : 'Facility Name (AR)'}</label>
                  <input
                    type="text"
                    dir="rtl"
                    value={config.header_hero.facilityNameAr}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        header_hero: { ...config.header_hero, facilityNameAr: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium mb-1">{isRtl ? 'السلوجون الرسمي (إنجليزي)' : 'Slogan (EN)'}</label>
                  <input
                    type="text"
                    value={config.header_hero.sloganEn}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        header_hero: { ...config.header_hero, sloganEn: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                  />
                </div>

                <div>
                  <label className="block font-medium mb-1">{isRtl ? 'السلوجون الرسمي (عربي)' : 'Slogan (AR)'}</label>
                  <input
                    type="text"
                    dir="rtl"
                    value={config.header_hero.sloganAr}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        header_hero: { ...config.header_hero, sloganAr: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium mb-1">{isRtl ? 'العنوان الترحيبي الرئيسي (إنجليزي)' : 'Main Welcome Heading (EN)'}</label>
                  <input
                    type="text"
                    value={config.header_hero.mainTitleEn}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        header_hero: { ...config.header_hero, mainTitleEn: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                  />
                </div>

                <div>
                  <label className="block font-medium mb-1">{isRtl ? 'العنوان الترحيبي الرئيسي (عربي)' : 'Main Welcome Heading (AR)'}</label>
                  <input
                    type="text"
                    dir="rtl"
                    value={config.header_hero.mainTitleAr}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        header_hero: { ...config.header_hero, mainTitleAr: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium mb-1">{isRtl ? 'الفقرة الفرعية (إنجليزي)' : 'Subtitle (EN)'}</label>
                  <textarea
                    rows={3}
                    value={config.header_hero.subtitleEn}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        header_hero: { ...config.header_hero, subtitleEn: e.target.value },
                      })
                    }
                    className="w-full p-2.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                  ></textarea>
                </div>

                <div>
                  <label className="block font-medium mb-1">{isRtl ? 'الفقرة الفرعية (عربي)' : 'Subtitle (AR)'}</label>
                  <textarea
                    rows={3}
                    dir="rtl"
                    value={config.header_hero.subtitleAr}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        header_hero: { ...config.header_hero, subtitleAr: e.target.value },
                      })
                    }
                    className="w-full p-2.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                  ></textarea>
                </div>
              </div>
            </div>
          )}

          {/* 2. CINEMATIC SLIDER MODULE CONTROLS */}
          {activeModuleId === 'cinematic_slider' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-sm text-[#149D96]">
                    {isRtl ? 'إدارة شرائح السلايدر السينمائي' : 'Cinematic Slides Management'}
                  </h4>
                  <p className="text-slate-500 text-[11px]">
                    {isRtl ? 'مقاس الشرائح مهيأ للموبايل أولاً وجميع الشاشات.' : 'Mobile-first vertical and widescreen slides.'}
                  </p>
                </div>

                <button
                  onClick={() => {
                    const newSlide = {
                      id: `slide-${Date.now()}`,
                      titleEn: 'New Supply Corridor',
                      titleAr: 'ممر توريد لوجستي جديد',
                      subtitleEn: 'Operational freight and specialized procurement package.',
                      subtitleAr: 'حزمة توريد متخصصة مع مسارات الشحن الميدانية المعتمدة.',
                      bgImageUrl: '/src/assets/images/hero_global_logistics_1793843606919.jpg',
                      ctaTextEn: 'Inquire',
                      ctaTextAr: 'طلب تسعيرة',
                      ctaLink: 'quote',
                    };
                    setConfig({
                      ...config,
                      cinematic_slider: {
                        ...config.cinematic_slider,
                        slides: [...config.cinematic_slider.slides, newSlide],
                      },
                    });
                  }}
                  className="px-3 py-1.5 rounded bg-[#149D96] text-white font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isRtl ? 'إضافة شريحة جديدة' : 'Add New Slide'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-lg bg-slate-50 dark:bg-[#101C2C] border border-[#E3E8ED] dark:border-[#243A56]">
                <div>
                  <label className="block font-medium mb-1">{isRtl ? 'نسبة عرض السلايدر' : 'Slider Aspect Ratio'}</label>
                  <select
                    value={config.cinematic_slider.aspectRatio}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        cinematic_slider: {
                          ...config.cinematic_slider,
                          aspectRatio: e.target.value as any,
                        },
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                  >
                    <option value="mobile_vertical">{isRtl ? 'عمودي للجوال أولاً (4:5)' : 'Mobile Vertical First (4:5)'}</option>
                    <option value="responsive">{isRtl ? 'متجاوب ذكي (موبايل + ويب)' : 'Smart Responsive (Mobile Portrait + Widescreen)'}</option>
                    <option value="standard_16_9">{isRtl ? 'سينمائي عريض (16:9)' : 'Standard Widescreen (16:9)'}</option>
                  </select>
                </div>

                <div>
                  <label className="block font-medium mb-1">{isRtl ? 'مدة عرض كل شريحة (مللي ثانية)' : 'Slide Duration (ms)'}</label>
                  <input
                    type="number"
                    min={3000}
                    step={500}
                    value={config.cinematic_slider.autoplayDurationMs}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        cinematic_slider: {
                          ...config.cinematic_slider,
                          autoplayDurationMs: Number(e.target.value) || 6500,
                        },
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                  />
                </div>
              </div>

              {/* Slides List */}
              <div className="space-y-4">
                {config.cinematic_slider.slides.map((slide, idx) => (
                  <div
                    key={slide.id}
                    className="p-4 rounded-xl border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C] space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-xs text-[#2877B8]">
                        Slide #{idx + 1}
                      </span>
                      {config.cinematic_slider.slides.length > 1 && (
                        <button
                          onClick={() => {
                            const updated = config.cinematic_slider.slides.filter((_, i) => i !== idx);
                            setConfig({
                              ...config,
                              cinematic_slider: { ...config.cinematic_slider, slides: updated },
                            });
                          }}
                          className="text-red-500 hover:text-red-700 p-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-slate-500 mb-1">{isRtl ? 'العنوان (إنجليزي)' : 'Title (EN)'}</label>
                        <input
                          type="text"
                          value={slide.titleEn}
                          onChange={(e) => {
                            const updated = [...config.cinematic_slider.slides];
                            updated[idx] = { ...updated[idx], titleEn: e.target.value };
                            setConfig({
                              ...config,
                              cinematic_slider: { ...config.cinematic_slider, slides: updated },
                            });
                          }}
                          className="w-full px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-500 mb-1">{isRtl ? 'العنوان (عربي)' : 'Title (AR)'}</label>
                        <input
                          type="text"
                          dir="rtl"
                          value={slide.titleAr}
                          onChange={(e) => {
                            const updated = [...config.cinematic_slider.slides];
                            updated[idx] = { ...updated[idx], titleAr: e.target.value };
                            setConfig({
                              ...config,
                              cinematic_slider: { ...config.cinematic_slider, slides: updated },
                            });
                          }}
                          className="w-full px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-slate-500 mb-1">{isRtl ? 'الوصف الفرعي (إنجليزي)' : 'Subtitle (EN)'}</label>
                        <textarea
                          rows={2}
                          value={slide.subtitleEn}
                          onChange={(e) => {
                            const updated = [...config.cinematic_slider.slides];
                            updated[idx] = { ...updated[idx], subtitleEn: e.target.value };
                            setConfig({
                              ...config,
                              cinematic_slider: { ...config.cinematic_slider, slides: updated },
                            });
                          }}
                          className="w-full px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-500 mb-1">{isRtl ? 'الوصف الفرعي (عربي)' : 'Subtitle (AR)'}</label>
                        <textarea
                          rows={2}
                          dir="rtl"
                          value={slide.subtitleAr}
                          onChange={(e) => {
                            const updated = [...config.cinematic_slider.slides];
                            updated[idx] = { ...updated[idx], subtitleAr: e.target.value };
                            setConfig({
                              ...config,
                              cinematic_slider: { ...config.cinematic_slider, slides: updated },
                            });
                          }}
                          className="w-full px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-slate-500 mb-1">{isRtl ? 'نص الزر (EN)' : 'CTA Label (EN)'}</label>
                        <input
                          type="text"
                          value={slide.ctaTextEn}
                          onChange={(e) => {
                            const updated = [...config.cinematic_slider.slides];
                            updated[idx] = { ...updated[idx], ctaTextEn: e.target.value };
                            setConfig({
                              ...config,
                              cinematic_slider: { ...config.cinematic_slider, slides: updated },
                            });
                          }}
                          className="w-full px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-500 mb-1">{isRtl ? 'نص الزر (AR)' : 'CTA Label (AR)'}</label>
                        <input
                          type="text"
                          dir="rtl"
                          value={slide.ctaTextAr}
                          onChange={(e) => {
                            const updated = [...config.cinematic_slider.slides];
                            updated[idx] = { ...updated[idx], ctaTextAr: e.target.value };
                            setConfig({
                              ...config,
                              cinematic_slider: { ...config.cinematic_slider, slides: updated },
                            });
                          }}
                          className="w-full px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-500 mb-1">{isRtl ? 'رابط الانتقال (مثل quote أو services)' : 'Target Route (e.g. quote)'}</label>
                        <input
                          type="text"
                          value={slide.ctaLink}
                          onChange={(e) => {
                            const updated = [...config.cinematic_slider.slides];
                            updated[idx] = { ...updated[idx], ctaLink: e.target.value };
                            setConfig({
                              ...config,
                              cinematic_slider: { ...config.cinematic_slider, slides: updated },
                            });
                          }}
                          className="w-full px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-slate-500 mb-1">{isRtl ? 'صورة خلفية الشريحة (رابط أو رفع من الجهاز)' : 'Background Image URL or Upload'}</label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={slide.bgImageUrl}
                          onChange={(e) => {
                            const updated = [...config.cinematic_slider.slides];
                            updated[idx] = { ...updated[idx], bgImageUrl: e.target.value };
                            setConfig({
                              ...config,
                              cinematic_slider: { ...config.cinematic_slider, slides: updated },
                            });
                          }}
                          className="flex-1 px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                        />
                        <label className="px-2.5 py-1.5 rounded bg-white dark:bg-[#17283D] border border-[#E3E8ED] dark:border-[#243A56] cursor-pointer flex items-center gap-1 shrink-0 hover:border-[#149D96]">
                          <Upload className="w-3.5 h-3.5 text-[#149D96]" />
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) =>
                              handleImageFileUpload(e, (dataUrl) => {
                                const updated = [...config.cinematic_slider.slides];
                                updated[idx] = { ...updated[idx], bgImageUrl: dataUrl };
                                setConfig((prev) => ({
                                  ...prev,
                                  cinematic_slider: { ...prev.cinematic_slider, slides: updated },
                                }));
                              })
                            }
                          />
                        </label>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 3. TICKER MARQUEE CONTROLS */}
          {activeModuleId === 'ticker_marquee' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-sm text-[#D99A3B]">
                  {isRtl ? 'إدارة بنود الشريط النصي المتحرك' : 'Ticker Marquee Items'}
                </h4>
                <button
                  onClick={() => {
                    const newItem = {
                      id: `tick-${Date.now()}`,
                      textEn: 'New operational announcement',
                      textAr: 'إعلان تشغيلي جديد لمسارات التوريد والشحن',
                      category: 'announcement' as const,
                    };
                    setConfig({
                      ...config,
                      ticker_marquee: {
                        ...config.ticker_marquee,
                        items: [...config.ticker_marquee.items, newItem],
                      },
                    });
                  }}
                  className="px-3 py-1.5 rounded bg-[#D99A3B] text-slate-950 font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isRtl ? 'إضافة بند للشريط' : 'Add Ticker Item'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-lg bg-slate-50 dark:bg-[#101C2C] border border-[#E3E8ED] dark:border-[#243A56]">
                <div>
                  <label className="block font-medium mb-1">{isRtl ? 'سرعة الشريط (ثوانٍ للدورة)' : 'Marquee Speed (seconds)'}</label>
                  <input
                    type="number"
                    min={12}
                    max={90}
                    value={config.ticker_marquee.speedSeconds}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        ticker_marquee: {
                          ...config.ticker_marquee,
                          speedSeconds: Number(e.target.value) || 34,
                        },
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">{isRtl ? 'اتجاه الحركة' : 'Scroll Direction'}</label>
                  <select
                    value={config.ticker_marquee.direction}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        ticker_marquee: {
                          ...config.ticker_marquee,
                          direction: e.target.value as 'rtl' | 'ltr',
                        },
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                  >
                    <option value="rtl">{isRtl ? 'من اليسار إلى اليمين (RTL عربي)' : 'Left to Right (RTL Arabic flow)'}</option>
                    <option value="ltr">{isRtl ? 'من اليمين إلى اليسار (LTR إنجليزي)' : 'Right to Left (LTR Standard)'}</option>
                  </select>
                </div>
              </div>

              <div className="space-y-3">
                {config.ticker_marquee.items.map((item, idx) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-lg border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C] space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <select
                        value={item.category}
                        onChange={(e) => {
                          const updated = [...config.ticker_marquee.items];
                          updated[idx] = { ...updated[idx], category: e.target.value as any };
                          setConfig({
                            ...config,
                            ticker_marquee: { ...config.ticker_marquee, items: updated },
                          });
                        }}
                        className="px-2 py-1 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D] font-mono text-[11px]"
                      >
                        <option value="news">أخبار (News)</option>
                        <option value="special_offer">عرض مميز (Special Offer)</option>
                        <option value="announcement">إعلان (Announcement)</option>
                        <option value="marketing">رسالة تسويقية (Marketing)</option>
                        <option value="general">بلا تصنيف (General)</option>
                      </select>

                      <input
                        type="text"
                        placeholder="Target route (e.g. quote)"
                        value={item.link || ''}
                        onChange={(e) => {
                          const updated = [...config.ticker_marquee.items];
                          updated[idx] = { ...updated[idx], link: e.target.value };
                          setConfig({
                            ...config,
                            ticker_marquee: { ...config.ticker_marquee, items: updated },
                          });
                        }}
                        className="w-36 px-2 py-1 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D] text-[11px]"
                      />

                      {config.ticker_marquee.items.length > 1 && (
                        <button
                          onClick={() => {
                            const updated = config.ticker_marquee.items.filter((_, i) => i !== idx);
                            setConfig({
                              ...config,
                              ticker_marquee: { ...config.ticker_marquee, items: updated },
                            });
                          }}
                          className="text-red-500 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="Text (EN)"
                        value={item.textEn}
                        onChange={(e) => {
                          const updated = [...config.ticker_marquee.items];
                          updated[idx] = { ...updated[idx], textEn: e.target.value };
                          setConfig({
                            ...config,
                            ticker_marquee: { ...config.ticker_marquee, items: updated },
                          });
                        }}
                        className="w-full px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                      />
                      <input
                        type="text"
                        dir="rtl"
                        placeholder="النص (عربي)"
                        value={item.textAr}
                        onChange={(e) => {
                          const updated = [...config.ticker_marquee.items];
                          updated[idx] = { ...updated[idx], textAr: e.target.value };
                          setConfig({
                            ...config,
                            ticker_marquee: { ...config.ticker_marquee, items: updated },
                          });
                        }}
                        className="w-full px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. ABOUT & DIRECTORIAL CARD CONTROLS */}
          {activeModuleId === 'about_directorial' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">{isRtl ? 'عنوان القسم (إنجليزي)' : 'Section Heading (EN)'}</label>
                  <input
                    type="text"
                    value={config.about_directorial.headingEn}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        about_directorial: { ...config.about_directorial, headingEn: e.target.value },
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">{isRtl ? 'عنوان القسم (عربي)' : 'Section Heading (AR)'}</label>
                  <input
                    type="text"
                    dir="rtl"
                    value={config.about_directorial.headingAr}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        about_directorial: { ...config.about_directorial, headingAr: e.target.value },
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">{isRtl ? 'اسم المدير / الإدارة (EN)' : 'Director Name (EN)'}</label>
                  <input
                    type="text"
                    value={config.about_directorial.directorNameEn}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        about_directorial: { ...config.about_directorial, directorNameEn: e.target.value },
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">{isRtl ? 'اسم المدير / الإدارة (AR)' : 'Director Name (AR)'}</label>
                  <input
                    type="text"
                    dir="rtl"
                    value={config.about_directorial.directorNameAr}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        about_directorial: { ...config.about_directorial, directorNameAr: e.target.value },
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">{isRtl ? 'الصفة / الموقع (EN)' : 'Title / Location (EN)'}</label>
                  <input
                    type="text"
                    value={config.about_directorial.directorTitleEn}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        about_directorial: { ...config.about_directorial, directorTitleEn: e.target.value },
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">{isRtl ? 'الصفة / الموقع (AR)' : 'Title / Location (AR)'}</label>
                  <input
                    type="text"
                    dir="rtl"
                    value={config.about_directorial.directorTitleAr}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        about_directorial: { ...config.about_directorial, directorTitleAr: e.target.value },
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">{isRtl ? 'صورة المدير (رابط أو رفع)' : 'Director Photo URL or Upload'}</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="https://... or upload"
                      value={config.about_directorial.directorPhotoUrl}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          about_directorial: { ...config.about_directorial, directorPhotoUrl: e.target.value },
                        })
                      }
                      className="flex-1 px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                    />
                    <label className="px-2.5 py-1.5 rounded bg-slate-100 dark:bg-[#101C2C] border border-[#E3E8ED] dark:border-[#243A56] cursor-pointer flex items-center gap-1 shrink-0">
                      <Upload className="w-3.5 h-3.5 text-[#2877B8]" />
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          handleImageFileUpload(e, (dataUrl) =>
                            setConfig((prev) => ({
                              ...prev,
                              about_directorial: { ...prev.about_directorial, directorPhotoUrl: dataUrl },
                            }))
                          )
                        }
                      />
                    </label>
                  </div>
                </div>
                <div>
                  <label className="block font-medium mb-1">{isRtl ? 'رابط ملف البروفايل (PDF)' : 'Profile PDF URL'}</label>
                  <input
                    type="text"
                    value={config.about_directorial.profilePdfUrl}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        about_directorial: { ...config.about_directorial, profilePdfUrl: e.target.value },
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">{isRtl ? 'كلمة الإدارة (EN)' : 'Executive Quote (EN)'}</label>
                  <textarea
                    rows={3}
                    value={config.about_directorial.directorStatementEn}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        about_directorial: { ...config.about_directorial, directorStatementEn: e.target.value },
                      })
                    }
                    className="w-full p-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">{isRtl ? 'كلمة الإدارة (AR)' : 'Executive Quote (AR)'}</label>
                  <textarea
                    rows={3}
                    dir="rtl"
                    value={config.about_directorial.directorStatementAr}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        about_directorial: { ...config.about_directorial, directorStatementAr: e.target.value },
                      })
                    }
                    className="w-full p-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-[#E3E8ED] dark:border-[#243A56]">
                <span className="font-bold text-slate-600 dark:text-slate-300 block">
                  {isRtl ? 'الركائز والأهداف (الهدف / الرؤية / الرسالة / المرونة)' : 'Strategic Pillars (Reliability / Vision / Mission / Flexibility)'}
                </span>
                {(config.about_directorial.accordionItems || []).map((acc, idx) => (
                  <div key={acc.id} className="p-3 rounded-lg bg-slate-50 dark:bg-[#101C2C] border border-[#E3E8ED] dark:border-[#243A56] grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={acc.titleEn}
                      onChange={(e) => {
                        const updated = [...config.about_directorial.accordionItems];
                        updated[idx] = { ...updated[idx], titleEn: e.target.value };
                        setConfig({
                          ...config,
                          about_directorial: { ...config.about_directorial, accordionItems: updated },
                        });
                      }}
                      placeholder="Pillar Title (EN)"
                      className="px-2 py-1 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D] font-bold"
                    />
                    <input
                      type="text"
                      dir="rtl"
                      value={acc.titleAr}
                      onChange={(e) => {
                        const updated = [...config.about_directorial.accordionItems];
                        updated[idx] = { ...updated[idx], titleAr: e.target.value };
                        setConfig({
                          ...config,
                          about_directorial: { ...config.about_directorial, accordionItems: updated },
                        });
                      }}
                      placeholder="عنوان الركيزة (AR)"
                      className="px-2 py-1 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D] font-bold"
                    />
                    <textarea
                      rows={2}
                      value={acc.contentEn}
                      onChange={(e) => {
                        const updated = [...config.about_directorial.accordionItems];
                        updated[idx] = { ...updated[idx], contentEn: e.target.value };
                        setConfig({
                          ...config,
                          about_directorial: { ...config.about_directorial, accordionItems: updated },
                        });
                      }}
                      className="p-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                    />
                    <textarea
                      rows={2}
                      dir="rtl"
                      value={acc.contentAr}
                      onChange={(e) => {
                        const updated = [...config.about_directorial.accordionItems];
                        updated[idx] = { ...updated[idx], contentAr: e.target.value };
                        setConfig({
                          ...config,
                          about_directorial: { ...config.about_directorial, accordionItems: updated },
                        });
                      }}
                      className="p-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 5. SERVICES CAROUSEL & CARD #13 CONTROLS */}
          {activeModuleId === 'services_carousel' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">{isRtl ? 'عنوان قسم الخدمات (EN)' : 'Services Heading (EN)'}</label>
                  <input
                    type="text"
                    value={config.services_carousel.headingEn}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        services_carousel: { ...config.services_carousel, headingEn: e.target.value },
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">{isRtl ? 'عنوان قسم الخدمات (AR)' : 'Services Heading (AR)'}</label>
                  <input
                    type="text"
                    dir="rtl"
                    value={config.services_carousel.headingAr}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        services_carousel: { ...config.services_carousel, headingAr: e.target.value },
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">{isRtl ? 'الوصف الفرعي (EN)' : 'Subheading (EN)'}</label>
                  <textarea
                    rows={2}
                    value={config.services_carousel.subheadingEn}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        services_carousel: { ...config.services_carousel, subheadingEn: e.target.value },
                      })
                    }
                    className="w-full p-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">{isRtl ? 'الوصف الفرعي (AR)' : 'Subheading (AR)'}</label>
                  <textarea
                    rows={2}
                    dir="rtl"
                    value={config.services_carousel.subheadingAr}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        services_carousel: { ...config.services_carousel, subheadingAr: e.target.value },
                      })
                    }
                    className="w-full p-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#101C2C] border border-[#E3E8ED] dark:border-[#243A56] space-y-3">
                <label className="inline-flex items-center gap-2 cursor-pointer font-bold text-[#2877B8]">
                  <input
                    type="checkbox"
                    checked={config.services_carousel.showCustomServiceCard}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        services_carousel: {
                          ...config.services_carousel,
                          showCustomServiceCard: e.target.checked,
                        },
                      })
                    }
                  />
                  <span>{isRtl ? 'إظهار البطاقة رقم 13 (طلب توريد ومواصفات مخصصة BOQ)' : 'Show Card #13 (Custom Sourcing & BOQ Desk)'}</span>
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={config.services_carousel.customServiceTitleEn}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        services_carousel: { ...config.services_carousel, customServiceTitleEn: e.target.value },
                      })
                    }
                    placeholder="Card #13 Title (EN)"
                    className="px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                  />
                  <input
                    type="text"
                    dir="rtl"
                    value={config.services_carousel.customServiceTitleAr}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        services_carousel: { ...config.services_carousel, customServiceTitleAr: e.target.value },
                      })
                    }
                    placeholder="عنوان البطاقة #13 (AR)"
                    className="px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                  />
                  <textarea
                    rows={2}
                    value={config.services_carousel.customServiceDescEn}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        services_carousel: { ...config.services_carousel, customServiceDescEn: e.target.value },
                      })
                    }
                    className="p-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                  />
                  <textarea
                    rows={2}
                    dir="rtl"
                    value={config.services_carousel.customServiceDescAr}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        services_carousel: { ...config.services_carousel, customServiceDescAr: e.target.value },
                      })
                    }
                    className="p-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* 6. FEATURED PROMOTIONS & CORRIDORS CONTROLS */}
          {activeModuleId === 'featured_promotions' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-sm text-amber-500">
                  {isRtl ? 'تخصيص حزم التوريد والحلول المميزة' : 'Featured Packages & Layout Mode'}
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    const newItem = {
                      id: `promo-${Date.now()}`,
                      titleEn: 'New Turnkey Package',
                      titleAr: 'باقة توريد متكاملة جديدة',
                      subtitleEn: 'Engineered institutional equipment and logistics delivery.',
                      subtitleAr: 'حزمة توريد وتجهيز متكاملة للمؤسسات مع النقل.',
                      bgImageUrl: '/src/assets/images/multimodal_freight_1793843609104.jpg',
                      ctaTextEn: 'Request Quote',
                      ctaTextAr: 'طلب تسعيرة',
                      ctaLink: 'quote',
                      badgeEn: 'NEW PACKAGE',
                      badgeAr: 'باقة جديدة',
                    };
                    setConfig({
                      ...config,
                      featured_promotions: {
                        ...config.featured_promotions,
                        items: [...config.featured_promotions.items, newItem],
                      },
                    });
                  }}
                  className="px-3 py-1.5 rounded bg-amber-500 text-slate-950 font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isRtl ? 'إضافة باقة' : 'Add Package'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={config.featured_promotions.headingEn}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      featured_promotions: { ...config.featured_promotions, headingEn: e.target.value },
                    })
                  }
                  placeholder="Section Heading (EN)"
                  className="px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                />
                <input
                  type="text"
                  dir="rtl"
                  value={config.featured_promotions.headingAr}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      featured_promotions: { ...config.featured_promotions, headingAr: e.target.value },
                    })
                  }
                  placeholder="عنوان القسم (AR)"
                  className="px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                />
                <select
                  value={config.featured_promotions.layoutMode}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      featured_promotions: { ...config.featured_promotions, layoutMode: e.target.value as any },
                    })
                  }
                  className="px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                >
                  <option value="triple_split">{isRtl ? 'شبكة ثلاثية (3 أعمدة)' : 'Triple Split (3 Cols)'}</option>
                  <option value="quad_grid">{isRtl ? 'شبكة رباعية (4 أعمدة)' : 'Quad Grid (4 Cols)'}</option>
                  <option value="double_horizontal">{isRtl ? 'ثنائية أفقية (عمودين)' : 'Double Grid (2 Cols)'}</option>
                  <option value="carousel">{isRtl ? 'كاروسال منزلق' : 'Horizontal Carousel'}</option>
                </select>
              </div>

              <div className="space-y-3">
                {config.featured_promotions.items.map((item, idx) => (
                  <div key={item.id} className="p-3.5 rounded-lg border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C] space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-[#2877B8]">Package #{idx + 1}</span>
                      {config.featured_promotions.items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const updated = config.featured_promotions.items.filter((_, i) => i !== idx);
                            setConfig({
                              ...config,
                              featured_promotions: { ...config.featured_promotions, items: updated },
                            });
                          }}
                          className="text-red-500 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={item.titleEn}
                        onChange={(e) => {
                          const updated = [...config.featured_promotions.items];
                          updated[idx] = { ...updated[idx], titleEn: e.target.value };
                          setConfig({
                            ...config,
                            featured_promotions: { ...config.featured_promotions, items: updated },
                          });
                        }}
                        placeholder="Title (EN)"
                        className="px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                      />
                      <input
                        type="text"
                        dir="rtl"
                        value={item.titleAr}
                        onChange={(e) => {
                          const updated = [...config.featured_promotions.items];
                          updated[idx] = { ...updated[idx], titleAr: e.target.value };
                          setConfig({
                            ...config,
                            featured_promotions: { ...config.featured_promotions, items: updated },
                          });
                        }}
                        placeholder="العنوان (AR)"
                        className="px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                      />
                      <textarea
                        rows={2}
                        value={item.subtitleEn}
                        onChange={(e) => {
                          const updated = [...config.featured_promotions.items];
                          updated[idx] = { ...updated[idx], subtitleEn: e.target.value };
                          setConfig({
                            ...config,
                            featured_promotions: { ...config.featured_promotions, items: updated },
                          });
                        }}
                        placeholder="Subtitle (EN)"
                        className="p-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                      />
                      <textarea
                        rows={2}
                        dir="rtl"
                        value={item.subtitleAr}
                        onChange={(e) => {
                          const updated = [...config.featured_promotions.items];
                          updated[idx] = { ...updated[idx], subtitleAr: e.target.value };
                          setConfig({
                            ...config,
                            featured_promotions: { ...config.featured_promotions, items: updated },
                          });
                        }}
                        placeholder="الوصف (AR)"
                        className="p-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={item.ctaTextEn}
                        onChange={(e) => {
                          const updated = [...config.featured_promotions.items];
                          updated[idx] = { ...updated[idx], ctaTextEn: e.target.value };
                          setConfig({
                            ...config,
                            featured_promotions: { ...config.featured_promotions, items: updated },
                          });
                        }}
                        placeholder="Button (EN)"
                        className="px-2 py-1 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                      />
                      <input
                        type="text"
                        dir="rtl"
                        value={item.ctaTextAr}
                        onChange={(e) => {
                          const updated = [...config.featured_promotions.items];
                          updated[idx] = { ...updated[idx], ctaTextAr: e.target.value };
                          setConfig({
                            ...config,
                            featured_promotions: { ...config.featured_promotions, items: updated },
                          });
                        }}
                        placeholder="نص الزر (AR)"
                        className="px-2 py-1 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                      />
                      <input
                        type="text"
                        value={item.ctaLink}
                        onChange={(e) => {
                          const updated = [...config.featured_promotions.items];
                          updated[idx] = { ...updated[idx], ctaLink: e.target.value };
                          setConfig({
                            ...config,
                            featured_promotions: { ...config.featured_promotions, items: updated },
                          });
                        }}
                        placeholder="Link (e.g. quote)"
                        className="px-2 py-1 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 7. TESTIMONIALS MODERATION & CONTROLS */}
          {activeModuleId === 'testimonials_carousel' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-sm text-[#149D96]">
                    {isRtl ? 'صندوق تقييمات وشهادات العملاء' : 'Testimonials & Reviews Moderation'}
                  </h4>
                  <p className="text-slate-500 text-[11px]">
                    {isRtl ? 'الموافقة على الشهادات قبل النشر أو تعديلها.' : 'Approve or reject customer reviews before publishing.'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={config.testimonials_carousel.headingEn}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      testimonials_carousel: { ...config.testimonials_carousel, headingEn: e.target.value },
                    })
                  }
                  placeholder="Section Heading (EN)"
                  className="px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                />
                <input
                  type="text"
                  dir="rtl"
                  value={config.testimonials_carousel.headingAr}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      testimonials_carousel: { ...config.testimonials_carousel, headingAr: e.target.value },
                    })
                  }
                  placeholder="عنوان القسم (AR)"
                  className="px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                />
              </div>

              <div className="space-y-3">
                {config.testimonials_carousel.items.map((item, idx) => (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-lg border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C] space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-bold text-xs text-[#101C2C] dark:text-white">
                          {item.clientName}
                        </span>
                        <span className="text-[11px] text-slate-500 ms-2">
                          ({item.clientRole} - {item.clientCompany})
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                            item.status === 'approved'
                              ? 'bg-emerald-500/20 text-emerald-600'
                              : item.status === 'pending'
                              ? 'bg-amber-500/20 text-amber-600'
                              : 'bg-red-500/20 text-red-600'
                          }`}
                        >
                          {item.status.toUpperCase()}
                        </span>

                        {item.status === 'pending' && (
                          <button
                            onClick={() => {
                              const updated = [...config.testimonials_carousel.items];
                              updated[idx].status = 'approved';
                              setConfig({
                                ...config,
                                testimonials_carousel: {
                                  ...config.testimonials_carousel,
                                  items: updated,
                                },
                              });
                            }}
                            className="px-2 py-1 rounded bg-emerald-600 text-white font-semibold text-[10px] cursor-pointer"
                          >
                            {isRtl ? 'اعتماد ونشر' : 'Approve'}
                          </button>
                        )}

                        <button
                          onClick={() => {
                            const updated = config.testimonials_carousel.items.filter((_, i) => i !== idx);
                            setConfig({
                              ...config,
                              testimonials_carousel: {
                                ...config.testimonials_carousel,
                                items: updated,
                              },
                            });
                          }}
                          className="text-red-500 hover:text-red-700 p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-300 italic">
                      "{language === 'ar' ? item.commentAr : item.commentEn}"
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 5. BRAND PARTNERS CONTROLS */}
          {activeModuleId === 'brand_partners' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={config.brand_partners.headingEn}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      brand_partners: { ...config.brand_partners, headingEn: e.target.value },
                    })
                  }
                  placeholder="Heading (EN)"
                  className="px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                />
                <input
                  type="text"
                  dir="rtl"
                  value={config.brand_partners.headingAr}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      brand_partners: { ...config.brand_partners, headingAr: e.target.value },
                    })
                  }
                  placeholder="العنوان (AR)"
                  className="px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="colorMode"
                      checked={config.brand_partners.colorMode === 'color'}
                      onChange={() =>
                        setConfig({
                          ...config,
                          brand_partners: { ...config.brand_partners, colorMode: 'color' },
                        })
                      }
                    />
                    <span>{isRtl ? 'ملون' : 'Full Color'}</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="colorMode"
                      checked={config.brand_partners.colorMode === 'grayscale'}
                      onChange={() =>
                        setConfig({
                          ...config,
                          brand_partners: { ...config.brand_partners, colorMode: 'grayscale' },
                        })
                      }
                    />
                    <span>{isRtl ? 'أبيض وأسود' : 'Grayscale'}</span>
                  </label>
                </div>

                <button
                  onClick={() => {
                    const newPartner = {
                      id: `bp-${Date.now()}`,
                      name: 'Carrier Partner Name',
                      logoUrl: '',
                      subtitle: 'Supply Line',
                    };
                    setConfig({
                      ...config,
                      brand_partners: {
                        ...config.brand_partners,
                        partners: [...config.brand_partners.partners, newPartner],
                      },
                    });
                  }}
                  className="px-3 py-1.5 rounded bg-[#2877B8] text-white font-semibold flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isRtl ? 'إضافة علامة' : 'Add Brand'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {config.brand_partners.partners.map((p, idx) => (
                  <div
                    key={p.id}
                    className="p-3 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C] space-y-2"
                  >
                    <div className="flex justify-between items-center">
                      <input
                        type="text"
                        value={p.name}
                        onChange={(e) => {
                          const updated = [...config.brand_partners.partners];
                          updated[idx].name = e.target.value;
                          setConfig({
                            ...config,
                            brand_partners: { ...config.brand_partners, partners: updated },
                          });
                        }}
                        className="font-bold text-xs bg-white dark:bg-[#17283D] px-2 py-1 rounded border border-[#E3E8ED] dark:border-[#243A56]"
                      />
                      <button
                        onClick={() => {
                          const updated = config.brand_partners.partners.filter((_, i) => i !== idx);
                          setConfig({
                            ...config,
                            brand_partners: { ...config.brand_partners, partners: updated },
                          });
                        }}
                        className="text-red-500 hover:text-red-700"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <input
                      type="text"
                      placeholder="Logo URL"
                      value={p.logoUrl}
                      onChange={(e) => {
                        const updated = [...config.brand_partners.partners];
                        updated[idx].logoUrl = e.target.value;
                        setConfig({
                          ...config,
                          brand_partners: { ...config.brand_partners, partners: updated },
                        });
                      }}
                      className="w-full text-[11px] bg-white dark:bg-[#17283D] px-2 py-1 rounded border border-[#E3E8ED] dark:border-[#243A56]"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 9. BLOG FEED CONTROLS */}
          {activeModuleId === 'blog_feed' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-sm text-blue-400">
                  {isRtl ? 'إدارة مقالات المدونة والأدلة الفنية' : 'Blog Articles & Briefings Management'}
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    const newPost = {
                      id: `blog-${Date.now()}`,
                      titleEn: 'New Logistics & Supply Briefing',
                      titleAr: 'تقرير فني جديد في التوريد وسلاسل الإمداد',
                      category: 'logistics' as const,
                      author: 'FLOW LINES Operations',
                      publishDate: new Date().toISOString().slice(0, 10),
                      readTimeMinutes: 4,
                      imageUrl: '/src/assets/images/multimodal_freight_1793843609104.jpg',
                      summaryEn: 'Operational guide for institutional sourcing and customs coordination.',
                      summaryAr: 'دليل إرشادي لإجراءات التوريد المؤسسي والتخليص اللوجستي.',
                      contentEn: 'Detailed procurement specification overview...',
                      contentAr: 'تفاصيل المواصفات الفنية والتنفيذ اللوجستي...',
                    };
                    setConfig({
                      ...config,
                      blog_feed: {
                        ...config.blog_feed,
                        posts: [newPost, ...config.blog_feed.posts],
                      },
                    });
                  }}
                  className="px-3 py-1.5 rounded bg-blue-600 text-white font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isRtl ? 'إضافة مقال' : 'Add Article'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={config.blog_feed.headingEn}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      blog_feed: { ...config.blog_feed, headingEn: e.target.value },
                    })
                  }
                  placeholder="Blog Heading (EN)"
                  className="px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                />
                <input
                  type="text"
                  dir="rtl"
                  value={config.blog_feed.headingAr}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      blog_feed: { ...config.blog_feed, headingAr: e.target.value },
                    })
                  }
                  placeholder="عنوان المدونة (AR)"
                  className="px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                />
                <select
                  value={config.blog_feed.displayLimit}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      blog_feed: { ...config.blog_feed, displayLimit: Number(e.target.value) || 5 },
                    })
                  }
                  className="px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                >
                  <option value={3}>3 Articles</option>
                  <option value={5}>5 Articles</option>
                  <option value={10}>10 Articles</option>
                </select>
              </div>

              <div className="space-y-3">
                {config.blog_feed.posts.map((post, idx) => (
                  <div key={post.id} className="p-3.5 rounded-lg border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <select
                        value={post.category}
                        onChange={(e) => {
                          const updated = [...config.blog_feed.posts];
                          updated[idx] = { ...updated[idx], category: e.target.value as any };
                          setConfig({
                            ...config,
                            blog_feed: { ...config.blog_feed, posts: updated },
                          });
                        }}
                        className="px-2 py-1 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D] font-mono text-[11px]"
                      >
                        <option value="energy">Solar Energy</option>
                        <option value="cold_chain">Cold Chain & HVAC</option>
                        <option value="supply">Electrical & Supply</option>
                        <option value="logistics">Multimodal Freight</option>
                        <option value="procurement">Procurement</option>
                      </select>

                      {config.blog_feed.posts.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const updated = config.blog_feed.posts.filter((_, i) => i !== idx);
                            setConfig({
                              ...config,
                              blog_feed: { ...config.blog_feed, posts: updated },
                            });
                          }}
                          className="text-red-500 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={post.titleEn}
                        onChange={(e) => {
                          const updated = [...config.blog_feed.posts];
                          updated[idx] = { ...updated[idx], titleEn: e.target.value };
                          setConfig({
                            ...config,
                            blog_feed: { ...config.blog_feed, posts: updated },
                          });
                        }}
                        placeholder="Title (EN)"
                        className="px-2 py-1 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                      />
                      <input
                        type="text"
                        dir="rtl"
                        value={post.titleAr}
                        onChange={(e) => {
                          const updated = [...config.blog_feed.posts];
                          updated[idx] = { ...updated[idx], titleAr: e.target.value };
                          setConfig({
                            ...config,
                            blog_feed: { ...config.blog_feed, posts: updated },
                          });
                        }}
                        placeholder="العنوان (AR)"
                        className="px-2 py-1 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                      />
                      <textarea
                        rows={2}
                        value={post.summaryEn}
                        onChange={(e) => {
                          const updated = [...config.blog_feed.posts];
                          updated[idx] = { ...updated[idx], summaryEn: e.target.value };
                          setConfig({
                            ...config,
                            blog_feed: { ...config.blog_feed, posts: updated },
                          });
                        }}
                        placeholder="Summary (EN)"
                        className="p-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                      />
                      <textarea
                        rows={2}
                        dir="rtl"
                        value={post.summaryAr}
                        onChange={(e) => {
                          const updated = [...config.blog_feed.posts];
                          updated[idx] = { ...updated[idx], summaryAr: e.target.value };
                          setConfig({
                            ...config,
                            blog_feed: { ...config.blog_feed, posts: updated },
                          });
                        }}
                        placeholder="الملخص (AR)"
                        className="p-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 10. FAQ CONTROLS */}
          {activeModuleId === 'faq_accordion' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={config.faq_accordion.headingEn}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      faq_accordion: { ...config.faq_accordion, headingEn: e.target.value },
                    })
                  }
                  placeholder="FAQ Heading (EN)"
                  className="px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                />
                <input
                  type="text"
                  dir="rtl"
                  value={config.faq_accordion.headingAr}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      faq_accordion: { ...config.faq_accordion, headingAr: e.target.value },
                    })
                  }
                  placeholder="عنوان الأسئلة الشائعة (AR)"
                  className="px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                />
              </div>

              <div className="flex items-center justify-between">
                <h4 className="font-bold text-sm text-[#149D96]">
                  {isRtl ? 'إدارة الأسئلة الشائعة' : 'FAQ Items Management'}
                </h4>
                <button
                  onClick={() => {
                    const newFaq = {
                      id: `faq-${Date.now()}`,
                      category: 'procurement' as const,
                      questionEn: 'How are delivery lead times guaranteed?',
                      questionAr: 'كيف تضمن فلو لاينز الالتزام بالجداول الزمنية للتوريد؟',
                      answerEn: 'Lead times are committed in formal commercial contracts based on verified warehouse stock and bonded transit schedules.',
                      answerAr: 'يتم تثبيت المواعيد في عروض الأسعار الرسمية بموجب حجز مسبق في مستودعات الموردين المعتمدين وجداول الشحن المحجوزة.',
                    };
                    setConfig({
                      ...config,
                      faq_accordion: {
                        ...config.faq_accordion,
                        items: [...config.faq_accordion.items, newFaq],
                      },
                    });
                  }}
                  className="px-3 py-1.5 rounded bg-[#149D96] text-white font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isRtl ? 'إضافة سؤال جديد' : 'Add FAQ'}</span>
                </button>
              </div>

              <div className="space-y-3">
                {config.faq_accordion.items.map((faq, idx) => (
                  <div
                    key={faq.id}
                    className="p-3.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C] space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] uppercase text-[#2877B8] font-bold">
                        Category: {faq.category}
                      </span>
                      <button
                        onClick={() => {
                          const updated = config.faq_accordion.items.filter((_, i) => i !== idx);
                          setConfig({
                            ...config,
                            faq_accordion: { ...config.faq_accordion, items: updated },
                          });
                        }}
                        className="text-red-500 hover:text-red-700"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={faq.questionEn}
                        onChange={(e) => {
                          const updated = [...config.faq_accordion.items];
                          updated[idx].questionEn = e.target.value;
                          setConfig({
                            ...config,
                            faq_accordion: { ...config.faq_accordion, items: updated },
                          });
                        }}
                        placeholder="Question (EN)"
                        className="w-full px-2 py-1 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                      />
                      <input
                        type="text"
                        dir="rtl"
                        value={faq.questionAr}
                        onChange={(e) => {
                          const updated = [...config.faq_accordion.items];
                          updated[idx].questionAr = e.target.value;
                          setConfig({
                            ...config,
                            faq_accordion: { ...config.faq_accordion, items: updated },
                          });
                        }}
                        placeholder="السؤال (عربي)"
                        className="w-full px-2 py-1 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <textarea
                        rows={2}
                        value={faq.answerEn}
                        onChange={(e) => {
                          const updated = [...config.faq_accordion.items];
                          updated[idx].answerEn = e.target.value;
                          setConfig({
                            ...config,
                            faq_accordion: { ...config.faq_accordion, items: updated },
                          });
                        }}
                        placeholder="Answer (EN)"
                        className="w-full p-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                      ></textarea>
                      <textarea
                        rows={2}
                        dir="rtl"
                        value={faq.answerAr}
                        onChange={(e) => {
                          const updated = [...config.faq_accordion.items];
                          updated[idx].answerAr = e.target.value;
                          setConfig({
                            ...config,
                            faq_accordion: { ...config.faq_accordion, items: updated },
                          });
                        }}
                        placeholder="الإجابة (عربي)"
                        className="w-full p-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                      ></textarea>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 7. CONTACT OMNICHANNEL CONTROLS */}
          {activeModuleId === 'contact_omnichannel' && (
            <div className="space-y-4">
              <h4 className="font-bold text-sm text-[#149D96]">
                {isRtl ? 'إعدادات قنوات التواصل المباشرة' : 'Omnichannel Channels & Numbers'}
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium mb-1">{isRtl ? 'عنوان القسم (EN)' : 'Heading (EN)'}</label>
                  <input
                    type="text"
                    value={config.contact_omnichannel.headingEn}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        contact_omnichannel: { ...config.contact_omnichannel, headingEn: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">{isRtl ? 'عنوان القسم (AR)' : 'Heading (AR)'}</label>
                  <input
                    type="text"
                    dir="rtl"
                    value={config.contact_omnichannel.headingAr}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        contact_omnichannel: { ...config.contact_omnichannel, headingAr: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium mb-1">{isRtl ? 'رقم واتساب الأعمال' : 'WhatsApp Business Number'}</label>
                  <input
                    type="text"
                    value={config.contact_omnichannel.whatsappNumber}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        contact_omnichannel: { ...config.contact_omnichannel, whatsappNumber: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                  />
                </div>

                <div>
                  <label className="block font-medium mb-1">{isRtl ? 'حساب ماسنجر فيسبوك' : 'Facebook Messenger User'}</label>
                  <input
                    type="text"
                    value={config.contact_omnichannel.messengerUsername}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        contact_omnichannel: { ...config.contact_omnichannel, messengerUsername: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium mb-1">{isRtl ? 'رقم الهاتف المباشر للعمليات' : 'Direct Operations Phone'}</label>
                  <input
                    type="text"
                    value={config.contact_omnichannel.directPhone}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        contact_omnichannel: { ...config.contact_omnichannel, directPhone: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                  />
                </div>

                <div>
                  <label className="block font-medium mb-1">{isRtl ? 'البريد الإلكتروني المعتمد للمشتريات' : 'Official Procurement Email'}</label>
                  <input
                    type="email"
                    value={config.contact_omnichannel.officialEmail}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        contact_omnichannel: { ...config.contact_omnichannel, officialEmail: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* 8. FOOTER MODULE CONTROLS */}
          {activeModuleId === 'footer_module' && (
            <div className="space-y-4">
              <h4 className="font-bold text-sm text-[#149D96]">
                {isRtl ? 'تخصيص الفوتر العام وشبكات التواصل' : 'Global Footer & Social Links'}
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">{isRtl ? 'هاتف الفوتر' : 'Footer Phone'}</label>
                  <input
                    type="text"
                    value={config.footer_module.phone}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        footer_module: { ...config.footer_module, phone: e.target.value },
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">{isRtl ? 'البريد العام' : 'General Email'}</label>
                  <input
                    type="text"
                    value={config.footer_module.generalEmail}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        footer_module: { ...config.footer_module, generalEmail: e.target.value },
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">{isRtl ? 'عنوان المقر (EN)' : 'HQ Address (EN)'}</label>
                  <input
                    type="text"
                    value={config.footer_module.headquartersAddressEn}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        footer_module: { ...config.footer_module, headquartersAddressEn: e.target.value },
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">{isRtl ? 'عنوان المقر (AR)' : 'HQ Address (AR)'}</label>
                  <input
                    type="text"
                    dir="rtl"
                    value={config.footer_module.headquartersAddressAr}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        footer_module: { ...config.footer_module, headquartersAddressAr: e.target.value },
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">{isRtl ? 'حقوق الملكية (EN)' : 'Copyright Text (EN)'}</label>
                  <input
                    type="text"
                    value={config.footer_module.copyrightTextEn}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        footer_module: { ...config.footer_module, copyrightTextEn: e.target.value },
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">{isRtl ? 'حقوق الملكية (AR)' : 'Copyright Text (AR)'}</label>
                  <input
                    type="text"
                    dir="rtl"
                    value={config.footer_module.copyrightTextAr}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        footer_module: { ...config.footer_module, copyrightTextAr: e.target.value },
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium mb-1">TikTok Link</label>
                  <input
                    type="text"
                    value={config.footer_module.socialLinks.tiktok || ''}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        footer_module: {
                          ...config.footer_module,
                          socialLinks: { ...config.footer_module.socialLinks, tiktok: e.target.value },
                        },
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                  />
                </div>

                <div>
                  <label className="block font-medium mb-1">Facebook Link</label>
                  <input
                    type="text"
                    value={config.footer_module.socialLinks.facebook || ''}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        footer_module: {
                          ...config.footer_module,
                          socialLinks: { ...config.footer_module.socialLinks, facebook: e.target.value },
                        },
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                  />
                </div>

                <div>
                  <label className="block font-medium mb-1">YouTube Link</label>
                  <input
                    type="text"
                    value={config.footer_module.socialLinks.youtube || ''}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        footer_module: {
                          ...config.footer_module,
                          socialLinks: { ...config.footer_module.socialLinks, youtube: e.target.value },
                        },
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                  />
                </div>

                <div>
                  <label className="block font-medium mb-1">Instagram Link</label>
                  <input
                    type="text"
                    value={config.footer_module.socialLinks.instagram || ''}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        footer_module: {
                          ...config.footer_module,
                          socialLinks: { ...config.footer_module.socialLinks, instagram: e.target.value },
                        },
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                  />
                </div>

                <div>
                  <label className="block font-medium mb-1">WhatsApp Channel Link</label>
                  <input
                    type="text"
                    value={config.footer_module.socialLinks.whatsappChannel || ''}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        footer_module: {
                          ...config.footer_module,
                          socialLinks: { ...config.footer_module.socialLinks, whatsappChannel: e.target.value },
                        },
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                  />
                </div>

                <div>
                  <label className="block font-medium mb-1">Telegram Link</label>
                  <input
                    type="text"
                    value={config.footer_module.socialLinks.telegram || ''}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        footer_module: {
                          ...config.footer_module,
                          socialLinks: { ...config.footer_module.socialLinks, telegram: e.target.value },
                        },
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Quick Save Indicator in Sub-panel */}
          <div className="pt-4 border-t border-[#E3E8ED] dark:border-[#243A56] flex justify-end">
            <button
              onClick={saveAll}
              disabled={saving}
              className="px-6 py-2.5 rounded-lg bg-[#2877B8] hover:bg-[#1F649E] text-white font-semibold flex items-center gap-2 cursor-pointer transition-colors shadow-md"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'جارٍ الحفظ...' : isRtl ? 'حفظ تعديلات الموديول' : 'Save Module'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* AI Content Assistant Modal */}
      {showAiModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white dark:bg-[#17283D] text-[#17212B] dark:text-white rounded-xl shadow-2xl border border-[#E3E8ED] dark:border-[#243A56] p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E3E8ED] dark:border-[#243A56]">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#149D96]" />
                <h3 className="font-bold text-sm">
                  {isRtl ? 'مساعد الذكاء الاصطناعي للمحتوى' : 'AI Content & Prompt Generator'}
                </h3>
              </div>
              <button
                onClick={() => {
                  setShowAiModal(false);
                  setAiResult(null);
                }}
                className="text-slate-400 hover:text-black dark:hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block mb-1 font-medium">{isRtl ? 'نوع المحتوى المطلوب' : 'Content Type'}</label>
                <select
                  value={aiType}
                  onChange={(e) => setAiType(e.target.value)}
                  className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                >
                  <option value="hero">{isRtl ? 'عنوان ترحيبي للهيرو' : 'Hero Welcome Heading'}</option>
                  <option value="slogan">{isRtl ? 'سلوجون أو رسالة تسويقية' : 'Brand Slogan'}</option>
                  <option value="promo">{isRtl ? 'عرض ترويجي لباقة توريد' : 'Promotional Bundle Offer'}</option>
                  <option value="image_prompt">{isRtl ? 'برومبت توليد صورة خلفية احترافية' : 'Background Image Prompt'}</option>
                </select>
              </div>

              <div>
                <label className="block mb-1 font-medium">{isRtl ? 'وصف إضافي أو فكرة' : 'Context / Extra Details'}</label>
                <input
                  type="text"
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder={isRtl ? 'مثال: محولات الطاقة الشمسية للمشاريع الإنسانية' : 'e.g. Solar inverters for humanitarian clinics'}
                  className="w-full px-3 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-slate-50 dark:bg-[#101C2C]"
                />
              </div>

              <button
                onClick={runAiGenerator}
                disabled={aiGenerating}
                className="w-full py-2.5 rounded bg-[#149D96] hover:bg-[#0F7F7A] text-white font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>{aiGenerating ? (isRtl ? 'جارٍ التوليد...' : 'Generating...') : isRtl ? 'توليد المحتوى الآن' : 'Generate with AI'}</span>
              </button>

              {aiError && (
                <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-300 text-[11px]">
                  {aiError}
                </div>
              )}

              {aiResult && (
                <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#101C2C] border border-[#E3E8ED] dark:border-[#243A56] space-y-2 mt-2">
                  <div>
                    <span className="font-bold text-[11px] text-[#2877B8] block">English:</span>
                    <p className="text-slate-800 dark:text-slate-200">{aiResult.en}</p>
                  </div>
                  <div>
                    <span className="font-bold text-[11px] text-[#149D96] block">عربي:</span>
                    <p className="text-slate-800 dark:text-slate-200" dir="rtl">{aiResult.ar}</p>
                  </div>
                  {aiResult.img && (
                    <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                      <span className="font-mono text-[10px] text-amber-500 block">
                        {isRtl ? 'وصف الصورة المقترح:' : 'Recommended Image Prompt:'}
                      </span>
                      <p className="text-[11px] text-slate-400 font-mono" dir="ltr">{aiResult.img}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
