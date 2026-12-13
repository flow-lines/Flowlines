export type CalculatorCategory = 'solar' | 'freight' | 'hvac';

export interface QuoteFormPrefillData {
  energyCapacity?: string;
  energyType?: string;
  energyBackupHours?: string;
  freightContainerMode?: string;
  freightWeightCbm?: string;
  quantity?: string;
  unitOfMeasurement?: string;
  requirements?: string;
  appliedTimestamp: number;
}

export function hasCalculatorForService(serviceId?: string): boolean {
  return getCalculatorCategory(serviceId) !== null;
}

export function getCalculatorCategory(serviceId?: string): CalculatorCategory | null {
  if (!serviceId) return null;
  if (serviceId === 'solar_energy') return 'solar';
  if (
    serviceId === 'sea_freight' ||
    serviceId === 'air_freight' ||
    serviceId === 'land_transportation'
  ) {
    return 'freight';
  }
  if (serviceId === 'air_conditioning_refrigeration') return 'hvac';
  return null;
}

// ==========================================
// 1. SOLAR ENERGY SYSTEM CALCULATOR
// ==========================================

export interface SolarAppliancePreset {
  id: string;
  nameAr: string;
  nameEn: string;
  watts: number;
  defaultDailyHours: number;
  dutyFactor?: number;
  defaultQty: number;
}

export const SOLAR_APPLIANCE_PRESETS: SolarAppliancePreset[] = [
  {
    id: 'led_lights',
    nameAr: 'إضاءة LED مكتبية / ميدانية',
    nameEn: 'LED Facility Lights (20W)',
    watts: 20,
    defaultDailyHours: 8,
    defaultQty: 10,
  },
  {
    id: 'inverter_ac',
    nameAr: 'مكيف إنفرتر (1.5 طن)',
    nameEn: 'Inverter Split AC (1.5 Ton)',
    watts: 1200,
    defaultDailyHours: 8,
    dutyFactor: 0.75,
    defaultQty: 1,
  },
  {
    id: 'medical_fridge',
    nameAr: 'ثلاجة طبية / تبريد تجاري',
    nameEn: 'Medical / Commercial Fridge',
    watts: 180,
    defaultDailyHours: 24,
    dutyFactor: 0.45,
    defaultQty: 1,
  },
  {
    id: 'office_it',
    nameAr: 'محطة عمل (حاسوب + طابعة + شبكة)',
    nameEn: 'Office Workstation & Network',
    watts: 220,
    defaultDailyHours: 8,
    defaultQty: 3,
  },
  {
    id: 'water_pump',
    nameAr: 'مضخة مياه (1 حصان)',
    nameEn: 'Water Pump (1 HP)',
    watts: 750,
    defaultDailyHours: 3,
    defaultQty: 0,
  },
  {
    id: 'comms_security',
    nameAr: 'منظومة كاميرات وإنترنت فضائي',
    nameEn: 'CCTV & Satellite Comms Hub',
    watts: 100,
    defaultDailyHours: 24,
    defaultQty: 1,
  },
];

export interface SolarApplianceSelection {
  id: string;
  qty: number;
  dailyHours?: number;
}

export type SolarArchitecture =
  | 'Off-Grid Hybrid'
  | 'On-Grid Commercial'
  | 'Solar Pumping / Cold Chain';

export interface SolarCalculationInput {
  selections: SolarApplianceSelection[];
  customDailyKwh?: number;
  backupHours?: number;
  architecture?: SolarArchitecture;
  peakSunHours?: number; // Default 5.5 conservative regional yield
}

export interface SolarCalculationResult {
  dailyKwh: number;
  peakLoadKw: number;
  recommendedPvKw: number;
  recommendedInverterKw: number;
  recommendedBatteryKwh: number;
  panelCount550W: number;
  architecture: SolarArchitecture;
  capacityLabel: string;
  backupLabelAr: string;
  backupLabelEn: string;
  requirementsSummaryAr: string;
  requirementsSummaryEn: string;
}

