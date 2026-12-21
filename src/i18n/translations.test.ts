import assert from 'node:assert/strict';
import test from 'node:test';
import {
  LOCALES,
  LOCALE_MAP,
  TRANSLATIONS,
  isLocaleId,
  resolveInitialLocale,
  translate,
} from './translations.ts';
import { POLICIES_CONTENT } from './policiesContent.ts';

test('all locales share identical translation keys with non-empty values', () => {
  const baseKeys = Object.keys(TRANSLATIONS.ar).sort();
  assert.ok(baseKeys.length > 40);

  for (const locale of LOCALES) {
    const keys = Object.keys(TRANSLATIONS[locale.id]).sort();
    assert.deepEqual(
      keys,
      baseKeys,
      `Key mismatch for locale "${locale.id}"`
    );
    for (const key of baseKeys) {
      const value = translate(locale.id, key as keyof typeof TRANSLATIONS.ar);
      assert.ok(
        typeof value === 'string' && value.trim().length > 0,
        `Empty translation for ${locale.id}.${key}`
      );
    }
  }
});

test('POLICIES_CONTENT has complete parity across AR/EN/FR/ES', () => {
  const baseKeys = Object.keys(POLICIES_CONTENT.ar).sort();
  for (const locale of LOCALES) {
    const keys = Object.keys(POLICIES_CONTENT[locale.id]).sort();
    assert.deepEqual(keys, baseKeys, `Policies key mismatch for "${locale.id}"`);
    assert.equal(POLICIES_CONTENT[locale.id].permissions.length, 5);
    assert.equal(POLICIES_CONTENT[locale.id].prohibitedItems.length, 4);
    assert.equal(POLICIES_CONTENT[locale.id].consentBullets.length, 5);
  }
});

test('direction metadata flips properly between RTL (Arabic) and LTR (EN/FR/ES)', () => {
  assert.equal(LOCALE_MAP.ar.dir, 'rtl');
  assert.equal(LOCALE_MAP.en.dir, 'ltr');
  assert.equal(LOCALE_MAP.fr.dir, 'ltr');
  assert.equal(LOCALE_MAP.es.dir, 'ltr');
});

test('resolveInitialLocale validates stored values and falls back to Arabic', () => {
  assert.equal(resolveInitialLocale('en'), 'en');
  assert.equal(resolveInitialLocale('fr'), 'fr');
  assert.equal(resolveInitialLocale('es'), 'es');
  assert.equal(resolveInitialLocale('ar'), 'ar');
  assert.equal(resolveInitialLocale('jp'), 'ar');
  assert.equal(resolveInitialLocale(null), 'ar');
  assert.equal(resolveInitialLocale(undefined), 'ar');
  assert.equal(isLocaleId('en'), true);
  assert.equal(isLocaleId('de'), false);
});
