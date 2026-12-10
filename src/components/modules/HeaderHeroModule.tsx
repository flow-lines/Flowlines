import React, { useState, useEffect } from 'react';
import { HeaderHeroSettings } from '../../types/modules';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { INITIAL_MODULES_CONFIG } from '../../data/initialModules';
import { OFFICIAL_HERO_COPY } from '../../utils/i18nData';
import { BrandImages, resolveOfficialLogoUrl } from '../../assets/images';
import { FlowRingsBackdrop, LanguageSwitcher, ThemeToggleButton, SpectrumHairline } from '../FlowLinesMotif';
import { shareOrCopyUrl } from '../../utils/shareUtils';
import {
  FileText,
  ArrowRight,
  ArrowLeft,
  Menu,
  X,
  Search,
  Shield,
  Layers,
  Share2,
  Check,
} from 'lucide-react';

interface HeaderHeroModuleProps {
  settings: HeaderHeroSettings;
  onNavigate: (page: string, extra?: any) => void;
  onToggleMobileMenu?: () => void;
}

const DEFAULT_HERO = INITIAL_MODULES_CONFIG.header_hero;

export const HeaderHeroModule: React.FC<HeaderHeroModuleProps> = ({
  settings,
  onNavigate,
  onToggleMobileMenu,
}) => {
  const { language, isRtl, t } = useLanguage();
  const { isAuthenticated, user } = useAuth();
  const [isScrolled, setIsScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [heroImgSrc, setHeroImgSrc] = useState<string>(settings.bgImageUrl || BrandImages.hero);

  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;
  const heroCopy = OFFICIAL_HERO_COPY[language] || OFFICIAL_HERO_COPY.en;

  const handleShare = async () => {
    const res = await shareOrCopyUrl({
      title: 'FLOW LINES · Supply Solutions & Logistics Services',
      url: typeof window !== 'undefined' ? window.location.href : 'https://flowlines.pro',
    });
    if (res === 'copied' || res === 'shared') {
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2500);
    }
  };

  useEffect(() => {
    setHeroImgSrc(settings.bgImageUrl || BrandImages.hero);
  }, [settings.bgImageUrl]);

  useEffect(() => {
    const handleScroll = () => {
      if (settings.enableCollapsingOnScroll !== false) {
        setIsScrolled(window.scrollY > 140);
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [settings.enableCollapsingOnScroll]);

  const logoSrc = resolveOfficialLogoUrl(settings.logoUrl);

  const isCustomEnName =
    Boolean(settings.facilityNameEn) && settings.facilityNameEn !== DEFAULT_HERO.facilityNameEn;
  const isCustomArName =
    Boolean(settings.facilityNameAr) && settings.facilityNameAr !== DEFAULT_HERO.facilityNameAr;
  const facilityName =
    language === 'ar'
      ? settings.facilityNameAr || t('brand.name')
      : isCustomEnName
      ? settings.facilityNameEn
      : isCustomArName && language !== 'en'
      ? settings.facilityNameEn || 'FLOW LINES'
      : language === 'en'
      ? settings.facilityNameEn || 'FLOW LINES'
      : 'FLOW LINES';

  const isCustomSloganEn =
    Boolean(settings.sloganEn) && settings.sloganEn !== DEFAULT_HERO.sloganEn;
  const isCustomSloganAr =
    Boolean(settings.sloganAr) && settings.sloganAr !== DEFAULT_HERO.sloganAr;
  const slogan =
    language === 'ar'
      ? settings.sloganAr || t('brand.tagline')
      : language === 'en'
      ? settings.sloganEn || t('brand.tagline')
      : isCustomSloganEn
      ? settings.sloganEn
      : isCustomSloganAr
      ? settings.sloganAr
      : t('brand.tagline');

  const isCustomTitleEn =
    Boolean(settings.mainTitleEn) && settings.mainTitleEn !== DEFAULT_HERO.mainTitleEn;
  const isCustomTitleAr =
    Boolean(settings.mainTitleAr) && settings.mainTitleAr !== DEFAULT_HERO.mainTitleAr;
  const customHeroTitle =
    language === 'ar'
      ? isCustomTitleAr
        ? settings.mainTitleAr
        : null
      : isCustomTitleEn
      ? settings.mainTitleEn
      : null;

  const isCustomSubEn =
    Boolean(settings.subtitleEn) && settings.subtitleEn !== DEFAULT_HERO.subtitleEn;
  const isCustomSubAr =
    Boolean(settings.subtitleAr) && settings.subtitleAr !== DEFAULT_HERO.subtitleAr;
  const subtitle =
    language === 'ar'
      ? settings.subtitleAr || heroCopy.introParagraph
      : language === 'en'
      ? settings.subtitleEn || heroCopy.introParagraph
      : isCustomSubEn
      ? settings.subtitleEn
      : isCustomSubAr
      ? settings.subtitleAr
      : heroCopy.introParagraph;

  const navLinks = [
    { id: 'home', label: t('nav.home') },
    { id: 'about', label: t('nav.about') },
    { id: 'services', label: t('nav.services') },
    { id: 'workflow', label: t('nav.workflow') },
    { id: 'suppliers', label: t('nav.suppliers') },
    { id: 'contact', label: t('nav.contact') },
  ];

  const handleNav = (page: string, extra?: any) => {
    setDrawerOpen(false);
    onNavigate(page, extra);
  };

  return (
    <>
      {/* Collapsible Sticky Header Revealed After Scroll (logo + name/slogan + 5-lang switcher + admin + menu button) */}
      <header
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
          isScrolled
            ? 'translate-y-0 opacity-100'
            : '-translate-y-full opacity-0 pointer-events-none'
        } bg-[#08183A]/95 backdrop-blur-md text-white shadow-lg`}
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center gap-2 cursor-pointer text-start min-w-0"
          >
            <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-full overflow-hidden bg-white p-1 flex items-center justify-center shrink-0">
              <img
                src={logoSrc}
                alt={facilityName}
                className="w-full h-full object-contain"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = BrandImages.logo;
                }}
              />
            </span>
            <div className="min-w-0">
              <span className="block font-extrabold text-xs sm:text-base tracking-tight text-white truncate">
                {facilityName}
              </span>
              <span className="hidden sm:block text-[11px] text-slate-300 truncate max-w-[340px] lg:max-w-[420px]">
                {slogan}
              </span>
            </div>
          </button>

          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <LanguageSwitcher variant="dark" />
            <ThemeToggleButton variant="dark" />

            <button
              type="button"
              onClick={handleShare}
              aria-label={language === 'ar' ? 'مشاركة الرابط' : 'Share Link'}
              title={language === 'ar' ? 'نسخ ومشاركة الرابط' : 'Copy & Share Link'}
              className="hidden sm:flex min-w-[36px] min-h-[36px] px-2 rounded-md border border-white/15 bg-white/5 hover:bg-white/15 text-sky-200 items-center justify-center gap-1 text-[11px] font-semibold cursor-pointer transition-colors"
            >
              {shareCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Share2 className="w-3.5 h-3.5" />}
              <span className="hidden xl:inline">{shareCopied ? (language === 'ar' ? 'تم النسخ' : 'Copied') : ''}</span>
            </button>

            <button
              type="button"
              onClick={() => handleNav('admin')}
              aria-label={t('nav.admin')}
              title={t('nav.admin')}
              className="inline-flex items-center justify-center gap-1.5 px-2 sm:px-3 min-h-[36px] sm:min-h-[38px] rounded-md text-[11px] sm:text-xs font-semibold border border-amber-400/40 bg-amber-400/10 hover:bg-amber-400/20 text-amber-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Shield className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="hidden sm:inline">{t('nav.admin')}</span>
            </button>

            <button
              type="button"
              onClick={() => handleNav('quote')}
              className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold bg-[#1351B4] hover:bg-[#0E3F91] text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{heroCopy.ctaPrimary}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setDrawerOpen(!drawerOpen);
                if (onToggleMobileMenu) onToggleMobileMenu();
              }}
              className="min-w-[38px] min-h-[38px] sm:min-w-[42px] sm:min-h-[42px] flex items-center justify-center rounded-md border border-white/20 bg-white/5 hover:bg-white/15 text-white cursor-pointer"
              aria-label="Open Navigation Menu"
              aria-expanded={drawerOpen}
            >
              {drawerOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
        <SpectrumHairline className="h-[2px]" />
      </header>

      {/* Top Static Utility Bar Inside Hero State */}
      <div className="bg-[#06132E] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 shrink-0 min-w-0">
            <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-full overflow-hidden bg-white p-1 flex items-center justify-center shrink-0">
              <img
                src={logoSrc}
                alt={facilityName}
                className="w-full h-full object-contain"
              />
            </span>
            <span className="font-extrabold text-xs sm:text-base tracking-tight whitespace-nowrap truncate max-w-[115px] sm:max-w-none">
              {facilityName}
            </span>
          </div>

          <nav className="hidden lg:flex items-center gap-1">
            {navLinks.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => handleNav(link.id)}
                className={`px-3 py-1.5 text-xs xl:text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  link.id === 'home'
                    ? 'bg-[#1351B4] text-white font-semibold'
                    : 'text-slate-200 hover:text-white hover:bg-white/10'
                }`}
              >
                {link.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <LanguageSwitcher variant="dark" />
            <ThemeToggleButton variant="dark" />

            <button
              type="button"
              onClick={handleShare}
              aria-label={language === 'ar' ? 'مشاركة الرابط' : 'Share Link'}
              title={language === 'ar' ? 'نسخ ومشاركة الرابط' : 'Copy & Share Link'}
              className="hidden sm:flex min-w-[36px] min-h-[36px] px-2 rounded-md border border-white/15 bg-white/5 hover:bg-white/15 text-sky-200 items-center justify-center gap-1 text-[11px] font-semibold cursor-pointer transition-colors"
            >
              {shareCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Share2 className="w-3.5 h-3.5" />}
              <span className="hidden xl:inline">{shareCopied ? (language === 'ar' ? 'تم النسخ' : 'Copied') : ''}</span>
            </button>

            <button
              type="button"
              onClick={() => handleNav('admin')}
              aria-label={t('nav.admin')}
              title={t('nav.admin')}
              className="inline-flex items-center justify-center gap-1.5 px-2 sm:px-3 min-h-[36px] sm:min-h-[38px] rounded-md text-[11px] sm:text-xs font-semibold border border-amber-400/40 bg-amber-400/10 hover:bg-amber-400/20 text-amber-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Shield className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="hidden sm:inline">{t('nav.admin')}</span>
            </button>

            <button
              type="button"
              onClick={() => handleNav('quote')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold bg-[#1351B4] hover:bg-[#0E3F91] text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{heroCopy.ctaPrimary}</span>
            </button>

            <button
              type="button"
              onClick={() => setDrawerOpen(!drawerOpen)}
              className="lg:hidden min-w-[38px] min-h-[38px] flex items-center justify-center rounded-md border border-white/20 bg-white/5 hover:bg-white/15 text-white cursor-pointer"
              aria-label="Open Navigation Menu"
            >
              {drawerOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Shared Navigation Drawer */}
      {drawerOpen && (
        <div className="fixed inset-x-0 top-14 sm:top-16 z-50 bg-[#06132E] border-b border-white/15 shadow-2xl px-4 py-5">
          <div className="max-w-3xl mx-auto grid grid-cols-1 sm:grid-cols-2 gap-2">
            {navLinks.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => handleNav(link.id)}
                className="text-start px-4 py-3 rounded-md text-sm font-medium text-white bg-white/5 hover:bg-[#1351B4] transition-colors cursor-pointer"
              >
                {link.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleNav('track')}
              className="flex items-center gap-2 px-4 py-3 rounded-md text-sm font-medium text-slate-200 bg-white/5 hover:bg-white/15 cursor-pointer"
            >
              <Search className="w-4 h-4 text-sky-400" />
              <span>{t('nav.track')}</span>
            </button>
            <button
              type="button"
              onClick={() => handleNav('admin')}
              className="flex items-center justify-between px-4 py-3 rounded-md text-sm font-medium text-slate-200 bg-white/5 hover:bg-white/15 cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-amber-400" />
                <span>{t('nav.admin')}</span>
              </span>
              {isAuthenticated && (
                <span className="text-[10px] font-mono bg-amber-400/20 text-amber-300 px-1.5 py-0.5 rounded">
                  {user?.role.toUpperCase()}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={handleShare}
              className="flex items-center gap-2 px-4 py-3 rounded-md text-sm font-medium text-sky-200 bg-white/5 hover:bg-white/15 cursor-pointer"
            >
              {shareCopied ? <Check className="w-4 h-4 text-emerald-400" /> : <Share2 className="w-4 h-4 text-sky-400" />}
              <span>
                {shareCopied
                  ? language === 'ar'
                    ? 'تم نسخ الرابط'
                    : 'Link Copied'
                  : language === 'ar'
                  ? 'مشاركة رابط المنصة'
                  : 'Share Platform Link'}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Official FLOW LINES Profile 2027 Editorial Hero Section */}
      <section className="relative w-full overflow-hidden bg-[#06132E] text-white">
        {/* Background Industrial Freight Layer */}
        <div className="absolute inset-0">
          <img
            src={heroImgSrc}
            alt="FLOW LINES Logistics & Global Supply Infrastructure"
            onError={() => setHeroImgSrc(BrandImages.hero)}
            className="w-full h-full object-cover object-center opacity-25"
          />
          <div className="absolute inset-0 bg-gradient-to-br from-[#06132E] via-[#08183A]/92 to-[#06132E]/96" />
        </div>

        {/* Interlocking Signature Flow-Rings Motif */}
        <FlowRingsBackdrop
          className="absolute -end-24 -top-24 w-[360px] h-[360px] sm:w-[580px] sm:h-[580px]"
          opacity={0.32}
        />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 lg:gap-12 items-center">
            {/* Editorial Copy Column */}
            <div className="lg:col-span-7 space-y-4 sm:space-y-6">
              <div className="inline-flex items-center gap-2.5 text-[11px] sm:text-xs font-mono uppercase tracking-[0.16em] text-sky-300">
                <span className="w-5 h-[2px] fl-spectrum-bar inline-block" aria-hidden="true" />
                <span>{heroCopy.badge}</span>
              </div>

              {customHeroTitle ? (
                <h1 className="text-[1.75rem] sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight leading-[1.15] text-white">
                  {customHeroTitle}
                </h1>
              ) : (
                <h1 className="text-[1.75rem] sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight leading-[1.12] text-white">
                  <span className="block">{heroCopy.line1}</span>
                  <span className="block fl-spectrum-text py-0.5 sm:py-1">{heroCopy.highlightLine2}</span>
                  <span className="block">{heroCopy.line3}</span>
                </h1>
              )}

              <p className="text-xs sm:text-base lg:text-lg text-slate-200/90 leading-relaxed max-w-2xl">
                {subtitle}
              </p>

              {/* Single Focused Action Cluster */}
              <div className="grid grid-cols-2 sm:flex sm:flex-row sm:items-center gap-2.5 sm:gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => handleNav('quote')}
                  className="inline-flex items-center justify-center gap-2 px-4 sm:px-6 py-3 min-h-[44px] sm:min-h-[48px] rounded-md text-xs sm:text-sm font-bold bg-[#1351B4] hover:bg-[#0E3F91] text-white shadow-lg transition-colors cursor-pointer"
                >
                  <FileText className="w-4 h-4 shrink-0" />
                  <span className="truncate">{heroCopy.ctaPrimary}</span>
                  <ArrowIcon className="w-3.5 h-3.5 shrink-0 hidden sm:inline" />
                </button>

                <button
                  type="button"
                  onClick={() => handleNav('services')}
                  className="inline-flex items-center justify-center gap-2 px-3 sm:px-5 py-3 min-h-[44px] sm:min-h-[48px] rounded-md text-xs sm:text-sm font-semibold bg-white/8 hover:bg-white/14 border border-white/20 text-white transition-colors cursor-pointer"
                >
                  <Layers className="w-4 h-4 text-sky-300 shrink-0" />
                  <span className="truncate">{heroCopy.ctaSecondary}</span>
                </button>
              </div>
            </div>

            {/* Official FLOW LINES Crest — compact horizontal on vertical mobile, dramatic vertical card on lg+ */}
            <div className="lg:col-span-5 flex flex-col items-stretch lg:items-end">
              <div className="relative flex flex-row lg:flex-col items-center p-4 sm:p-6 lg:p-8 gap-4 lg:gap-0 rounded-2xl bg-[#0F234B]/75 border border-white/12 shadow-2xl lg:max-w-sm w-full">
                <div className="w-16 h-16 sm:w-24 sm:h-24 lg:w-36 lg:h-36 rounded-full overflow-hidden bg-white p-2 sm:p-2.5 lg:p-3 shadow-xl flex items-center justify-center border-2 lg:border-4 border-[#1351B4]/40 shrink-0">
                  <img
                    src={logoSrc}
                    alt="FLOW LINES Official Emblem"
                    className="w-full h-full object-contain"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = BrandImages.logo;
                    }}
                  />
                </div>

                <div className="flex-1 min-w-0 lg:mt-5 text-start lg:text-center space-y-1 lg:space-y-1.5">
                  <div className="text-base sm:text-xl lg:text-2xl font-black tracking-tight text-white">
                    {facilityName}
                  </div>
                  <div className="text-[11px] sm:text-xs font-medium text-sky-300">
                    {t('brand.sub')}
                  </div>
                  <p className="text-[11px] sm:text-xs text-slate-300 pt-0.5 leading-snug line-clamp-2 lg:line-clamp-none">
                    {slogan}
                  </p>
                  <div className="pt-2 mt-2 border-t border-white/10 w-full flex items-center justify-between gap-2 text-[10px] sm:text-[11px] font-mono text-slate-300">
                    <span>Khormaksar, Aden</span>
                    <span dir="ltr">+967-773995695</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Official Bottom Multi-Color Flow Ribbon Accent */}
        <SpectrumHairline />
      </section>
    </>
  );
};
