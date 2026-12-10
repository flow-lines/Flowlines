import React from 'react';
import { ContactOmnichannelSettings } from '../../types/modules';
import { INITIAL_MODULES_CONFIG } from '../../data/initialModules';
import { useLanguage } from '../../context/LanguageContext';
import { OFFICIAL_CONTACT } from '../../utils/i18nData';
import { FlowRingsBackdrop } from '../FlowLinesMotif';
import { Mail, Phone, MapPin, Globe, ArrowRight, ArrowLeft } from 'lucide-react';

interface ContactOmnichannelModuleProps {
  settings: ContactOmnichannelSettings;
  onNavigate: (page: string, extra?: any) => void;
}

const DEFAULT_CONTACT = INITIAL_MODULES_CONFIG.contact_omnichannel;

export const ContactOmnichannelModule: React.FC<ContactOmnichannelModuleProps> = ({
  settings,
  onNavigate,
}) => {
  const { language, isRtl, t } = useLanguage();
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  const address = OFFICIAL_CONTACT.addressByLang[language] || OFFICIAL_CONTACT.addressByLang.en;
  const headingEdited =
    settings.headingEn !== DEFAULT_CONTACT.headingEn ||
    settings.headingAr !== DEFAULT_CONTACT.headingAr;
  const displayHeading = headingEdited
    ? language === 'ar'
      ? settings.headingAr
      : settings.headingEn
    : t('contact.heading');

  const phone = settings.directPhone || OFFICIAL_CONTACT.phone;
  const primaryEmail = settings.officialEmail || OFFICIAL_CONTACT.emails.crm;

  return (
    <section className="relative w-full bg-[#08183A] text-white py-14 sm:py-24 overflow-hidden">
      <FlowRingsBackdrop className="absolute -bottom-32 -end-32 w-[460px] h-[460px]" opacity={0.22} />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-white/10 pb-8">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.16em] text-sky-300 font-bold">
              <span className="w-6 h-[2px] fl-spectrum-bar inline-block" aria-hidden="true" />
              <span>{t('contact.badge')}</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white">
              {displayHeading}
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              {t('contact.subheading')}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('quote')}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[44px] rounded-md text-xs sm:text-sm font-bold bg-[#1351B4] hover:bg-[#0E3F91] text-white transition-colors cursor-pointer shrink-0"
          >
            <span>{t('cta.requestQuote')}</span>
            <ArrowIcon className="w-4 h-4" />
          </button>
        </div>

        {/* Official Contact Directory Cards (Matching PDF Page 12) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl bg-[#0F234B]/80 border border-white/12 p-5 space-y-2.5">
            <div className="w-9 h-9 rounded-md bg-[#E52521] flex items-center justify-center text-white">
              <MapPin className="w-4 h-4" />
            </div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
              {t('contact.locationLabel')}
            </div>
            <div className="text-sm font-bold text-white leading-snug">{address}</div>
          </div>

          <a
            href={`tel:${phone}`}
            className="rounded-xl bg-[#0F234B]/80 border border-white/12 hover:border-sky-400/50 p-5 space-y-2.5 transition-colors block"
          >
            <div className="w-9 h-9 rounded-md bg-[#1EB25A] flex items-center justify-center text-white">
              <Phone className="w-4 h-4" />
            </div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
              {t('contact.phoneLabel')}
            </div>
            <div className="text-sm font-mono font-bold text-white" dir="ltr">
              {phone}
            </div>
          </a>

          <a
            href={`mailto:${primaryEmail}`}
            className="rounded-xl bg-[#0F234B]/80 border border-white/12 hover:border-sky-400/50 p-5 space-y-2.5 transition-colors block"
          >
            <div className="w-9 h-9 rounded-md bg-[#00A4E4] flex items-center justify-center text-[#06132E]">
              <Mail className="w-4 h-4" />
            </div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
              {t('contact.procurementEmailLabel')}
            </div>
            <div className="text-sm font-mono font-bold text-sky-300" dir="ltr">
              {OFFICIAL_CONTACT.emails.crm}
            </div>
            <div className="text-xs font-mono text-slate-400" dir="ltr">
              {primaryEmail}
            </div>
          </a>

          <a
            href={`mailto:${OFFICIAL_CONTACT.emails.executive}`}
            className="rounded-xl bg-[#0F234B]/80 border border-white/12 hover:border-sky-400/50 p-5 space-y-2.5 transition-colors block"
          >
            <div className="w-9 h-9 rounded-md bg-[#F5B400] flex items-center justify-center text-[#06132E]">
              <Globe className="w-4 h-4" />
            </div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
              {t('contact.executiveEmailLabel')}
            </div>
            <div className="text-sm font-mono font-bold text-amber-300" dir="ltr">
              {OFFICIAL_CONTACT.emails.executive}
            </div>
            <div className="text-xs font-mono text-slate-400" dir="ltr">
              {OFFICIAL_CONTACT.websiteDisplay}
            </div>
          </a>
        </div>
      </div>
    </section>
  );
};

