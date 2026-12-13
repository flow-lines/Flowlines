import React from 'react';
import { FooterModuleSettings } from '../../types/modules';
import { INITIAL_MODULES_CONFIG } from '../../data/initialModules';
import { useLanguage } from '../../context/LanguageContext';
import { OFFICIAL_CONTACT, getServiceTitle } from '../../utils/i18nData';
import { APPROVED_SERVICE_CATEGORIES } from '../../utils/procurementLogic';
import { resolveOfficialLogoUrl } from '../../assets/images';
import { SpectrumHairline } from '../FlowLinesMotif';
import { Mail, Phone, MapPin, ShieldCheck, ArrowRight, ArrowLeft } from 'lucide-react';

interface FooterModuleProps {
  settings: FooterModuleSettings;
  onNavigate: (page: string, extra?: any) => void;
}

const DEFAULT_FOOTER = INITIAL_MODULES_CONFIG.footer_module;

export const FooterModule: React.FC<FooterModuleProps> = ({ settings, onNavigate }) => {
  const { language, isRtl, t } = useLanguage();
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  const addrEdited =
    settings.headquartersAddressEn !== DEFAULT_FOOTER.headquartersAddressEn ||
    settings.headquartersAddressAr !== DEFAULT_FOOTER.headquartersAddressAr;
  const address = addrEdited
    ? language === 'ar'
      ? settings.headquartersAddressAr
      : settings.headquartersAddressEn
    : OFFICIAL_CONTACT.addressByLang[language] || OFFICIAL_CONTACT.addressByLang.en;

  const phone = settings.phone || OFFICIAL_CONTACT.phone;
  const generalEmail = settings.generalEmail || OFFICIAL_CONTACT.emails.general;
  const procurementEmail = settings.procurementEmail || OFFICIAL_CONTACT.emails.crm;
  const copyEdited =
    settings.copyrightTextEn !== DEFAULT_FOOTER.copyrightTextEn ||
    settings.copyrightTextAr !== DEFAULT_FOOTER.copyrightTextAr;
  const copyrightText = copyEdited
    ? language === 'ar'
      ? settings.copyrightTextAr
      : settings.copyrightTextEn
    : `© 2027 FLOW LINES · ${OFFICIAL_CONTACT.websiteDisplay}`;

  const socialEntries = Object.entries(settings.socialLinks || {}).filter(
    ([, val]) => Boolean(val && String(val).trim().length > 0)
  );

  const col1Services = APPROVED_SERVICE_CATEGORIES.slice(0, 6);
  const col2Services = APPROVED_SERVICE_CATEGORIES.slice(6, 12);

  return (
    <footer className="bg-[#06132E] text-slate-300 border-t border-white/10 pt-14 pb-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 mb-12">
          {/* Brand Summary */}
          <div className="lg:col-span-2 space-y-5">
            <div className="flex items-center gap-3">
              <span className="w-11 h-11 rounded-full overflow-hidden bg-white p-1.5 flex items-center justify-center shrink-0">
                <img
                  src={resolveOfficialLogoUrl(settings.logoUrl)}
                  alt="FLOW LINES"
                  className="w-full h-full object-contain"
                />
              </span>
              <div>
                <div className="font-extrabold text-base text-white tracking-tight">
                  {t('brand.name')}
                </div>
                <div className="text-xs text-sky-300">{t('brand.sub')}</div>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-md">
              {t('brand.tagline')}
            </p>

            <div className="p-4 rounded-xl bg-[#0F234B]/70 border border-white/10 text-xs text-slate-300 flex items-start gap-2.5 max-w-md">
              <ShieldCheck className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{t('brand.officialNotice')}</span>
            </div>
          </div>

          {/* Services 1-6 */}
          <div>
            <h4 className="text-xs font-mono uppercase tracking-wider text-sky-300 font-bold mb-4">
              {t('services.energy')} & {t('services.technical')}
            </h4>
            <ul className="space-y-2.5 text-xs text-slate-300">
              {col1Services.map((id) => (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => onNavigate('service', id)}
                    className="hover:text-white transition-colors cursor-pointer text-start"
                  >
                    {getServiceTitle(id, language)}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Services 7-12 */}
          <div>
            <h4 className="text-xs font-mono uppercase tracking-wider text-sky-300 font-bold mb-4">
              {t('services.supplies')} & {t('services.logistics')}
            </h4>
            <ul className="space-y-2.5 text-xs text-slate-300">
              {col2Services.map((id) => (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => onNavigate('service', id)}
                    className="hover:text-white transition-colors cursor-pointer text-start"
                  >
                    {getServiceTitle(id, language)}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Official Aden Contact */}
          <div className="space-y-4">
            <h4 className="text-xs font-mono uppercase tracking-wider text-sky-300 font-bold">
              {t('contact.badge')}
            </h4>
            <ul className="space-y-3 text-xs text-slate-300">
              <li className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#E52521] shrink-0 mt-0.5" />
                <span>{address}</span>
              </li>
              <li className="flex items-start gap-2">
                <Phone className="w-4 h-4 text-[#1EB25A] shrink-0 mt-0.5" />
                <a href={`tel:${phone}`} className="font-mono hover:text-white" dir="ltr">
                  {phone}
                </a>
              </li>
              <li className="flex items-start gap-2">
                <Mail className="w-4 h-4 text-[#00A4E4] shrink-0 mt-0.5" />
                <div className="space-y-0.5 font-mono" dir="ltr">
                  <a href={`mailto:${generalEmail}`} className="block hover:text-white">
                    {generalEmail}
                  </a>
                  <a href={`mailto:${procurementEmail}`} className="block hover:text-white">
                    {procurementEmail}
                  </a>
                  <a href={`mailto:${OFFICIAL_CONTACT.emails.executive}`} className="block hover:text-white">
                    {OFFICIAL_CONTACT.emails.executive}
                  </a>
                </div>
              </li>
            </ul>

            {socialEntries.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {socialEntries.map(([network, url]) => (
                  <a
                    key={network}
                    href={String(url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2 py-1 rounded bg-white/8 hover:bg-[#1351B4] text-[10px] font-mono uppercase text-sky-200 transition-colors"
                  >
                    {network.replace(/Channel$/i, '')}
                  </a>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => onNavigate('quote')}
              className="w-full py-2.5 px-3 min-h-[44px] text-xs font-bold rounded-md bg-[#1351B4] hover:bg-[#0E3F91] text-white flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <span>{t('cta.requestQuote')}</span>
              <ArrowIcon className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <SpectrumHairline className="h-[2px] mb-6" />

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400 font-mono">
          <div>{copyrightText}</div>
          <div className="flex flex-wrap items-center gap-5">
            <button type="button" onClick={() => onNavigate('privacy')} className="hover:text-white cursor-pointer">
              {t('nav.privacy')}
            </button>
            <button type="button" onClick={() => onNavigate('suppliers')} className="hover:text-white cursor-pointer">
              {t('nav.suppliers')}
            </button>
            <button type="button" onClick={() => onNavigate('workflow')} className="hover:text-white cursor-pointer">
              {t('nav.workflow')}
            </button>
            <button type="button" onClick={() => onNavigate('track')} className="hover:text-sky-300 cursor-pointer">
              {t('nav.track')}
            </button>
            <button type="button" onClick={() => onNavigate('verify')} className="hover:text-sky-300 cursor-pointer">
              {language === 'ar' ? 'التحقق من مستند' : 'Verify Document'}
            </button>
            <button type="button" onClick={() => onNavigate('admin')} className="hover:text-amber-300 cursor-pointer text-amber-400">
              {t('nav.admin')}
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
