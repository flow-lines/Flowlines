import React, { useMemo, useState } from 'react';
import { OfficeTaskRecord, ProcurementRequest, ShipmentTrackingRecord } from '../../types';
import { filterOfficeTasks } from '../../utils/operationsLogic';
import {
  CheckSquare,
  Ship,
  Plane,
  Truck,
  Plus,
  Trash2,
  CheckCircle2,
  Circle,
  Eye,
  EyeOff,
  X,
  Calendar,
} from 'lucide-react';

interface OperationsDeskPanelProps {
  tasks: OfficeTaskRecord[];
  shipments: ShipmentTrackingRecord[];
  requests: ProcurementRequest[];
  getAuthHeaders: () => Record<string, string>;
  onRefresh: () => Promise<void>;
  notify: (msg: string) => void;
  lang: 'ar' | 'en';
}

const SHIPMENT_STAGES: ShipmentTrackingRecord['stage'][] = [
  'Booked',
  'In Transit',
  'Port Clearance',
  'Customs Released',
  'Out for Delivery',
  'Delivered',
];

const SHIPMENT_STAGE_LABELS: Record<string, { ar: string; en: string }> = {
  Booked: { ar: 'تم الحجز والتجهيز', en: 'Booked' },
  'In Transit': { ar: 'في الطريق / بالشحن', en: 'In Transit' },
  'Port Clearance': { ar: 'في الميناء / التخليص', en: 'Port Clearance' },
  'Customs Released': { ar: 'تم الإفراج الجمركي', en: 'Customs Released' },
  'Out for Delivery': { ar: 'جاري التسليم للوجهة', en: 'Out for Delivery' },
  Delivered: { ar: 'تم التسليم بنجاح', en: 'Delivered' },
};

const TASK_CAT_LABELS: Record<string, { ar: string; en: string }> = {
  follow_up: { ar: 'متابعة عميل', en: 'Follow-up' },
  customs: { ar: 'تخليص وموانئ', en: 'Customs' },
  finance: { ar: 'مالية وتحصيل', en: 'Finance' },
  sourcing: { ar: 'مشتريات وموردون', en: 'Sourcing' },
  admin: { ar: 'مهام إدارية', en: 'Admin' },
};