const STANDARD_INVERTER_STEPS = [3, 5, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 80, 100, 125, 150, 200];

function pickStandardInverterKw(rawKw: number): number {
  if (rawKw <= 0) return 0;
  for (const step of STANDARD_INVERTER_STEPS) {
    if (step >= rawKw) return step;
  }
  return Math.ceil(rawKw / 25) * 25;
}

export function calculateSolarSystem(input: SolarCalculationInput): SolarCalculationResult {
  const architecture: SolarArchitecture = input.architecture || 'Off-Grid Hybrid';
  const peakSunHours = Math.max(3.5, Math.min(7.5, input.peakSunHours || 5.5));
  const backupHours = Math.max(0, Math.min(24, input.backupHours ?? 10));

  let totalDailyWh = Math.max(0, Number(input.customDailyKwh) || 0) * 1000;
  let totalConnectedWatts = Math.max(0, Number(input.customDailyKwh) || 0) * 140; // ~approx average active wattage for custom kWh

  const breakdownAr: string[] = [];
  const breakdownEn: string[] = [];

  for (const sel of input.selections) {
    const qty = Math.max(0, Math.floor(Number(sel.qty) || 0));
    if (qty <= 0) continue;
    const preset = SOLAR_APPLIANCE_PRESETS.find((p) => p.id === sel.id);
    if (!preset) continue;

    const hours = Math.max(0, Math.min(24, sel.dailyHours ?? preset.defaultDailyHours));
    const duty = preset.dutyFactor ?? 1;
    const wh = qty * preset.watts * hours * duty;

    totalDailyWh += wh;
    totalConnectedWatts += qty * preset.watts;

    breakdownAr.push(`${qty}× ${preset.nameAr}`);
    breakdownEn.push(`${qty}x ${preset.nameEn}`);
  }

  if ((Number(input.customDailyKwh) || 0) > 0) {
    const customKwh = Number(input.customDailyKwh).toFixed(1);
    breakdownAr.push(`أحمال إضافية (${customKwh} kWh/يوم)`);
    breakdownEn.push(`Additional Load (${customKwh} kWh/day)`);
  }

  const dailyKwh = Math.round((totalDailyWh / 1000) * 10) / 10;
  if (dailyKwh <= 0) {
    return {
      dailyKwh: 0,
      peakLoadKw: 0,
      recommendedPvKw: 0,
      recommendedInverterKw: 0,
      recommendedBatteryKwh: 0,
      panelCount550W: 0,
      architecture,
      capacityLabel: '0 kWp',
      backupLabelAr: '0 ساعة',
      backupLabelEn: '0h backup',
      requirementsSummaryAr: '',
      requirementsSummaryEn: '',
    };
  }

  // Peak concurrent demand assumes 0.8 diversity factor + 1.25 surge margin
  const peakLoadKw = Math.round(((totalConnectedWatts * 0.8) / 1000) * 10) / 10;
  const recommendedInverterKw = pickStandardInverterKw(Math.max(peakLoadKw * 1.25, dailyKwh * 0.25));

  // PV array sizing accounting for ~22% system/temperature/wiring losses
  const rawPvKw = dailyKwh / (peakSunHours * 0.78);
  const recommendedPvKw = Math.max(1, Math.round(rawPvKw * 2) / 2); // nearest 0.5 kWp
  const panelCount550W = Math.ceil((recommendedPvKw * 1000) / 550);

  // Battery storage sized for selected night/autonomy share at 85% LiFePO4 DoD and 92% inverter eff.
  const batteryShare = architecture === 'On-Grid Commercial' ? 0 : backupHours / 24;
  const rawBatteryKwh =
    batteryShare > 0 ? (dailyKwh * batteryShare) / (0.85 * 0.92) : 0;
  const recommendedBatteryKwh =
    rawBatteryKwh > 0 ? Math.max(2.5, Math.ceil(rawBatteryKwh * 2) / 2) : 0;

  const capacityLabel = `${recommendedPvKw} kWp PV / ${recommendedInverterKw} kW Inverter`;
  const backupLabelAr =
    architecture === 'On-Grid Commercial'
      ? 'ربط شبكي مباشر (بدون بطاريات)'
      : `${backupHours} ساعة (ليثيوم ${recommendedBatteryKwh} kWh)`;
  const backupLabelEn =
    architecture === 'On-Grid Commercial'
      ? 'On-Grid Tie (No Battery)'
      : `${backupHours}h LiFePO4 (${recommendedBatteryKwh} kWh)`;

  const requirementsSummaryAr = [
    `تقدير حاسبة الطاقة الشمسية: استهلاك يومي ~${dailyKwh} kWh`,
    `القدرة المقترحة: ألواح ${recommendedPvKw} kWp (${panelCount550W} لوح 550W) + إنفرتر ${recommendedInverterKw} kW`,
    recommendedBatteryKwh > 0
      ? `تخزين بطاريات LiFePO4: ${recommendedBatteryKwh} kWh لتغطية ${backupHours} ساعة`
      : 'النظام: ربط شبكي نهاري مباشر (On-Grid)',
    breakdownAr.length > 0 ? `الأحمال المشمولة: ${breakdownAr.join('، ')}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const requirementsSummaryEn = [
    `Solar Sizing Estimate: ~${dailyKwh} kWh/day demand`,
    `Recommended System: ${recommendedPvKw} kWp PV (${panelCount550W}x 550W panels) + ${recommendedInverterKw} kW Inverter`,
    recommendedBatteryKwh > 0
      ? `Battery Bank: ${recommendedBatteryKwh} kWh LiFePO4 (${backupHours}h backup)`
      : 'Architecture: Direct On-Grid Commercial Tie',
    breakdownEn.length > 0 ? `Loads: ${breakdownEn.join(', ')}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  return {
    dailyKwh,
    peakLoadKw,
    recommendedPvKw,
    recommendedInverterKw,
    recommendedBatteryKwh,
    panelCount550W,
    architecture,
    capacityLabel,
    backupLabelAr,
    backupLabelEn,
    requirementsSummaryAr,
    requirementsSummaryEn,
  };
}

// ==========================================
// 2. FREIGHT CBM & CONTAINER CALCULATOR
// ==========================================

export type FreightMode = 'sea_freight' | 'air_freight' | 'land_transportation';

export interface FreightCargoLine {
  id: string;
  label?: string;
  qty: number;
  lengthCm: number;
  widthCm: number;
  heightCm: number;
  weightKgPerUnit: number;
}

export interface FreightPreset {
  id: string;
  nameAr: string;
  nameEn: string;
  line: Omit<FreightCargoLine, 'id'>;
}

export const FREIGHT_QUICK_PRESETS: FreightPreset[] = [
  {
    id: 'cartons_standard',
    nameAr: 'كراتين توريد قياسية (50 كرتون)',
    nameEn: 'Standard Supply Cartons (50 pcs)',
    line: {
      label: 'Standard Cartons',
      qty: 50,
      lengthCm: 60,
      widthCm: 40,
      heightCm: 40,
      weightKgPerUnit: 18,
    },
  },
  {
    id: 'euro_pallets',
    nameAr: 'طبليات أوروبية مكدسة (12 طبلية)',
    nameEn: 'Euro Pallets (12 pallets)',
    line: {
      label: 'Euro Pallets',
      qty: 12,
      lengthCm: 120,
      widthCm: 80,
      heightCm: 145,
      weightKgPerUnit: 450,
    },
  },
  {
    id: 'equipment_crates',
    nameAr: 'صناديق معدات ثقيلة (4 صناديق)',
    nameEn: 'Heavy Equipment Crates (4 crates)',
    line: {
      label: 'Machinery Crates',
      qty: 4,
      lengthCm: 220,
      widthCm: 140,
      heightCm: 150,
      weightKgPerUnit: 1650,
    },
  },
];

export interface FreightCalculationResult {
  totalUnits: number;
  totalCbm: number;
  grossWeightKg: number;
  grossWeightTons: number;
  volumetricAirKg: number;
  chargeableWeightKg: number;
  containerModeValue: string;
  recommendedOptionAr: string;
  recommendedOptionEn: string;
  weightCbmLabel: string;
  requirementsSummaryAr: string;
  requirementsSummaryEn: string;
}

export function calculateFreightCargo(
  lines: FreightCargoLine[],
  mode: FreightMode
): FreightCalculationResult {
  let totalUnits = 0;
  let totalCbmRaw = 0;
  let grossKgRaw = 0;
  let volumetricAirRaw = 0;
  const lineSummariesAr: string[] = [];
  const lineSummariesEn: string[] = [];

  for (const line of lines) {
    const qty = Math.max(0, Number(line.qty) || 0);
    const l = Math.max(0, Number(line.lengthCm) || 0);
    const w = Math.max(0, Number(line.widthCm) || 0);
    const h = Math.max(0, Number(line.heightCm) || 0);
    const unitKg = Math.max(0, Number(line.weightKgPerUnit) || 0);

    if (qty <= 0 || l <= 0 || w <= 0 || h <= 0) continue;

    const unitCbm = (l * w * h) / 1_000_000;
    const lineCbm = unitCbm * qty;
    const lineKg = unitKg * qty;
    const lineVolAir = ((l * w * h) / 6000) * qty;

    totalUnits += qty;
    totalCbmRaw += lineCbm;
    grossKgRaw += lineKg;
    volumetricAirRaw += lineVolAir;

    const tag = line.label?.trim() ? `${line.label.trim()}: ` : '';
    lineSummariesAr.push(
      `${tag}${qty} طرد (${l}×${w}×${h} سم، وزن الوحدة ${unitKg} كجم = ${lineCbm.toFixed(2)} CBM)`
    );
    lineSummariesEn.push(
      `${tag}${qty} pcs (${l}x${w}x${h} cm, ${unitKg} kg/unit = ${lineCbm.toFixed(2)} CBM)`
    );
  }

  const totalCbm = Math.round(totalCbmRaw * 100) / 100;
  const grossWeightKg = Math.round(grossKgRaw);
  const grossWeightTons = Math.round((grossWeightKg / 1000) * 100) / 100;
  const volumetricAirKg = Math.round(volumetricAirRaw);
  const chargeableWeightKg = Math.max(grossWeightKg, volumetricAirKg);

  let containerModeValue = 'LCL Consolidated';
  let recommendedOptionAr = 'شحن بحري مجزأ (LCL)';
  let recommendedOptionEn = 'LCL Consolidated (CBM)';

  if (mode === 'air_freight') {
    if (chargeableWeightKg > 3500 || totalCbm > 22) {
      containerModeValue = 'Dedicated Cargo Charter';
      recommendedOptionAr = 'طائرة شحن خاصة (Cargo Charter)';
      recommendedOptionEn = 'Dedicated Cargo Charter';
    } else {
      containerModeValue = 'Air Consolidated Priority';
      recommendedOptionAr = 'شحن جوي سريع مجمع (Priority)';
      recommendedOptionEn = 'Air Consolidated Priority';
    }
  } else if (mode === 'land_transportation') {
    if (grossWeightKg > 28000) {
      containerModeValue = 'Heavy Low-Bed Trailer';
      recommendedOptionAr = 'مقطورة نقل ثقيل (Low-Bed)';
      recommendedOptionEn = 'Heavy Low-Bed Trailer';
    } else if (totalCbm <= 22 && grossWeightKg <= 10000) {
      containerModeValue = 'Closed Distribution Truck';
      recommendedOptionAr = 'شاحنة توزيع مغلقة';
      recommendedOptionEn = 'Closed Distribution Truck';
    } else {
      containerModeValue = 'Container Hauler 20ft/40ft';
      recommendedOptionAr = 'تريلا سحب حاويات 20/40 قدم';
      recommendedOptionEn = 'Container Hauler (20/40ft)';
    }
  } else {
    // sea_freight thresholds:
    // LCL < 14 CBM and <= 14,000 kg
    // 20ft FCL up to 28 usable CBM and 24,000 kg
    // 40ft HC FCL up to 67 usable CBM and 27,000 kg (multiples above that)
    if (totalCbm <= 0 && grossWeightKg <= 0) {
      containerModeValue = 'LCL Consolidated';
      recommendedOptionAr = 'أدخل أبعاد الشحنة للحساب';
      recommendedOptionEn = 'Enter cargo dimensions';
    } else if (totalCbm < 14 && grossWeightKg <= 14000) {
      containerModeValue = 'LCL Consolidated';
      recommendedOptionAr = 'شحن بحري مجزأ (LCL Consolidated)';
      recommendedOptionEn = 'LCL Consolidated (CBM)';
    } else if (totalCbm <= 28 && grossWeightKg <= 24000) {
      containerModeValue = '20ft Standard FCL';
      recommendedOptionAr = 'حاوية 20 قدم كاملة (20ft FCL)';
      recommendedOptionEn = '1× 20ft Standard FCL';
    } else if (totalCbm <= 67 && grossWeightKg <= 27000) {
      containerModeValue = '40ft HC / FCL';
      recommendedOptionAr = 'حاوية 40 قدم مرتفعة (40ft High Cube)';
      recommendedOptionEn = '1× 40ft High Cube FCL';
    } else {
      const containerCount = Math.max(
        Math.ceil(totalCbm / 65),
        Math.ceil(grossWeightKg / 26500)
      );
      containerModeValue = '40ft HC / FCL';
      recommendedOptionAr = `${containerCount}× حاويات 40 قدم مرتفعة (40ft HC)`;
      recommendedOptionEn = `${containerCount}× 40ft High Cube FCL`;
    }
  }

  const weightCbmLabel =
    mode === 'air_freight'
      ? `${chargeableWeightKg.toLocaleString()} kg Chargeable / ${totalCbm} CBM`
      : `${grossWeightTons} Tons (${grossWeightKg.toLocaleString()} kg) / ${totalCbm} CBM`;

  const requirementsSummaryAr =
    totalUnits > 0
      ? [
          `حاسبة الشحن والـ CBM: إجمالي ${totalUnits} طرد/وحدة | الحجم ${totalCbm} CBM | الوزن الفعلي ${grossWeightKg.toLocaleString()} كجم (${grossWeightTons} طن)`,
          mode === 'air_freight'
            ? `الوزن الحجمي الجوي (1:6000): ${volumetricAirKg.toLocaleString()} كجم | الوزن الخاضع للتسعير: ${chargeableWeightKg.toLocaleString()} كجم`
            : '',
          `الخيار اللوجستي المقترح: ${recommendedOptionAr}`,
          ...lineSummariesAr,
        ]
          .filter(Boolean)
          .join('\n')
      : '';

  const requirementsSummaryEn =
    totalUnits > 0
      ? [
          `Freight CBM Estimate: ${totalUnits} units | ${totalCbm} CBM | Gross ${grossWeightKg.toLocaleString()} kg (${grossWeightTons} Tons)`,
          mode === 'air_freight'
            ? `IATA Volumetric Weight: ${volumetricAirKg.toLocaleString()} kg | Chargeable Weight: ${chargeableWeightKg.toLocaleString()} kg`
            : '',
          `Recommended Mode: ${recommendedOptionEn}`,
          ...lineSummariesEn,
        ]
          .filter(Boolean)
          .join('\n')
      : '';

  return {
    totalUnits,
    totalCbm,
    grossWeightKg,
    grossWeightTons,
    volumetricAirKg,
    chargeableWeightKg,
    containerModeValue,
    recommendedOptionAr,
    recommendedOptionEn,
    weightCbmLabel,
    requirementsSummaryAr,
    requirementsSummaryEn,
  };
}

// ==========================================
// 3. HVAC & COLD-ROOM SIZING CALCULATOR
// ==========================================

export type HvacSubMode = 'ac_room' | 'cold_room';

export interface HvacCalculationInput {
  subMode: HvacSubMode;
  lengthM: number;
  widthM: number;
  heightM: number;
  occupants?: number;
  sunExposure?: 'normal' | 'high';
  targetTempC?: number; // +4 chiller, -18 freezer, -25 deep
  dailyTurnoverKg?: number;
}

export interface HvacCalculationResult {
  areaM2: number;
  volumeM3: number;
  totalBtu: number;
  refrigerationTons: number;
  coolingKw: number;
  compressorHp: number;
  capacityLabelAr: string;
  capacityLabelEn: string;
  tempOrTypeLabelAr: string;
  tempOrTypeLabelEn: string;
  requirementsSummaryAr: string;
  requirementsSummaryEn: string;
}

export function calculateHvacSizing(input: HvacCalculationInput): HvacCalculationResult {
  const length = Math.max(0, Number(input.lengthM) || 0);
  const width = Math.max(0, Number(input.widthM) || 0);
  const height = Math.max(2, Math.min(12, Number(input.heightM) || 3));

  const areaM2 = Math.round(length * width * 10) / 10;
  const volumeM3 = Math.round(length * width * height * 10) / 10;

  if (areaM2 <= 0) {
    return {
      areaM2: 0,
      volumeM3: 0,
      totalBtu: 0,
      refrigerationTons: 0,
      coolingKw: 0,
      compressorHp: 0,
      capacityLabelAr: '0 طن تبريد',
      capacityLabelEn: '0 Ton',
      tempOrTypeLabelAr: '',
      tempOrTypeLabelEn: '',
      requirementsSummaryAr: '',
      requirementsSummaryEn: '',
    };
  }

  if (input.subMode === 'ac_room') {
    const occupants = Math.max(0, Math.floor(Number(input.occupants) || 0));
    const sunMultiplier = input.sunExposure === 'high' ? 1.2 : 1.0;
    const heightMultiplier = height / 3;

    // Hot regional climate baseline: ~650 BTU/m² + 500 BTU per person
    const rawBtu = (areaM2 * 650 * heightMultiplier + occupants * 500) * sunMultiplier;
    const totalBtu = Math.round(rawBtu / 500) * 500;
    const refrigerationTons = Math.max(1, Math.round((totalBtu / 12000) * 10) / 10);
    const coolingKw = Math.round((totalBtu / 3412.14) * 10) / 10;
    const compressorHp = Math.max(1, Math.round(refrigerationTons * 1.1 * 10) / 10);

    const systemTypeAr = refrigerationTons >= 8 ? 'مركزي VRF / باكج' : 'وحدات سبليت إنفرتر / دولابي';
    const systemTypeEn = refrigerationTons >= 8 ? 'Central VRF / Rooftop' : 'Inverter Split / Floor Standing';

    const capacityLabelAr = `${refrigerationTons} طن تبريد (${totalBtu.toLocaleString()} BTU)`;
    const capacityLabelEn = `${refrigerationTons} Ton (${totalBtu.toLocaleString()} BTU)`;

    const requirementsSummaryAr = [
      `حاسبة التكييف: مساحة ${areaM2} م² (${length}×${width} م بارتفاع ${height} م) لعدد ${occupants} أفراد`,
      `الحمل الحراري المطلوب: ~${totalBtu.toLocaleString()} BTU/h (${refrigerationTons} طن تبريد / ${coolingKw} kW)`,
      `النظام المقترح: ${systemTypeAr}`,
    ].join('\n');

    const requirementsSummaryEn = [
      `HVAC Sizing: ${areaM2} m² (${length}x${width}x${height}m), ${occupants} occupants`,
      `Cooling Capacity: ~${totalBtu.toLocaleString()} BTU/h (${refrigerationTons} TR / ${coolingKw} kW)`,
      `Recommended Type: ${systemTypeEn}`,
    ].join('\n');

    return {
      areaM2,
      volumeM3,
      totalBtu,
      refrigerationTons,
      coolingKw,
      compressorHp,
      capacityLabelAr,
      capacityLabelEn,
      tempOrTypeLabelAr: systemTypeAr,
      tempOrTypeLabelEn: systemTypeEn,
      requirementsSummaryAr,
      requirementsSummaryEn,
    };
  }

  // Cold-room calculation
  const targetTempC = input.targetTempC ?? 4;
  const dailyTurnoverKg = Math.max(0, Number(input.dailyTurnoverKg) || 500);
  const isFreezer = targetTempC <= -10;

  // Approximate ambient 40°C heat transmission & product cooling factor for Yemen coastal/inland climates
  const wPerM3 = targetTempC <= -22 ? 125 : isFreezer ? 105 : 70;
  const productLoadWatts = (dailyTurnoverKg * (isFreezer ? 0.085 : 0.04)) * 1.15;
  const totalWatts = (volumeM3 * wPerM3 + productLoadWatts) * 1.2; // 20% safety factor

  const coolingKw = Math.max(1.5, Math.round((totalWatts / 1000) * 10) / 10);
  const totalBtu = Math.round(coolingKw * 3412.14);
  const refrigerationTons = Math.max(0.5, Math.round((totalBtu / 12000) * 10) / 10);
  const compressorHp = Math.max(1.5, Math.round((coolingKw * 1.35) * 2) / 2);

  const panelThicknessMm = isFreezer ? 120 : 80;
  const tempLabelAr =
    targetTempC <= -22
      ? `تجميد عميق (${targetTempC}°C) · ألواح ${panelThicknessMm}mm`
      : isFreezer
      ? `غرفة تجميد (${targetTempC}°C) · ألواح ${panelThicknessMm}mm`
      : `غرفة تبريد (+${targetTempC}°C) · ألواح ${panelThicknessMm}mm`;
  const tempLabelEn =
    targetTempC <= -22
      ? `Deep Freeze (${targetTempC}°C) · ${panelThicknessMm}mm PU Panels`
      : isFreezer
      ? `Freezer (${targetTempC}°C) · ${panelThicknessMm}mm PU Panels`
      : `Chiller (+${targetTempC}°C) · ${panelThicknessMm}mm PU Panels`;

  const capacityLabelAr = `غرفة ${volumeM3} م³ · وحدة ${coolingKw} kW (${compressorHp} HP)`;
  const capacityLabelEn = `${volumeM3} m³ Room · ${coolingKw} kW (${compressorHp} HP Unit)`;

  const requirementsSummaryAr = [
    `حاسبة غرف التبريد: الأبعاد ${length}×${width}×${height} م (حجم ${volumeM3} م³)`,
    `درجة الحرارة والعزل: ${tempLabelAr} | تدوير يومي ~${dailyTurnoverKg} كجم`,
    `قدرة وحدة التكثيف المقترحة: ${coolingKw} kW (${compressorHp} حصان / ${totalBtu.toLocaleString()} BTU)`,
  ].join('\n');

  const requirementsSummaryEn = [
    `Cold Room Sizing: ${length}x${width}x${height}m (${volumeM3} m³ internal volume)`,
    `Spec: ${tempLabelEn} | Daily turnover ~${dailyTurnoverKg} kg`,
    `Recommended Condensing Unit: ${coolingKw} kW (${compressorHp} HP / ${totalBtu.toLocaleString()} BTU)`,
  ].join('\n');

  return {
    areaM2,
    volumeM3,
    totalBtu,
    refrigerationTons,
    coolingKw,
    compressorHp,
    capacityLabelAr,
    capacityLabelEn,
    tempOrTypeLabelAr: tempLabelAr,
    tempOrTypeLabelEn: tempLabelEn,
    requirementsSummaryAr,
    requirementsSummaryEn,
  };
}
