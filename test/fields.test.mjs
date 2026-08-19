import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeRng } from '../src/rng.js';
import * as f from '../src/fields.js';

const rng = () => makeRng('fields-test');

test('slugify lowercases, dashes, strips punctuation', () => {
  assert.equal(f.slugify('Hello, World!'), 'hello-world');
  assert.equal(f.slugify('  A  B  '), 'a-b');
  assert.equal(f.slugify('Rethinking clean architecture'), 'rethinking-clean-architecture');
  assert.equal(f.slugify('--Leading & trailing--'), 'leading-trailing');
});

test('capitalize', () => {
  assert.equal(f.capitalize('word'), 'Word');
  assert.equal(f.capitalize(''), '');
});

test('sentence ends with a period and is capitalized', () => {
  const s = f.sentence(rng());
  assert.match(s, /^[A-Z].*\.$/);
});

test('paragraph is multiple sentences', () => {
  const p = f.paragraph(rng(), 3, 3);
  assert.equal((p.match(/\./g) || []).length, 3);
});

test('email matches provided name and has valid shape', () => {
  const e = f.email(rng(), 'Ada', 'Lovelace');
  assert.match(e, /^[^@\s]+@[^@\s]+\.[^@\s]+$/);
  assert.match(e, /ada/i);
  assert.match(e, /lovelace/i);
});

test('email has no spaces even with spaced names', () => {
  const e = f.email(rng(), 'Mary Jane', 'Van Der Berg');
  assert.ok(!/\s/.test(e));
});

test('phone matches US format', () => {
  assert.match(f.phone(rng()), /^\(\d{3}\) \d{3}-\d{4}$/);
});

test('uuid is v4 shaped', () => {
  const id = f.uuid(rng());
  assert.match(id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
});

test('uuids are unique across many draws', () => {
  const r = rng();
  const seen = new Set();
  for (let i = 0; i < 500; i++) seen.add(f.uuid(r));
  assert.equal(seen.size, 500);
});

test('sku shape LLL-NNNN', () => {
  assert.match(f.sku(rng()), /^[A-Z]{3}-\d{4}$/);
});

test('price is positive with <=2 decimals', () => {
  const r = rng();
  for (let i = 0; i < 100; i++) {
    const p = f.price(r, 1, 500);
    assert.ok(p > 0);
    assert.equal(p, Math.round(p * 100) / 100);
  }
});

test('rating is between 1 and 5 with one decimal', () => {
  const r = rng();
  for (let i = 0; i < 100; i++) {
    const v = f.rating(r);
    assert.ok(v >= 1 && v <= 5);
    assert.equal(v, Math.round(v * 10) / 10);
  }
});

test('ipv4 has four octets in range', () => {
  const parts = f.ipv4(rng()).split('.').map(Number);
  assert.equal(parts.length, 4);
  for (const p of parts) assert.ok(p >= 0 && p <= 255);
});

test('color is a 6-digit hex', () => {
  assert.match(f.color(rng()), /^#[0-9a-f]{6}$/);
});

test('address has all parts', () => {
  const a = f.address(rng());
  assert.ok(a.street && a.city && a.state && a.zip && a.country);
  assert.match(a.zip, /^\d{5}$/);
  assert.match(a.state, /^[A-Z]{2}$/);
});

test('isoDate is a valid ISO string', () => {
  const d = f.isoDate(rng());
  assert.ok(!Number.isNaN(Date.parse(d)));
  assert.match(d, /Z$/);
});

test('dateOnly is YYYY-MM-DD', () => {
  assert.match(f.dateOnly(rng()), /^\d{4}-\d{2}-\d{2}$/);
});

test('date respects past/future window', () => {
  const r = rng();
  const base = Date.UTC(2025, 0, 1);
  for (let i = 0; i < 100; i++) {
    const d = f.date(r, { pastDays: 10, futureDays: 5, base });
    const diffDays = (d.getTime() - base) / 86400000;
    assert.ok(diffDays >= -10 && diffDays <= 6, `out of window: ${diffDays}`);
  }
});

test('tags returns 1..4 unique tags', () => {
  const r = rng();
  const t = f.tags(r, 1, 4);
  assert.ok(t.length >= 1 && t.length <= 4);
  assert.equal(new Set(t).size, t.length);
});

test('productName has three parts', () => {
  const n = f.productName(rng());
  assert.equal(n.split(' ').length, 3);
});

test('domain and url are well formed', () => {
  const r = rng();
  assert.match(f.domain(r), /^[a-z0-9-]+\.[a-z]+$/);
  assert.match(f.url(r), /^https:\/\/[a-z0-9-]+\.[a-z]+$/);
});

test('FIELD_TYPES generators all produce a value', () => {
  const r = rng();
  for (const [key, def] of Object.entries(f.FIELD_TYPES)) {
    const v = def.gen(r);
    assert.ok(v !== undefined && v !== null, `${key} produced nothing`);
    assert.ok(typeof def.label === 'string' && def.label.length > 0);
  }
});

test('FIELD_TYPES is deterministic per seed', () => {
  const a = makeRng('x');
  const b = makeRng('x');
  for (const key of Object.keys(f.FIELD_TYPES)) {
    assert.deepEqual(f.FIELD_TYPES[key].gen(a), f.FIELD_TYPES[key].gen(b));
  }
});
