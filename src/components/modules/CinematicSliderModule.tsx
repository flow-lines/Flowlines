import React, { useState, useEffect, useCallback } from 'react';
import { CinematicSliderSettings } from '../../types/modules';
import { useLanguage } from '../../context/LanguageContext';
import { INITIAL_MODULES_CONFIG } from '../../data/initialModules';
import { OFFICIAL_SLIDES } from '../../utils/i18nData';
import { BrandImages } from '../../assets/images';
import { SpectrumHairline } from '../FlowLinesMotif';
import {
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  ArrowLeft,
  Play,
  Pause,
} from 'lucide-react';

interface CinematicSliderModuleProps {
  settings: CinematicSliderSettings;
  onNavigate: (page: string, extra?: any) => void;
}

const SLIDE_IMAGE_MAP: Record<string, string> = {
  '/src/assets/images/multimodal_freight_1793843609104.jpg': BrandImages.freight,
  '/src/assets/images/solar_clean_energy_1793843608190.jpg': BrandImages.solar,
  '/src/assets/images/hvac_tech_engineer_1795908993507.jpg': BrandImages.hvacTech,
  '/src/assets/images/institutional_supplies_flatlay_1795908992364.jpg': BrandImages.suppliesFlatlay,
  '/src/assets/images/cold_chain_pharma_1793843609191.jpg': BrandImages.coldChain,
  '/src/assets/images/hero_global_logistics_1793843606919.jpg': BrandImages.hero,
};

const DEFAULT_SLIDES = INITIAL_MODULES_CONFIG.cinematic_slider.slides;

