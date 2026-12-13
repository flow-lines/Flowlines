import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getServiceFormProfile,
  getAdaptiveFormSchema,
  SERVICE_MARKETING_DATA,
  getServiceMarketingData,
  getLowestSupplierBid,
} from './serviceCatalogLogic';
import { APPROVED_SERVICE_CATEGORIES } from './procurementLogic';

test('getServiceFormProfile classifies all 12 official services accurately including land_transportation', () => {
  assert.equal(getServiceFormProfile('solar_energy'), 'energy_hvac');
  assert.equal(getServiceFormProfile('air_conditioning_refrigeration'), 'energy_hvac');
  assert.equal(getServiceFormProfile('air_freight'), 'logistics');
  assert.equal(getServiceFormProfile('sea_freight'), 'logistics');
  assert.equal(getServiceFormProfile('land_transportation'), 'logistics');
  assert.equal(getServiceFormProfile('maintenance_installation'), 'technical_service');
  assert.equal(getServiceFormProfile('digital_systems'), 'technical_service');
  assert.equal(getServiceFormProfile('food_supplies'), 'supplies');
  assert.equal(getServiceFormProfile('stationery_printing'), 'supplies');
  assert.equal(getServiceFormProfile('cleaning_disinfection'), 'supplies');
  assert.equal(getServiceFormProfile('electrical_supplies'), 'supplies');
  assert.equal(getServiceFormProfile('electronic_devices'), 'supplies');
});

test('getAdaptiveFormSchema shows only relevant technical inputs per service category', () => {
  const solar = getAdaptiveFormSchema('solar_energy');
  assert.equal(solar.showEnergyArchitecture, true);
  assert.equal(solar.showSystemCapacity, true);
  assert.equal(solar.showOriginHub, false);
  assert.equal(solar.showContainerMode, false);
  assert.equal(solar.showQuantityUnit, false);

  const land = getAdaptiveFormSchema('land_transportation');
  assert.equal(land.profile, 'logistics');
  assert.equal(land.showOriginHub, true);
  assert.equal(land.showContainerMode, true);
  assert.equal(land.showWeightCbm, true);
  assert.equal(land.showIncoterm, true);
  assert.equal(land.showEnergyArchitecture, false);
  assert.equal(land.showSystemCapacity, false);

  const food = getAdaptiveFormSchema('food_supplies');
  assert.equal(food.showQuantityUnit, true);
  assert.equal(food.showStandardSpec, true);
  assert.equal(food.showWarrantyReq, true);
  assert.equal(food.showOriginHub, false);

  const maint = getAdaptiveFormSchema('maintenance_installation');
  assert.equal(maint.showEngagementModel, true);
  assert.equal(maint.showSiteCount, true);
  assert.equal(maint.showOriginHub, false);
  assert.equal(maint.showQuantityUnit, false);
});

test('SERVICE_MARKETING_DATA covers all 12 official categories with complete AR/EN sections', () => {
  assert.equal(Object.keys(SERVICE_MARKETING_DATA).length, 12);
  for (const id of APPROVED_SERVICE_CATEGORIES) {
    const profile = getServiceMarketingData(id);
    assert.equal(profile.serviceId, id);
    assert.ok(profile.headlineAr.length > 10);
    assert.ok(profile.headlineEn.length > 10);
    assert.equal(profile.advantages.length, 4);
    assert.equal(profile.packages.length, 3);
    assert.equal(profile.faqs.length, 3);
  }
});

test('getLowestSupplierBid picks lowest quoted cost entry', () => {
  const best = getLowestSupplierBid([
    { id: '1', supplierName: 'A', currency: 'USD', quotedCost: 4200, createdAt: '' },
    { id: '2', supplierName: 'B', currency: 'USD', quotedCost: 3650, createdAt: '' },
    { id: '3', supplierName: 'C', currency: 'USD', quotedCost: 3900, createdAt: '' },
  ]);
  assert.equal(best?.id, '2');
  assert.equal(getLowestSupplierBid([]), null);
});
