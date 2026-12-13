import React from 'react';
import { Inbox, CheckSquare, Receipt, ScrollText, Menu } from 'lucide-react';

interface AdminMobileDockProps {
  activeTab: string;
  unreadInboxCount: number;
  isAr: boolean;
  onSelectTab: (tab: any) => void;
  onOpenDrawer: () => void;
}

export const AdminMobileDock: React.FC<AdminMobileDockProps> = ({
  activeTab,
  unreadInboxCount,
  isAr,
  onSelectTab,
  onOpenDrawer,
}) => {
  const items = [
    {
      id: 'inbox',
      label: isAr ? 'الوارد' : 'Inbox',
      icon: Inbox,
      badge: unreadInboxCount,
    },
    {
      id: 'operations',
      label: isAr ? 'المهام' : 'Tasks',
      icon: CheckSquare,
    },
    {
      id: 'invoices',
      label: isAr ? 'الفواتير' : 'Invoices',
      icon: Receipt,
    },
    {
      id: 'documents',
      label: isAr ? 'الخطابات' : 'Letters',
      icon: ScrollText,
    },
  ];

  return (
    <nav
      aria-label="Admin Mobile Navigation Dock"
      className="no-print md:hidden fixed bottom-0 inset-x-0 z-40 h-14 bg-white/95 dark:bg-[#08183A]/95 backdrop-blur-md border-t border-slate-200 dark:border-white/15 shadow-[0_-4px_20px_rgba(8,24,58,0.1)]"
    >
      <div className="h-full px-1.5 grid grid-cols-5 items-center gap-1">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[44px] rounded-lg transition-colors cursor-pointer ${
                isActive
                  ? 'text-[#1351B4] dark:text-[#00A4E4] bg-[#1351B4]/10 dark:bg-white/10 font-bold'
                  : 'text-slate-600 dark:text-slate-300 font-medium'
              }`}
            >
              <div className="relative">
                <Icon className="w-4 h-4" />
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span className="absolute -top-1.5 -end-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#E52521] text-white text-[9px] font-mono font-bold flex items-center justify-center">
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
              </div>
              <span className="text-[10px] leading-none whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={onOpenDrawer}
          className="flex flex-col items-center justify-center gap-0.5 min-h-[44px] rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 font-medium cursor-pointer"
        >
          <Menu className="w-4 h-4" />
          <span className="text-[10px] leading-none whitespace-nowrap">
            {isAr ? 'الأقسام' : 'Menu'}
          </span>
        </button>
      </div>
    </nav>
  );
};
