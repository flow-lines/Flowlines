import React, { useState, useEffect } from 'react';
import { ServiceItem } from '../types';
import { HomeModulesRegistry } from '../types/modules';
import { INITIAL_MODULES_CONFIG } from '../data/initialModules';
import { fetchPublicSiteConfig } from '../services/firestoreSync';

import { HeaderHeroModule } from '../components/modules/HeaderHeroModule';
import { CinematicSliderModule } from '../components/modules/CinematicSliderModule';
import { TickerMarqueeModule } from '../components/modules/TickerMarqueeModule';
import { AboutDirectorialModule } from '../components/modules/AboutDirectorialModule';
import { ServicesCarouselModule } from '../components/modules/ServicesCarouselModule';
import { FeaturesShowcaseModule } from '../components/modules/FeaturesShowcaseModule';
import { ChallengesSolutionsModule } from '../components/modules/ChallengesSolutionsModule';
import { TestimonialsCarouselModule } from '../components/modules/TestimonialsCarouselModule';
import { BrandPartnersModule } from '../components/modules/BrandPartnersModule';
import { FeaturedPromotionsModule } from '../components/modules/FeaturedPromotionsModule';
import { SavingsCalculatorModule } from '../components/modules/SavingsCalculatorModule';
import { ConsultationBookingModule } from '../components/modules/ConsultationBookingModule';
import { BlogFeedModule } from '../components/modules/BlogFeedModule';
import { FaqAccordionModule } from '../components/modules/FaqAccordionModule';
import { ContactOmnichannelModule } from '../components/modules/ContactOmnichannelModule';
import { FooterModule } from '../components/modules/FooterModule';

interface HomePageProps {
  services: ServiceItem[];
  onNavigate: (page: string, extra?: any) => void;
  onOpenServiceModal: (service: ServiceItem) => void;
  onToggleMobileMenu?: () => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  services,
  onNavigate,
  onOpenServiceModal,
  onToggleMobileMenu,
}) => {
  const [modulesConfig, setModulesConfig] = useState<HomeModulesRegistry>(INITIAL_MODULES_CONFIG);

  const fetchModules = async () => {
    try {
      const cloudModules = await fetchPublicSiteConfig<HomeModulesRegistry>('homeModules');
      if (cloudModules && Array.isArray(cloudModules.modulesOrder)) {
        setModulesConfig(cloudModules);
        return;
      }
      const res = await fetch('/api/modules');
      if (res.ok) {
        const data = await res.json();
        if (data.modules && data.modules.modulesOrder) {
          setModulesConfig(data.modules);
        }
      }
    } catch (err) {
      console.error('Error fetching modules config:', err);
    }
  };

  useEffect(() => {
    fetchModules();
  }, []);

  const orderedModules = [...(modulesConfig.modulesOrder || INITIAL_MODULES_CONFIG.modulesOrder)].sort(
    (a, b) => a.order - b.order
  );

  return (
    <div className="w-full bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-slate-100 overflow-x-hidden min-h-screen transition-colors">
      {orderedModules.map((mod) => {
        if (!mod.enabled) return null;

        switch (mod.id) {
          case 'header_hero':
            return (
              <HeaderHeroModule
                key={mod.id}
                settings={modulesConfig.header_hero}
                onNavigate={onNavigate}
                onToggleMobileMenu={onToggleMobileMenu}
              />
            );

          case 'cinematic_slider':
            return (
              <CinematicSliderModule
                key={mod.id}
                settings={modulesConfig.cinematic_slider}
                onNavigate={onNavigate}
              />
            );

          case 'ticker_marquee':
            return (
              <TickerMarqueeModule
                key={mod.id}
                settings={modulesConfig.ticker_marquee}
                onNavigate={onNavigate}
              />
            );

          case 'about_directorial':
            return (
              <AboutDirectorialModule
                key={mod.id}
                settings={modulesConfig.about_directorial}
                onNavigate={onNavigate}
              />
            );

          case 'services_carousel':
            return (
              <React.Fragment key={mod.id}>
                <ServicesCarouselModule
                  settings={modulesConfig.services_carousel}
                  services={services}
                  onNavigate={onNavigate}
                  onOpenServiceModal={onOpenServiceModal}
                />
                <FeaturesShowcaseModule onNavigate={onNavigate} />
                <ChallengesSolutionsModule onNavigate={onNavigate} />
              </React.Fragment>
            );

          case 'featured_promotions':
            return (
              <React.Fragment key={mod.id}>
                <FeaturedPromotionsModule
                  settings={modulesConfig.featured_promotions}
                  onNavigate={onNavigate}
                />
                <SavingsCalculatorModule onNavigate={onNavigate} />
              </React.Fragment>
            );

          case 'testimonials_carousel':
            return (
              <TestimonialsCarouselModule
                key={mod.id}
                settings={modulesConfig.testimonials_carousel}
                onRefresh={fetchModules}
              />
            );

          case 'brand_partners':
            return (
              <BrandPartnersModule
                key={mod.id}
                settings={modulesConfig.brand_partners}
              />
            );

          case 'blog_feed':
            return (
              <BlogFeedModule
                key={mod.id}
                settings={modulesConfig.blog_feed}
                onNavigate={onNavigate}
              />
            );

          case 'faq_accordion':
            return (
              <FaqAccordionModule
                key={mod.id}
                settings={modulesConfig.faq_accordion}
              />
            );

          case 'contact_omnichannel':
            return (
              <React.Fragment key={mod.id}>
                <ConsultationBookingModule />
                <ContactOmnichannelModule
                  settings={modulesConfig.contact_omnichannel}
                  onNavigate={onNavigate}
                />
              </React.Fragment>
            );

          case 'footer_module':
            return (
              <FooterModule
                key={mod.id}
                settings={modulesConfig.footer_module}
                onNavigate={onNavigate}
              />
            );

          default:
            return null;
        }
      })}
    </div>
  );
};
