import React, { useMemo, useState } from 'react';
import { PhonebookContact, CustomerRecord, SupplierRecord } from '../../types';
import {
  buildUnifiedPhonebookList,
  filterPhonebookContacts,
  normalizeWhatsAppDigits,
} from '../../utils/operationsLogic';
import { copyTextWithFallback } from '../../utils/shareUtils';
import {
  BookUser,
  Plus,
  Search,
  Star,
  Phone,
  MessageCircle,
  Copy,
  Check,
  Edit3,
  Trash2,
  X,
  Mail,
} from 'lucide-react';

interface PhonebookPanelProps {
  contacts: PhonebookContact[];
  customers: CustomerRecord[];
  suppliers: SupplierRecord[];
  getAuthHeaders: () => Record<string, string>;
  onRefresh: () => Promise<void>;
  notify: (msg: string) => void;
  lang: 'ar' | 'en';
}

const CATEGORY_LABELS: Record<string, { ar: string; en: string }> = {
  all: { ar: 'الكل', en: 'All' },
  favorites: { ar: 'المفضلة', en: 'Favorites' },
  customs_broker: { ar: 'مخلصون جمركيون', en: 'Customs Brokers' },
  shipping_agent: { ar: 'وكلاء شحن وملاحة', en: 'Shipping Agents' },
  driver_logistics: { ar: 'سائقون ونقل بري', en: 'Drivers & Fleet' },
  bank_exchange: { ar: 'بنوك وشركات صرافة', en: 'Banks & Exchange' },
  maintenance_tech: { ar: 'فنيون وصيانة', en: 'Technicians' },
  government_partner: { ar: 'جهات ومنافذ رسمية', en: 'Gov & Ports' },
  client: { ar: 'العملاء (متزامن)', en: 'Clients (Synced)' },
  supplier: { ar: 'الموردون (متزامن)', en: 'Suppliers (Synced)' },
  other: { ar: 'أخرى', en: 'Other' },
};

