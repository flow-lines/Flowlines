import React, { useState, useRef } from 'react';
import { TestimonialsSettings } from '../../types/modules';
import { INITIAL_MODULES_CONFIG } from '../../data/initialModules';
import { useLanguage } from '../../context/LanguageContext';
import { SupportedLanguage } from '../../utils/i18nData';
import { Star, ChevronLeft, ChevronRight, MessageSquarePlus, Send, CheckCircle2, X } from 'lucide-react';

interface TestimonialsCarouselModuleProps {
  settings: TestimonialsSettings;
  onRefresh?: () => void;
}

const SECTION_LABELS: Record<SupportedLanguage, { heading: string; sub: string; shareBtn: string; thankYou: string }> = {
  en: {
    heading: 'Institutional Feedback & Client Trust',
    sub: 'Direct reviews from procurement officers, project engineers, and logistics coordinators.',
    shareBtn: 'Submit Feedback',
    thankYou: 'Feedback received and queued for review.',
  },
  ar: {
    heading: 'ثقة العملاء وتقييمات إدارات المشتريات',
    sub: 'آراء وتقييمات موثقة من مسؤولي التوريد ومديري المشاريع ومنسقي العمليات اللوجستية.',
    shareBtn: 'إضافة تقييم',
    thankYou: 'تم استلام تقييمكم بنجاح وسيظهر بعد المراجعة.',
  },
  fr: {
    heading: 'Retours d’expérience & Confiance client',
    sub: 'Témoignages de responsables achats, chefs de projet et coordinateurs logistiques.',
    shareBtn: 'Laisser un avis',
    thankYou: 'Avis transmis avec succès pour validation.',
  },
  de: {
    heading: 'Kundenstimmen & Projekterfahrungen',
    sub: 'Rückmeldungen von Einkaufsleitern, Projektingenieuren und Logistikkoordinatoren.',
    shareBtn: 'Feedback senden',
    thankYou: 'Vielen Dank – Ihr Feedback wird geprüft.',
  },
  zh: {
    heading: '客户信赖与采购机构评价',
    sub: '来自国际组织采购专员、工程经理及物流协调员的真实反馈。',
    shareBtn: '提交合作评价',
    thankYou: '评价已收到，审核后将正式发布。',
  },
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return 'FL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
}

