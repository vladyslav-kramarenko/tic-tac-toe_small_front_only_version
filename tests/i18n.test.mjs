import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeLanguage, supportedLanguages, translations, translate } from '../site/i18n.mjs';

test('all five languages have the exact same translation keys', () => {
  const keys = Object.keys(translations.en).sort();
  assert.ok(keys.length >= 65);
  assert.deepEqual(Object.keys(translations).sort(), [...supportedLanguages].sort());
  for (const lang of supportedLanguages) {
    assert.deepEqual(Object.keys(translations[lang]).sort(), keys, lang);
    for (const key of keys) {
      assert.ok(typeof translations[lang][key] === 'string' && translations[lang][key].trim(), lang + ':' + key);
    }
  }
});

test('normalization accepts regional language variants and has safe fallback', () => {
  assert.equal(normalizeLanguage('ru-RU'), 'ru');
  assert.equal(normalizeLanguage('uk_UA'), 'uk');
  assert.equal(normalizeLanguage('de-CH'), 'de');
  assert.equal(normalizeLanguage('fr-CA'), 'fr');
  assert.equal(normalizeLanguage('en-US'), 'en');
  assert.equal(normalizeLanguage('es-ES'), 'en');
});

test('labels and placeholders render correctly on all languages', () => {
  for (const lang of supportedLanguages) {
    const status = translate(lang, 'turnBot');
    assert.ok(status.length > 5, lang);
    const label = translate(lang, 'rowHuman', { row: 2, col: 3, mark: 'X' });
    assert.match(label, /2/);
    assert.match(label, /3/);
    assert.match(label, /X/);
    assert.ok(!label.includes('{row}') && !label.includes('{col}'), lang);
  }
});