export const CinematicSliderModule: React.FC<CinematicSliderModuleProps> = ({
  settings,
  onNavigate,
}) => {
  const { language, isRtl, t } = useLanguage();
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  // Build synchronized localized slides: preserve 5-language profile text unless edited or added in CMS
  const profileSlides = OFFICIAL_SLIDES[language] || OFFICIAL_SLIDES.en;
  const rawCmsSlides = settings.slides && settings.slides.length > 0 ? settings.slides : DEFAULT_SLIDES;

  const slides = rawCmsSlides.map((s, idx) => {
    const p = profileSlides[idx % profileSlides.length];
    const defaultMatch = DEFAULT_SLIDES.find((d) => d.id === s.id);
    const titleEdited =
      !defaultMatch ||
      s.titleEn !== defaultMatch.titleEn ||
      s.titleAr !== defaultMatch.titleAr;
    const subEdited =
      !defaultMatch ||
      s.subtitleEn !== defaultMatch.subtitleEn ||
      s.subtitleAr !== defaultMatch.subtitleAr;
    const ctaEdited =
      !defaultMatch ||
      s.ctaTextEn !== defaultMatch.ctaTextEn ||
      s.ctaTextAr !== defaultMatch.ctaTextAr;

    const title =
      language === 'ar'
        ? s.titleAr || p.title
        : language === 'en'
        ? s.titleEn || p.title
        : titleEdited
        ? s.titleEn || s.titleAr || p.title
        : p.title;

    const subtitle =
      language === 'ar'
        ? s.subtitleAr || p.subtitle
        : language === 'en'
        ? s.subtitleEn || p.subtitle
        : subEdited
        ? s.subtitleEn || s.subtitleAr || p.subtitle
        : p.subtitle;

    const ctaText =
      language === 'ar'
        ? s.ctaTextAr || p.ctaText
        : language === 'en'
        ? s.ctaTextEn || p.ctaText
        : ctaEdited
        ? s.ctaTextEn || s.ctaTextAr || p.ctaText
        : p.ctaText;

    return {
      id: s.id,
      eyebrow: defaultMatch ? p.eyebrow : 'FLOW LINES · CUSTOM SLIDE',
      title,
      subtitle,
      ctaText,
      ctaLink: s.ctaLink || p.ctaLink,
      metricLabel: p.metricLabel,
      metricValue: defaultMatch ? p.metricValue : 'ACTIVE',
      imagePath: SLIDE_IMAGE_MAP[s.bgImageUrl] || s.bgImageUrl || SLIDE_IMAGE_MAP[p.imagePath] || BrandImages.freight,
    };
  });

  const duration = Math.max(3000, settings.autoplayDurationMs || 6500);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(0);

  const totalSlides = slides.length;

  useEffect(() => {
    if (currentIndex >= totalSlides && totalSlides > 0) {
      setCurrentIndex(0);
    }
  }, [totalSlides, currentIndex]);

  const goToSlide = useCallback(
    (index: number) => {
      if (totalSlides === 0) return;
      const normalized = (index + totalSlides) % totalSlides;
      setCurrentIndex(normalized);
      setProgress(0);
    },
    [totalSlides]
  );

  const nextSlide = useCallback(() => {
    goToSlide(currentIndex + 1);
  }, [currentIndex, goToSlide]);

  const prevSlide = useCallback(() => {
    goToSlide(currentIndex - 1);
  }, [currentIndex, goToSlide]);

  // Smooth linear timer progress bar
  useEffect(() => {
    if (!isPlaying || totalSlides <= 1) return;

    const tickMs = 50;
    const step = (tickMs / duration) * 100;

    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev + step >= 100) {
          setCurrentIndex((c) => (c + 1) % totalSlides);
          return 0;
        }
        return prev + step;
      });
    }, tickMs);

    return () => clearInterval(interval);
  }, [isPlaying, totalSlides, duration]);

  if (totalSlides === 0) return null;

  const activeSlide = slides[currentIndex] || slides[0];

  const handleCta = (link: string) => {
    if (!link) return;
    if (link.includes(':')) {
      const [page, param] = link.split(':');
      onNavigate(page, param);
    } else {
      onNavigate(link);
    }
  };

  const aspectClass =
    settings.aspectRatio === 'mobile_vertical'
      ? 'aspect-[4/4.6] sm:aspect-[16/9]'
      : settings.aspectRatio === 'standard_16_9'
      ? 'aspect-[16/10] sm:aspect-[16/9]'
      : 'aspect-[4/4.6] sm:aspect-[16/9] lg:aspect-[21/9]';

  return (
    <section
      aria-roledescription="carousel"
      aria-label="FLOW LINES Capabilities Showcase"
      className="w-full fl-dot-grid py-5 sm:py-10"
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="rounded-xl overflow-hidden bg-[#06132E] shadow-xl border border-slate-200 dark:border-white/15">
          {/* Slide Stage */}
          <div className={`relative w-full ${aspectClass} min-h-[370px] max-h-[540px] overflow-hidden`}>
            {slides.map((slide, idx) => {
              const isCurrent = idx === currentIndex;
              return (
                <div
                  key={slide.id}
                  aria-hidden={!isCurrent}
                  className={`absolute inset-0 transition-opacity duration-700 ease-out ${
                    isCurrent ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
                  }`}
                >
                  <img
                    src={slide.imagePath}
                    alt={slide.title}
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = BrandImages.hero;
                    }}
                    className={`absolute inset-0 w-full h-full object-cover object-center transition-transform duration-[7000ms] ease-out ${
                      isCurrent ? 'scale-105' : 'scale-100'
                    }`}
                  />
                  {/* Scrim tuned for crisp white typography readability */}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#06132E] via-[#06132E]/65 to-[#06132E]/25" />
                  <div className="absolute inset-0 bg-gradient-to-r from-[#06132E]/90 via-[#06132E]/45 to-transparent rtl:bg-gradient-to-l" />

                  <div className="relative z-10 h-full flex flex-col justify-end p-5 sm:p-10 lg:p-12">
                    <div className="max-w-2xl space-y-3 sm:space-y-4">
                      <div className="flex flex-wrap items-center gap-3 text-xs font-mono uppercase tracking-wider text-sky-300">
                        <span>{slide.eyebrow}</span>
                        <span className="text-white/30">·</span>
                        <span className="text-amber-300">{slide.metricValue}</span>
                      </div>

                      <h2 className="text-2xl sm:text-4xl lg:text-[2.6rem] font-extrabold text-white tracking-tight leading-[1.15]">
                        {slide.title}
                      </h2>

                      <p className="text-xs sm:text-sm lg:text-base text-slate-200 leading-relaxed line-clamp-3">
                        {slide.subtitle}
                      </p>

                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => handleCta(slide.ctaLink)}
                          className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-md text-xs sm:text-sm font-bold bg-[#1351B4] hover:bg-[#0E3F91] text-white transition-colors cursor-pointer"
                        >
                          <span>{slide.ctaText}</span>
                          <ArrowIcon className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Dedicated Bottom Control Dock: Progress Time Bar + Bottom Arrows + Slide Numbers */}
          <div className="bg-[#08183A] text-white">
            {/* Linear Slide Timer Progress Bar */}
            <div className="w-full h-1 bg-white/15 overflow-hidden" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100}>
              <div
                className="h-full fl-spectrum-bar transition-[width] duration-75 ease-linear"
                style={{ width: `${progress}%` }}
              />
            </div>

            <div className="px-3 sm:px-6 lg:px-8 py-2.5 sm:py-3 flex flex-wrap items-center justify-between gap-2">
              {/* Bottom Arrow Controls (Prev / Play-Pause / Next) */}
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={prevSlide}
                  aria-label={t('slider.previous')}
                  className="min-w-[36px] min-h-[36px] sm:min-w-[44px] sm:min-h-[44px] rounded-md bg-white/8 hover:bg-[#1351B4] border border-white/15 flex items-center justify-center text-white transition-colors cursor-pointer"
                >
                  {isRtl ? <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" /> : <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />}
                </button>

                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  aria-label={isPlaying ? t('slider.pause') : t('slider.play')}
                  className="min-w-[36px] min-h-[36px] sm:min-w-[44px] sm:min-h-[44px] rounded-md bg-white/8 hover:bg-white/15 border border-white/15 flex items-center justify-center text-sky-300 transition-colors cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <Play className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
                </button>

                <button
                  type="button"
                  onClick={nextSlide}
                  aria-label={t('slider.next')}
                  className="min-w-[36px] min-h-[36px] sm:min-w-[44px] sm:min-h-[44px] rounded-md bg-white/8 hover:bg-[#1351B4] border border-white/15 flex items-center justify-center text-white transition-colors cursor-pointer"
                >
                  {isRtl ? <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" /> : <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />}
                </button>

                {/* Tabular Slide Index Counter (e.g., 01 / 04) */}
                <div className="ms-1 sm:ms-2 px-2 sm:px-3 py-1 sm:py-1.5 rounded-md bg-[#06132E] border border-white/10 font-mono text-[11px] sm:text-sm tabular-nums text-white font-semibold" dir="ltr">
                  <span>{String(currentIndex + 1).padStart(2, '0')}</span>
                  <span className="text-slate-400 mx-0.5 sm:mx-1">/</span>
                  <span className="text-slate-400">{String(totalSlides).padStart(2, '0')}</span>
                </div>
              </div>

              {/* Slide Number Chips / Indicators */}
              <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto max-w-full">
                {slides.map((slide, idx) => {
                  const active = idx === currentIndex;
                  return (
                    <button
                      key={slide.id}
                      type="button"
                      onClick={() => goToSlide(idx)}
                      aria-label={`Slide ${idx + 1}: ${slide.title}`}
                      className={`h-8 sm:h-9 min-w-[30px] sm:min-w-[38px] px-1.5 sm:px-2.5 rounded-md font-mono text-[11px] sm:text-xs font-bold transition-all cursor-pointer border shrink-0 ${
                        active
                          ? 'bg-[#1351B4] border-[#1351B4] text-white'
                          : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/15 hover:text-white'
                      }`}
                    >
                      {String(idx + 1).padStart(2, '0')}
                    </button>
                  );
                })}
              </div>
            </div>

            <SpectrumHairline className="h-[2px]" />
          </div>
        </div>
      </div>
    </section>
  );
};
