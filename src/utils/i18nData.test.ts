import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SUPPORTED_LANGUAGES,
  OFFICIAL_CONTACT,
  OFFICIAL_HERO_COPY,
  OFFICIAL_SLIDES,
  OFFICIAL_TICKER_ITEMS,
  OFFICIAL_ABOUT_COPY,
  OFFICIAL_SERVICES_I18N,
  OFFICIAL_SECTORS,
  OFFICIAL_WORKFLOW_STEPS,
  OFFICIAL_COOPERATION_PRINCIPLES,
  SupportedLanguage,
} from './i18nData';
import { APPROVED_SERVICE_CATEGORIES } from './procurementLogic';

const LANGS: SupportedLanguage[] = ['ar', 'en', 'fr', 'de', 'zh'];

test('All 5 languages are registered with proper RTL/LTR directions', () => {
  assert.equal(SUPPORTED_LANGUAGES.length, 5);
  const ar = SUPPORTED_LANGUAGES.find((l) => l.code === 'ar');
  assert.equal(ar?.dir, 'rtl');
  for (const code of ['en', 'fr', 'de', 'zh'] as SupportedLanguage[]) {
    const entry = SUPPORTED_LANGUAGES.find((l) => l.code === code);
    assert.equal(entry?.dir, 'ltr', `Language ${code} must be ltr`);
  }
});

test('Official Aden headquarters contact directory matches Corporate Profile 2027', () => {
  assert.equal(OFFICIAL_CONTACT.phone, '+967-773995695');
  assert.equal(OFFICIAL_CONTACT.websiteDisplay, 'flowlines.pro');
  assert.equal(OFFICIAL_CONTACT.emails.executive, 'ceo@flowlines.pro');
  assert.equal(OFFICIAL_CONTACT.emails.crm, 'crm@flowlines.pro');
  assert.equal(OFFICIAL_CONTACT.emails.general, 'info@flowlines.pro');
  for (const lang of LANGS) {
    assert.ok(OFFICIAL_CONTACT.addressByLang[lang].trim().length > 4);
    assert.ok(OFFICIAL_CONTACT.ceo[lang].name.trim().length > 3);
    assert.ok(OFFICIAL_CONTACT.ceo[lang].title.includes('CEO'));
  }
  assert.equal(OFFICIAL_CONTACT.ceo.ar.name, 'سليم العبسي');
  assert.equal(OFFICIAL_CONTACT.ceo.en.name, 'Saleem Alabsi');
});

test('Hero, Slides, Ticker, About, Sectors, Workflow & Cooperation Principles are populated across all 5 languages', () => {
  for (const lang of LANGS) {
    const hero = OFFICIAL_HERO_COPY[lang];
    assert.ok(hero.line1 && hero.highlightLine2 && hero.line3);
    assert.ok(hero.introParagraph.length > 20);

    assert.equal(OFFICIAL_SLIDES[lang].length, 4);
    assert.ok(OFFICIAL_TICKER_ITEMS[lang].length >= 4);

    const about = OFFICIAL_ABOUT_COPY[lang];
    assert.ok(about.visionText.length > 10 && about.missionText.length > 10);
    assert.equal(about.pillars.length, 4);

    assert.equal(OFFICIAL_SECTORS[lang].length, 5);
    assert.equal(OFFICIAL_WORKFLOW_STEPS[lang].length, 7);
    assert.equal(OFFICIAL_COOPERATION_PRINCIPLES[lang].length, 5);
  }
});

test('All 12 official service categories have localized titles and descriptions in all 5 languages', () => {
  for (const serviceId of APPROVED_SERVICE_CATEGORIES) {
    const localized = OFFICIAL_SERVICES_I18N[serviceId];
    assert.ok(localized, `Missing service i18n record for ${serviceId}`);
    for (const lang of LANGS) {
      assert.ok(localized[lang].title.trim().length > 1, `Missing title for ${serviceId} in ${lang}`);
      assert.ok(localized[lang].shortDesc.trim().length > 5, `Missing description for ${serviceId} in ${lang}`);
    }
  }
});
