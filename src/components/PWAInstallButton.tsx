import React, { useState } from 'react';
import { Download, Share, PlusSquare, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  isAr?: boolean;
  className?: string;
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  isAr = true,
  className = '',
  compact = false,
}) => {
  const { canPromptInstall, isIOS, isInstalled, promptInstall } = usePWAInstall();
  const [showIOSHelp, setShowIOSHelp] = useState(false);

  if (isInstalled) return null;
  if (!canPromptInstall && !isIOS) return null;

  const handleClick = async () => {
    if (canPromptInstall) {
      await promptInstall();
    } else if (isIOS) {
      setShowIOSHelp(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={
          className ||
          'inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[38px] rounded-md text-xs font-semibold border border-white/20 bg-white/10 hover:bg-white/20 text-white cursor-pointer transition-colors whitespace-nowrap'
        }
        title={isAr ? 'تثبيت تطبيق فلو لاينز' : 'Install FLOW LINES App'}
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>
          {compact
            ? isAr
              ? 'تثبيت'
              : 'Install'
            : isAr
            ? 'تثبيت التطبيق'
            : 'Install App'}
        </span>
      </button>

      {showIOSHelp && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
          onClick={() => setShowIOSHelp(false)}
        >
          <div
            dir={isAr ? 'rtl' : 'ltr'}
            className="w-full max-w-sm bg-white dark:bg-[#17283D] text-[#08183A] dark:text-white rounded-2xl border border-slate-200 dark:border-white/15 p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-3">
              <h3 className="text-sm font-bold">
                {isAr ? 'تثبيت تطبيق فلو لاينز على iPhone' : 'Install FLOW LINES on iPhone'}
              </h3>
              <button
                type="button"
                onClick={() => setShowIOSHelp(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <div className="flex items-center gap-3">
                <span className="w-7 h-7 rounded-lg bg-[#1351B4]/10 text-[#1351B4] dark:text-sky-300 flex items-center justify-center font-bold shrink-0">
                  1
                </span>
                <span className="flex items-center gap-1.5 flex-wrap">
                  {isAr ? 'اضغط على أيقونة المشاركة' : 'Tap the Share icon'}
                  <Share className="w-4 h-4 text-[#1351B4] dark:text-sky-300 inline" />
                  {isAr ? 'في شريط Safari بالأسفل' : 'in Safari toolbar'}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="w-7 h-7 rounded-lg bg-[#1351B4]/10 text-[#1351B4] dark:text-sky-300 flex items-center justify-center font-bold shrink-0">
                  2
                </span>
                <span className="flex items-center gap-1.5 flex-wrap">
                  {isAr ? 'اختر "إضافة إلى الصفحة الرئيسية"' : 'Select "Add to Home Screen"'}
                  <PlusSquare className="w-4 h-4 text-[#1351B4] dark:text-sky-300 inline" />
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowIOSHelp(false)}
              className="w-full py-2.5 rounded-lg bg-[#1351B4] text-white text-xs font-bold cursor-pointer"
            >
              {isAr ? 'فهمت' : 'Got it'}
            </button>
          </div>
        </div>
      )}
    </>
  );
};
