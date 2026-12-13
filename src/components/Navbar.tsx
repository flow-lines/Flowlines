import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { LanguageSwitcher, ThemeToggleButton, SpectrumHairline } from './FlowLinesMotif';
import { PWAInstallButton } from './PWAInstallButton';
import { shareOrCopyUrl } from '../utils/shareUtils';
import {
  FileText,
  Search,
  Shield,
  ArrowRight,
  ArrowLeft,
  Menu,
  X,
  Share2,
  Check,
} from 'lucide-react';

interface NavbarProps {
  currentPage: string;
  onNavigate: (page: string, extra?: any) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentPage, onNavigate }) => {
  const { language, isRtl, t } = useLanguage();
  const { isAuthenticated, user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);

  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  const handleShare = async () => {
    const result = await shareOrCopyUrl({
      title: 'FLOW LINES · Supply Solutions & Logistics Services',
      url: typeof window !== 'undefined' ? window.location.href : 'https://flowlines.pro',
    });
    if (result === 'copied' || result === 'shared') {
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2500);
    }
  };

  const navLinks = [
    { id: 'home', label: t('nav.home') },
    { id: 'about', label: t('nav.about') },
    { id: 'services', label: t('nav.services') },
    { id: 'workflow', label: t('nav.workflow') },
    { id: 'suppliers', label: t('nav.suppliers') },
    { id: 'contact', label: t('nav.contact') },
  ];

  const handleNavClick = (pageId: string) => {
    onNavigate(pageId);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-[#08183A]/95 backdrop-blur-md text-white shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-3">
        {/* Official Brand Logo + Name */}
        <button
          type="button"
          onClick={() => handleNavClick('home')}
          className="flex items-center gap-2.5 cursor-pointer text-start focus:outline-none shrink-0"
          aria-label="FLOW LINES Home"
        >
          <span className="w-9 h-9 rounded-full overflow-hidden bg-white p-1 flex items-center justify-center shrink-0 shadow-xs">
            <img
              src="/assets/aistudio/20261210_100622______6a343978.png"
              alt="FLOW LINES"
              className="w-full h-full object-contain"
            />
          </span>
          <span className="font-extrabold text-sm sm:text-base tracking-tight text-white whitespace-nowrap">
            {t('brand.name')}
          </span>
        </button>

        {/* Desktop Navigation Links */}
        <nav className="hidden lg:flex items-center gap-1">
          {navLinks.map((link) => {
            const isActive =
              currentPage === link.id || (link.id === 'services' && currentPage === 'service');
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => handleNavClick(link.id)}
                className={`px-3 py-1.5 text-xs xl:text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-[#1351B4] text-white font-semibold'
                    : 'text-slate-200 hover:text-white hover:bg-white/10'
                }`}
              >
                {link.label}
              </button>
            );
          })}
        </nav>

        {/* Right Utilities: 5-Language Switcher + Theme Switch + Share + Admin Access + Primary Quote CTA */}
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
            onClick={() => handleNavClick('admin')}
            aria-label={t('nav.admin')}
            title={t('nav.admin')}
            className="inline-flex items-center justify-center gap-1.5 px-2 sm:px-3 min-h-[36px] sm:min-h-[38px] rounded-md text-[11px] sm:text-xs font-semibold border border-amber-400/40 bg-amber-400/10 hover:bg-amber-400/20 text-amber-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Shield className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span className="hidden sm:inline">{t('nav.admin')}</span>
          </button>

          <button
            type="button"
            onClick={() => handleNavClick('quote')}
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold bg-[#1351B4] hover:bg-[#0E3F91] text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{t('cta.requestQuote')}</span>
            <ArrowIcon className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden min-w-[38px] min-h-[38px] flex items-center justify-center rounded-md border border-white/15 bg-white/5 hover:bg-white/10 text-white cursor-pointer"
            aria-label="Toggle Menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Signature 4-Color Flow Spectrum Strip */}
      <SpectrumHairline className="h-[2px]" />

      {/* Mobile & Tablet Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-b border-white/10 bg-[#06132E] px-4 py-4 shadow-2xl">
          <nav className="flex flex-col gap-1.5 max-w-xl mx-auto">
            {navLinks.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => handleNavClick(link.id)}
                className={`text-start px-4 py-3 rounded-md text-sm font-medium transition-colors cursor-pointer ${
                  currentPage === link.id
                    ? 'bg-[#1351B4] text-white font-semibold'
                    : 'text-slate-200 hover:bg-white/10 hover:text-white'
                }`}
              >
                {link.label}
              </button>
            ))}

            <div className="h-px bg-white/10 my-2" />

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleNavClick('track')}
                className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-md text-xs font-medium bg-white/5 hover:bg-white/10 text-slate-200 cursor-pointer"
              >
                <Search className="w-3.5 h-3.5 text-sky-400" />
                <span>{t('nav.track')}</span>
              </button>

              <button
                type="button"
                onClick={() => handleNavClick('admin')}
                className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-md text-xs font-medium bg-white/5 hover:bg-white/10 text-slate-200 cursor-pointer"
              >
                <Shield className="w-3.5 h-3.5 text-amber-400" />
                <span>{t('nav.admin')}</span>
                {isAuthenticated && (
                  <span className="text-[10px] font-mono bg-amber-400/20 text-amber-300 px-1.5 py-0.5 rounded">
                    {user?.role.toUpperCase()}
                  </span>
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={handleShare}
              className="mt-1 w-full py-2.5 rounded-md text-xs font-medium bg-white/5 hover:bg-white/10 text-sky-200 flex items-center justify-center gap-2 cursor-pointer"
            >
              {shareCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Share2 className="w-3.5 h-3.5 text-sky-400" />}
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

            <button
              type="button"
              onClick={() => handleNavClick('quote')}
              className="mt-2 w-full py-3 rounded-md text-sm font-semibold bg-[#1351B4] hover:bg-[#0E3F91] text-white flex items-center justify-center gap-2 cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              <span>{t('cta.requestQuote')}</span>
            </button>

            <PWAInstallButton
              isAr={language === 'ar'}
              className="mt-1 w-full py-2.5 rounded-md text-xs font-semibold border border-white/15 bg-white/5 hover:bg-white/10 text-sky-200 flex items-center justify-center gap-2 cursor-pointer"
            />
          </nav>
        </div>
      )}
    </header>
  );
};
