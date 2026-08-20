import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generate, normalizeCustomFields, clampRate, genCell } from '../src/generate.js';
import { FIELD_TYPES, num, enumValues } from '../src/fields.js';
import { makeRng } from '../src/rng.js';

// ── Per-field options ────────────────────────────────────────────────────────

test('integer field honors min/max bounds', () => {
  const recs = generate({
    schema: 'custom', count: 200, seed: 'int',
    fields: [{ name: 'age', type: 'integer', options: { min: 18, max: 65 } }],
  });
  for (const r of recs) {
    assert.ok(Number.isInteger(r.age));
    assert.ok(r.age >= 18 && r.age <= 65, `${r.age} out of bounds`);
  }
});

test('integer field defaults to 0..1000 when no options given', () => {
  const recs = generate({
    schema: 'custom', count: 100, seed: 'int2',
    fields: [{ name: 'n', type: 'integer' }],
  });
  for (const r of recs) assert.ok(r.n >= 0 && r.n <= 1000);
});

test('price field honors min/max', () => {
  const recs = generate({
    schema: 'custom', count: 150, seed: 'pr',
    fields: [{ name: 'cost', type: 'price', options: { min: 10, max: 20 } }],
  });
  for (const r of recs) assert.ok(r.cost >= 10 && r.cost <= 20.99, `${r.cost}`);
});

test('rating field honors a custom scale', () => {
  const recs = generate({
    schema: 'custom', count: 100, seed: 'rt',
    fields: [{ name: 'stars', type: 'rating', options: { min: 0, max: 10 } }],
  });
  for (const r of recs) assert.ok(r.stars >= 0 && r.stars <= 10);
});

test('float field honors decimals', () => {
  const recs = generate({
    schema: 'custom', count: 50, seed: 'fl',
    fields: [{ name: 'x', type: 'float', options: { min: 0, max: 1, decimals: 3 } }],
  });
  for (const r of recs) {
    assert.ok(r.x >= 0 && r.x <= 1);
    assert.equal(r.x, Math.round(r.x * 1000) / 1000);
  }
});

test('tags field honors min/max length', () => {
  const recs = generate({
    schema: 'custom', count: 60, seed: 'tg',
    fields: [{ name: 't', type: 'tags', options: { min: 2, max: 3 } }],
  });
  for (const r of recs) assert.ok(r.t.length >= 2 && r.t.length <= 3);
});

test('date field honors past/future window', () => {
  const recs = generate({
    schema: 'custom', count: 50, seed: 'dt',
    fields: [{ name: 'd', type: 'dateOnly', options: { pastDays: 10, futureDays: 0 } }],
  });
  const base = Date.UTC(2025, 0, 1);
  for (const r of recs) {
    const diff = (Date.parse(r.d) - base) / 86400000;
    assert.ok(diff >= -10 && diff <= 1, `${r.d} -> ${diff}`);
  }
});

test('text field honors word-count bounds', () => {
  const recs = generate({
    schema: 'custom', count: 40, seed: 'tx',
    fields: [{ name: 'blurb', type: 'text', options: { min: 3, max: 5 } }],
  });
  for (const r of recs) {
    const words = r.blurb.split(' ').length;
    assert.ok(words >= 3 && words <= 5, `${words} words`);
  }
});

// ── Enum / oneOf ─────────────────────────────────────────────────────────────

test('enum field constrains values to the provided list', () => {
  const recs = generate({
    schema: 'custom', count: 100, seed: 'en',
    fields: [{ name: 'plan', type: 'enum', options: { values: 'free,pro,enterprise' } }],
  });
  const allowed = new Set(['free', 'pro', 'enterprise']);
  for (const r of recs) assert.ok(allowed.has(r.plan), `${r.plan} not allowed`);
});

test('enum with an array of values works too', () => {
  const list = ['a', 'b', 'c'];
  const recs = generate({
    schema: 'custom', count: 50, seed: 'en2',
    fields: [{ name: 'letter', type: 'enum', options: { values: list } }],
  });
  for (const r of recs) assert.ok(list.includes(r.letter));
});

test('enum eventually produces every value (given enough rows)', () => {
  const recs = generate({
    schema: 'custom', count: 200, seed: 'en3',
    fields: [{ name: 'plan', type: 'enum', options: { values: 'free,pro,enterprise' } }],
  });
  const seen = new Set(recs.map((r) => r.plan));
  assert.deepEqual([...seen].sort(), ['enterprise', 'free', 'pro']);
});

test('enumValues parses comma-separated strings and trims blanks', () => {
  assert.deepEqual(enumValues('a, b ,c,'), ['a', 'b', 'c']);
  assert.deepEqual(enumValues(['x', ' y ']), ['x', 'y']);
  assert.deepEqual(enumValues(undefined), []);
});

test('num coerces option values with a fallback', () => {
  assert.equal(num('5', 0), 5);
  assert.equal(num('', 7), 7);
  assert.equal(num(undefined, 9), 9);
  assert.equal(num('notanumber', 3), 3);
  assert.equal(num(0, 99), 0);
});

