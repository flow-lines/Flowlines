import React from 'react';
import { Home, Layers, FileText, Search, PhoneCall } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface BottomAppBarProps {
  currentPage: string;
  onNavigate: (page: string, extra?: any) => void;
}

export const BottomAppBar: React.FC<BottomAppBarProps> = ({ currentPage, onNavigate }) => {
  const { t } = useLanguage();

  const items = [
    { id: 'home', label: t('dock.home'), icon: Home },
    { id: 'services', label: t('dock.services'), icon: Layers },
    { id: 'quote', label: t('dock.quote'), icon: FileText, primary: true },
    { id: 'track', label: t('dock.track'), icon: Search },
    { id: 'contact', label: t('dock.contact'), icon: PhoneCall },
  ];

  return (
    <nav
      aria-label="Primary App Navigation Dock"
      className="no-print fixed bottom-0 inset-x-0 z-40 h-14 bg-white/95 dark:bg-[#08183A]/95 backdrop-blur-md border-t border-slate-200 dark:border-white/15 shadow-[0_-4px_20px_rgba(8,24,58,0.08)] dark:shadow-[0_-4px_24px_rgba(0,0,0,0.45)] transition-colors"
    >
      {/* Signature 4-Color Flow Hairline */}
      <div className="w-full h-[2px] fl-spectrum-bar" aria-hidden="true" />

      <div className="max-w-3xl mx-auto h-[calc(100%-2px)] px-2 sm:px-6 grid grid-cols-5 items-center gap-1">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive =
            currentPage === item.id || (item.id === 'services' && currentPage === 'service');

          if (item.primary) {
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 min-h-[44px] px-2 rounded-md font-semibold transition-all cursor-pointer active:scale-97 ${
                  isActive
                    ? 'bg-[#08183A] dark:bg-[#2877B8] text-white shadow-sm'
                    : 'bg-[#1351B4] hover:bg-[#0E3F91] text-white shadow-sm'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="text-[10px] sm:text-xs leading-none whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          }

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 min-h-[44px] px-1.5 rounded-md transition-colors cursor-pointer ${
                isActive
                  ? 'text-[#1351B4] dark:text-[#00A4E4] bg-[#1351B4]/8 dark:bg-white/10 font-bold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-[#08183A] dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-white/8 font-medium'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  isActive ? 'text-[#1351B4] dark:text-[#00A4E4]' : 'text-slate-500 dark:text-slate-400'
                }`}
              />
              <span className="text-[10px] sm:text-xs leading-none whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
