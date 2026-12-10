import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { SupportedLanguage } from '../../utils/i18nData';
import { Calendar, Clock, CheckCircle2, Send } from 'lucide-react';

const BOOKING_COPY: Record<
  SupportedLanguage,
  {
    kicker: string;
    heading: string;
    sub: string;
    namePh: string;
    emailPh: string;
    phonePh: string;
    companyPh: string;
    topicPh: string;
    submitBtn: string;
    successTitle: string;
    successSub: string;
  }
> = {
  en: {
    kicker: 'Technical Desk Scheduling',
    heading: 'Schedule a Procurement & Logistics Briefing',
    sub: 'Coordinate directly with our Aden operations specialists regarding bills of quantities, corridor transit schedules, or frame agreements.',
    namePh: 'Full Name',
    emailPh: 'Corporate Email',
    phonePh: 'Phone / WhatsApp',
    companyPh: 'Organization / Company',
    topicPh: 'Key topics or freight corridor requirements...',
    submitBtn: 'Request Briefing Slot',
    successTitle: 'Briefing Request Logged',
    successSub: 'Our operations team has received your preferred slot and will confirm via email.',
  },
  ar: {
    kicker: 'جدولة جلسة تنسيق فني',
    heading: 'احجز جلسة تنسيق مع مكتب المشتريات واللوجستيات',
    sub: 'نسق مباشرة مع فريق العمليات لدينا لمناقشة جداول الكميات أو مسارات الشحن أو اتفاقيات التوريد الإطارية.',
    namePh: 'الاسم الكامل',
    emailPh: 'البريد الإلكتروني الرسمي',
    phonePh: 'الهاتف / واتساب',
    companyPh: 'المؤسسة / الشركة',
    topicPh: 'أبرز بنود الطلب أو مسارات الشحن المطلوبة...',
    submitBtn: 'طلب موعد التنسيق',
    successTitle: 'تم تسجيل طلب الجلسة',
    successSub: 'سيتواصل معكم مكتب العمليات لتأكيد الموعد عبر البريد الإلكتروني.',
  },
  fr: {
    kicker: 'Rendez-vous technique',
    heading: 'Planifier un briefing Achats & Logistique',
    sub: 'Échangez avec nos coordinateurs sur vos cahiers des charges, transit portuaire ou accords-cadres.',
    namePh: 'Nom complet',
    emailPh: 'E-mail professionnel',
    phonePh: 'Téléphone / WhatsApp',
    companyPh: 'Organisation / Société',
    topicPh: 'Sujet ou corridor logistique...',
    submitBtn: 'Demander un créneau',
    successTitle: 'Demande enregistrée',
    successSub: 'Notre équipe confirmera votre créneau par e-mail.',
  },
  de: {
    kicker: 'Technische Terminplanung',
    heading: 'Beschaffungs- & Logistikgespräch anfragen',
    sub: 'Stimmen Sie Leistungsverzeichnisse, Transportkorridore oder Rahmenverträge direkt mit unseren Spezialisten ab.',
    namePh: 'Vollständiger Name',
    emailPh: 'Geschäftliche E-Mail',
    phonePh: 'Telefon / WhatsApp',
    companyPh: 'Organisation / Firma',
    topicPh: 'Themen oder Korridor-Anforderungen...',
    submitBtn: 'Termin anfragen',
    successTitle: 'Anfrage registriert',
    successSub: 'Unser Team bestätigt Ihren Wunschtermin per E-Mail.',
  },
  zh: {
    kicker: '专席技术预约',
    heading: '预约采购与物流协调专席会议',
    sub: '与我们亚丁运营中心的采购及货运专家直接对接工程量清单、运输走廊或框架协议细节。',
    namePh: '联系人姓名',
    emailPh: '企业邮箱',
    phonePh: '电话 / WhatsApp',
    companyPh: '机构 / 公司名称',
    topicPh: '请简述探讨议题或货运路线需求...',
    submitBtn: '提交预约申请',
    successTitle: '预约请求已受理',
    successSub: '运营团队已收到您的时间安排，将通过邮件与您确认。',
  },
};

