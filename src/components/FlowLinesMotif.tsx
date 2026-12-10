import React from 'react';
import { Globe, ChevronDown, Sun, Moon } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { SUPPORTED_LANGUAGES, SupportedLanguage } from '../utils/i18nData';

export const SpectrumHairline: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`w-full h-[3px] fl-spectrum-bar ${className}`} aria-hidden="true" />
);

export const ThemeToggleButton: React.FC<{ variant?: 'dark' | 'light' }> = ({ variant = 'dark' }) => {
  const { theme, toggleTheme } = useTheme();
  const { t } = useLanguage();
  const isDarkVariant = variant === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={theme === 'dark' ? t('theme.toLight') : t('theme.toDark')}
      title={theme === 'dark' ? t('theme.toLight') : t('theme.toDark')}
      className={`min-w-[38px] min-h-[38px] flex items-center justify-center rounded-md border transition-colors cursor-pointer shrink-0 ${
        isDarkVariant
          ? 'bg-[#06132E] border-white/15 text-amber-300 hover:bg-white/10'
          : 'bg-white border-slate-300 text-[#08183A] hover:bg-slate-100'
      }`}
    >
      {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4 text-sky-300" />}
    </button>
  );
};

/**
 * Official FLOW LINES interlocking 4-color flow-ring SVG motif from the 2027 Corporate Profile.
 */
export const FlowRingsBackdrop: React.FC<{ className?: string; opacity?: number }> = ({
  className = '',
  opacity = 0.22,
}) => (
  <svg
    viewBox="0 0 600 600"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`pointer-events-none select-none ${className}`}
    style={{ opacity }}
    aria-hidden="true"
  >
    <circle cx="300" cy="300" r="240" stroke="#1351B4" strokeWidth="1.5" strokeDasharray="6 6" />
    <path
      d="M 120 175 A 225 225 0 0 1 485 160"
      stroke="#E52521"
      strokeWidth="6"
      strokeLinecap="round"
    />
    <path
      d="M 495 190 A 210 210 0 0 1 450 475"
      stroke="#F5B400"
      strokeWidth="5"
      strokeLinecap="round"
    />
    <path
      d="M 420 495 A 220 220 0 0 1 130 430"
      stroke="#1EB25A"
      strokeWidth="5.5"
      strokeLinecap="round"
    />
    <path
      d="M 110 400 A 215 215 0 0 1 105 210"
      stroke="#00A4E4"
      strokeWidth="4.5"
      strokeLinecap="round"
    />
    <circle cx="300" cy="300" r="158" stroke="#00A4E4" strokeWidth="1" strokeOpacity="0.4" />
    <circle cx="300" cy="300" r="102" stroke="#F57C00" strokeWidth="1" strokeOpacity="0.35" />
  </svg>
);

/**
 * Compact 5-language switcher (AR | EN | FR | DE | 中文)
 * Uses a single native compact selector on narrow screens and crisp segmented buttons on md+ viewports.
 */
export const LanguageSwitcher: React.FC<{ variant?: 'dark' | 'light' }> = ({ variant = 'dark' }) => {
  const { language, setLanguage } = useLanguage();

  const isDark = variant === 'dark';

  return (
    <div className="flex items-center shrink-0">
      {/* Desktop / Tablet Segmented Selector */}
      <div
        className={`hidden md:flex items-center rounded-md p-0.5 border ${
          isDark
            ? 'bg-[#06132E] border-white/15'
            : 'bg-slate-100 border-slate-200'
        }`}
        role="group"
        aria-label="Select Language"
      >
        {SUPPORTED_LANGUAGES.map((lang) => {
          const active = language === lang.code;
          return (
            <button
              key={lang.code}
              type="button"
              onClick={() => setLanguage(lang.code)}
              aria-pressed={active}
              title={lang.nativeName}
              className={`px-2 py-1 text-[11px] font-mono font-semibold rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[#1351B4] text-white shadow-xs'
                  : isDark
                  ? 'text-slate-300 hover:text-white hover:bg-white/10'
                  : 'text-slate-600 hover:text-[#08183A] hover:bg-white'
              }`}
            >
              {lang.label}
            </button>
          );
        })}
      </div>

      {/* Mobile Compact Dropdown */}
      {(() => {
        const currentLangObj =
          SUPPORTED_LANGUAGES.find((l) => l.code === language) || SUPPORTED_LANGUAGES[0];
        return (
          <div
            className={`relative flex md:hidden items-center gap-1 px-2 min-h-[36px] rounded-md border cursor-pointer select-none ${
              isDark
                ? 'bg-[#06132E] text-white border-white/20 hover:bg-white/10'
                : 'bg-white text-[#08183A] border-slate-300 hover:bg-slate-100'
            }`}
          >
            <Globe
              className={`w-3.5 h-3.5 shrink-0 ${
                isDark ? 'text-sky-300' : 'text-[#1351B4]'
              }`}
            />
            <span className="text-[11px] font-mono font-bold leading-none">
              {currentLangObj.label}
            </span>
            <ChevronDown
              className={`w-3 h-3 shrink-0 ${
                isDark ? 'text-slate-300' : 'text-slate-500'
              }`}
            />
            <select
              aria-label="Language"
              value={language}
              onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code} className="bg-[#08183A] text-white">
                  {lang.label} · {lang.nativeName}
                </option>
              ))}
            </select>
          </div>
        );
      })()}
    </div>
  );
};
