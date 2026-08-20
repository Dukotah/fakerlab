import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeRng } from '../src/rng.js';
import * as f from '../src/fields.js';
import { generate } from '../src/generate.js';
import { LOCALES, LOCALE_IDS, DEFAULT_LOCALE } from '../data/corpus.js';

test('every locale pack has the required data banks', () => {
  for (const id of LOCALE_IDS) {
    const p = LOCALES[id];
    assert.ok(p.label && p.country && p.phoneFormat, `${id} missing meta`);
    assert.ok(p.firstNamesMale.length >= 20, `${id} too few male names`);
    assert.ok(p.firstNamesFemale.length >= 20, `${id} too few female names`);
    assert.ok(p.lastNames.length >= 20, `${id} too few last names`);
    assert.ok(p.cities.length >= 10, `${id} too few cities`);
    assert.ok(p.streetNames.length >= 5, `${id} too few streets`);
    assert.ok(p.streetSuffix.length >= 1, `${id} no street suffix`);
  }
});

test('there are at least five locales including the defaults', () => {
  assert.ok(LOCALE_IDS.length >= 5);
  for (const id of ['en-US', 'en-GB', 'de', 'fr', 'es']) {
    assert.ok(LOCALE_IDS.includes(id), `missing ${id}`);
  }
});

test('corpus is many times the old size: hundreds of names across locales', () => {
  let firsts = 0;
  let lasts = 0;
  for (const id of LOCALE_IDS) {
    firsts += LOCALES[id].firstNamesMale.length + LOCALES[id].firstNamesFemale.length;
    lasts += LOCALES[id].lastNames.length;
  }
  // The v1 corpus had ~40 first names and ~35 last names, US-only. The v2
  // corpus spans five locales with hundreds of each.
  assert.ok(firsts >= 300, `only ${firsts} first names`);
  assert.ok(lasts >= 150, `only ${lasts} last names`);
  // The single-locale en-US pack alone should already dwarf the old ~40.
  const usFirsts = LOCALES['en-US'].firstNamesMale.length + LOCALES['en-US'].firstNamesFemale.length;
  assert.ok(usFirsts >= 90, `en-US only has ${usFirsts} first names`);
});

test('firstNameWithGender returns a name from the requested gender pool', () => {
  const r = makeRng('g');
  for (let i = 0; i < 50; i++) {
    const male = f.firstNameWithGender(r, { gender: 'male' });
    assert.equal(male.gender, 'male');
    assert.ok(LOCALES['en-US'].firstNamesMale.includes(male.value));
    const female = f.firstNameWithGender(r, { gender: 'female' });
    assert.equal(female.gender, 'female');
    assert.ok(LOCALES['en-US'].firstNamesFemale.includes(female.value));
  }
});

test('localePack falls back to default for unknown ids', () => {
  assert.equal(f.localePack('nope'), LOCALES[DEFAULT_LOCALE]);
  assert.equal(f.localePack('de'), LOCALES.de);
});

test('German names come from the German pack when locale is de', () => {
  const r = makeRng('de-seed');
  const dePack = LOCALES.de;
  const allDe = new Set([...dePack.firstNamesMale, ...dePack.firstNamesFemale]);
  let hits = 0;
  for (let i = 0; i < 30; i++) {
    const name = f.firstName(r, { locale: 'de' });
    if (allDe.has(name)) hits++;
  }
  assert.equal(hits, 30, 'all German-locale names should be German');
});

test('phone respects locale format', () => {
  const r = makeRng('ph');
  assert.match(f.phone(r, { locale: 'en-US' }), /^\(\d{3}\) \d{3}-\d{4}$/);
  assert.match(f.phone(r, { locale: 'en-GB' }), /^\+44 /);
  assert.match(f.phone(r, { locale: 'de' }), /^\+49 /);
  assert.match(f.phone(r, { locale: 'fr' }), /^\+33 /);
  assert.match(f.phone(r, { locale: 'es' }), /^\+34 /);
});

test('address country matches the locale', () => {
  assert.equal(f.address(makeRng('a'), { locale: 'de' }).country, 'Germany');
  assert.equal(f.address(makeRng('a'), { locale: 'fr' }).country, 'France');
  assert.equal(f.address(makeRng('a'), { locale: 'en-GB' }).country, 'United Kingdom');
});

test('username/email fold accents so they stay ASCII-clean', () => {
  const r = makeRng('accent');
  const e = f.email(r, 'Amélie', 'Müller');
  assert.ok(!/[éü]/.test(e), 'accents should be folded');
  assert.match(e, /^[^@\s]+@[^@\s]+$/);
  assert.match(e, /amelie/i);
});

test('generate threads locale into presets', () => {
  const recs = generate({ schema: 'user', count: 20, seed: 'loc', locale: 'de' });
  const dePack = LOCALES.de;
  const allDe = new Set([...dePack.firstNamesMale, ...dePack.firstNamesFemale]);
  // Every generated first name should be German.
  for (const rec of recs) {
    assert.ok(allDe.has(rec.firstName), `${rec.firstName} not German`);
    assert.equal(rec.address.country, 'Germany');
  }
});

test('locale changes the data (different from default)', () => {
  const us = generate({ schema: 'user', count: 5, seed: 'x', locale: 'en-US' });
  const de = generate({ schema: 'user', count: 5, seed: 'x', locale: 'de' });
  assert.notDeepEqual(us, de);
});

test('name variety: 300 rows use many distinct first names', () => {
  const recs = generate({ schema: 'user', count: 300, seed: 'variety' });
  const distinct = new Set(recs.map((r) => r.firstName));
  // Old corpus had ~40 names total; the expanded one should comfortably exceed
  // that ceiling of visible recycling.
  assert.ok(distinct.size >= 60, `only ${distinct.size} distinct first names`);
});

test('generate is still deterministic with an explicit locale', () => {
  const a = generate({ schema: 'user', count: 8, seed: 'd', locale: 'fr' });
  const b = generate({ schema: 'user', count: 8, seed: 'd', locale: 'fr' });
  assert.deepEqual(a, b);
});
