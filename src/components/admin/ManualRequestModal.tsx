import React, { useState } from 'react';
import { ServiceItem } from '../../types';
import { Plus, X } from 'lucide-react';

interface ManualRequestModalProps {
  isAr: boolean;
  services: ServiceItem[];
  getAuthHeaders: () => Record<string, string>;
  onClose: () => void;
  onCreated: (newReqId: string, refNum: string) => void;
  onNotification: (msg: string) => void;
}

export const ManualRequestModal: React.FC<ManualRequestModalProps> = ({
  isAr,
  services,
  getAuthHeaders,
  onClose,
  onCreated,
  onNotification,
}) => {
  const [sourceChannel, setSourceChannel] = useState<'whatsapp' | 'phone' | 'direct'>('whatsapp');
  const [fullName, setFullName] = useState('');
  const [organization, setOrganization] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [serviceId, setServiceId] = useState(services[0]?.id || 'solar_energy');
  const [city, setCity] = useState('عدن');
  const [quantity, setQuantity] = useState('');
  const [unitOfMeasurement, setUnitOfMeasurement] = useState('');
  const [followUpAt, setFollowUpAt] = useState('');
  const [requirements, setRequirements] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim() || !requirements.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/requests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          sourceChannel,
          fullName: fullName.trim(),
          organization: organization.trim(),
          phone: phone.trim(),
          email: email.trim(),
          serviceId,
          city: city.trim(),
          country: 'Yemen',
          quantity: quantity ? Number(quantity) : null,
          unitOfMeasurement: unitOfMeasurement.trim(),
          followUpAt: followUpAt || null,
          requirements: requirements.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to record manual request');
      onNotification(
        isAr
          ? `تم تسجيل الطلب اليدوي بنجاح برقم مرجعي: ${data.request.referenceNumber}`
          : `Manual requisition ${data.request.referenceNumber} recorded.`
      );
      onCreated(data.request.id, data.request.referenceNumber);
    } catch (err: any) {
      onNotification(`${isAr ? 'خطأ:' : 'Error:'} ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-xl bg-white dark:bg-[#17283D] rounded-2xl shadow-2xl border border-[#E3E8ED] dark:border-[#243A56] overflow-hidden text-xs my-8">
        <div className="p-5 bg-[#101C2C] text-white flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold">
              {isAr ? 'تسجيل طلب عميل يدوي (هاتف / واتساب / مباشر)' : 'Record Manual Requisition'}
            </h3>
            <p className="text-[11px] text-slate-300 mt-0.5">
              {isAr
                ? 'يُصدر رقم تتبع رسمي للعميل ويُدرج الطلب مباشرة في صندوق العمليات.'
                : 'Generates an official tracking reference directly inside the Inbox.'}
            </p>
          </div>
          <button type="button" onClick={onClose} className="p-1 text-slate-300 hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block mb-1 font-medium">{isAr ? 'مصدر الطلب' : 'Source Channel'}</label>
              <select
                value={sourceChannel}
                onChange={(e) => setSourceChannel(e.target.value as any)}
                className="w-full px-3 py-2 rounded-lg border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C]"
              >
                <option value="whatsapp">{isAr ? 'واتساب' : 'WhatsApp'}</option>
                <option value="phone">{isAr ? 'اتصال هاتفي' : 'Phone Call'}</option>
                <option value="direct">{isAr ? 'زيارة / مباشر' : 'Direct'}</option>
              </select>
            </div>
            <div>
              <label className="block mb-1 font-medium">{isAr ? 'اسم العميل / المسؤول *' : 'Client Name *'}</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C]"
              />
            </div>
            <div>
              <label className="block mb-1 font-medium">{isAr ? 'الجهة / المؤسسة' : 'Organization'}</label>
              <input
                type="text"
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block mb-1 font-medium">{isAr ? 'رقم الهاتف / الواتساب *' : 'Phone / WhatsApp *'}</label>
              <input
                type="tel"
                required
                dir="ltr"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+967 77..."
                className="w-full px-3 py-2 rounded-lg border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C] font-mono"
              />
            </div>
            <div>
              <label className="block mb-1 font-medium">{isAr ? 'البريد (اختياري)' : 'Email (Optional)'}</label>
              <input
                type="email"
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C]"
              />
            </div>
            <div>
              <label className="block mb-1 font-medium">{isAr ? 'القطاع / الخدمة' : 'Service Category'}</label>
              <select
                value={serviceId}
                onChange={(e) => setServiceId(e.target.value as any)}
                className="w-full px-3 py-2 rounded-lg border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C]"
              >
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {isAr ? s.titleAr : s.titleEn}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block mb-1 font-medium">{isAr ? 'المدينة' : 'City'}</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C]"
              />
            </div>
            <div>
              <label className="block mb-1 font-medium">{isAr ? 'الكمية' : 'Quantity'}</label>
              <input
                type="number"
                min="0"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C] font-mono"
              />
            </div>
            <div>
              <label className="block mb-1 font-medium">{isAr ? 'الوحدة' : 'Unit'}</label>
              <input
                type="text"
                value={unitOfMeasurement}
                onChange={(e) => setUnitOfMeasurement(e.target.value)}
                placeholder={isAr ? 'حبة / طن / حاوية' : 'Units / Sets'}
                className="w-full px-3 py-2 rounded-lg border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C]"
              />
            </div>
            <div>
              <label className="block mb-1 font-medium">{isAr ? 'تذكير متابعة' : 'Follow-up Date'}</label>
              <input
                type="date"
                value={followUpAt}
                onChange={(e) => setFollowUpAt(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C] font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block mb-1 font-medium">{isAr ? 'تفاصيل ومواصفات الطلب *' : 'Requirements Scope *'}</label>
            <textarea
              rows={3}
              required
              value={requirements}
              onChange={(e) => setRequirements(e.target.value)}
              placeholder={isAr ? 'اكتب المواد المطلوبة والمواصفات أو خط الشحن...' : 'Specify requested goods or logistics scope...'}
              className="w-full p-2.5 rounded-lg border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[#E3E8ED] dark:border-[#243A56]">
            <button type="button" onClick={onClose} className="px-4 py-2 text-slate-500 cursor-pointer">
              {isAr ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-lg bg-[#2877B8] hover:bg-[#1F649E] text-white font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>{submitting ? '...' : isAr ? 'حفظ وإدراج في الصندوق' : 'Save to Inbox'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
