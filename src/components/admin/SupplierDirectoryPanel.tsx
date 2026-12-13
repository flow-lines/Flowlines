import React, { useState, useMemo, useEffect } from 'react';
import { SupplierRecord, ServiceItem } from '../../types';
import { filterSuppliersList } from '../../utils/operationsLogic';
import {
  Search,
  Star,
  Download,
  CheckCircle2,
  XCircle,
  Clock,
  CreditCard,
  Building2,
} from 'lucide-react';

interface SupplierDirectoryPanelProps {
  isAr: boolean;
  suppliers: SupplierRecord[];
  services: ServiceItem[];
  getAuthHeaders: () => Record<string, string>;
  onDownloadAttachment: (attachmentId: string, fileName: string, downloadUrl?: string) => void;
  onRefresh: () => Promise<void> | void;
  onNotification: (msg: string) => void;
}

const SUPPLIER_STATUS_LABELS: Record<string, { ar: string; en: string }> = {
  'Pending Review': { ar: 'قيد المراجعة الأولية', en: 'Pending Review' },
  'Under Assessment': { ar: 'قيد التقييم الفني', en: 'Under Assessment' },
  Approved: { ar: 'مورد معتمد', en: 'Approved' },
  Suspended: { ar: 'موقوف مؤقتاً', en: 'Suspended' },
  Rejected: { ar: 'مرفوض', en: 'Rejected' },
};

