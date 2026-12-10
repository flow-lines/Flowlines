import React from 'react';
import { TickerMarqueeSettings } from '../../types/modules';
import { INITIAL_MODULES_CONFIG } from '../../data/initialModules';
import { useLanguage } from '../../context/LanguageContext';
import { OFFICIAL_TICKER_ITEMS } from '../../utils/i18nData';
import { Newspaper, Sparkles, Megaphone, Tag, CircleDot } from 'lucide-react';

interface TickerMarqueeModuleProps {
  settings: TickerMarqueeSettings;
  onNavigate: (page: string, extra?: any) => void;
}

const TAG_STYLES = [
  'bg-[#1351B4] text-white',
  'bg-[#00A4E4] text-[#06132E]',
  'bg-[#1EB25A] text-white',
  'bg-[#F5B400] text-[#06132E]',
];

const CATEGORY_META: Record<
  string,
  { en: string; ar: string; Icon: React.ElementType }
> = {
  news: { en: 'NEWS', ar: 'أخبار', Icon: Newspaper },
  special_offer: { en: 'OFFER', ar: 'عرض مميز', Icon: Sparkles },
  announcement: { en: 'NOTICE', ar: 'إعلان', Icon: Megaphone },
  marketing: { en: 'PROFILE', ar: 'رسالة تسويقية', Icon: Tag },
  general: { en: 'UPDATE', ar: 'تحديث', Icon: CircleDot },
};

const DEFAULT_TICKER = INITIAL_MODULES_CONFIG.ticker_marquee;

export const TickerMarqueeModule: React.FC<TickerMarqueeModuleProps> = ({
  settings,
  onNavigate,
}) => {
  const { language, isRtl } = useLanguage();

  const speedSec = Math.max(12, settings.speedSeconds || 34);
  const cmsItems = settings.items || DEFAULT_TICKER.items;

  const isUntouchedDefaults =
    cmsItems.length === DEFAULT_TICKER.items.length &&
    cmsItems.every(
      (item, idx) =>
        item.id === DEFAULT_TICKER.items[idx].id &&
        item.textEn === DEFAULT_TICKER.items[idx].textEn &&
        item.textAr === DEFAULT_TICKER.items[idx].textAr &&
        item.category === DEFAULT_TICKER.items[idx].category
    );

  const items =
    isUntouchedDefaults && language !== 'ar' && language !== 'en'
      ? (OFFICIAL_TICKER_ITEMS[language] || OFFICIAL_TICKER_ITEMS.en).map((it) => ({
          id: it.id,
          tag: it.tag,
          text: it.text,
          link: it.link,
          category: 'general',
        }))
      : cmsItems.map((it) => {
          const meta = CATEGORY_META[it.category] || CATEGORY_META.general;
          return {
            id: it.id,
            tag: language === 'ar' ? meta.ar : meta.en,
            text: language === 'ar' ? it.textAr || it.textEn : it.textEn || it.textAr,
            link: it.link,
            category: it.category,
          };
        });

  if (items.length === 0) return null;
  const loopItems = [...items, ...items];

  const useRtlAnimation = settings.direction
    ? settings.direction === 'rtl' || isRtl
    : isRtl;
  const animationClass = useRtlAnimation ? 'animate-marqueeRtl' : 'animate-marqueeLtr';

  const handleItemClick = (link?: string) => {
    if (!link) return;
    if (link.includes(':')) {
      const [page, param] = link.split(':');
      onNavigate(page, param);
    } else {
      onNavigate(link);
    }
  };

  return (
    <div
      dir="ltr"
      className="w-full bg-[#08183A] border-y border-white/12 overflow-hidden py-3 select-none marquee-pause-on-hover"
      aria-label="Operational Updates Ticker"
    >
      <div className="flex w-max items-center">
        <div
          className={`${animationClass} items-center whitespace-nowrap`}
          style={{ animationDuration: `${speedSec}s` }}
        >
          {loopItems.map((item, idx) => {
            const Icon = (CATEGORY_META[item.category] || CATEGORY_META.general).Icon;
            return (
              <button
                key={`${item.id}-${idx}`}
                type="button"
                dir={language === 'ar' ? 'rtl' : 'ltr'}
                onClick={() => handleItemClick(item.link)}
                className="inline-flex items-center gap-2.5 px-5 sm:px-6 text-xs sm:text-sm text-slate-100 hover:text-white transition-colors cursor-pointer"
              >
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider ${
                    TAG_STYLES[idx % TAG_STYLES.length]
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  <span>{item.tag}</span>
                </span>
                <span className="font-medium tracking-wide">{item.text}</span>
                <span className="text-white/25 ms-2" aria-hidden="true">
                  /
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

