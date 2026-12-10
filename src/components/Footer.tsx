import React, { useEffect, useState } from 'react';
import { FooterModule } from './modules/FooterModule';
import { INITIAL_MODULES_CONFIG } from '../data/initialModules';
import { FooterModuleSettings, HomeModulesRegistry } from '../types/modules';
import { fetchPublicSiteConfig } from '../services/firestoreSync';

interface FooterProps {
  onNavigate: (page: string, extra?: any) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const [footerSettings, setFooterSettings] = useState<FooterModuleSettings>(
    INITIAL_MODULES_CONFIG.footer_module
  );

  useEffect(() => {
    let active = true;
    (async () => {
      const cloudModules = await fetchPublicSiteConfig<HomeModulesRegistry>('homeModules');
      if (active && cloudModules?.footer_module) {
        setFooterSettings(cloudModules.footer_module);
        return;
      }
      try {
        const res = await fetch('/api/modules');
        if (res.ok && active) {
          const data = await res.json();
          if (data?.modules?.footer_module) {
            setFooterSettings(data.modules.footer_module);
          }
        }
      } catch {
        // Keep initial config on network fallback
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  return <FooterModule settings={footerSettings} onNavigate={onNavigate} />;
};