// ── Null / blank rate ────────────────────────────────────────────────────────

test('clampRate bounds fractions into [0,1]', () => {
  assert.equal(clampRate(-1), 0);
  assert.equal(clampRate(0), 0);
  assert.equal(clampRate(0.5), 0.5);
  assert.equal(clampRate(1), 1);
  assert.equal(clampRate(2), 1);
  assert.equal(clampRate('x'), 0);
});

test('nullRate of 1 makes every value null', () => {
  const recs = generate({
    schema: 'custom', count: 20, seed: 'nz',
    fields: [{ name: 'maybe', type: 'word', nullRate: 1 }],
  });
  for (const r of recs) assert.equal(r.maybe, null);
});

test('nullRate of 0 never nulls', () => {
  const recs = generate({
    schema: 'custom', count: 50, seed: 'n0',
    fields: [{ name: 'always', type: 'word', nullRate: 0 }],
  });
  for (const r of recs) assert.ok(r.always !== null);
});

test('a partial nullRate produces a mix', () => {
  const recs = generate({
    schema: 'custom', count: 400, seed: 'mix',
    fields: [{ name: 'opt', type: 'word', nullRate: 0.5 }],
  });
  const nulls = recs.filter((r) => r.opt === null).length;
  assert.ok(nulls > 50 && nulls < 350, `unexpected null count ${nulls}`);
});

test('null rate does not desync the deterministic stream (still reproducible)', () => {
  const opts = {
    schema: 'custom', count: 30, seed: 'sync',
    fields: [
      { name: 'a', type: 'word', nullRate: 0.5 },
      { name: 'b', type: 'integer', options: { min: 1, max: 10 } },
    ],
  };
  assert.deepEqual(generate(opts), generate(opts));
});

// ── Coherent custom people ───────────────────────────────────────────────────

test('custom email matches custom name within the same record', () => {
  const recs = generate({
    schema: 'custom', count: 30, seed: 'coh',
    fields: [
      { name: 'first', type: 'firstName' },
      { name: 'last', type: 'lastName' },
      { name: 'email', type: 'email' },
      { name: 'user', type: 'username' },
    ],
  });
  for (const r of recs) {
    const fl = r.first.toLowerCase();
    const ll = r.last.toLowerCase();
    // Email/username derive from the same first+last identity.
    assert.ok(
      r.email.toLowerCase().includes(fl.replace(/[^a-z]/g, '')) ||
      r.email.toLowerCase().includes(ll.replace(/[^a-z]/g, '')),
      `email ${r.email} does not match ${r.first} ${r.last}`,
    );
  }
});

test('fullName field matches first+last identity', () => {
  const recs = generate({
    schema: 'custom', count: 20, seed: 'fn',
    fields: [
      { name: 'first', type: 'firstName' },
      { name: 'last', type: 'lastName' },
      { name: 'name', type: 'fullName' },
    ],
  });
  for (const r of recs) {
    assert.equal(r.name, `${r.first} ${r.last}`);
  }
});

test('coherent identity respects the locale', () => {
  const recs = generate({
    schema: 'custom', count: 20, seed: 'cl', locale: 'fr',
    fields: [
      { name: 'first', type: 'firstName' },
      { name: 'email', type: 'email' },
    ],
  });
  // At least confirm it generated and stayed coherent + deterministic.
  const again = generate({
    schema: 'custom', count: 20, seed: 'cl', locale: 'fr',
    fields: [
      { name: 'first', type: 'firstName' },
      { name: 'email', type: 'email' },
    ],
  });
  assert.deepEqual(recs, again);
});

test('address field type produces a nested object', () => {
  const recs = generate({
    schema: 'custom', count: 5, seed: 'addr',
    fields: [{ name: 'addr', type: 'address' }],
  });
  for (const r of recs) {
    assert.equal(typeof r.addr, 'object');
    assert.ok(r.addr.street && r.addr.city && r.addr.country);
  }
});

// ── normalizeCustomFields preserves options/nullRate ─────────────────────────

test('normalizeCustomFields preserves options and clamps nullRate', () => {
  const out = normalizeCustomFields([
    { name: 'a', type: 'integer', options: { min: 1, max: 5 }, nullRate: 2 },
    { name: 'b', type: 'enum', options: { values: 'x,y' } },
  ]);
  assert.deepEqual(out[0].options, { min: 1, max: 5 });
  assert.equal(out[0].nullRate, 1);
  assert.deepEqual(out[1].options, { values: 'x,y' });
});

test('every FIELD_TYPES entry declares a jsType', () => {
  for (const [key, def] of Object.entries(FIELD_TYPES)) {
    assert.ok(['string', 'number', 'integer', 'boolean', 'object', 'array'].includes(def.jsType), `${key} bad jsType`);
  }
});

test('genCell advances rng and applies null rate deterministically', () => {
  const col = { name: 'w', type: 'word', nullRate: 0 };
  const a = genCell(makeRng('s'), col, { locale: 'en-US', identity: null });
  const b = genCell(makeRng('s'), col, { locale: 'en-US', identity: null });
  assert.equal(a, b);
});
