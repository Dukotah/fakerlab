import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  encodeState, decodeState, packState, unpackState,
} from '../src/share.js';
import { generate } from '../src/generate.js';

const sampleState = {
  schema: 'custom',
  count: 250,
  format: 'ts',
  seed: 'my-seed',
  locale: 'de',
  fields: [
    { name: 'id', type: 'uuid' },
    { name: 'age', type: 'integer', options: { min: 18, max: 65 } },
    { name: 'plan', type: 'enum', options: { values: 'free,pro' } },
    { name: 'nickname', type: 'word', nullRate: 0.3 },
  ],
};

test('encode -> decode round-trips full custom state', () => {
  const hash = encodeState(sampleState);
  const back = decodeState(hash);
  assert.equal(back.schema, 'custom');
  assert.equal(back.count, 250);
  assert.equal(back.format, 'ts');
  assert.equal(back.seed, 'my-seed');
  assert.equal(back.locale, 'de');
  assert.equal(back.fields.length, 4);
  assert.deepEqual(back.fields[1].options, { min: 18, max: 65 });
  assert.equal(back.fields[3].nullRate, 0.3);
});

test('shared link reproduces the exact dataset on the other side', () => {
  const hash = encodeState(sampleState);
  const back = decodeState(hash);
  const original = generate(sampleState);
  const rebuilt = generate(back);
  assert.deepEqual(rebuilt, original);
});

test('preset state round-trips without a fields array', () => {
  const hash = encodeState({ schema: 'user', count: 10, format: 'json', seed: 's', locale: 'fr' });
  const back = decodeState(hash);
  assert.equal(back.schema, 'user');
  assert.equal(back.locale, 'fr');
  assert.equal(back.fields, undefined);
});

test('encoded hash is URL-safe (no +, /, = or #)', () => {
  const hash = encodeState(sampleState);
  assert.ok(!/[+/=#]/.test(hash), `not url-safe: ${hash}`);
});

test('decodeState tolerates a leading #', () => {
  const hash = encodeState({ schema: 'product', count: 5, format: 'csv', seed: 'z' });
  const back = decodeState('#' + hash);
  assert.equal(back.schema, 'product');
});

test('decodeState returns null for empty or garbage input', () => {
  assert.equal(decodeState(''), null);
  assert.equal(decodeState(null), null);
  assert.equal(decodeState('#'), null);
  assert.equal(decodeState('not-valid-base64-@@@'), null);
});

test('packState drops fields for non-custom schemas', () => {
  const packed = packState({ schema: 'user', count: 5, format: 'json', seed: 'a', fields: [{ name: 'x', type: 'word' }] });
  assert.equal(packed.c, undefined);
});

test('unpackState clamps a wild count', () => {
  const back = unpackState({ s: 'user', n: -99, f: 'json', seed: 'x' });
  assert.ok(back.count >= 1);
});

test('packState omits empty options and zero null rate to keep payload small', () => {
  const packed = packState({
    schema: 'custom', count: 3, format: 'json', seed: 's',
    fields: [{ name: 'w', type: 'word', options: {}, nullRate: 0 }],
  });
  assert.equal(packed.c[0].o, undefined);
  assert.equal(packed.c[0].z, undefined);
});

test('round-trip is stable across two encodes (deterministic serialization)', () => {
  assert.equal(encodeState(sampleState), encodeState(sampleState));
});

test('a decoded preset link generates identical data to the source', () => {
  const src = { schema: 'employee', count: 40, format: 'sql', seed: 'emp', locale: 'es' };
  const back = decodeState(encodeState(src));
  assert.deepEqual(generate(back), generate(src));
});
