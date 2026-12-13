import React, { useState, useMemo } from 'react';
import { useLanguage } from '../context/LanguageContext';
import {
  getCalculatorCategory,
  SOLAR_APPLIANCE_PRESETS,
  SolarArchitecture,
  calculateSolarSystem,
  FREIGHT_QUICK_PRESETS,
  FreightCargoLine,
  FreightMode,
  calculateFreightCargo,
  HvacSubMode,
  calculateHvacSizing,
  QuoteFormPrefillData,
} from '../utils/calculatorLogic';
import {
  Calculator,
  Sun,
  PackageCheck,
  Snowflake,
  Plus,
  Minus,
  Trash2,
  ArrowDownCircle,
  Check,
  RotateCcw,
} from 'lucide-react';

interface ServiceCalculatorsProps {
  serviceId: string;
  onApplyToQuote: (prefill: QuoteFormPrefillData) => void;
  compact?: boolean;
}

export const ServiceCalculators: React.FC<ServiceCalculatorsProps> = ({
  serviceId,
  onApplyToQuote,
  compact = false,
}) => {
  const { language } = useLanguage();
  const isAr = language === 'ar';
  const category = getCalculatorCategory(serviceId);

  const [justApplied, setJustApplied] = useState(false);

  // --- Solar State ---
  const [solarQtyMap, setSolarQtyMap] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    for (const p of SOLAR_APPLIANCE_PRESETS) {
      initial[p.id] = p.defaultQty;
    }
    return initial;
  });
  const [solarCustomKwh, setSolarCustomKwh] = useState<string>('0');
  const [solarBackupHours, setSolarBackupHours] = useState<number>(12);
  const [solarArch, setSolarArch] = useState<SolarArchitecture>('Off-Grid Hybrid');

  // --- Freight State ---
  const [freightLines, setFreightLines] = useState<FreightCargoLine[]>([
    {
      id: 'line-1',
      label: isAr ? 'طرود الشحنة' : 'Main Cargo',
      qty: 20,
      lengthCm: 60,
      widthCm: 40,
      heightCm: 40,
      weightKgPerUnit: 18,
    },
  ]);

  // --- HVAC State ---
  const [hvacSubMode, setHvacSubMode] = useState<HvacSubMode>('ac_room');
  const [hvacLength, setHvacLength] = useState<string>('6');
  const [hvacWidth, setHvacWidth] = useState<string>('5');
  const [hvacHeight, setHvacHeight] = useState<string>('3');
  const [hvacOccupants, setHvacOccupants] = useState<string>('8');
  const [hvacSunExposure, setHvacSunExposure] = useState<'normal' | 'high'>('high');
  const [coldTempC, setColdTempC] = useState<number>(4);
  const [coldTurnoverKg, setColdTurnoverKg] = useState<string>('500');

  const solarResult = useMemo(() => {
    const selections = SOLAR_APPLIANCE_PRESETS.map((p) => ({
      id: p.id,
      qty: solarQtyMap[p.id] ?? 0,
    }));
    return calculateSolarSystem({
      selections,
      customDailyKwh: Number(solarCustomKwh) || 0,
      backupHours: solarBackupHours,
      architecture: solarArch,
    });
  }, [solarQtyMap, solarCustomKwh, solarBackupHours, solarArch]);

  const freightResult = useMemo(() => {
    const mode: FreightMode =
      serviceId === 'air_freight'
        ? 'air_freight'
        : serviceId === 'land_transportation'
        ? 'land_transportation'
        : 'sea_freight';
    return calculateFreightCargo(freightLines, mode);
  }, [freightLines, serviceId]);

  const hvacResult = useMemo(() => {
    return calculateHvacSizing({
      subMode: hvacSubMode,
      lengthM: Number(hvacLength) || 0,
      widthM: Number(hvacWidth) || 0,
      heightM: Number(hvacHeight) || 3,
      occupants: Number(hvacOccupants) || 0,
      sunExposure: hvacSunExposure,
      targetTempC: coldTempC,
      dailyTurnoverKg: Number(coldTurnoverKg) || 0,
    });
  }, [
    hvacSubMode,
    hvacLength,
    hvacWidth,
    hvacHeight,
    hvacOccupants,
    hvacSunExposure,
    coldTempC,
    coldTurnoverKg,
  ]);

  if (!category) return null;

  const triggerAppliedFeedback = () => {
    setJustApplied(true);
    setTimeout(() => setJustApplied(false), 3000);
  };

  const handleApplySolar = () => {
    if (solarResult.dailyKwh <= 0) return;
    onApplyToQuote({
      energyCapacity: solarResult.capacityLabel,
      energyType: solarResult.architecture,
      energyBackupHours: isAr ? solarResult.backupLabelAr : solarResult.backupLabelEn,
      requirements: isAr ? solarResult.requirementsSummaryAr : solarResult.requirementsSummaryEn,
      appliedTimestamp: Date.now(),
    });
    triggerAppliedFeedback();
  };

  const handleApplyFreight = () => {
    if (freightResult.totalUnits <= 0) return;
    onApplyToQuote({
      freightContainerMode: freightResult.containerModeValue,
      freightWeightCbm: freightResult.weightCbmLabel,
      quantity: String(freightResult.totalUnits),
      unitOfMeasurement: isAr ? 'طرد / وحدة شحن' : 'Packages / Units',
      requirements: isAr
        ? freightResult.requirementsSummaryAr
        : freightResult.requirementsSummaryEn,
      appliedTimestamp: Date.now(),
    });
    triggerAppliedFeedback();
  };

  const handleApplyHvac = () => {
    if (hvacResult.areaM2 <= 0) return;
    onApplyToQuote({
      energyCapacity: isAr ? hvacResult.capacityLabelAr : hvacResult.capacityLabelEn,
      energyBackupHours: isAr
        ? hvacResult.tempOrTypeLabelAr
        : hvacResult.tempOrTypeLabelEn,
      requirements: isAr ? hvacResult.requirementsSummaryAr : hvacResult.requirementsSummaryEn,
      appliedTimestamp: Date.now(),
    });
    triggerAppliedFeedback();
  };

  const updateSolarQty = (id: string, delta: number) => {
    setSolarQtyMap((prev) => ({
      ...prev,
      [id]: Math.max(0, (prev[id] || 0) + delta),
    }));
  };

  const resetSolar = () => {
    const reset: Record<string, number> = {};
    for (const p of SOLAR_APPLIANCE_PRESETS) reset[p.id] = p.defaultQty;
    setSolarQtyMap(reset);
    setSolarCustomKwh('0');
    setSolarBackupHours(12);
    setSolarArch('Off-Grid Hybrid');
  };

  const addFreightLine = () => {
    setFreightLines((prev) => [
      ...prev,
      {
        id: `line-${Date.now()}-${prev.length + 1}`,
        label: isAr ? `صنف ${prev.length + 1}` : `Cargo ${prev.length + 1}`,
        qty: 10,
        lengthCm: 60,
        widthCm: 40,
        heightCm: 40,
        weightKgPerUnit: 20,
      },
    ]);
  };

  const updateFreightLine = (
    id: string,
    field: keyof FreightCargoLine,
    value: string
  ) => {
    setFreightLines((prev) =>
      prev.map((line) => {
        if (line.id !== id) return line;
        if (field === 'label') return { ...line, label: value };
        return { ...line, [field]: Math.max(0, Number(value) || 0) };
      })
    );
  };

  const applyFreightPreset = (presetId: string) => {
    const preset = FREIGHT_QUICK_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setFreightLines([
      {
        id: `preset-${Date.now()}`,
        label: isAr ? preset.nameAr : preset.nameEn,
        qty: preset.line.qty,
        lengthCm: preset.line.lengthCm,
        widthCm: preset.line.widthCm,
        heightCm: preset.line.heightCm,
        weightKgPerUnit: preset.line.weightKgPerUnit,
      },
    ]);
  };

  const headerTitle =
    category === 'solar'
      ? isAr
        ? 'حاسبة تقدير منظومة الطاقة الشمسية'
        : 'Interactive Solar System Sizing Calculator'
      : category === 'freight'
      ? isAr
        ? 'حاسبة حجم الشحنة (CBM) والحاوية المناسبة'
        : 'Freight CBM, Chargeable Weight & Container Calculator'
      : isAr
      ? 'حاسبة قدرات التكييف وغرف التبريد'
      : 'HVAC Tonnage & Cold-Room Sizing Calculator';

  const headerSubtitle =
    category === 'solar'
      ? isAr
        ? 'حدد أجهزتك وساعات التشغيل الليلية للحصول على سعة الألواح والبطاريات وتعبئة نموذج التسعيرة بضغطة واحدة.'
        : 'Select equipment and desired night backup hours to estimate PV, inverter, and LiFePO4 capacity before quoting.'
      : category === 'freight'
      ? isAr
        ? 'أدخل أبعاد وعدد الطرود لحساب الـ CBM والوزن الحجمي وترشيح نوع الحاوية أو الشاحنة الأنسب.'
        : 'Enter carton or pallet dimensions to calculate CBM, IATA volumetric weight, and recommended freight equipment.'
      : isAr
      ? 'احسب الطن التبريدي (BTU) للمكاتب والقاعات أو قدرة وحدة التبريد للغرف والمستودعات المبردة.'
      : 'Compute required BTU/Tons for facilities or condensing unit kW capacity for chilled/frozen cold rooms.';

  const HeaderIcon =
    category === 'solar' ? Sun : category === 'freight' ? PackageCheck : Snowflake;

  return (
    <div
      className={`rounded-2xl bg-white dark:bg-[#17283D] border border-slate-200 dark:border-white/10 shadow-xs overflow-hidden ${
        compact ? 'p-4 sm:p-5 space-y-5' : 'p-5 sm:p-8 space-y-6'
      }`}
    >
      {/* Calculator Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 dark:border-white/10 pb-4">
        <div className="space-y-1.5 max-w-2xl">
          <div
            className={`inline-flex items-center gap-2 text-xs font-bold text-[#1351B4] dark:text-[#00A4E4] ${
              isAr ? '' : 'font-mono uppercase tracking-wider'
            }`}
          >
            <Calculator className="w-4 h-4 shrink-0" />
            <span>{isAr ? 'أداة تقدير هندسي تفاعلية' : 'Interactive Engineering Estimator'}</span>
          </div>
          <h3 className="text-lg sm:text-2xl font-extrabold text-[#08183A] dark:text-white flex items-center gap-2.5">
            <HeaderIcon className="w-5 h-5 text-[#1351B4] dark:text-[#00A4E4] shrink-0" />
            <span>{headerTitle}</span>
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {headerSubtitle}
          </p>
        </div>

        {category === 'solar' && (
          <button
            type="button"
            onClick={resetSolar}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-md border border-slate-200 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#08183A] dark:hover:text-white cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{isAr ? 'إعادة ضبط' : 'Reset'}</span>
          </button>
        )}
      </div>

      {/* ================= 1. SOLAR CALCULATOR ================= */}
      {category === 'solar' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {SOLAR_APPLIANCE_PRESETS.map((item) => {
              const qty = solarQtyMap[item.id] ?? 0;
              return (
                <div
                  key={item.id}
                  className={`p-3.5 rounded-xl border transition-colors flex flex-col justify-between gap-3 ${
                    qty > 0
                      ? 'bg-[#F7F9FC] dark:bg-[#101C2C] border-[#1351B4]/40 dark:border-[#00A4E4]/40'
                      : 'bg-white dark:bg-[#132235] border-slate-200 dark:border-white/10'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="text-xs font-bold text-[#08183A] dark:text-white leading-snug">
                        {isAr ? item.nameAr : item.nameEn}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                        {item.watts}W · {item.defaultDailyHours}h/{isAr ? 'يوم' : 'day'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => updateSolarQty(item.id, -1)}
                      aria-label={`Decrease ${item.nameEn}`}
                      className="w-11 h-11 rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#17283D] hover:bg-slate-100 dark:hover:bg-white/10 flex items-center justify-center text-[#08183A] dark:text-white cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="font-mono text-base font-extrabold text-[#08183A] dark:text-white tabular-nums px-2">
                      {qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateSolarQty(item.id, 1)}
                      aria-label={`Increase ${item.nameEn}`}
                      className="w-11 h-11 rounded-md border border-[#1351B4] bg-[#1351B4] hover:bg-[#0E3F91] flex items-center justify-center text-white cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 text-xs">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                {isAr ? 'أحمال يومية إضافية (kWh/يوم)' : 'Extra Custom Daily Load (kWh/day)'}
              </label>
              <input
                type="number"
                min="0"
                step="0.5"
                value={solarCustomKwh}
                onChange={(e) => setSolarCustomKwh(e.target.value)}
                className="w-full px-3.5 py-2.5 min-h-[44px] rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white font-mono tabular-nums"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                {isAr ? 'ساعات التشغيل الاحتياطي (ليلاً)' : 'Battery Autonomy (Backup Hours)'}
              </label>
              <select
                value={solarBackupHours}
                onChange={(e) => setSolarBackupHours(Number(e.target.value))}
                disabled={solarArch === 'On-Grid Commercial'}
                className="w-full px-3.5 py-2.5 min-h-[44px] rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white disabled:opacity-50"
              >
                <option value={6}>{isAr ? '6 ساعات (تغطية جزئية)' : '6 Hours (Partial Night)'}</option>
                <option value={10}>{isAr ? '10 ساعات (تشغيل ليلي قياسي)' : '10 Hours (Standard Night)'}</option>
                <option value={12}>{isAr ? '12 ساعة (اعتمادية كاملة ليلاً)' : '12 Hours (Full Overnight)'}</option>
                <option value={18}>{isAr ? '18 ساعة (مرافق صحية/طوارئ)' : '18 Hours (Critical Facility)'}</option>
                <option value={24}>{isAr ? '24 ساعة (تشغيل مستمر كامل)' : '24 Hours (Full 24h Autonomy)'}</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                {isAr ? 'معمارية المنظومة' : 'System Architecture'}
              </label>
              <select
                value={solarArch}
                onChange={(e) => setSolarArch(e.target.value as SolarArchitecture)}
                className="w-full px-3.5 py-2.5 min-h-[44px] rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white"
              >
                <option value="Off-Grid Hybrid">{isAr ? 'هجين مستقل + بطاريات ليثيوم' : 'Off-Grid Hybrid + Batteries'}</option>
                <option value="On-Grid Commercial">{isAr ? 'ربط شبكي نهاري (بدون بطاريات)' : 'On-Grid Commercial Tie'}</option>
                <option value="Solar Pumping / Cold Chain">{isAr ? 'ضخ مياه / سلسلة تبريد' : 'Solar Pumping / Cold Chain'}</option>
              </select>
            </div>
          </div>

          {/* Live Results Panel */}
          <div className="rounded-xl bg-[#08183A] text-white p-4 sm:p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 divide-y sm:divide-y-0 sm:divide-x sm:rtl:divide-x-reverse divide-white/15">
              <div className="pt-2 sm:pt-0 sm:px-3 first:pt-0 first:px-0">
                <span className={`text-[11px] text-sky-300 block ${isAr ? 'font-bold' : 'font-mono uppercase'}`}>
                  {isAr ? 'الاستهلاك اليومي التقديري' : 'Estimated Daily Demand'}
                </span>
                <div className="text-xl sm:text-2xl font-extrabold font-mono tabular-nums mt-1">
                  {solarResult.dailyKwh} <span className="text-sm font-normal text-slate-300">kWh/day</span>
                </div>
              </div>

              <div className="pt-3 sm:pt-0 sm:px-4">
                <span className={`text-[11px] text-sky-300 block ${isAr ? 'font-bold' : 'font-mono uppercase'}`}>
                  {isAr ? 'الألواح والإنفرتر المقترح' : 'Recommended PV & Inverter'}
                </span>
                <div className="text-lg sm:text-xl font-extrabold font-mono tabular-nums mt-1">
                  {solarResult.recommendedPvKw} kWp · {solarResult.recommendedInverterKw} kW
                </div>
                <span className="text-[11px] text-slate-300 font-mono tabular-nums">
                  ({solarResult.panelCount550W} × 550W {isAr ? 'لوح' : 'Panels'})
                </span>
              </div>

              <div className="pt-3 sm:pt-0 sm:px-4">
                <span className={`text-[11px] text-[#1EB25A] block ${isAr ? 'font-bold' : 'font-mono uppercase'}`}>
                  {isAr ? 'سعة تخزين البطاريات' : 'LiFePO4 Battery Bank'}
                </span>
                <div className="text-lg sm:text-xl font-extrabold font-mono tabular-nums mt-1">
                  {solarResult.recommendedBatteryKwh > 0
                    ? `${solarResult.recommendedBatteryKwh} kWh`
                    : isAr
                    ? '0 kWh (ربط نهاري)'
                    : '0 kWh (On-Grid)'}
                </div>
                <span className="text-[11px] text-slate-300">
                  {isAr ? solarResult.backupLabelAr : solarResult.backupLabelEn}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-slate-300">
                {isAr
                  ? 'هذه الأرقام استرشادية أولية ويتم اعتماد التصميم النهائي من مهندسي فلو لاينز.'
                  : 'Preliminary engineering estimate — finalized by FLOW LINES engineers upon site review.'}
              </p>
              <button
                type="button"
                onClick={handleApplySolar}
                disabled={solarResult.dailyKwh <= 0}
                className="px-5 py-3 min-h-[44px] rounded-md text-xs font-bold bg-[#1EB25A] hover:bg-[#17964B] text-white inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                {justApplied ? <Check className="w-4 h-4" /> : <ArrowDownCircle className="w-4 h-4" />}
                <span>
                  {justApplied
                    ? isAr
                      ? 'تمت التعبئة في النموذج!'
                      : 'Applied to Form!'
                    : isAr
                    ? 'اعتمد النتيجة واملأ نموذج التسعيرة'
                    : 'Apply Result & Fill Quote Form'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= 2. FREIGHT CBM CALCULATOR ================= */}
      {category === 'freight' && (
        <div className="space-y-5">
          {/* Quick Presets + Add Row */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                {isAr ? 'نماذج سريعة:' : 'Quick presets:'}
              </span>
              {FREIGHT_QUICK_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyFreightPreset(preset.id)}
                  className="px-3 py-2 min-h-[38px] rounded-md border border-slate-200 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] hover:border-[#1351B4] text-xs font-semibold text-[#08183A] dark:text-slate-200 cursor-pointer"
                >
                  {isAr ? preset.nameAr : preset.nameEn}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={addFreightLine}
              className="px-3.5 py-2 min-h-[40px] rounded-md bg-[#1351B4] hover:bg-[#0E3F91] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>{isAr ? 'إضافة صنف طرد' : 'Add Cargo Line'}</span>
            </button>
          </div>

          {/* Cargo Lines */}
          <div className="space-y-3">
            {freightLines.map((line, index) => {
              const lineCbm =
                ((Number(line.lengthCm) || 0) *
                  (Number(line.widthCm) || 0) *
                  (Number(line.heightCm) || 0)) /
                1_000_000 *
                (Number(line.qty) || 0);

              return (
                <div
                  key={line.id}
                  className="p-3.5 sm:p-4 rounded-xl bg-[#F7F9FC] dark:bg-[#101C2C] border border-slate-200 dark:border-white/10 space-y-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono font-bold text-[#1351B4] dark:text-[#00A4E4] tabular-nums">
                      #{String(index + 1).padStart(2, '0')} · {lineCbm.toFixed(2)} CBM
                    </span>
                    {freightLines.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setFreightLines((prev) => prev.filter((item) => item.id !== line.id))
                        }
                        aria-label="Remove cargo row"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{isAr ? 'حذف' : 'Remove'}</span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                    <div>
                      <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">
                        {isAr ? 'العدد (طرد)' : 'Qty (Units)'}
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={line.qty}
                        onChange={(e) => updateFreightLine(line.id, 'qty', e.target.value)}
                        className="w-full px-3 py-2 min-h-[42px] rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#17283D] text-[#08183A] dark:text-white font-mono tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">
                        {isAr ? 'الطول (سم)' : 'Length (cm)'}
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={line.lengthCm}
                        onChange={(e) => updateFreightLine(line.id, 'lengthCm', e.target.value)}
                        className="w-full px-3 py-2 min-h-[42px] rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#17283D] text-[#08183A] dark:text-white font-mono tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">
                        {isAr ? 'العرض (سم)' : 'Width (cm)'}
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={line.widthCm}
                        onChange={(e) => updateFreightLine(line.id, 'widthCm', e.target.value)}
                        className="w-full px-3 py-2 min-h-[42px] rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#17283D] text-[#08183A] dark:text-white font-mono tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">
                        {isAr ? 'الارتفاع (سم)' : 'Height (cm)'}
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={line.heightCm}
                        onChange={(e) => updateFreightLine(line.id, 'heightCm', e.target.value)}
                        className="w-full px-3 py-2 min-h-[42px] rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#17283D] text-[#08183A] dark:text-white font-mono tabular-nums"
                      />
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">
                        {isAr ? 'وزن الطرد (كجم)' : 'Unit Wt (kg)'}
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        value={line.weightKgPerUnit}
                        onChange={(e) =>
                          updateFreightLine(line.id, 'weightKgPerUnit', e.target.value)
                        }
                        className="w-full px-3 py-2 min-h-[42px] rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#17283D] text-[#08183A] dark:text-white font-mono tabular-nums"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Freight Result Banner */}
          <div className="rounded-xl bg-[#08183A] text-white p-4 sm:p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 divide-y sm:divide-y-0 sm:divide-x sm:rtl:divide-x-reverse divide-white/15">
              <div className="pt-2 sm:pt-0 sm:px-3 first:pt-0 first:px-0">
                <span className={`text-[11px] text-sky-300 block ${isAr ? 'font-bold' : 'font-mono uppercase'}`}>
                  {isAr ? 'إجمالي الحجم الفعلي' : 'Total Cargo Volume'}
                </span>
                <div className="text-xl sm:text-2xl font-extrabold font-mono tabular-nums mt-1">
                  {freightResult.totalCbm} <span className="text-sm font-normal text-slate-300">CBM (m³)</span>
                </div>
                <span className="text-[11px] text-slate-300 font-mono tabular-nums">
                  {freightResult.totalUnits} {isAr ? 'طرد' : 'units'}
                </span>
              </div>

              <div className="pt-3 sm:pt-0 sm:px-4">
                <span className={`text-[11px] text-sky-300 block ${isAr ? 'font-bold' : 'font-mono uppercase'}`}>
                  {serviceId === 'air_freight'
                    ? isAr
                      ? 'الوزن الخاضع للتسعير الجوي'
                      : 'Air Chargeable Weight'
                    : isAr
                    ? 'إجمالي الوزن القائم'
                    : 'Gross Shipment Weight'}
                </span>
                <div className="text-lg sm:text-xl font-extrabold font-mono tabular-nums mt-1">
                  {serviceId === 'air_freight'
                    ? `${freightResult.chargeableWeightKg.toLocaleString()} kg`
                    : `${freightResult.grossWeightTons} Tons`}
                </div>
                <span className="text-[11px] text-slate-300 font-mono tabular-nums">
                  {serviceId === 'air_freight'
                    ? `${isAr ? 'فعلي:' : 'Gross:'} ${freightResult.grossWeightKg.toLocaleString()} kg | ${isAr ? 'حجمي:' : 'Vol:'} ${freightResult.volumetricAirKg.toLocaleString()} kg`
                    : `${freightResult.grossWeightKg.toLocaleString()} kg`}
                </span>
              </div>

              <div className="pt-3 sm:pt-0 sm:px-4">
                <span className={`text-[11px] text-[#1EB25A] block ${isAr ? 'font-bold' : 'font-mono uppercase'}`}>
                  {isAr ? 'الوسيلة / الحاوية الأنسب' : 'Recommended Fleet Option'}
                </span>
                <div className="text-base sm:text-lg font-extrabold mt-1 text-white">
                  {isAr ? freightResult.recommendedOptionAr : freightResult.recommendedOptionEn}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-slate-300">
                {isAr
                  ? 'تساعدك هذه النتيجة على اختيار الحاوية أو خيار LCL بدقة داخل نموذج التسعيرة.'
                  : 'Transfers CBM, weight, and recommended container directly into your quote request.'}
              </p>
              <button
                type="button"
                onClick={handleApplyFreight}
                disabled={freightResult.totalUnits <= 0}
                className="px-5 py-3 min-h-[44px] rounded-md text-xs font-bold bg-[#1EB25A] hover:bg-[#17964B] text-white inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                {justApplied ? <Check className="w-4 h-4" /> : <ArrowDownCircle className="w-4 h-4" />}
                <span>
                  {justApplied
                    ? isAr
                      ? 'تمت التعبئة في النموذج!'
                      : 'Applied to Form!'
                    : isAr
                    ? 'اعتمد النتيجة واملأ نموذج التسعيرة'
                    : 'Apply Result & Fill Quote Form'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= 3. HVAC & COLD-ROOM CALCULATOR ================= */}
      {category === 'hvac' && (
        <div className="space-y-5">
          {/* Segmented Mode Switcher */}
          <div className="inline-flex flex-wrap gap-2 p-1 rounded-xl bg-[#F7F9FC] dark:bg-[#101C2C] border border-slate-200 dark:border-white/10">
            <button
              type="button"
              onClick={() => setHvacSubMode('ac_room')}
              className={`px-4 py-2.5 min-h-[42px] rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                hvacSubMode === 'ac_room'
                  ? 'bg-[#1351B4] text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-[#08183A] dark:hover:text-white'
              }`}
            >
              {isAr ? 'تكييف مكاتب وقاعات (BTU / طن)' : 'Facility AC Sizing (BTU / Tons)'}
            </button>
            <button
              type="button"
              onClick={() => setHvacSubMode('cold_room')}
              className={`px-4 py-2.5 min-h-[42px] rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                hvacSubMode === 'cold_room'
                  ? 'bg-[#1351B4] text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-[#08183A] dark:hover:text-white'
              }`}
            >
              {isAr ? 'غرفة تبريد أو تجميد (Cold Room)' : 'Cold Room / Freezer Sizing'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 items-end gap-3 text-xs">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                {isAr ? 'الطول (متر)' : 'Length (m)'}
              </label>
              <input
                type="number"
                min="1"
                step="0.5"
                value={hvacLength}
                onChange={(e) => setHvacLength(e.target.value)}
                className="w-full px-3.5 py-2.5 min-h-[44px] rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white font-mono tabular-nums"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                {isAr ? 'العرض (متر)' : 'Width (m)'}
              </label>
              <input
                type="number"
                min="1"
                step="0.5"
                value={hvacWidth}
                onChange={(e) => setHvacWidth(e.target.value)}
                className="w-full px-3.5 py-2.5 min-h-[44px] rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white font-mono tabular-nums"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                {isAr ? 'الارتفاع (متر)' : 'Height (m)'}
              </label>
              <input
                type="number"
                min="2"
                max="12"
                step="0.5"
                value={hvacHeight}
                onChange={(e) => setHvacHeight(e.target.value)}
                className="w-full px-3.5 py-2.5 min-h-[44px] rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white font-mono tabular-nums"
              />
            </div>

            {hvacSubMode === 'ac_room' ? (
              <>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                    {isAr ? 'عدد الأشخاص / الموظفين' : 'Occupants Count'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={hvacOccupants}
                    onChange={(e) => setHvacOccupants(e.target.value)}
                    className="w-full px-3.5 py-2.5 min-h-[44px] rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                    {isAr ? 'العزل وتعرض الشمس' : 'Climate / Heat Load'}
                  </label>
                  <select
                    value={hvacSunExposure}
                    onChange={(e) => setHvacSunExposure(e.target.value as 'normal' | 'high')}
                    className="w-full px-3.5 py-2.5 min-h-[44px] rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white"
                  >
                    <option value="high">{isAr ? 'مناخ حار / واجهة شمسية' : 'Hot Climate / Sun Exposed'}</option>
                    <option value="normal">{isAr ? 'عزل جيد / طابق مظلل' : 'Well Insulated / Shaded'}</option>
                  </select>
                </div>
              </>
            ) : (
              <>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                    {isAr ? 'درجة الحرارة المطلوبة' : 'Target Temperature'}
                  </label>
                  <select
                    value={coldTempC}
                    onChange={(e) => setColdTempC(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 min-h-[44px] rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white"
                  >
                    <option value={4}>{isAr ? '+4°C تبريد خضار/أدوية' : '+4°C Chiller (Food/Pharma)'}</option>
                    <option value={-18}>{isAr ? '-18°C تجميد لحوم وأسماك' : '-18°C Freezer Storage'}</option>
                    <option value={-25}>{isAr ? '-25°C تجميد عميق' : '-25°C Deep Freeze'}</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                    {isAr ? 'التدوير اليومي (كجم)' : 'Daily Turnover (kg)'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="100"
                    value={coldTurnoverKg}
                    onChange={(e) => setColdTurnoverKg(e.target.value)}
                    className="w-full px-3.5 py-2.5 min-h-[44px] rounded-md border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-white font-mono tabular-nums"
                  />
                </div>
              </>
            )}
          </div>

          <div className="rounded-xl bg-[#08183A] text-white p-4 sm:p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 divide-y sm:divide-y-0 sm:divide-x sm:rtl:divide-x-reverse divide-white/15">
              <div className="pt-2 sm:pt-0 sm:px-3 first:pt-0 first:px-0">
                <span className={`text-[11px] text-sky-300 block ${isAr ? 'font-bold' : 'font-mono uppercase'}`}>
                  {hvacSubMode === 'ac_room'
                    ? isAr
                      ? 'المساحة والحجم'
                      : 'Floor Area & Volume'
                    : isAr
                    ? 'الحجم الداخلي للغرفة'
                    : 'Internal Cold Volume'}
                </span>
                <div className="text-xl sm:text-2xl font-extrabold font-mono tabular-nums mt-1">
                  {hvacSubMode === 'ac_room'
                    ? `${hvacResult.areaM2} m²`
                    : `${hvacResult.volumeM3} m³`}
                </div>
                <span className="text-[11px] text-slate-300 font-mono tabular-nums">
                  {hvacSubMode === 'ac_room'
                    ? `${hvacResult.volumeM3} m³`
                    : `${hvacResult.areaM2} m²`}
                </span>
              </div>

              <div className="pt-3 sm:pt-0 sm:px-4">
                <span className={`text-[11px] text-sky-300 block ${isAr ? 'font-bold' : 'font-mono uppercase'}`}>
                  {isAr ? 'القدرة التبريدية المطلوبة' : 'Required Cooling Load'}
                </span>
                <div className="text-lg sm:text-xl font-extrabold font-mono tabular-nums mt-1">
                  {hvacSubMode === 'ac_room'
                    ? `${hvacResult.refrigerationTons} ${isAr ? 'طن تبريد' : 'TR'}`
                    : `${hvacResult.coolingKw} kW (${hvacResult.compressorHp} HP)`}
                </div>
                <span className="text-[11px] text-slate-300 font-mono tabular-nums">
                  {hvacResult.totalBtu.toLocaleString()} BTU/h
                </span>
              </div>

              <div className="pt-3 sm:pt-0 sm:px-4">
                <span className={`text-[11px] text-[#1EB25A] block ${isAr ? 'font-bold' : 'font-mono uppercase'}`}>
                  {isAr ? 'التجهيز المقترح' : 'Recommended Spec'}
                </span>
                <div className="text-sm sm:text-base font-extrabold mt-1">
                  {isAr ? hvacResult.tempOrTypeLabelAr : hvacResult.tempOrTypeLabelEn}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-slate-300">
                {isAr
                  ? 'تنقل هذه المواصفة مباشرة إلى نموذج طلب التسعيرة لتوفير وقت المعاينة الأولية.'
                  : 'Prefills cooling capacity and specification directly into the quote request.'}
              </p>
              <button
                type="button"
                onClick={handleApplyHvac}
                disabled={hvacResult.areaM2 <= 0}
                className="px-5 py-3 min-h-[44px] rounded-md text-xs font-bold bg-[#1EB25A] hover:bg-[#17964B] text-white inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                {justApplied ? <Check className="w-4 h-4" /> : <ArrowDownCircle className="w-4 h-4" />}
                <span>
                  {justApplied
                    ? isAr
                      ? 'تمت التعبئة في النموذج!'
                      : 'Applied to Form!'
                    : isAr
                    ? 'اعتمد النتيجة واملأ نموذج التسعيرة'
                    : 'Apply Result & Fill Quote Form'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
