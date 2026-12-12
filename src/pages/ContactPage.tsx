import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { OFFICIAL_CONTACT } from '../utils/i18nData';
import { FlowRingsBackdrop, SpectrumHairline } from '../components/FlowLinesMotif';
import { Mail, Phone, MapPin, Globe, Clock, Send, CheckCircle2, AlertCircle } from 'lucide-react';

export const ContactPage: React.FC = () => {
  const { language, t } = useLanguage();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [channel, setChannel] = useState<'general' | 'procurement' | 'executive'>('general');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [hpField, setHpField] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedInfo, setSubmittedInfo] = useState<{ routedTo?: string; notice?: string } | null>(null);

  const address = OFFICIAL_CONTACT.addressByLang[language] || OFFICIAL_CONTACT.addressByLang.en;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setSubmitting(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/contact-messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: name,
          email,
          phone,
          channel,
          subject: subject || 'Direct Institutional Inquiry',
          message,
          language,
          _hp_field: hpField,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setSubmittedInfo({
          routedTo: data.emailNotice?.routedTo,
          notice: data.emailNotice?.message,
        });
      } else {
        setErrorMsg(data.error || 'Failed to send inquiry.');
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Network error while sending inquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen fl-dot-grid text-[#08183A] dark:text-slate-100 pb-24">
      <section className="relative bg-[#08183A] text-white py-14 sm:py-20 overflow-hidden">
        <FlowRingsBackdrop className="absolute -end-24 -top-24 w-[420px] h-[420px]" opacity={0.22} />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.16em] text-sky-300 font-bold">
            <span className="w-6 h-[2px] fl-spectrum-bar inline-block" aria-hidden="true" />
            <span>{t('contact.badge')}</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white max-w-3xl">
            {t('contact.heading')}
          </h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
            {t('contact.subheading')}
          </p>
        </div>
        <SpectrumHairline className="absolute bottom-0 inset-x-0" />
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="space-y-5">
            <div className="p-6 rounded-xl bg-white dark:bg-[#17283D] border border-slate-200 dark:border-white/10 shadow-xs space-y-5 text-xs sm:text-sm">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-md bg-[#E52521] text-white flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400 text-xs block">{t('contact.locationLabel')}</span>
                  <span className="font-bold text-[#08183A] dark:text-white">{address}</span>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-md bg-[#1EB25A] text-white flex items-center justify-center shrink-0">
                  <Phone className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400 text-xs block">{t('contact.phoneLabel')}</span>
                  <a href={`tel:${OFFICIAL_CONTACT.phone}`} className="font-mono font-bold text-[#08183A] dark:text-white hover:text-[#1351B4] dark:hover:text-[#00A4E4]" dir="ltr">
                    {OFFICIAL_CONTACT.phone}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-md bg-[#00A4E4] text-[#06132E] flex items-center justify-center shrink-0">
                  <Mail className="w-4 h-4" />
                </div>
                <div className="space-y-1">
                  <span className="text-slate-500 dark:text-slate-400 text-xs block">{t('contact.emailLabel')}</span>
                  <a href={`mailto:${OFFICIAL_CONTACT.emails.general}`} className="block font-mono font-bold text-[#1351B4] dark:text-[#00A4E4]" dir="ltr">
                    {OFFICIAL_CONTACT.emails.general}
                  </a>
                  <a href={`mailto:${OFFICIAL_CONTACT.emails.crm}`} className="block font-mono text-xs text-slate-700 dark:text-slate-300" dir="ltr">
                    {OFFICIAL_CONTACT.emails.crm}
                  </a>
                  <a href={`mailto:${OFFICIAL_CONTACT.emails.executive}`} className="block font-mono text-xs text-slate-700 dark:text-slate-300" dir="ltr">
                    {OFFICIAL_CONTACT.emails.executive}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-md bg-[#1351B4] text-white flex items-center justify-center shrink-0">
                  <Globe className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400 text-xs block">Website</span>
                  <span className="font-mono font-bold text-[#08183A] dark:text-white" dir="ltr">
                    {OFFICIAL_CONTACT.websiteDisplay}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-6 rounded-xl bg-[#08183A] border border-white/10 text-white space-y-2 text-xs">
              <div className="flex items-center gap-2 text-amber-300 font-bold">
                <Clock className="w-4 h-4" />
                <span>{t('contact.expectations')}</span>
              </div>
              <p className="text-slate-300 leading-relaxed">{t('contact.expectationsText')}</p>
            </div>
          </div>

          <div className="lg:col-span-2 bg-white dark:bg-[#17283D] rounded-xl border border-slate-200 dark:border-white/10 p-6 sm:p-8 shadow-xs">
            {submittedInfo ? (
              <div className="py-12 text-center space-y-3">
                <CheckCircle2 className="w-12 h-12 text-[#1EB25A] mx-auto" />
                <h2 className="text-xl font-extrabold text-[#08183A] dark:text-white">
                  {t('contact.sentHeading')}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
                  {t('contact.expectationsText')}
                </p>
                {submittedInfo.notice && (
                  <p className="text-xs font-mono text-[#1351B4] dark:text-[#00A4E4]">
                    {submittedInfo.routedTo ? `${submittedInfo.routedTo} · ` : ''}
                    {submittedInfo.notice}
                  </p>
                )}
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4 text-sm">
                <div className="sr-only" aria-hidden="true">
                  <label htmlFor="fl-contact-hp">Verification Code</label>
                  <input
                    id="fl-contact-hp"
                    name="_hp_field"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={hpField}
                    onChange={(e) => setHpField(e.target.value)}
                  />
                </div>
                {errorMsg && (
                  <div className="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-700/40 text-red-700 dark:text-red-300 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">{t('quote.fullName')} *</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white focus:outline-none focus:border-[#1351B4] dark:focus:border-[#00A4E4]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">{t('quote.email')} *</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white focus:outline-none focus:border-[#1351B4] dark:focus:border-[#00A4E4]"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">{t('quote.phone')}</label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+967-..."
                      className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white focus:outline-none focus:border-[#1351B4] dark:focus:border-[#00A4E4]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                      {language === 'ar' ? 'القسم المختص' : 'Department'}
                    </label>
                    <select
                      value={channel}
                      onChange={(e) => setChannel(e.target.value as 'general' | 'procurement' | 'executive')}
                      className="w-full px-3 py-2.5 rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-xs text-[#08183A] dark:text-white focus:outline-none focus:border-[#1351B4] dark:focus:border-[#00A4E4]"
                    >
                      <option value="general">{language === 'ar' ? 'الاستفسارات العامة' : 'General Inquiries'}</option>
                      <option value="procurement">{language === 'ar' ? 'إدارة المشتريات والتوريد' : 'Procurement & Supply'}</option>
                      <option value="executive">{language === 'ar' ? 'مكتب المدير التنفيذي' : 'Executive Office'}</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                      {t('contact.subjectLabel')} *
                    </label>
                    <input
                      type="text"
                      required
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white focus:outline-none focus:border-[#1351B4] dark:focus:border-[#00A4E4]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                    {t('contact.messageLabel')} *
                  </label>
                  <textarea
                    required
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full p-3.5 rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white focus:outline-none focus:border-[#1351B4] dark:focus:border-[#00A4E4]"
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 px-6 py-3 min-h-[44px] rounded-md text-xs sm:text-sm font-bold bg-[#1351B4] hover:bg-[#0E3F91] text-white cursor-pointer disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" />
                    <span>{submitting ? t('cta.submitting') : t('cta.submit')}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
