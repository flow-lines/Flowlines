/**
 * Flow Lines Official High-Resolution Operational & Industrial Imagery
 * All assets are local static files—zero external third-party hotlinks.
 */
import heroGlobalLogistics from './hero_global_logistics_1793843606919.jpg';
import solarCleanEnergy from './solar_clean_energy_1793843608190.jpg';
import coldChainPharma from './cold_chain_pharma_1793843609191.jpg';
import multimodalFreight from './multimodal_freight_1793843609104.jpg';
import hvacTechEngineer from './hvac_tech_engineer_1795908993507.jpg';
import institutionalSuppliesFlatlay from './institutional_supplies_flatlay_1795908992364.jpg';
import partnershipSupplyHandshake from './partnership_supply_handshake_1795908992570.jpg';
import electricalDigitalSystems from './electrical_digital_systems_1795908993520.jpg';

export const OFFICIAL_LOGO_URL = '/assets/aistudio/20261210_100622______6a343978.png';
const LEGACY_LOGO_URL = '/assets/aistudio/Flow_Lines_pro_logo_264ec480.png';

export function resolveOfficialLogoUrl(url?: string): string {
  if (!url || url.trim() === '' || url === LEGACY_LOGO_URL) {
    return OFFICIAL_LOGO_URL;
  }
  return url;
}

export const BrandImages = {
  hero: heroGlobalLogistics,
  solar: solarCleanEnergy,
  coldChain: coldChainPharma,
  freight: multimodalFreight,
  hvacTech: hvacTechEngineer,
  suppliesFlatlay: institutionalSuppliesFlatlay,
  partnership: partnershipSupplyHandshake,
  electricalDigital: electricalDigitalSystems,
  logo: OFFICIAL_LOGO_URL,
};