export const TestimonialsCarouselModule: React.FC<TestimonialsCarouselModuleProps> = ({
  settings,
  onRefresh,
}) => {
  const { language, isRtl } = useLanguage();
  const carouselRef = useRef<HTMLDivElement>(null);

  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [clientName, setClientName] = useState('');
  const [clientRole, setClientRole] = useState('');
  const [clientCompany, setClientCompany] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);

  const items = (settings.items || []).filter((i) => i.status === 'approved');
  const labels = SECTION_LABELS[language] || SECTION_LABELS.en;
  const DEF_TEST = INITIAL_MODULES_CONFIG.testimonials_carousel;
  const headingEdited =
    settings.headingEn !== DEF_TEST.headingEn || settings.headingAr !== DEF_TEST.headingAr;
  const displayHeading = headingEdited
    ? language === 'ar'
      ? settings.headingAr
      : settings.headingEn
    : labels.heading;

  const scrollLeft = () => {
    carouselRef.current?.scrollBy({ left: isRtl ? 340 : -340, behavior: 'smooth' });
  };

  const scrollRight = () => {
    carouselRef.current?.scrollBy({ left: isRtl ? -340 : 340, behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName.trim() || !comment.trim()) return;
    setSubmitting(true);

    try {
      const res = await fetch('/api/testimonials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientName,
          clientRole,
          clientCompany,
          rating,
          commentEn: comment,
          commentAr: comment,
        }),
      });

      if (res.ok) {
        setSubmittedSuccess(true);
        setClientName('');
        setClientRole('');
        setClientCompany('');
        setComment('');
        if (onRefresh) onRefresh();
        setTimeout(() => {
          setSubmittedSuccess(false);
          setShowSubmitModal(false);
        }, 1800);
      }
    } catch (err) {
      console.error('Failed to submit testimonial:', err);
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0 && !settings.allowPublicSubmissions) return null;

  return (
    <section className="w-full fl-dot-grid text-[#08183A] dark:text-slate-100 py-16 sm:py-20 border-t border-slate-200 dark:border-white/10 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 dark:border-white/10 pb-6">
          <div className="space-y-2 max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#08183A] dark:text-white">
              {displayHeading}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">{labels.sub}</p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={scrollLeft}
              aria-label="Scroll previous"
              className="min-w-[44px] min-h-[44px] rounded-md bg-white dark:bg-[#17283D] border border-slate-300 dark:border-white/15 hover:border-[#1351B4] flex items-center justify-center text-[#08183A] dark:text-white cursor-pointer"
            >
              {isRtl ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
            </button>
            <button
              type="button"
              onClick={scrollRight}
              aria-label="Scroll next"
              className="min-w-[44px] min-h-[44px] rounded-md bg-white dark:bg-[#17283D] border border-slate-300 dark:border-white/15 hover:border-[#1351B4] flex items-center justify-center text-[#08183A] dark:text-white cursor-pointer"
            >
              {isRtl ? <ChevronLeft className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
            </button>

            {settings.allowPublicSubmissions && (
              <button
                type="button"
                onClick={() => setShowSubmitModal(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-md text-xs font-bold bg-[#08183A] dark:bg-[#2877B8] hover:bg-[#1351B4] text-white transition-colors cursor-pointer"
              >
                <MessageSquarePlus className="w-4 h-4" />
                <span>{labels.shareBtn}</span>
              </button>
            )}
          </div>
        </div>

        {/* Testimonials Horizontal Cards */}
        <div
          ref={carouselRef}
          className="flex gap-5 overflow-x-auto pb-2 snap-x snap-mandatory scroll-smooth"
        >
          {items.map((item) => {
            const text = language === 'ar' ? item.commentAr : item.commentEn;
            return (
              <article
                key={item.id}
                className="min-w-[290px] sm:min-w-[360px] max-w-[380px] snap-start bg-white dark:bg-[#17283D] rounded-xl border border-slate-200 dark:border-white/10 p-6 shadow-xs flex flex-col justify-between gap-5"
              >
                <div className="space-y-4">
                  {/* Star Rating */}
                  <div className="flex items-center gap-1" aria-label={`${item.rating} out of 5 stars`}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`w-4 h-4 ${
                          star <= item.rating
                            ? 'text-[#F5B400] fill-[#F5B400]'
                            : 'text-slate-200 dark:text-slate-600'
                        }`}
                      />
                    ))}
                  </div>

                  <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                    “{text}”
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-white/10 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#08183A] dark:bg-[#2877B8] text-white font-mono text-xs font-bold flex items-center justify-center shrink-0">
                    {getInitials(item.clientName)}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#08183A] dark:text-white truncate">
                      {item.clientName}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {item.clientRole}
                      {item.clientCompany ? ` · ${item.clientCompany}` : ''}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Submission Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 bg-[#06132E]/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#17283D] text-[#08183A] dark:text-white rounded-xl border border-slate-200 dark:border-white/15 max-w-md w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/10 pb-3">
              <h3 className="text-base font-extrabold">{labels.shareBtn}</h3>
              <button
                type="button"
                onClick={() => setShowSubmitModal(false)}
                className="p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {submittedSuccess ? (
              <div className="py-8 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-[#1EB25A] mx-auto" />
                <p className="text-sm font-bold text-[#08183A] dark:text-white">{labels.thankYou}</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4 text-sm">
                <input
                  type="text"
                  required
                  placeholder={isRtl ? 'الاسم الكامل' : 'Full Name'}
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#101C2C] text-[#08183A] dark:text-white focus:outline-none focus:border-[#1351B4]"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder={isRtl ? 'المسمى الوظيفي' : 'Role / Title'}
                    value={clientRole}
                    onChange={(e) => setClientRole(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#101C2C] text-[#08183A] dark:text-white focus:outline-none focus:border-[#1351B4]"
                  />
                  <input
                    type="text"
                    placeholder={isRtl ? 'الجهة / الشركة' : 'Organization'}
                    value={clientCompany}
                    onChange={(e) => setClientCompany(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#101C2C] text-[#08183A] dark:text-white focus:outline-none focus:border-[#1351B4]"
                  />
                </div>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRating(n)}
                      className="p-1 cursor-pointer"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          n <= rating ? 'text-[#F5B400] fill-[#F5B400]' : 'text-slate-300 dark:text-slate-600'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <textarea
                  required
                  rows={3}
                  placeholder={isRtl ? 'اكتب تقييمك هنا...' : 'Write your review...'}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#101C2C] text-[#08183A] dark:text-white focus:outline-none focus:border-[#1351B4]"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 min-h-[44px] rounded-md bg-[#1351B4] hover:bg-[#0E3F91] text-white font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>{labels.shareBtn}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
