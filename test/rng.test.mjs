import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeRng, hashSeed } from '../src/rng.js';

test('hashSeed returns an unsigned 32-bit integer', () => {
  const h = hashSeed('hello');
  assert.ok(Number.isInteger(h));
  assert.ok(h >= 0 && h <= 0xffffffff);
});

test('hashSeed is deterministic per input', () => {
  assert.equal(hashSeed('abc'), hashSeed('abc'));
  assert.notEqual(hashSeed('abc'), hashSeed('abd'));
});

test('same seed produces identical sequence', () => {
  const a = makeRng('seed-1');
  const b = makeRng('seed-1');
  for (let i = 0; i < 50; i++) assert.equal(a.next(), b.next());
});

test('different seeds diverge', () => {
  const a = makeRng('seed-1');
  const b = makeRng('seed-2');
  let differs = false;
  for (let i = 0; i < 20; i++) if (a.next() !== b.next()) differs = true;
  assert.ok(differs);
});

test('next() stays in [0,1)', () => {
  const r = makeRng(42);
  for (let i = 0; i < 1000; i++) {
    const v = r.next();
    assert.ok(v >= 0 && v < 1);
  }
});

test('int(min,max) is inclusive and in range', () => {
  const r = makeRng('int');
  const seen = new Set();
  for (let i = 0; i < 2000; i++) {
    const v = r.int(3, 7);
    assert.ok(v >= 3 && v <= 7);
    assert.ok(Number.isInteger(v));
    seen.add(v);
  }
  // Over 2000 draws we should hit every value 3..7.
  for (const x of [3, 4, 5, 6, 7]) assert.ok(seen.has(x), `missing ${x}`);
});

test('int handles reversed args', () => {
  const r = makeRng('rev');
  const v = r.int(9, 2);
  assert.ok(v >= 2 && v <= 9);
});

test('int(n,n) always returns n', () => {
  const r = makeRng('same');
  for (let i = 0; i < 10; i++) assert.equal(r.int(5, 5), 5);
});

test('pick returns an element and undefined on empty', () => {
  const r = makeRng('pick');
  assert.ok(['a', 'b', 'c'].includes(r.pick(['a', 'b', 'c'])));
  assert.equal(r.pick([]), undefined);
});

test('sample returns n distinct elements', () => {
  const r = makeRng('sample');
  const arr = [1, 2, 3, 4, 5, 6, 7, 8];
  const s = r.sample(arr, 3);
  assert.equal(s.length, 3);
  assert.equal(new Set(s).size, 3);
  for (const x of s) assert.ok(arr.includes(x));
});

test('sample caps at array length', () => {
  const r = makeRng('cap');
  const s = r.sample([1, 2], 10);
  assert.equal(s.length, 2);
});

test('float respects range and decimals', () => {
  const r = makeRng('float');
  for (let i = 0; i < 200; i++) {
    const v = r.float(1, 2, 2);
    // raw draw is [1,2); rounding to 2 decimals may land on the 2.00 boundary
    assert.ok(v >= 1 && v <= 2);
    // at most 2 decimals: the value equals its own 2-decimal rounding
    assert.equal(v, Math.round(v * 100) / 100);
  }
});

test('bool(p) skews with probability', () => {
  const r = makeRng('bool');
  let trues = 0;
  const N = 4000;
  for (let i = 0; i < N; i++) if (r.bool(0.9)) trues++;
  assert.ok(trues / N > 0.8, `expected ~0.9 got ${trues / N}`);
});

test('shuffle preserves multiset', () => {
  const r = makeRng('shuf');
  const arr = [1, 2, 3, 4, 5];
  const copy = arr.slice();
  r.shuffle(copy);
  assert.deepEqual(copy.slice().sort(), arr.slice().sort());
});
