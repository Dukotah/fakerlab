import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  generate, serialize, toTypeScript, toZod, toSQL, inferShape,
  pascalCase, tsKey, formatMeta, FORMATS,
} from '../src/generate.js';

// ── inferShape ───────────────────────────────────────────────────────────────

test('inferShape detects types and nullability from real records', () => {
  const { cols, shape } = inferShape([
    { id: 1, name: 'Ada', score: 3.5, ok: true, tags: ['a'], nick: null },
    { id: 2, name: 'Bo', score: 4.0, ok: false, tags: ['b'], nick: 'x' },
  ]);
  assert.deepEqual(cols, ['id', 'name', 'score', 'ok', 'tags', 'nick']);
  assert.equal(shape.id.type, 'integer');
  assert.equal(shape.name.type, 'string');
  assert.equal(shape.score.type, 'number');
  assert.equal(shape.ok.type, 'boolean');
  assert.equal(shape.tags.type, 'array');
  assert.equal(shape.nick.nullable, true);
  assert.equal(shape.name.nullable, false);
});

// ── TypeScript ───────────────────────────────────────────────────────────────

test('toTypeScript emits an interface with the right field types', () => {
  const ts = toTypeScript([{ id: 1, name: 'Ada', active: true, score: 2.5 }], 'users');
  assert.match(ts, /export interface User \{/);
  assert.match(ts, /id: number;/);
  assert.match(ts, /name: string;/);
  assert.match(ts, /active: boolean;/);
  assert.match(ts, /score: number;/);
});

test('toTypeScript marks nullable fields optional and | null', () => {
  const ts = toTypeScript([{ a: 1, b: null }, { a: 2, b: 'x' }], 'row');
  assert.match(ts, /b\?: string \| null;/);
});

test('toTypeScript renders nested objects and arrays', () => {
  const ts = toTypeScript([{ addr: { city: 'X', zip: '1' }, tags: ['a', 'b'] }], 'thing');
  assert.match(ts, /addr: \{ city: string; zip: string \};/);
  assert.match(ts, /tags: string\[\];/);
});

test('toTypeScript quotes non-identifier keys', () => {
  const ts = toTypeScript([{ 'weird-key': 1 }], 'x');
  assert.match(ts, /"weird-key": number;/);
});

test('a user preset produces valid-looking TS interface', () => {
  const recs = generate({ schema: 'user', count: 3, seed: 'ts' });
  const ts = serialize(recs, 'ts', { table: 'user' });
  assert.match(ts, /export interface User \{/);
  assert.match(ts, /email: string;/);
  assert.match(ts, /address: \{/);
});

// ── Zod ──────────────────────────────────────────────────────────────────────

test('toZod emits a schema and inferred type', () => {
  const zod = toZod([{ id: 1, name: 'Ada', active: true }], 'users');
  assert.match(zod, /import \{ z \} from 'zod';/);
  assert.match(zod, /export const userSchema = z\.object\(\{/);
  assert.match(zod, /id: z\.number\(\)\.int\(\)/);
  assert.match(zod, /name: z\.string\(\)/);
  assert.match(zod, /active: z\.boolean\(\)/);
  assert.match(zod, /export type User = z\.infer<typeof userSchema>;/);
});

test('toZod marks nullable fields', () => {
  const zod = toZod([{ a: 1, b: null }, { a: 2, b: 'x' }], 'row');
  assert.match(zod, /b: z\.string\(\)\.nullable\(\)/);
});

test('toZod handles nested objects and arrays', () => {
  const zod = toZod([{ addr: { city: 'X' }, tags: ['a'] }], 'thing');
  assert.match(zod, /addr: z\.object\(\{ city: z\.string\(\) \}\)/);
  assert.match(zod, /tags: z\.array\(z\.string\(\)\)/);
});

// ── SQL DDL ──────────────────────────────────────────────────────────────────

test('toSQL prepends CREATE TABLE with inferred column types', () => {
  const sql = toSQL([{ id: 1, name: 'Ada', active: true, price: 9.9 }], 'products');
  assert.match(sql, /CREATE TABLE "products" \(/);
  assert.match(sql, /"id" INTEGER NOT NULL/);
  assert.match(sql, /"name" TEXT NOT NULL/);
  assert.match(sql, /"active" BOOLEAN NOT NULL/);
  assert.match(sql, /"price" NUMERIC NOT NULL/);
  assert.match(sql, /INSERT INTO "products"/);
});

test('toSQL marks nullable columns without NOT NULL', () => {
  const sql = toSQL([{ a: 1, b: null }, { a: 2, b: 'x' }], 't');
  assert.match(sql, /"a" INTEGER NOT NULL/);
  assert.match(sql, /"b" TEXT(?!\s+NOT NULL)/);
  assert.ok(!/"b" TEXT NOT NULL/.test(sql));
});

// ── helpers ──────────────────────────────────────────────────────────────────

test('pascalCase singularizes and pascalizes table names', () => {
  assert.equal(pascalCase('users'), 'User');
  assert.equal(pascalCase('blog_posts'), 'BlogPost');
  assert.equal(pascalCase('records'), 'Record');
  assert.equal(pascalCase('order'), 'Order');
});

test('tsKey leaves valid identifiers bare and quotes the rest', () => {
  assert.equal(tsKey('name'), 'name');
  assert.equal(tsKey('_id'), '_id');
  assert.equal(tsKey('weird-key'), '"weird-key"');
  assert.equal(tsKey('1st'), '"1st"');
});

test('formatMeta covers ts and zod', () => {
  assert.equal(formatMeta('ts').ext, 'ts');
  assert.equal(formatMeta('zod').ext, 'ts');
  assert.match(formatMeta('ts').mime, /typescript/);
});

test('every format serializes a preset without throwing', () => {
  const recs = generate({ schema: 'product', count: 2, seed: 'all' });
  for (const fmt of FORMATS) {
    const out = serialize(recs, fmt, { table: 'product' });
    assert.ok(typeof out === 'string' && out.length > 0, `${fmt} empty`);
  }
});

test('custom schema exports produce a matching TS type', () => {
  const opts = {
    schema: 'custom', count: 3, seed: 'ct',
    fields: [
      { name: 'id', type: 'uuid' },
      { name: 'age', type: 'integer', options: { min: 1, max: 9 } },
      { name: 'plan', type: 'enum', options: { values: 'free,pro' } },
      { name: 'nickname', type: 'word', nullRate: 1 },
    ],
  };
  const recs = generate(opts);
  const ts = serialize(recs, 'ts', { table: 'account' });
  assert.match(ts, /export interface Account \{/);
  assert.match(ts, /id: string;/);
  assert.match(ts, /age: number;/);
  assert.match(ts, /plan: string;/);
  // nickname was fully nulled, so it should be optional | null.
  assert.match(ts, /nickname\?: string \| null;/);
});