export const ConsultationBookingModule: React.FC = () => {
  const { language } = useLanguage();
  const copy = BOOKING_COPY[language] || BOOKING_COPY.en;

  const [duration, setDuration] = useState<'30' | '45' | '60'>('30');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [date, setDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    return d.toISOString().split('T')[0];
  });
  const [time, setTime] = useState('10:00');
  const [topic, setTopic] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim()) return;
    setSubmitting(true);

    try {
      const res = await fetch('/api/contact-messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          email,
          phone,
          channel: 'consultation',
          language,
          subject: `Briefing Request (${duration} min) · ${date} ${time} · ${company || 'Client'}`,
          message: topic || `Requested ${duration}-minute procurement briefing on ${date} at ${time}.`,
          serviceInterest: 'Consultation',
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setSubmittedId(data.message?.id || 'LOGGED');
      }
    } catch (err) {
      console.error('Failed to book consultation:', err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="w-full fl-dot-grid text-[#08183A] dark:text-slate-100 py-16 sm:py-20 border-t border-slate-200 dark:border-white/10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white dark:bg-[#17283D] rounded-xl border border-slate-200 dark:border-white/10 shadow-sm overflow-hidden">
          <div className="h-1 w-full fl-spectrum-bar" aria-hidden="true" />
          <div className="p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.16em] text-[#1351B4] dark:text-[#00A4E4] font-bold">
                <Calendar className="w-4 h-4" />
                <span>{copy.kicker}</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#08183A] dark:text-white leading-tight">
                {copy.heading}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {copy.sub}
              </p>

              <div className="flex items-center gap-2 pt-2">
                {(['30', '45', '60'] as const).map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setDuration(mins)}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-mono font-bold border transition-colors cursor-pointer ${
                      duration === mins
                        ? 'bg-[#08183A] dark:bg-[#1351B4] text-white border-[#08183A] dark:border-[#1351B4]'
                        : 'bg-[#F7F9FC] dark:bg-[#101C2C] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/15 hover:border-[#1351B4] dark:hover:border-[#00A4E4]'
                    }`}
                  >
                    <Clock className="w-3 h-3" />
                    <span>{mins}m</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7">
              {submittedId ? (
                <div className="rounded-xl bg-[#F7F9FC] dark:bg-[#101C2C] border border-slate-200 dark:border-white/10 p-6 text-center space-y-3">
                  <CheckCircle2 className="w-10 h-10 text-[#1EB25A] mx-auto" />
                  <h3 className="text-base font-extrabold text-[#08183A] dark:text-white">{copy.successTitle}</h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">{copy.successSub}</p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-3.5 text-sm">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      placeholder={copy.namePh}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#1351B4] dark:focus:border-[#00A4E4]"
                    />
                    <input
                      type="email"
                      required
                      placeholder={copy.emailPh}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#1351B4] dark:focus:border-[#00A4E4]"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="tel"
                      placeholder={copy.phonePh}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#1351B4] dark:focus:border-[#00A4E4]"
                    />
                    <input
                      type="text"
                      placeholder={copy.companyPh}
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#1351B4] dark:focus:border-[#00A4E4]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white focus:outline-none focus:border-[#1351B4] dark:focus:border-[#00A4E4] font-mono text-xs"
                    />
                    <input
                      type="time"
                      value={time}
                      onChange={(e) => setTime(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white focus:outline-none focus:border-[#1351B4] dark:focus:border-[#00A4E4] font-mono text-xs"
                    />
                  </div>
                  <textarea
                    rows={2}
                    placeholder={copy.topicPh}
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#1351B4] dark:focus:border-[#00A4E4]"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[44px] rounded-md text-xs sm:text-sm font-bold bg-[#1351B4] hover:bg-[#0E3F91] text-white transition-colors cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>{copy.submitBtn}</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