export const SupplierDirectoryPanel: React.FC<SupplierDirectoryPanelProps> = ({
  isAr,
  suppliers,
  services,
  getAuthHeaders,
  onDownloadAttachment,
  onRefresh,
  onNotification,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [selectedSupplier, setSelectedSupplier] = useState<SupplierRecord | null>(null);
  const [rating, setRating] = useState<number>(0);
  const [paymentTerms, setPaymentTerms] = useState('');
  const [leadTimeDays, setLeadTimeDays] = useState<string>('');
  const [reviewNotes, setReviewNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!selectedSupplier) return;
    setRating(selectedSupplier.rating || 0);
    setPaymentTerms(selectedSupplier.paymentTerms || '');
    setLeadTimeDays(
      selectedSupplier.leadTimeDays !== undefined && selectedSupplier.leadTimeDays !== null
        ? String(selectedSupplier.leadTimeDays)
        : ''
    );
    setReviewNotes(selectedSupplier.reviewNotes || '');
  }, [selectedSupplier]);

  const filteredSuppliers = useMemo(
    () => filterSuppliersList(suppliers, searchQuery, categoryFilter, statusFilter),
    [suppliers, searchQuery, categoryFilter, statusFilter]
  );

  const handleSaveSupplierAssessment = async (nextStatus?: string) => {
    if (!selectedSupplier) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/suppliers/${selectedSupplier.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          status: nextStatus || selectedSupplier.status,
          rating,
          paymentTerms,
          leadTimeDays: leadTimeDays ? Number(leadTimeDays) : null,
          reviewNotes,
          isRead: true,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Update failed');
      }
      onNotification(isAr ? 'تم حفظ بطاقة وتقييم المورد بنجاح.' : 'Supplier scorecard saved.');
      setSelectedSupplier(null);
      await onRefresh();
    } catch (err: any) {
      onNotification(`${isAr ? 'خطأ:' : 'Error:'} ${err?.message || 'Save failed'}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4 text-xs">
      {/* Filter Toolbar */}
      <div className="p-4 rounded-xl bg-white dark:bg-[#17283D] border border-[#E3E8ED] dark:border-[#243A56] shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-[#101C2C] dark:text-white flex items-center gap-2">
            <Building2 className="w-5 h-5 text-[#149D96]" />
            <span>{isAr ? 'سجل الموردين وبطاقات التقييم المعتمدة' : 'Supplier Directory & Scorecards'}</span>
          </h3>
          <p className="text-[11px] text-gray-500">
            {isAr
              ? 'ابحث بالاسم أو المدينة أو قطاع التوريد، وقيّم كل مورد بالنجوم وشروط الدفع ومدة التوريد.'
              : 'Filter by category, city, or status and track vendor ratings, payment terms, and lead times.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute top-2.5 start-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isAr ? 'بحث بالاسم، المدينة، الهاتف...' : 'Search supplier, city, phone...'}
              className="w-full ps-9 pe-3 py-2 rounded-lg border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C]"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C]"
          >
            <option value="all">{isAr ? 'كل القطاعات' : 'All Categories'}</option>
            {services.map((srv) => (
              <option key={srv.id} value={srv.id}>
                {isAr ? srv.titleAr : srv.titleEn}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-[#E3E8ED] dark:border-[#243A56] bg-[#F6F8FA] dark:bg-[#101C2C]"
          >
            <option value="all">{isAr ? 'كل الحالات' : 'All Statuses'}</option>
            {Object.keys(SUPPLIER_STATUS_LABELS).map((k) => (
              <option key={k} value={k}>
                {isAr ? SUPPLIER_STATUS_LABELS[k].ar : SUPPLIER_STATUS_LABELS[k].en}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Suppliers Table */}
      <div className="bg-white dark:bg-[#17283D] rounded-xl border border-[#E3E8ED] dark:border-[#243A56] overflow-x-auto shadow-xs">
        <table className={`w-full ${isAr ? 'text-right' : 'text-left'} text-xs`}>
          <thead className="bg-[#101C2C] text-white">
            <tr>
              <th className="py-3 px-4 font-semibold">{isAr ? 'رمز المورد' : 'Supplier Code'}</th>
              <th className="py-3 px-4 font-semibold">{isAr ? 'اسم الشركة' : 'Company Name'}</th>
              <th className="py-3 px-4 font-semibold">{isAr ? 'التقييم وشروط التعامل' : 'Scorecard'}</th>
              <th className="py-3 px-4 font-semibold">{isAr ? 'الموقع' : 'Location'}</th>
              <th className="py-3 px-4 font-semibold">{isAr ? 'حالة التقييم' : 'Review Status'}</th>
              <th className="py-3 px-4 font-semibold text-end">{isAr ? 'إجراء' : 'Actions'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E3E8ED] dark:divide-[#243A56]">
            {filteredSuppliers.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-gray-500">
                  {isAr ? 'لا يوجد موردون مطابقون للبحث.' : 'No suppliers match filters.'}
                </td>
              </tr>
            ) : (
              filteredSuppliers.map((sup) => (
                <tr key={sup.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/40">
                  <td className="py-3 px-4 font-mono font-bold text-[#D99A3B]">{sup.referenceNumber}</td>
                  <td className="py-3 px-4">
                    <span className="font-bold block text-gray-900 dark:text-white">{sup.companyName}</span>
                    <span className="text-[11px] text-gray-500">
                      {sup.contactName} • {sup.phone || sup.email}
                    </span>
                  </td>
                  <td className="py-3 px-4 space-y-1">
                    <div className="flex items-center gap-0.5 text-[#D99A3B]">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          className={`w-3.5 h-3.5 ${
                            n <= (sup.rating || 0) ? 'fill-current' : 'text-gray-300 dark:text-gray-600'
                          }`}
                        />
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-2 text-[10px] text-gray-500 font-mono">
                      {sup.paymentTerms && (
                        <span className="inline-flex items-center gap-0.5">
                          <CreditCard className="w-3 h-3" /> {sup.paymentTerms}
                        </span>
                      )}
                      {sup.leadTimeDays && (
                        <span className="inline-flex items-center gap-0.5">
                          <Clock className="w-3 h-3" /> {sup.leadTimeDays}d
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-gray-600 dark:text-gray-400">
                    {sup.city}, {sup.country}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                        sup.status === 'Approved'
                          ? 'bg-emerald-500/20 text-emerald-600'
                          : sup.status === 'Under Assessment'
                          ? 'bg-amber-500/20 text-amber-600'
                          : 'bg-gray-200 dark:bg-gray-800 text-gray-600'
                      }`}
                    >
                      {SUPPLIER_STATUS_LABELS[sup.status]
                        ? isAr
                          ? SUPPLIER_STATUS_LABELS[sup.status].ar
                          : SUPPLIER_STATUS_LABELS[sup.status].en
                        : sup.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-end">
                    <button
                      type="button"
                      onClick={() => setSelectedSupplier(sup)}
                      className="px-3 py-1.5 bg-gray-800 hover:bg-black text-white dark:bg-[#2877B8] dark:hover:bg-[#1F649E] rounded text-xs font-semibold cursor-pointer"
                    >
                      {isAr ? 'مراجعة وتقييم' : 'Evaluate'}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Supplier Scorecard & Evaluation Modal */}
      {selectedSupplier && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-2xl bg-white dark:bg-[#17283D] text-[#17212B] dark:text-white rounded-xl shadow-2xl border border-[#E3E8ED] dark:border-[#243A56] p-6 sm:p-8 space-y-5 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#E3E8ED] dark:border-[#243A56]">
              <div>
                <span className="font-mono text-sm font-bold text-[#D99A3B]">{selectedSupplier.referenceNumber}</span>
                <h3 className="text-base font-bold">{selectedSupplier.companyName}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSupplier(null)}
                className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-700 cursor-pointer"
              >
                <XCircle className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <span className="text-gray-400 block text-[11px]">{isAr ? 'الممثل المسؤول' : 'Representative'}</span>
                <span className="font-semibold">
                  {selectedSupplier.contactName} ({selectedSupplier.email})
                </span>
              </div>
              <div>
                <span className="text-gray-400 block text-[11px]">{isAr ? 'الدولة والمدينة' : 'Country & City'}</span>
                <span className="font-semibold">
                  {selectedSupplier.city}, {selectedSupplier.country}
                </span>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-gray-50 dark:bg-[#101C2C]">
              <span className="text-gray-400 block text-[11px] mb-1 font-bold">
                {isAr ? 'ملخص القدرات التوريدية واللوجستية' : 'Capabilities Summary'}
              </span>
              <p className="leading-relaxed">{selectedSupplier.capabilitiesSummary}</p>
            </div>

            {Array.isArray(selectedSupplier.documents) && selectedSupplier.documents.length > 0 && (
              <div className="space-y-2">
                <span className="font-bold block text-[11px] text-gray-500">
                  {isAr ? 'الوثائق والتراخيص المرفقة' : 'Submitted Compliance Documents'}
                </span>
                {selectedSupplier.documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between p-2.5 rounded bg-gray-50 dark:bg-[#101C2C] border border-[#E3E8ED] dark:border-[#243A56]"
                  >
                    <span className="truncate font-mono text-[11px]">{doc.fileName}</span>
                    <button
                      type="button"
                      onClick={() => onDownloadAttachment(doc.id, doc.fileName, doc.downloadUrl)}
                      className="px-2.5 py-1 rounded bg-[#2877B8] text-white font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{isAr ? 'تنزيل' : 'Download'}</span>
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Scorecard Controls */}
            <div className="p-4 rounded-xl bg-[#F6F8FA] dark:bg-[#101C2C] border border-[#E3E8ED] dark:border-[#243A56] space-y-3">
              <div className="font-bold text-[#101C2C] dark:text-white">
                {isAr ? 'بطاقة الأداء والتقييم التشغيلي:' : 'Operational Scorecard Metrics:'}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block mb-1 text-gray-600 dark:text-gray-300 font-medium">
                    {isAr ? 'تقييم المورد (1-5)' : 'Rating (1-5)'}
                  </label>
                  <div className="flex items-center gap-1 py-1.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setRating(n)}
                        className="p-1 cursor-pointer"
                        title={`${n} / 5`}
                      >
                        <Star
                          className={`w-5 h-5 ${
                            n <= rating ? 'text-[#D99A3B] fill-current' : 'text-gray-300 dark:text-gray-600'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block mb-1 text-gray-600 dark:text-gray-300 font-medium">
                    {isAr ? 'شروط السداد المتفق عليها' : 'Payment Terms'}
                  </label>
                  <input
                    type="text"
                    value={paymentTerms}
                    onChange={(e) => setPaymentTerms(e.target.value)}
                    placeholder={isAr ? 'مثال: Net 30 / 50% مقدم' : 'e.g. Net 30 / 50% Advance'}
                    className="w-full px-2.5 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                  />
                </div>

                <div>
                  <label className="block mb-1 text-gray-600 dark:text-gray-300 font-medium">
                    {isAr ? 'متوسط مدة التوريد (أيام)' : 'Lead Time (Days)'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={leadTimeDays}
                    onChange={(e) => setLeadTimeDays(e.target.value)}
                    placeholder="7"
                    className="w-full px-2.5 py-2 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D] font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block mb-1 text-gray-600 dark:text-gray-300 font-medium">
                  {isAr ? 'ملاحظات لجنة التقييم والجودة' : 'Assessment Notes'}
                </label>
                <textarea
                  rows={2}
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  className="w-full p-2.5 rounded border border-[#E3E8ED] dark:border-[#243A56] bg-white dark:bg-[#17283D]"
                />
              </div>
            </div>

            <div className="space-y-3 pt-1">
              <span className="font-bold block">{isAr ? 'حفظ التقييم وقرار الاعتماد' : 'Save Evaluation & Decision'}</span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSaveSupplierAssessment('Approved')}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-semibold cursor-pointer flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isAr ? 'اعتماد المورد وحفظ التقييم' : 'Approve & Save'}</span>
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSaveSupplierAssessment('Under Assessment')}
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded font-semibold cursor-pointer"
                >
                  {isAr ? 'وضع قيد التقييم' : 'Under Assessment'}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSaveSupplierAssessment()}
                  className="px-4 py-2 bg-[#2877B8] hover:bg-[#1F649E] text-white rounded font-semibold cursor-pointer"
                >
                  {isAr ? 'حفظ التقييم فقط' : 'Save Scorecard Only'}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSaveSupplierAssessment('Rejected')}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded font-semibold cursor-pointer"
                >
                  {isAr ? 'رفض الطلب' : 'Reject'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