export const OperationsDeskPanel: React.FC<OperationsDeskPanelProps> = ({
  tasks,
  shipments,
  requests,
  getAuthHeaders,
  onRefresh,
  notify,
  lang,
}) => {
  const isAr = lang === 'ar';
  const [taskFilter, setTaskFilter] = useState<'all' | 'open' | 'completed'>('open');

  // New Task Form
  const [taskTitle, setTaskTitle] = useState('');
  const [taskCat, setTaskCat] = useState<OfficeTaskRecord['category']>('follow_up');
  const [taskPriority, setTaskPriority] = useState<OfficeTaskRecord['priority']>('high');
  const [taskDue, setTaskDue] = useState('');
  const [taskRef, setTaskRef] = useState('');
  const [addingTask, setAddingTask] = useState(false);

  // New Shipment Modal
  const [showShipModal, setShowShipModal] = useState(false);
  const [shipCarrier, setShipCarrier] = useState('');
  const [shipCode, setShipCode] = useState('');
  const [shipMode, setShipMode] = useState<ShipmentTrackingRecord['mode']>('sea');
  const [shipReqRef, setShipReqRef] = useState('');
  const [shipOrigin, setShipOrigin] = useState('');
  const [shipDest, setShipDest] = useState('Aden Free Zone / Yemen');
  const [shipEta, setShipEta] = useState('');
  const [shipNotes, setShipNotes] = useState('');
  const [shipPublic, setShipPublic] = useState(true);
  const [creatingShip, setCreatingShip] = useState(false);

  const visibleTasks = useMemo(
    () => filterOfficeTasks(tasks, taskFilter),
    [tasks, taskFilter]
  );

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    setAddingTask(true);
    try {
      const resp = await fetch('/api/tasks', {
        method: 'POST',
        headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: taskTitle.trim(),
          category: taskCat,
          priority: taskPriority,
          dueDate: taskDue,
          linkedRef: taskRef.trim(),
        }),
      });
      if (!resp.ok) throw new Error('Failed');
      setTaskTitle('');
      setTaskDue('');
      setTaskRef('');
      await onRefresh();
    } catch {
      notify(isAr ? 'تعذر إضافة المهمة' : 'Failed to create task');
    } finally {
      setAddingTask(false);
    }
  };

  const handleToggleTask = async (t: OfficeTaskRecord) => {
    await fetch(`/api/tasks/${t.id}`, {
      method: 'PATCH',
      headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ completed: !t.completed }),
    });
    await onRefresh();
  };

  const handleDeleteTask = async (id: string) => {
    await fetch(`/api/tasks/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    await onRefresh();
  };

  const handleCreateShipment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shipCarrier.trim() || !shipCode.trim()) return;
    setCreatingShip(true);
    try {
      const resp = await fetch('/api/shipments', {
        method: 'POST',
        headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({
          carrierName: shipCarrier.trim(),
          trackingCode: shipCode.trim(),
          mode: shipMode,
          requestRef: shipReqRef.trim(),
          origin: shipOrigin.trim(),
          destination: shipDest.trim(),
          etaDate: shipEta,
          notes: shipNotes.trim(),
          showOnClientTrack: shipPublic,
        }),
      });
      if (!resp.ok) throw new Error('Failed');
      setShowShipModal(false);
      setShipCarrier('');
      setShipCode('');
      setShipReqRef('');
      setShipOrigin('');
      setShipEta('');
      setShipNotes('');
      await onRefresh();
      notify(isAr ? 'تم تسجيل الشحنة وربطها بالمتابعة بنجاح.' : 'Shipment recorded.');
    } catch {
      notify(isAr ? 'تعذر تسجيل الشحنة' : 'Failed to create shipment');
    } finally {
      setCreatingShip(false);
    }
  };

  const handleUpdateShipmentStage = async (s: ShipmentTrackingRecord, stage: ShipmentTrackingRecord['stage']) => {
    await fetch(`/api/shipments/${s.id}`, {
      method: 'PATCH',
      headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ stage }),
    });
    await onRefresh();
    notify(isAr ? 'تم تحديث مرحلة الشحنة.' : 'Shipment stage updated.');
  };

  const handleToggleClientTrack = async (s: ShipmentTrackingRecord) => {
    await fetch(`/api/shipments/${s.id}`, {
      method: 'PATCH',
      headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ showOnClientTrack: s.showOnClientTrack === false }),
    });
    await onRefresh();
  };

  const handleDeleteShipment = async (id: string) => {
    await fetch(`/api/shipments/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN (5 cols): DAILY OFFICE TASKS */}
        <div className="xl:col-span-5 bg-white dark:bg-[#142236] border border-[#E3E8ED] dark:border-[#243A56] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-[#2877B8]/10 text-[#2877B8] dark:text-[#63B3ED] flex items-center justify-center shrink-0">
                <CheckSquare className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-[#101C2C] dark:text-white">
                  {isAr ? 'مفكرة المهام اليومية' : 'Daily Office Tasks'}
                </h2>
                <p className="text-[11px] text-[#64748B]">
                  {isAr
                    ? `مهام مفتوحة: ${tasks.filter((t) => !t.completed).length}`
                    : `Open tasks: ${tasks.filter((t) => !t.completed).length}`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 bg-[#F6F8FA] dark:bg-[#0D1827] p-1 rounded-lg text-[11px]">
              {(['open', 'completed', 'all'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setTaskFilter(f)}
                  className={`px-2 py-1 rounded font-semibold cursor-pointer ${
                    taskFilter === f
                      ? 'bg-white dark:bg-[#142236] text-[#2877B8] shadow-xs'
                      : 'text-[#64748B]'
                  }`}
                >
                  {f === 'open'
                    ? isAr
                      ? 'المفتوحة'
                      : 'Open'
                    : f === 'completed'
                    ? isAr
                      ? 'المنجزة'
                      : 'Done'
                    : isAr
                    ? 'الكل'
                    : 'All'}
                </button>
              ))}
            </div>
          </div>

          {/* Quick Add Task Form */}
          <form onSubmit={handleAddTask} className="p-3 rounded-lg bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] space-y-2.5 text-xs">
            <input
              required
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder={isAr ? 'أضف مهمة تشغيلية جديدة...' : 'Add new office task...'}
              className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#142236] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
            />
            <div className="grid grid-cols-3 gap-2">
              <select
                value={taskCat}
                onChange={(e) => setTaskCat(e.target.value as OfficeTaskRecord['category'])}
                className="px-2 py-1.5 rounded bg-white dark:bg-[#142236] border border-[#E3E8ED] dark:border-[#243A56] text-[11px] text-[#101C2C] dark:text-white"
              >
                {Object.entries(TASK_CAT_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {isAr ? v.ar : v.en}
                  </option>
                ))}
              </select>
              <select
                value={taskPriority}
                onChange={(e) => setTaskPriority(e.target.value as OfficeTaskRecord['priority'])}
                className="px-2 py-1.5 rounded bg-white dark:bg-[#142236] border border-[#E3E8ED] dark:border-[#243A56] text-[11px] text-[#101C2C] dark:text-white"
              >
                <option value="high">{isAr ? 'أولوية عالية' : 'High'}</option>
                <option value="medium">{isAr ? 'متوسطة' : 'Medium'}</option>
                <option value="low">{isAr ? 'عادية' : 'Low'}</option>
              </select>
              <input
                type="date"
                dir="ltr"
                value={taskDue}
                onChange={(e) => setTaskDue(e.target.value)}
                className="px-2 py-1.5 rounded font-mono bg-white dark:bg-[#142236] border border-[#E3E8ED] dark:border-[#243A56] text-[11px] text-[#101C2C] dark:text-white"
              />
            </div>
            <div className="flex gap-2">
              <input
                dir="ltr"
                value={taskRef}
                onChange={(e) => setTaskRef(e.target.value)}
                placeholder={isAr ? 'مرجع (اختياري: FL-REQ-...)' : 'Linked Ref (optional)'}
                className="flex-1 px-2.5 py-1.5 rounded font-mono bg-white dark:bg-[#142236] border border-[#E3E8ED] dark:border-[#243A56] text-[11px] text-[#101C2C] dark:text-white"
              />
              <button
                type="submit"
                disabled={addingTask}
                className="px-3.5 py-1.5 rounded bg-[#2877B8] hover:bg-[#1F649E] text-white font-bold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isAr ? 'إضافة' : 'Add'}</span>
              </button>
            </div>
          </form>

          {/* Task List */}
          <div className="space-y-2 max-h-[520px] overflow-y-auto">
            {visibleTasks.length === 0 ? (
              <p className="text-center py-6 text-xs text-[#64748B]">
                {isAr ? 'لا توجد مهام في هذه القائمة.' : 'No tasks in this view.'}
              </p>
            ) : (
              visibleTasks.map((t) => (
                <div
                  key={t.id}
                  className={`p-3 rounded-lg border text-xs flex items-start justify-between gap-2.5 ${
                    t.completed
                      ? 'bg-[#F6F8FA]/60 dark:bg-[#0D1827]/50 border-[#E3E8ED] dark:border-[#243A56] opacity-75'
                      : 'bg-white dark:bg-[#0D1827] border-[#E3E8ED] dark:border-[#243A56]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleToggleTask(t)}
                    className="mt-0.5 text-[#2877B8] cursor-pointer shrink-0"
                  >
                    {t.completed ? (
                      <CheckCircle2 className="w-4 h-4 text-[#1EB25A]" />
                    ) : (
                      <Circle className="w-4 h-4 text-gray-400 hover:text-[#2877B8]" />
                    )}
                  </button>

                  <div className="flex-1 min-w-0">
                    <p
                      className={`font-semibold text-[#101C2C] dark:text-white leading-snug ${
                        t.completed ? 'line-through text-gray-400' : ''
                      }`}
                    >
                      {t.title}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[10px]">
                      <span
                        className={`px-1.5 py-0.5 rounded font-bold ${
                          t.priority === 'high'
                            ? 'bg-red-500/10 text-red-600 dark:text-red-400'
                            : t.priority === 'medium'
                            ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                            : 'bg-gray-500/10 text-gray-500'
                        }`}
                      >
                        {t.priority.toUpperCase()}
                      </span>
                      <span className="text-[#64748B]">
                        {TASK_CAT_LABELS[t.category]
                          ? isAr
                            ? TASK_CAT_LABELS[t.category].ar
                            : TASK_CAT_LABELS[t.category].en
                          : t.category}
                      </span>
                      {t.dueDate && (
                        <span className="font-mono text-[#64748B] flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {t.dueDate}
                        </span>
                      )}
                      {t.linkedRef && (
                        <span className="font-mono font-bold text-[#2877B8]">{t.linkedRef}</span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDeleteTask(t.id)}
                    className="p-1 text-gray-400 hover:text-red-500 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* RIGHT COLUMN (7 cols): LOGISTICS & CUSTOMS SHIPMENTS DISPATCH TRACKER */}
        <div className="xl:col-span-7 bg-white dark:bg-[#142236] border border-[#E3E8ED] dark:border-[#243A56] rounded-xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-[#2877B8]/10 text-[#2877B8] dark:text-[#63B3ED] flex items-center justify-center shrink-0">
                <Ship className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-[#101C2C] dark:text-white">
                  {isAr ? 'لوحة متابعة الشحنات والتخليص الجمركي' : 'Freight & Customs Shipment Tracker'}
                </h2>
                <p className="text-[11px] text-[#64748B]">
                  {isAr
                    ? 'سجل أرقام البوالص (BL/AWB) وحدث حالة الشحنة لتظهر مباشرة للعميل في صفحة التتبع.'
                    : 'Track BL/AWB codes and update milestones synced directly to Client Track Portal.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowShipModal(true)}
              className="px-4 py-2 rounded-lg bg-[#2877B8] hover:bg-[#1F649E] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>{isAr ? 'تسجيل شحنة جديدة' : 'New Shipment'}</span>
            </button>
          </div>

          <div className="space-y-3">
            {shipments.length === 0 ? (
              <p className="text-center py-8 text-xs text-[#64748B]">
                {isAr ? 'لا توجد شحنات قيد التتبع حالياً.' : 'No shipments recorded yet.'}
              </p>
            ) : (
              shipments.map((s) => (
                <div
                  key={s.id}
                  className="p-4 rounded-xl bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] space-y-3 text-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-white dark:bg-[#142236] border border-[#E3E8ED] dark:border-[#243A56] flex items-center justify-center text-[#2877B8]">
                        {s.mode === 'air' ? (
                          <Plane className="w-4 h-4" />
                        ) : s.mode === 'land' ? (
                          <Truck className="w-4 h-4" />
                        ) : (
                          <Ship className="w-4 h-4" />
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-[#2877B8] dark:text-[#63B3ED]">
                            {s.shipmentNumber}
                          </span>
                          <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-white dark:bg-[#142236] border border-[#E3E8ED] dark:border-[#243A56] font-semibold">
                            BL/AWB: {s.trackingCode}
                          </span>
                        </div>
                        <p className="font-bold text-[#101C2C] dark:text-white mt-0.5">
                          {s.carrierName} {s.clientName ? `· ${s.clientName}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleClientTrack(s)}
                        title={
                          isAr
                            ? 'إظهار/إخفاء الشحنة في رابط متابعة العميل'
                            : 'Toggle visibility on client tracking page'
                        }
                        className={`px-2 py-1 rounded text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${
                          s.showOnClientTrack !== false
                            ? 'bg-[#1EB25A]/15 text-[#1EB25A]'
                            : 'bg-gray-200 dark:bg-white/10 text-gray-500'
                        }`}
                      >
                        {s.showOnClientTrack !== false ? (
                          <Eye className="w-3 h-3" />
                        ) : (
                          <EyeOff className="w-3 h-3" />
                        )}
                        <span>
                          {s.showOnClientTrack !== false
                            ? isAr
                              ? 'ظاهرة للعميل'
                              : 'Client Visible'
                            : isAr
                            ? 'مخفية'
                            : 'Hidden'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteShipment(s.id)}
                        className="p-1.5 text-gray-400 hover:text-red-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] text-[#4A5568] dark:text-[#94A3B8]">
                    <div>
                      <span className="font-semibold">{isAr ? 'المسار:' : 'Route:'}</span>{' '}
                      {s.origin || '—'} ← {s.destination || '—'}
                    </div>
                    <div>
                      <span className="font-semibold">{isAr ? 'الوصول المتوقع ETA:' : 'ETA:'}</span>{' '}
                      <span className="font-mono">{s.etaDate || '—'}</span>
                    </div>
                    <div>
                      <span className="font-semibold">{isAr ? 'طلب مرتبط:' : 'Request:'}</span>{' '}
                      <span className="font-mono text-[#2877B8]">{s.requestRef || '—'}</span>
                    </div>
                  </div>

                  {/* Interactive Stage Selector */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#E3E8ED] dark:border-[#243A56]">
                    {SHIPMENT_STAGES.map((st) => {
                      const active = s.stage === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => handleUpdateShipmentStage(s, st)}
                          className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer transition-colors ${
                            active
                              ? 'bg-[#2877B8] text-white'
                              : 'bg-white dark:bg-[#142236] border border-[#E3E8ED] dark:border-[#243A56] text-[#64748B] hover:text-[#2877B8]'
                          }`}
                        >
                          {isAr ? SHIPMENT_STAGE_LABELS[st].ar : SHIPMENT_STAGE_LABELS[st].en}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Add Shipment Modal */}
      {showShipModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white dark:bg-[#142236] border border-[#E3E8ED] dark:border-[#243A56] rounded-xl overflow-hidden shadow-2xl">
            <div className="px-5 py-4 bg-[#17283D] text-white flex items-center justify-between">
              <h3 className="text-sm font-bold">
                {isAr ? 'تسجيل بوليصة وشحنة لوجستية جديدة' : 'Register New Freight Shipment'}
              </h3>
              <button type="button" onClick={() => setShowShipModal(false)} className="text-gray-300 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateShipment} className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                    {isAr ? 'الناقل / الخط الملاحي *' : 'Carrier / Line *'}
                  </label>
                  <input
                    required
                    value={shipCarrier}
                    onChange={(e) => setShipCarrier(e.target.value)}
                    placeholder="MSC / Maersk / DHL..."
                    className="w-full px-3 py-2 rounded-lg bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                    {isAr ? 'رقم البوليصة BL / AWB *' : 'BL / AWB Tracking # *'}
                  </label>
                  <input
                    required
                    dir="ltr"
                    value={shipCode}
                    onChange={(e) => setShipCode(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg font-mono bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                    {isAr ? 'نمط الشحن' : 'Freight Mode'}
                  </label>
                  <select
                    value={shipMode}
                    onChange={(e) => setShipMode(e.target.value as ShipmentTrackingRecord['mode'])}
                    className="w-full px-3 py-2 rounded-lg bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                  >
                    <option value="sea">{isAr ? 'شحن بحري (Sea Freight)' : 'Sea Freight'}</option>
                    <option value="air">{isAr ? 'شحن جوي (Air Freight)' : 'Air Freight'}</option>
                    <option value="land">{isAr ? 'نقل بري (Land Freight)' : 'Land Freight'}</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                    {isAr ? 'ربط برقم طلب توريد' : 'Link Requisition'}
                  </label>
                  <select
                    value={shipReqRef}
                    onChange={(e) => setShipReqRef(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg font-mono bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                  >
                    <option value="">{isAr ? '-- بدون ربط --' : '-- Standalone --'}</option>
                    {requests.map((r) => (
                      <option key={r.id} value={r.referenceNumber}>
                        {r.referenceNumber} ({r.organization || r.fullName})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                    {isAr ? 'ميناء / بلد الانطلاق' : 'Origin'}
                  </label>
                  <input
                    value={shipOrigin}
                    onChange={(e) => setShipOrigin(e.target.value)}
                    placeholder="Jebel Ali / China..."
                    className="w-full px-3 py-2 rounded-lg bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                    {isAr ? 'الوجهة النهائية' : 'Destination'}
                  </label>
                  <input
                    value={shipDest}
                    onChange={(e) => setShipDest(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                <div>
                  <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                    {isAr ? 'تاريخ الوصول المتوقع ETA' : 'Expected Arrival (ETA)'}
                  </label>
                  <input
                    type="date"
                    dir="ltr"
                    value={shipEta}
                    onChange={(e) => setShipEta(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg font-mono bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                  />
                </div>
                <label className="flex items-center gap-2 pt-4 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={shipPublic}
                    onChange={(e) => setShipPublic(e.target.checked)}
                    className="rounded border-gray-300 text-[#2877B8]"
                  />
                  <span className="font-semibold text-[#101C2C] dark:text-white">
                    {isAr ? 'مشاركة حالة الشحنة مع العميل' : 'Show on Client Track Page'}
                  </span>
                </label>
              </div>

              <div>
                <label className="block font-semibold mb-1 text-[#4A5568] dark:text-[#94A3B8]">
                  {isAr ? 'ملاحظات التعبئة والحاوية' : 'Cargo Notes'}
                </label>
                <input
                  value={shipNotes}
                  onChange={(e) => setShipNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#F6F8FA] dark:bg-[#0D1827] border border-[#E3E8ED] dark:border-[#243A56] text-[#101C2C] dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowShipModal(false)}
                  className="px-4 py-2 rounded-lg border border-[#E3E8ED] dark:border-[#243A56] cursor-pointer"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={creatingShip}
                  className="px-5 py-2 rounded-lg bg-[#2877B8] text-white font-bold cursor-pointer"
                >
                  {creatingShip ? '...' : isAr ? 'حفظ الشحنة' : 'Save Shipment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