export const PhonebookPanel: React.FC<PhonebookPanelProps> = ({
  contacts,
  customers,
  suppliers,
  getAuthHeaders,
  onRefresh,
  notify,
  lang,
}) => {
  const isAr = lang === 'ar';
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [formName, setFormName] = useState('');
  const [formOrg, setFormOrg] = useState('');
  const [formCat, setFormCat] = useState<PhonebookContact['category']>('customs_broker');
  const [formPhone, setFormPhone] = useState('');
  const [formWhatsapp, setFormWhatsapp] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formCity, setFormCity] = useState('عدن');
  const [formCountry, setFormCountry] = useState('Yemen');
  const [formNotes, setFormNotes] = useState('');

  const unifiedList = useMemo(
    () =>
      buildUnifiedPhonebookList({
        manualContacts: contacts,
        customers,
        suppliers,
      }),
    [contacts, customers, suppliers]
  );

  const filteredContacts = useMemo(
    () => filterPhonebookContacts(unifiedList, query, categoryFilter),
    [unifiedList, query, categoryFilter]
  );

  const openAddModal = () => {
    setEditingId(null);
    setFormName('');
    setFormOrg('');
    setFormCat('customs_broker');
    setFormPhone('');
    setFormWhatsapp('');
    setFormEmail('');
    setFormCity(isAr ? 'عدن' : 'Aden');
    setFormCountry('Yemen');
    setFormNotes('');
    setShowModal(true);
  };

  const openEditModal = (c: PhonebookContact) => {
    setEditingId(c.id);
    setFormName(c.name);
    setFormOrg(c.organization || '');
    setFormCat(c.category);
    setFormPhone(c.phone);
    setFormWhatsapp(c.whatsapp || '');
    setFormEmail(c.email || '');
    setFormCity(c.city || '');
    setFormCountry(c.country || '');
    setFormNotes(c.notes || '');
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formPhone.trim()) return;
    setSaving(true);
    try {
      const url = editingId ? `/api/phonebook/${editingId}` : '/api/phonebook';
      const method = editingId ? 'PATCH' : 'POST';
      const resp = await fetch(url, {
        method,
        headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formName,
          organization: formOrg,
          category: formCat,
          phone: formPhone,
          whatsapp: formWhatsapp || formPhone,
          email: formEmail,
          city: formCity,
          country: formCountry,
          notes: formNotes,
        }),
      });
      if (!resp.ok) {
        const d = await resp.json().catch(() => ({}));
        throw new Error(d.error || 'Failed to save contact');
      }
      setShowModal(false);
      await onRefresh();
      notify(isAr ? 'تم حفظ جهة الاتصال في دليل المكتب بنجاح.' : 'Contact saved to phonebook.');
    } catch (err: any) {
      notify(err?.message || 'Error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleFavorite = async (c: PhonebookContact) => {
    if (c.source !== 'manual') return;
    try {
      await fetch(`/api/phonebook/${c.id}`, {
        method: 'PATCH',
        headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ favorite: !c.favorite }),
      });
      await onRefresh();
    } catch {
      notify(isAr ? 'تعذر تحديث المفضلة' : 'Failed to toggle favorite');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await fetch(`/api/phonebook/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      await onRefresh();
      notify(isAr ? 'تم حذف جهة الاتصال.' : 'Contact deleted.');
    } catch {
      notify(isAr ? 'تعذر الحذف' : 'Failed to delete');
    }
  };

  const handleCopy = async (id: string, value: string) => {
    const ok = await copyTextWithFallback(value);
    if (ok) {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="bg-white dark:bg-[#142236] border border-[#E3E8ED] dark:border-[#243A56] rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#2877B8]/10 text-[#2877B8] dark:text-[#63B3ED] flex items-center justify-center shrink-0">
              <BookUser className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-[#101C2C] dark:text-white">
                {isAr ? 'دليل الهاتف وجهات الاتصال الموحد' : 'Unified Office Phonebook'}
              </h2>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                {isAr
                  ? `إجمالي الجهات المسجلة والمتزامنة (عملاء + موردون + شركاء تشغيل): ${unifiedList.length}`
                  : `Total synced & manual operational contacts: ${unifiedList.length}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openAddModal}
            className="px-4 py-2.5 rounded-lg bg-[#2877B8] hover:bg-[#1F649E] text-white text-xs font-bold flex items-center gap-2 cursor-pointer transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{isAr ? 'إضافة رقم / جهة جديدة' : 'Add Contact'}</span>
          </button>
        </div>

        {/* Search + Filter Bar */}
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-gray-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                isAr
                  ? 'ابحث بالاسم، الشركة، الميناء، الهاتف، أو الملاحظات...'
                  : 'Search by name, company, city, phone, notes...'
              }
              className="w-full ps-9 pe-4 py-2 text-xs bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] rounded-lg text-[#101C2C] dark:text-white focus:outline-none focus:ring-1 focus:ring-[#2877B8]"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] rounded-lg text-[#101C2C] dark:text-white focus:outline-none focus:ring-1 focus:ring-[#2877B8]"
          >
            {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {isAr ? v.ar : v.en}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Directory Grid */}
      {filteredContacts.length === 0 ? (
        <div className="bg-white dark:bg-[#142236] border border-[#E3E8ED] dark:border-[#243A56] rounded-xl p-10 text-center text-xs text-[#64748B]">
          {isAr ? 'لا توجد جهات اتصال مطابقة للبحث الحالي.' : 'No contacts match the current filter.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredContacts.map((c) => {
            const waDigits = normalizeWhatsAppDigits(c.whatsapp || c.phone);
            const catLabel = CATEGORY_LABELS[c.category]
              ? isAr
                ? CATEGORY_LABELS[c.category].ar
                : CATEGORY_LABELS[c.category].en
              : c.category;

            return (
              <div
                key={c.id}
                className="bg-white dark:bg-[#142236] border border-[#E3E8ED] dark:border-[#243A56] rounded-xl p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="inline-block text-[10px] font-semibold text-[#2877B8] dark:text-[#63B3ED] bg-[#2877B8]/10 px-2 py-0.5 rounded mb-1">
                        {catLabel}
                      </span>
                      <h3 className="text-sm font-bold text-[#101C2C] dark:text-white truncate">
                        {c.name}
                      </h3>
                      {c.organization && (
                        <p className="text-xs text-[#4A5568] dark:text-[#94A3B8] truncate">
                          {c.organization}
                        </p>
                      )}
                    </div>

                    {c.source === 'manual' && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleFavorite(c)}
                          title={isAr ? 'مفضلة' : 'Favorite'}
                          className={`p-1.5 rounded hover:bg-gray-100 dark:hover:bg-white/5 cursor-pointer ${
                            c.favorite ? 'text-amber-500' : 'text-gray-400'
                          }`}
                        >
                          <Star className={`w-3.5 h-3.5 ${c.favorite ? 'fill-amber-500' : ''}`} />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(c)}
                          title={isAr ? 'تعديل' : 'Edit'}
                          className="p-1.5 rounded text-gray-400 hover:text-[#2877B8] hover:bg-gray-100 dark:hover:bg-white/5 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(c.id)}
                          title={isAr ? 'حذف' : 'Delete'}
                          className="p-1.5 rounded text-gray-400 hover:text-red-500 hover:bg-gray-100 dark:hover:bg-white/5 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="space-y-1 text-xs pt-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-semibold text-[#101C2C] dark:text-gray-200" dir="ltr">
                        {c.phone}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(c.id, c.phone)}
                        className="text-[11px] text-[#64748B] hover:text-[#2877B8] flex items-center gap-1 cursor-pointer"
                      >
                        {copiedId === c.id ? (
                          <>
                            <Check className="w-3 h-3 text-[#1EB25A]" />
                            <span className="text-[#1EB25A]">{isAr ? 'نُسخ' : 'Copied'}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>{isAr ? 'نسخ' : 'Copy'}</span>
                          </>
                        )}
                      </button>
                    </div>
                    {c.email && (
                      <p className="text-[11px] font-mono text-[#64748B] truncate flex items-center gap-1.5">
                        <Mail className="w-3 h-3 shrink-0" />
                        <span className="truncate">{c.email}</span>
                      </p>
                    )}
                    {(c.city || c.country) && (
                      <p className="text-[11px] text-[#64748B]">
                        {[c.city, c.country].filter(Boolean).join(' · ')}
                      </p>
                    )}
                    {c.notes && (
                      <p className="text-[11px] text-[#4A5568] dark:text-[#94A3B8] line-clamp-2 pt-1">
                        {c.notes}
                      </p>
                    )}
                  </div>
                </div>

                {/* Quick Call & WhatsApp Bar */}
                <div className="pt-2.5 border-t border-[#E3E8ED] dark:border-[#243A56] flex items-center gap-2">
                  <a
                    href={`tel:${c.phone.replace(/\s+/g, '')}`}
                    className="flex-1 py-1.5 px-2.5 rounded-lg bg-[#F6F8FA] dark:bg-[#0D1827] hover:bg-[#E3E8ED] dark:hover:bg-[#1E314A] text-[#101C2C] dark:text-white text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#2877B8]" />
                    <span>{isAr ? 'اتصال مباشر' : 'Call'}</span>
                  </a>
                  {waDigits && (
                    <a
                      href={`https://wa.me/${waDigits}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 py-1.5 px-2.5 rounded-lg bg-[#1EB25A]/10 hover:bg-[#1EB25A]/20 text-[#1EB25A] text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>{isAr ? 'واتساب' : 'WhatsApp'}</span>
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add/Edit Contact Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white dark:bg-[#142236] border border-[#E3E8ED] dark:border-[#243A56] rounded-xl overflow-hidden shadow-xl">
            <div className="px-5 py-4 border-b border-[#E3E8ED] dark:border-[#243A56] flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#101C2C] dark:text-white">
                {editingId
                  ? isAr
                    ? 'تعديل بيانات جهة الاتصال'
                    : 'Edit Phonebook Contact'
                  : isAr
                  ? 'إضافة جهة اتصال جديدة للدليل'
                  : 'Add New Office Contact'}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 text-gray-400 hover:text-gray-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                    {isAr ? 'الاسم الكامل / اللقب *' : 'Full Name *'}
                  </label>
                  <input
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                    {isAr ? 'التصنيف التشغيلي' : 'Category'}
                  </label>
                  <select
                    value={formCat}
                    onChange={(e) => setFormCat(e.target.value as PhonebookContact['category'])}
                    className="w-full px-3 py-2 rounded-lg bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                  >
                    <option value="customs_broker">{isAr ? 'مخلص جمركي' : 'Customs Broker'}</option>
                    <option value="shipping_agent">{isAr ? 'وكيل شحن وملاحة' : 'Shipping Agent'}</option>
                    <option value="driver_logistics">{isAr ? 'سائق / شركة نقل بري' : 'Driver / Fleet'}</option>
                    <option value="bank_exchange">{isAr ? 'بنك / شركة صرافة' : 'Bank / Exchange'}</option>
                    <option value="maintenance_tech">{isAr ? 'مهندس / فني صيانة' : 'Technician'}</option>
                    <option value="government_partner">{isAr ? 'جهة رسمية / منفذ' : 'Gov / Port Authority'}</option>
                    <option value="other">{isAr ? 'جهة أخرى' : 'Other'}</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                    {isAr ? 'رقم الهاتف *' : 'Phone Number *'}
                  </label>
                  <input
                    required
                    dir="ltr"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    placeholder="+967 77..."
                    className="w-full px-3 py-2 rounded-lg font-mono bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                    {isAr ? 'رقم الواتساب (اختياري)' : 'WhatsApp (Optional)'}
                  </label>
                  <input
                    dir="ltr"
                    value={formWhatsapp}
                    onChange={(e) => setFormWhatsapp(e.target.value)}
                    placeholder="+967 77..."
                    className="w-full px-3 py-2 rounded-lg font-mono bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                    {isAr ? 'اسم المؤسسة / المكتب' : 'Organization / Office'}
                  </label>
                  <input
                    value={formOrg}
                    onChange={(e) => setFormOrg(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                    {isAr ? 'البريد الإلكتروني' : 'Email'}
                  </label>
                  <input
                    type="email"
                    dir="ltr"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg font-mono bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                    {isAr ? 'المدينة / المنفذ' : 'City / Port'}
                  </label>
                  <input
                    value={formCity}
                    onChange={(e) => setFormCity(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                    {isAr ? 'الدولة' : 'Country'}
                  </label>
                  <input
                    value={formCountry}
                    onChange={(e) => setFormCountry(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                  {isAr ? 'ملاحظات الاختصاص / التسعيرة' : 'Notes & Specialization'}
                </label>
                <textarea
                  rows={2}
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-lg border border-[#E3E8ED] dark:border-[#243A56] text-[#4A5568] dark:text-[#94A3B8] cursor-pointer"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-lg bg-[#2877B8] hover:bg-[#1F649E] text-white font-bold cursor-pointer"
                >
                  {saving ? '...' : isAr ? 'حفظ جهة الاتصال' : 'Save Contact'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
