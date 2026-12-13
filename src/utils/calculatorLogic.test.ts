import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hasCalculatorForService,
  getCalculatorCategory,
  calculateSolarSystem,
  calculateFreightCargo,
  calculateHvacSizing,
} from './calculatorLogic';

test('hasCalculatorForService & getCalculatorCategory map exact supported services', () => {
  assert.equal(hasCalculatorForService('solar_energy'), true);
  assert.equal(getCalculatorCategory('solar_energy'), 'solar');

  assert.equal(hasCalculatorForService('sea_freight'), true);
  assert.equal(hasCalculatorForService('air_freight'), true);
  assert.equal(hasCalculatorForService('land_transportation'), true);
  assert.equal(getCalculatorCategory('sea_freight'), 'freight');

  assert.equal(hasCalculatorForService('air_conditioning_refrigeration'), true);
  assert.equal(getCalculatorCategory('air_conditioning_refrigeration'), 'hvac');

  assert.equal(hasCalculatorForService('food_supplies'), false);
  assert.equal(hasCalculatorForService('stationery'), false);
  assert.equal(getCalculatorCategory('cleaning_supplies'), null);
});

test('calculateSolarSystem handles empty load gracefully', () => {
  const res = calculateSolarSystem({
    selections: [{ id: 'led_lights', qty: 0 }],
    customDailyKwh: 0,
  });
  assert.equal(res.dailyKwh, 0);
  assert.equal(res.recommendedPvKw, 0);
  assert.equal(res.recommendedBatteryKwh, 0);
});

test('calculateSolarSystem computes PV, inverter, and LiFePO4 battery sizing accurately', () => {
  const res = calculateSolarSystem({
    selections: [
      { id: 'led_lights', qty: 10, dailyHours: 10 }, // 2.0 kWh
      { id: 'inverter_ac', qty: 2, dailyHours: 8 }, // 2 * 1200 * 8 * 0.75 = 14.4 kWh
    ],
    backupHours: 12,
    architecture: 'Off-Grid Hybrid',
  });
  assert.equal(res.dailyKwh, 16.4);
  assert.ok(res.recommendedPvKw >= 3.5);
  assert.ok(res.recommendedInverterKw >= 5);
  assert.ok(res.recommendedBatteryKwh >= 10);
  assert.ok(res.panelCount550W >= 7);
  assert.match(res.requirementsSummaryEn, /16\.4 kWh/);
});

test('calculateSolarSystem skips battery sizing for On-Grid Commercial', () => {
  const res = calculateSolarSystem({
    selections: [{ id: 'office_it', qty: 10, dailyHours: 8 }],
    backupHours: 12,
    architecture: 'On-Grid Commercial',
  });
  assert.equal(res.recommendedBatteryKwh, 0);
  assert.match(res.backupLabelEn, /On-Grid/i);
});

test('calculateFreightCargo recommends LCL, 20ft FCL, and 40ft HC based on CBM thresholds', () => {
  const lcl = calculateFreightCargo(
    [{ id: '1', qty: 20, lengthCm: 60, widthCm: 40, heightCm: 40, weightKgPerUnit: 15 }],
    'sea_freight'
  );
  assert.equal(lcl.totalUnits, 20);
  assert.equal(lcl.totalCbm, 1.92);
  assert.equal(lcl.containerModeValue, 'LCL Consolidated');

  const fcl20 = calculateFreightCargo(
    [{ id: '1', qty: 12, lengthCm: 120, widthCm: 100, heightCm: 140, weightKgPerUnit: 400 }],
    'sea_freight'
  );
  // 12 * 1.68 = 20.16 CBM -> fits 20ft FCL
  assert.equal(fcl20.totalCbm, 20.16);
  assert.equal(fcl20.containerModeValue, '20ft Standard FCL');

  const fcl40 = calculateFreightCargo(
    [{ id: '1', qty: 30, lengthCm: 120, widthCm: 100, heightCm: 140, weightKgPerUnit: 450 }],
    'sea_freight'
  );
  // 30 * 1.68 = 50.4 CBM -> 40ft HC / FCL
  assert.equal(fcl40.totalCbm, 50.4);
  assert.equal(fcl40.containerModeValue, '40ft HC / FCL');
});

test('calculateFreightCargo computes IATA air chargeable weight accurately', () => {
  // Light bulky cargo: 10 boxes of 100x80x60cm (480,000 cm³ / 6000 = 80 kg volumetric each -> 800 kg total), gross = 100 kg
  const air = calculateFreightCargo(
    [{ id: '1', qty: 10, lengthCm: 100, widthCm: 80, heightCm: 60, weightKgPerUnit: 10 }],
    'air_freight'
  );
  assert.equal(air.grossWeightKg, 100);
  assert.equal(air.volumetricAirKg, 800);
  assert.equal(air.chargeableWeightKg, 800);
  assert.equal(air.containerModeValue, 'Air Consolidated Priority');
});

test('calculateFreightCargo recommends closed truck vs container hauler for land freight', () => {
  const lightLand = calculateFreightCargo(
    [{ id: '1', qty: 10, lengthCm: 100, widthCm: 80, heightCm: 100, weightKgPerUnit: 200 }],
    'land_transportation'
  );
  assert.equal(lightLand.containerModeValue, 'Closed Distribution Truck');

  const heavyLand = calculateFreightCargo(
    [{ id: '1', qty: 20, lengthCm: 120, widthCm: 100, heightCm: 140, weightKgPerUnit: 800 }],
    'land_transportation'
  );
  assert.equal(heavyLand.containerModeValue, 'Container Hauler 20ft/40ft');
});

test('calculateHvacSizing differentiates split AC room vs cold-room freezer calculations', () => {
  const ac = calculateHvacSizing({
    subMode: 'ac_room',
    lengthM: 8,
    widthM: 6,
    heightM: 3,
    occupants: 12,
    sunExposure: 'high',
  });
  assert.equal(ac.areaM2, 48);
  assert.ok(ac.refrigerationTons >= 3.5);
  assert.ok(ac.totalBtu >= 40000);

  const freezer = calculateHvacSizing({
    subMode: 'cold_room',
    lengthM: 5,
    widthM: 4,
    heightM: 3,
    targetTempC: -18,
    dailyTurnoverKg: 1000,
  });
  assert.equal(freezer.volumeM3, 60);
  assert.ok(freezer.coolingKw >= 5);
  assert.ok(freezer.compressorHp >= 7);
  assert.match(freezer.tempOrTypeLabelEn, /120mm/);
});
