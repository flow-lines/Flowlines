import React, { useMemo, useState } from 'react';
import {
  Attachment,
  CompanySettings,
  CustomerRecord,
  InvoiceRecord,
  ProcurementRequest,
} from '../../types';
import { calculateCustomerStatement, normalizeWhatsAppDigits } from '../../utils/operationsLogic';
import { formatCurrency } from '../../utils/procurementLogic';
import { PrintableCustomerStatement } from './PrintableCustomerStatement';
import {
  Users,
  Plus,
  Search,
  Building2,
  Phone,
  MessageCircle,
  FileText,
  Printer,
  Upload,
  Download,
  Trash2,
  X,
  Star,
  FolderArchive,
  Save,
} from 'lucide-react';

interface CustomersDirectoryPanelProps {
  customers: CustomerRecord[];
  requests: ProcurementRequest[];
  invoices: InvoiceRecord[];
  settings: CompanySettings | null;
  getAuthHeaders: () => Record<string, string>;
  onRefresh: () => Promise<void>;
  notify: (msg: string) => void;
  lang: 'ar' | 'en';
}

export const CustomersDirectoryPanel: React.FC<CustomersDirectoryPanelProps> = ({
  customers,
  requests,
  invoices,
  settings,
  getAuthHeaders,
  onRefresh,
  notify,
  lang,
}) => {
  const isAr = lang === 'ar';
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');

  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [dossierTab, setDossierTab] = useState<'legal' | 'activity' | 'vault'>('legal');
  const [statementCustomer, setStatementCustomer] = useState<CustomerRecord | null>(null);

  // Add new customer modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [newCompany, setNewCompany] = useState('');
  const [newContact, setNewContact] = useState('');
  const [newType, setNewType] = useState('commercial');
  const [newPhone, setNewPhone] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newCity, setNewCity] = useState(isAr ? 'عدن' : 'Aden');
  const [newCountry, setNewCountry] = useState('Yemen');
  const [newCr, setNewCr] = useState('');
  const [newTaxId, setNewTaxId] = useState('');
  const [creating, setCreating] = useState(false);

  // Edit dossier legal info state
  const [editCompany, setEditCompany] = useState('');
  const [editContact, setEditContact] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editCountry, setEditCountry] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editCr, setEditCr] = useState('');
  const [editTaxId, setEditTaxId] = useState('');
  const [editAuthorized, setEditAuthorized] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [savingDossier, setSavingDossier] = useState(false);
  const [uploadingVault, setUploadingVault] = useState(false);

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === selectedCustomerId) || null,
    [customers, selectedCustomerId]
  );

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (typeFilter !== 'all' && c.organizationType !== typeFilter) return false;
      if (!q) return true;
      return [
        c.companyName,
        c.contactName,
        c.email,
        c.phone,
        c.city,
        c.country,
        c.commercialRegistration,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [customers, search, typeFilter]);

  const openDossier = (c: CustomerRecord) => {
    setSelectedCustomerId(c.id);
    setDossierTab('legal');
    setEditCompany(c.companyName || '');
    setEditContact(c.contactName || '');
    setEditPhone(c.phone || '');
    setEditEmail(c.email || '');
    setEditCity(c.city || '');
    setEditCountry(c.country || '');
    setEditAddress(c.address || '');
    setEditCr(c.commercialRegistration || '');
    setEditTaxId(c.taxId || '');
    setEditAuthorized(c.authorizedPerson || '');
    setEditNotes(c.notes || '');
  };

  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContact.trim() || !newPhone.trim()) return;
    setCreating(true);
    try {
      const resp = await fetch('/api/customers', {
        method: 'POST',
        headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName: newCompany.trim() || newContact.trim(),
          contactName: newContact.trim(),
          organizationType: newType,
          phone: newPhone.trim(),
          email: newEmail.trim(),
          city: newCity.trim(),
          country: newCountry.trim(),
          commercialRegistration: newCr.trim(),
          taxId: newTaxId.trim(),
        }),
      });
      if (!resp.ok) {
        const d = await resp.json().catch(() => ({}));
        throw new Error(d.error || 'Failed to add client');
      }
      setShowAddModal(false);
      setNewCompany('');
      setNewContact('');
      setNewPhone('');
      setNewEmail('');
      setNewCr('');
      setNewTaxId('');
      await onRefresh();
      notify(isAr ? 'تمت إضافة ملف العميل بنجاح.' : 'Client file created.');
    } catch (err: any) {
      notify(err?.message || 'Error');
    } finally {
      setCreating(false);
    }
  };

  const handleSaveDossier = async () => {
    if (!selectedCustomer) return;
    setSavingDossier(true);
    try {
      const resp = await fetch(`/api/customers/${selectedCustomer.id}`, {
        method: 'PATCH',
        headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName: editCompany,
          contactName: editContact,
          phone: editPhone,
          email: editEmail,
          city: editCity,
          country: editCountry,
          address: editAddress,
          commercialRegistration: editCr,
          taxId: editTaxId,
          authorizedPerson: editAuthorized,
          notes: editNotes,
        }),
      });
      if (!resp.ok) throw new Error('Failed to save');
      await onRefresh();
      notify(isAr ? 'تم حفظ تحديثات ملف العميل.' : 'Client dossier updated.');
    } catch {
      notify(isAr ? 'تعذر حفظ التعديلات.' : 'Failed to save changes.');
    } finally {
      setSavingDossier(false);
    }
  };

  const handleUploadClientDocument = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!selectedCustomer || !e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    e.target.value = '';
    setUploadingVault(true);

    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
        reader.onerror = () => reject(new Error('Read error'));
        reader.readAsDataURL(file);
      });

      const upRes = await fetch('/api/uploads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: file.name,
          fileType: file.type || 'application/octet-stream',
          contentBase64: base64,
        }),
      });
      const upData = await upRes.json();
      if (!upRes.ok) throw new Error(upData.error || 'Upload failed');

      const newDoc: Attachment = {
        id: upData.id,
        fileName: upData.fileName,
        fileSize: upData.fileSize,
        fileType: upData.fileType,
        downloadUrl: upData.downloadUrl,
        uploadedAt: upData.uploadedAt,
      };
      const updatedDocs = [...(selectedCustomer.documents || []), newDoc];

      await fetch(`/api/customers/${selectedCustomer.id}`, {
        method: 'PATCH',
        headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ documents: updatedDocs }),
      });

      await onRefresh();
      notify(isAr ? 'تم حفظ المستند في خزنة ملف العميل.' : 'Document uploaded to client vault.');
    } catch (err: any) {
      notify(err?.message || 'Upload error');
    } finally {
      setUploadingVault(false);
    }
  };

  const handleDeleteClientDoc = async (docId: string) => {
    if (!selectedCustomer) return;
    const updatedDocs = (selectedCustomer.documents || []).filter((d) => d.id !== docId);
    await fetch(`/api/customers/${selectedCustomer.id}`, {
      method: 'PATCH',
      headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ documents: updatedDocs }),
    });
    await onRefresh();
  };

  const handleToggleStar = async (c: CustomerRecord, e: React.MouseEvent) => {
    e.stopPropagation();
    await fetch(`/api/customers/${c.id}`, {
      method: 'PATCH',
      headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ starred: !c.starred }),
    });
    await onRefresh();
  };

  const selectedStatement = useMemo(
    () => (selectedCustomer ? calculateCustomerStatement(selectedCustomer, invoices, requests) : null),
    [selectedCustomer, invoices, requests]
  );

  const statementToPrint = useMemo(
    () => (statementCustomer ? calculateCustomerStatement(statementCustomer, invoices, requests) : null),
    [statementCustomer, invoices, requests]
  );

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="bg-white dark:bg-[#142236] border border-[#E3E8ED] dark:border-[#243A56] rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#2877B8]/10 text-[#2877B8] dark:text-[#63B3ED] flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-[#101C2C] dark:text-white">
                {isAr ? 'ملفات العملاء الشاملة وكشوف الحساب (CRM 360)' : 'Client Dossiers, Statements & Document Vault'}
              </h2>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                {isAr
                  ? 'انقر على أي عميل لفتح ملفه القانوني الكامل، كشف الحساب المالي، الطلبات، وخزنة العقود والمرفقات.'
                  : 'Click any client to inspect their legal file, financial statement, requisitions, and document vault.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2.5 rounded-lg bg-[#2877B8] hover:bg-[#1F649E] text-white text-xs font-bold flex items-center gap-2 cursor-pointer transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{isAr ? 'إضافة ملف عميل جديد' : 'New Client File'}</span>
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-gray-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isAr ? 'بحث باسم الجهة، المسؤول، الهاتف، السجل التجاري...' : 'Search client, contact, phone, CR...'}
              className="w-full ps-9 pe-4 py-2 text-xs bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] rounded-lg text-[#101C2C] dark:text-white focus:outline-none focus:ring-1 focus:ring-[#2877B8]"
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] rounded-lg text-[#101C2C] dark:text-white"
          >
            <option value="all">{isAr ? 'كل القطاعات' : 'All Sectors'}</option>
            <option value="humanitarian">{isAr ? 'منظمة إنسانية / NGO' : 'Humanitarian / NGO'}</option>
            <option value="government">{isAr ? 'جهة حكومية' : 'Government'}</option>
            <option value="commercial">{isAr ? 'شركة تجارية / قطاع خاص' : 'Commercial / Enterprise'}</option>
          </select>
        </div>
      </div>

      {/* Table of Clients */}
      <div className="bg-white dark:bg-[#142236] border border-[#E3E8ED] dark:border-[#243A56] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className={`w-full ${isAr ? 'text-right' : 'text-left'} text-xs border-collapse`}>
            <thead>
              <tr className="bg-[#F6F8FA] dark:bg-[#0D1827] text-[#64748B] dark:text-[#94A3B8] border-b border-[#E3E8ED] dark:border-[#243A56]">
                <th className="py-3 px-4 font-semibold">{isAr ? 'الجهة / العميل' : 'Organization & Contact'}</th>
                <th className="py-3 px-4 font-semibold">{isAr ? 'التواصل' : 'Contact'}</th>
                <th className="py-3 px-4 font-semibold text-center">{isAr ? 'الطلبات' : 'Requests'}</th>
                <th className="py-3 px-4 font-semibold text-end">{isAr ? 'إجمالي الفواتير' : 'Billed'}</th>
                <th className="py-3 px-4 font-semibold text-end">{isAr ? 'الرصيد المتبقي' : 'Balance Due'}</th>
                <th className="py-3 px-4 font-semibold text-center">{isAr ? 'المستندات' : 'Vault'}</th>
                <th className="py-3 px-4 font-semibold text-end">{isAr ? 'إجراء' : 'Action'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3E8ED] dark:divide-[#243A56]">
              {filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#64748B]">
                    {isAr ? 'لا توجد ملفات عملاء مطابقة.' : 'No matching client dossiers found.'}
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((c) => {
                  const stmt = calculateCustomerStatement(c, invoices, requests);
                  const currency = stmt.customerInvoices[0]?.currency || 'USD';
                  return (
                    <tr
                      key={c.id}
                      onClick={() => openDossier(c)}
                      className="hover:bg-[#F6F8FA] dark:hover:bg-[#1A2D46] cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={(e) => handleToggleStar(c, e)}
                            className={`p-0.5 ${c.starred ? 'text-amber-500' : 'text-gray-300 hover:text-amber-400'}`}
                          >
                            <Star className={`w-3.5 h-3.5 ${c.starred ? 'fill-amber-500' : ''}`} />
                          </button>
                          <div>
                            <p className="font-bold text-[#101C2C] dark:text-white">
                              {c.companyName || c.contactName}
                            </p>
                            <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                              {c.contactName} {c.city ? `· ${c.city}` : ''}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-mono text-[#101C2C] dark:text-gray-200" dir="ltr">
                          {c.phone}
                        </p>
                        <p className="font-mono text-[11px] text-[#64748B]">{c.email || '—'}</p>
                      </td>
                      <td className="py-3 px-4 text-center font-mono font-bold text-[#2877B8]">
                        {stmt.customerRequests.length}
                      </td>
                      <td className="py-3 px-4 text-end font-mono tabular-nums text-[#101C2C] dark:text-gray-200">
                        {formatCurrency(stmt.totalBilled, currency)}
                      </td>
                      <td className="py-3 px-4 text-end font-mono tabular-nums font-bold">
                        <span className={stmt.outstandingBalance > 0 ? 'text-[#E52521]' : 'text-[#1EB25A]'}>
                          {formatCurrency(stmt.outstandingBalance, currency)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center font-mono text-[#64748B]">
                        {(c.documents || []).length}
                      </td>
                      <td className="py-3 px-4 text-end">
                        <div className="inline-flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => openDossier(c)}
                            className="px-2.5 py-1 rounded bg-[#2877B8]/10 text-[#2877B8] dark:text-[#63B3ED] font-semibold hover:bg-[#2877B8]/20 cursor-pointer"
                          >
                            {isAr ? 'فتح الملف' : 'Open File'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setStatementCustomer(c)}
                            title={isAr ? 'طباعة كشف حساب' : 'Print Statement'}
                            className="p-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] text-[#4A5568] dark:text-[#94A3B8] hover:text-[#2877B8] cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Client 360 Dossier Modal */}
      {selectedCustomer && selectedStatement && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-hidden">
          <div className="w-full max-w-4xl max-h-[90vh] bg-white dark:bg-[#142236] border border-[#E3E8ED] dark:border-[#243A56] rounded-xl flex flex-col overflow-hidden shadow-2xl">
            {/* Dossier Header */}
            <div className="px-6 py-4 bg-[#17283D] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-[#2877B8]/30 flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5 text-[#90CDF4]" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold">{selectedCustomer.companyName || selectedCustomer.contactName}</h3>
                  <p className="text-xs text-gray-300">
                    {selectedCustomer.contactName} · <span dir="ltr" className="font-mono">{selectedCustomer.phone}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {normalizeWhatsAppDigits(selectedCustomer.phone) && (
                  <a
                    href={`https://wa.me/${normalizeWhatsAppDigits(selectedCustomer.phone)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded bg-[#1EB25A] text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>{isAr ? 'واتساب' : 'WhatsApp'}</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setStatementCustomer(selectedCustomer)}
                  className="px-3 py-1.5 rounded bg-[#2877B8] hover:bg-[#1F649E] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{isAr ? 'كشف حساب PDF' : 'Statement PDF'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCustomerId(null)}
                  className="p-1.5 rounded text-gray-300 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Financial KPI Summary Strip */}
            <div className="grid grid-cols-3 gap-4 px-6 py-4 bg-[#F6F8FA] dark:bg-[#0D1827] border-b border-[#E3E8ED] dark:border-[#243A56] shrink-0 text-xs">
              <div>
                <p className="text-[#64748B]">{isAr ? 'إجمالي الفواتير الصادرة' : 'Total Billed'}</p>
                <p className="font-mono tabular-nums font-extrabold text-sm text-[#101C2C] dark:text-white mt-0.5">
                  {formatCurrency(selectedStatement.totalBilled, selectedStatement.customerInvoices[0]?.currency || 'USD')}
                </p>
              </div>
              <div>
                <p className="text-[#64748B]">{isAr ? 'إجمالي المبالغ المحصلة' : 'Total Collected'}</p>
                <p className="font-mono tabular-nums font-extrabold text-sm text-[#1EB25A] mt-0.5">
                  {formatCurrency(selectedStatement.totalPaid, selectedStatement.customerInvoices[0]?.currency || 'USD')}
                </p>
              </div>
              <div>
                <p className="text-[#64748B]">{isAr ? 'الرصيد المتبقي للتحصيل' : 'Outstanding Balance'}</p>
                <p
                  className={`font-mono tabular-nums font-extrabold text-sm mt-0.5 ${
                    selectedStatement.outstandingBalance > 0 ? 'text-[#E52521]' : 'text-[#1EB25A]'
                  }`}
                >
                  {formatCurrency(selectedStatement.outstandingBalance, selectedStatement.customerInvoices[0]?.currency || 'USD')}
                </p>
              </div>
            </div>

            {/* Dossier Navigation Tabs */}
            <div className="px-6 pt-3 border-b border-[#E3E8ED] dark:border-[#243A56] flex gap-4 text-xs shrink-0">
              <button
                type="button"
                onClick={() => setDossierTab('legal')}
                className={`pb-2.5 font-bold border-b-2 cursor-pointer ${
                  dossierTab === 'legal'
                    ? 'border-[#2877B8] text-[#2877B8] dark:text-[#63B3ED]'
                    : 'border-transparent text-[#64748B]'
                }`}
              >
                {isAr ? 'البيانات القانونية والمفوضين' : 'Legal Profile & Notes'}
              </button>
              <button
                type="button"
                onClick={() => setDossierTab('activity')}
                className={`pb-2.5 font-bold border-b-2 cursor-pointer ${
                  dossierTab === 'activity'
                    ? 'border-[#2877B8] text-[#2877B8] dark:text-[#63B3ED]'
                    : 'border-transparent text-[#64748B]'
                }`}
              >
                {isAr
                  ? `الطلبات والفواتير (${selectedStatement.customerRequests.length + selectedStatement.customerInvoices.length})`
                  : `Requests & Invoices (${selectedStatement.customerRequests.length + selectedStatement.customerInvoices.length})`}
              </button>
              <button
                type="button"
                onClick={() => setDossierTab('vault')}
                className={`pb-2.5 font-bold border-b-2 cursor-pointer ${
                  dossierTab === 'vault'
                    ? 'border-[#2877B8] text-[#2877B8] dark:text-[#63B3ED]'
                    : 'border-transparent text-[#64748B]'
                }`}
              >
                {isAr ? `خزنة المستندات (${(selectedCustomer.documents || []).length})` : `Document Vault (${(selectedCustomer.documents || []).length})`}
              </button>
            </div>

            {/* Dossier Content Body */}
            <div className="p-6 overflow-y-auto flex-1 text-xs space-y-4">
              {dossierTab === 'legal' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                        {isAr ? 'اسم الشركة / الجهة' : 'Organization / Company'}
                      </label>
                      <input
                        value={editCompany}
                        onChange={(e) => setEditCompany(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                        {isAr ? 'المسؤول الرئيسي' : 'Primary Contact'}
                      </label>
                      <input
                        value={editContact}
                        onChange={(e) => setEditContact(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                        {isAr ? 'رقم السجل التجاري / الترخيص' : 'Commercial Registration (CR)'}
                      </label>
                      <input
                        dir="ltr"
                        value={editCr}
                        onChange={(e) => setEditCr(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg font-mono bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                        {isAr ? 'الرقم الضريبي (Tax ID)' : 'Tax ID / VAT'}
                      </label>
                      <input
                        dir="ltr"
                        value={editTaxId}
                        onChange={(e) => setEditTaxId(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg font-mono bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                        {isAr ? 'المفوض بالتوقيع والاستلام' : 'Authorized Signatory'}
                      </label>
                      <input
                        value={editAuthorized}
                        onChange={(e) => setEditAuthorized(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                        {isAr ? 'العنوان التفصيلي' : 'Billing / Delivery Address'}
                      </label>
                      <input
                        value={editAddress}
                        onChange={(e) => setEditAddress(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                        {isAr ? 'رقم الهاتف' : 'Phone'}
                      </label>
                      <input
                        dir="ltr"
                        value={editPhone}
                        onChange={(e) => setEditPhone(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg font-mono bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                        {isAr ? 'البريد الإلكتروني' : 'Email'}
                      </label>
                      <input
                        dir="ltr"
                        value={editEmail}
                        onChange={(e) => setEditEmail(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg font-mono bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                        {isAr ? 'المدينة' : 'City'}
                      </label>
                      <input
                        value={editCity}
                        onChange={(e) => setEditCity(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                        {isAr ? 'الدولة' : 'Country'}
                      </label>
                      <input
                        value={editCountry}
                        onChange={(e) => setEditCountry(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                      {isAr ? 'ملاحظات التعامل والائتمان' : 'Account & Credit Notes'}
                    </label>
                    <textarea
                      rows={3}
                      value={editNotes}
                      onChange={(e) => setEditNotes(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={savingDossier}
                      onClick={handleSaveDossier}
                      className="px-5 py-2.5 rounded-lg bg-[#2877B8] hover:bg-[#1F649E] text-white font-bold flex items-center gap-2 cursor-pointer"
                    >
                      <Save className="w-4 h-4" />
                      <span>{savingDossier ? '...' : isAr ? 'حفظ تحديثات الملف' : 'Save Dossier Updates'}</span>
                    </button>
                  </div>
                </div>
              )}

              {dossierTab === 'activity' && (
                <div className="space-y-4">
                  <div>
                    <h4 className="font-bold text-[#101C2C] dark:text-white mb-2">
                      {isAr ? 'طلبات التوريد المرتبطة' : 'Linked Requisitions'}
                    </h4>
                    {selectedStatement.customerRequests.length === 0 ? (
                      <p className="text-[#64748B]">{isAr ? 'لا توجد طلبات مسجلة.' : 'No linked requisitions.'}</p>
                    ) : (
                      <div className="space-y-2">
                        {selectedStatement.customerRequests.map((r) => (
                          <div
                            key={r.id}
                            className="p-3 rounded-lg bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] flex items-center justify-between gap-3"
                          >
                            <div>
                              <p className="font-mono font-bold text-[#2877B8]">{r.referenceNumber}</p>
                              <p className="text-[#4A5568] dark:text-[#94A3B8] line-clamp-1 mt-0.5">{r.requirements}</p>
                            </div>
                            <span className="px-2 py-0.5 rounded bg-[#2877B8]/10 text-[#2877B8] font-semibold shrink-0">
                              {r.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <h4 className="font-bold text-[#101C2C] dark:text-white mb-2">
                      {isAr ? 'الفواتير الصادرة' : 'Issued Invoices'}
                    </h4>
                    {selectedStatement.customerInvoices.length === 0 ? (
                      <p className="text-[#64748B]">{isAr ? 'لا توجد فواتير مسجلة.' : 'No invoices issued yet.'}</p>
                    ) : (
                      <div className="space-y-2">
                        {selectedStatement.customerInvoices.map((inv) => (
                          <div
                            key={inv.id}
                            className="p-3 rounded-lg bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] flex items-center justify-between gap-3"
                          >
                            <div>
                              <p className="font-mono font-bold text-[#101C2C] dark:text-white">{inv.invoiceNumber}</p>
                              <p className="font-mono text-[11px] text-[#64748B]">{inv.issueDate}</p>
                            </div>
                            <div className="text-end">
                              <p className="font-mono font-bold text-[#101C2C] dark:text-white">
                                {formatCurrency(inv.grandTotal, inv.currency)}
                              </p>
                              <p className="text-[11px] text-[#1EB25A]">
                                {isAr ? 'المدفوع:' : 'Paid:'} {formatCurrency(inv.amountPaid, inv.currency)}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {dossierTab === 'vault' && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-lg bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56]">
                    <div className="flex items-center gap-2.5">
                      <FolderArchive className="w-5 h-5 text-[#2877B8]" />
                      <div>
                        <p className="font-bold text-[#101C2C] dark:text-white">
                          {isAr ? 'أرشيف عقود ووثائق العميل' : 'Client Contracts & Legal Vault'}
                        </p>
                        <p className="text-[11px] text-[#64748B]">
                          {isAr ? 'ارفع السجل التجاري، العقود الموقعة، خطابات التعميد أو البطاقة الضريبية.' : 'Upload CR, signed contracts, LPOs, or KYC files.'}
                        </p>
                      </div>
                    </div>
                    <label className="px-4 py-2 rounded-lg bg-[#2877B8] hover:bg-[#1F649E] text-white font-bold flex items-center gap-2 cursor-pointer shrink-0">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingVault ? '...' : isAr ? 'رفع ملف للعميل' : 'Upload File'}</span>
                      <input type="file" className="hidden" onChange={handleUploadClientDocument} />
                    </label>
                  </div>

                  {(selectedCustomer.documents || []).length === 0 ? (
                    <p className="text-center py-6 text-[#64748B]">
                      {isAr ? 'لم يتم إرفاق وثائق في ملف هذا العميل بعد.' : 'No documents attached to this client yet.'}
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {(selectedCustomer.documents || []).map((doc) => (
                        <div
                          key={doc.id}
                          className="p-3 rounded-lg bg-white dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <FileText className="w-4 h-4 text-[#2877B8] shrink-0" />
                            <div className="min-w-0">
                              <p className="font-semibold text-[#101C2C] dark:text-white truncate">{doc.fileName}</p>
                              <p className="text-[11px] text-[#64748B] font-mono">
                                {Math.round(doc.fileSize / 1024)} KB · {doc.uploadedAt.split('T')[0]}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {doc.downloadUrl && (
                              <a
                                href={doc.downloadUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-1.5 rounded border border-[#E3E8ED] dark:border-[#243A56] text-[#2877B8]"
                                title={isAr ? 'تنزيل' : 'Download'}
                              >
                                <Download className="w-3.5 h-3.5" />
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDeleteClientDoc(doc.id)}
                              className="p-1.5 rounded text-gray-400 hover:text-red-500 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add Client Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white dark:bg-[#142236] border border-[#E3E8ED] dark:border-[#243A56] rounded-xl overflow-hidden shadow-xl">
            <div className="px-5 py-4 border-b border-[#E3E8ED] dark:border-[#243A56] flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#101C2C] dark:text-white">
                {isAr ? 'إنشاء ملف عميل جديد' : 'Create New Client Dossier'}
              </h3>
              <button type="button" onClick={() => setShowAddModal(false)} className="text-gray-400 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateCustomer} className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                    {isAr ? 'اسم الشركة / المؤسسة' : 'Company / Org Name'}
                  </label>
                  <input
                    value={newCompany}
                    onChange={(e) => setNewCompany(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                    {isAr ? 'القطاع' : 'Sector'}
                  </label>
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                  >
                    <option value="commercial">{isAr ? 'شركة تجارية' : 'Commercial'}</option>
                    <option value="humanitarian">{isAr ? 'منظمة إنسانية / NGO' : 'Humanitarian / NGO'}</option>
                    <option value="government">{isAr ? 'جهة حكومية' : 'Government'}</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                    {isAr ? 'اسم جهة الاتصال *' : 'Contact Person *'}
                  </label>
                  <input
                    required
                    value={newContact}
                    onChange={(e) => setNewContact(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                    {isAr ? 'رقم الهاتف *' : 'Phone *'}
                  </label>
                  <input
                    required
                    dir="ltr"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg font-mono bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                    {isAr ? 'البريد الإلكتروني' : 'Email'}
                  </label>
                  <input
                    type="email"
                    dir="ltr"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg font-mono bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                    {isAr ? 'المدينة' : 'City'}
                  </label>
                  <input
                    value={newCity}
                    onChange={(e) => setNewCity(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                    {isAr ? 'رقم السجل التجاري' : 'CR Number'}
                  </label>
                  <input
                    dir="ltr"
                    value={newCr}
                    onChange={(e) => setNewCr(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg font-mono bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                    {isAr ? 'الرقم الضريبي' : 'Tax ID'}
                  </label>
                  <input
                    dir="ltr"
                    value={newTaxId}
                    onChange={(e) => setNewTaxId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg font-mono bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-lg border border-[#E3E8ED] dark:border-[#243A56] cursor-pointer"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-5 py-2 rounded-lg bg-[#2877B8] text-white font-bold cursor-pointer"
                >
                  {creating ? '...' : isAr ? 'حفظ ملف العميل' : 'Create Client'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable Customer Statement Modal */}
      {statementCustomer && statementToPrint && (
        <PrintableCustomerStatement
          customer={statementCustomer}
          invoices={statementToPrint.customerInvoices}
          totalBilled={statementToPrint.totalBilled}
          totalPaid={statementToPrint.totalPaid}
          outstandingBalance={statementToPrint.outstandingBalance}
          settings={settings}
          onClose={() => setStatementCustomer(null)}
          lang={lang}
        />
      )}
    </div>
  );
};
