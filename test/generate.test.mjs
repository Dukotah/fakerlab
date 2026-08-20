import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  generate, serialize, clampCount, normalizeCustomFields, toCSV, toSQL,
  csvCell, sqlLiteral, sqlIdent, collectColumns, formatMeta, generateSerialized,
  MAX_ROWS, FORMATS,
} from '../src/generate.js';

test('generate returns the requested number of records', () => {
  assert.equal(generate({ schema: 'user', count: 10 }).length, 10);
  assert.equal(generate({ schema: 'product', count: 1 }).length, 1);
});

test('generate is deterministic per seed', () => {
  const a = generate({ schema: 'user', count: 5, seed: 'z' });
  const b = generate({ schema: 'user', count: 5, seed: 'z' });
  assert.deepEqual(a, b);
});

test('different seeds produce different data', () => {
  const a = generate({ schema: 'user', count: 5, seed: 'a' });
  const b = generate({ schema: 'user', count: 5, seed: 'b' });
  assert.notDeepEqual(a, b);
});

test('generate ids are sequential 1..n', () => {
  const recs = generate({ schema: 'product', count: 6 });
  assert.deepEqual(recs.map((r) => r.id), [1, 2, 3, 4, 5, 6]);
});

test('unknown schema throws', () => {
  assert.throws(() => generate({ schema: 'nope', count: 1 }), /Unknown schema/);
});

test('clampCount bounds the range', () => {
  assert.equal(clampCount(0), 1);
  assert.equal(clampCount(-5), 1);
  assert.equal(clampCount(1.9), 1);
  assert.equal(clampCount(50), 50);
  assert.equal(clampCount(999999), MAX_ROWS);
  assert.equal(clampCount(NaN), 1);
  assert.equal(clampCount('12'), 12);
});

test('generate clamps huge counts to MAX_ROWS', () => {
  assert.equal(generate({ schema: 'user', count: 999999 }).length, MAX_ROWS);
});

test('custom schema builds requested fields', () => {
  const recs = generate({
    schema: 'custom',
    count: 3,
    fields: [
      { name: 'id', type: 'uuid' },
      { name: 'email', type: 'email' },
      { name: 'age', type: 'integer' },
    ],
  });
  assert.equal(recs.length, 3);
  for (const r of recs) {
    assert.deepEqual(Object.keys(r), ['id', 'email', 'age']);
    assert.match(r.email, /@/);
  }
});

test('custom schema with no valid fields throws', () => {
  assert.throws(() => generate({ schema: 'custom', count: 2, fields: [] }), /at least one field/);
  assert.throws(() => generate({ schema: 'custom', count: 2, fields: [{ type: 'bogus' }] }), /at least one field/);
});

test('normalizeCustomFields drops unknown types', () => {
  const out = normalizeCustomFields([
    { name: 'a', type: 'email' },
    { name: 'b', type: 'not-real' },
    { name: 'c', type: 'uuid' },
  ]);
  assert.deepEqual(out.map((c) => c.type), ['email', 'uuid']);
});

test('normalizeCustomFields de-duplicates names', () => {
  const out = normalizeCustomFields([
    { name: 'x', type: 'email' },
    { name: 'x', type: 'uuid' },
    { name: 'x', type: 'city' },
  ]);
  assert.deepEqual(out.map((c) => c.name), ['x', 'x_2', 'x_3']);
});

test('normalizeCustomFields falls back to type as name', () => {
  const out = normalizeCustomFields([{ type: 'email' }, { name: '', type: 'city' }]);
  assert.deepEqual(out.map((c) => c.name), ['email', 'city']);
});

// ── serialize / formats ─────────────────────────────────────────────────────

test('FORMATS list is stable', () => {
  assert.deepEqual(FORMATS, ['json', 'jsonl', 'csv', 'sql', 'ts', 'zod']);
});

test('json serialize round-trips', () => {
  const recs = generate({ schema: 'user', count: 4, seed: 'j' });
  const out = serialize(recs, 'json');
  assert.deepEqual(JSON.parse(out), recs);
});

test('jsonl produces one JSON object per line', () => {
  const recs = generate({ schema: 'product', count: 3, seed: 'l' });
  const out = serialize(recs, 'jsonl');
  const lines = out.split('\n');
  assert.equal(lines.length, 3);
  for (let i = 0; i < 3; i++) assert.deepEqual(JSON.parse(lines[i]), recs[i]);
});

test('unknown format throws', () => {
  assert.throws(() => serialize([], 'yaml'), /Unknown format/);
});

test('collectColumns unions keys in first-seen order', () => {
  const cols = collectColumns([{ a: 1, b: 2 }, { b: 3, c: 4 }]);
  assert.deepEqual(cols, ['a', 'b', 'c']);
});

test('csvCell quotes commas, quotes and newlines', () => {
  assert.equal(csvCell('plain'), 'plain');
  assert.equal(csvCell('a,b'), '"a,b"');
  assert.equal(csvCell('say "hi"'), '"say ""hi"""');
  assert.equal(csvCell('line\nbreak'), '"line\nbreak"');
  assert.equal(csvCell(null), '');
  assert.equal(csvCell(undefined), '');
});

test('csvCell serializes objects as JSON', () => {
  assert.equal(csvCell({ x: 1 }), '"{""x"":1}"');
});

test('toCSV has a header plus one row per record', () => {
  const recs = [{ id: 1, name: 'Ada' }, { id: 2, name: 'Bo' }];
  const csv = toCSV(recs);
  const lines = csv.split('\n');
  assert.equal(lines[0], 'id,name');
  assert.equal(lines.length, 3);
  assert.equal(lines[1], '1,Ada');
});

test('toCSV of empty array is empty string', () => {
  assert.equal(toCSV([]), '');
});

test('sqlLiteral renders types correctly', () => {
  assert.equal(sqlLiteral(null), 'NULL');
  assert.equal(sqlLiteral(undefined), 'NULL');
  assert.equal(sqlLiteral(true), 'TRUE');
  assert.equal(sqlLiteral(false), 'FALSE');
  assert.equal(sqlLiteral(42), '42');
  assert.equal(sqlLiteral(3.5), '3.5');
  assert.equal(sqlLiteral("O'Brien"), "'O''Brien'");
  assert.equal(sqlLiteral({ a: 1 }), `'{"a":1}'`);
});

test('toSQL emits CREATE TABLE DDL then one INSERT per record with quoted table', () => {
  const recs = [{ id: 1, name: "O'Neil" }];
  const sql = toSQL(recs, 'users');
  // DDL first (so the dump can seed a fresh DB), then the INSERT.
  assert.match(sql, /^CREATE TABLE "users" \(/);
  assert.match(sql, /"id" INTEGER NOT NULL/);
  assert.match(sql, /"name" TEXT NOT NULL/);
  assert.ok(sql.includes(`INSERT INTO "users" ("id", "name") VALUES (1, 'O''Neil');`));
  // The INSERT still comes after the DDL.
  assert.ok(sql.indexOf('CREATE TABLE') < sql.indexOf('INSERT INTO'));
});

test('sqlIdent escapes embedded double-quotes by doubling them', () => {
  assert.equal(sqlIdent('name'), '"name"');
  assert.equal(sqlIdent('weird"col'), '"weird""col"');
  assert.equal(sqlIdent('a"b"c'), '"a""b""c"');
});

test('toSQL escapes a custom column name containing a double-quote (reachable via custom fields)', () => {
  const recs = generate({ schema: 'custom', count: 1, seed: 'z', fields: [{ name: 'weird"col', type: 'word' }] });
  const sql = serialize(recs, 'sql', { table: 'records' });
  // The identifier must be safely quoted, not naively `"weird"col"`.
  assert.match(sql, /"weird""col"/);
  assert.ok(!/\("weird"col"\)/.test(sql), 'unescaped identifier leaked into SQL');
});

test('toSQL escapes a table name containing a double-quote', () => {
  const sql = toSQL([{ id: 1 }], 'my"tbl');
  assert.match(sql, /INSERT INTO "my""tbl"/);
});

test('sqlLiteral quotes non-finite numbers instead of emitting invalid SQL', () => {
  assert.equal(sqlLiteral(Infinity), "'Infinity'");
  assert.equal(sqlLiteral(-Infinity), "'-Infinity'");
  assert.equal(sqlLiteral(NaN), "'NaN'");
  // finite numbers stay bare
  assert.equal(sqlLiteral(42), '42');
  assert.equal(sqlLiteral(0), '0');
});

test('toSQL default table name', () => {
  const sql = toSQL([{ id: 1 }]);
  assert.match(sql, /INSERT INTO "records"/);
});

test('serialize sql routes through toSQL', () => {
  const out = serialize([{ id: 1 }], 'sql', { table: 't' });
  assert.match(out, /INSERT INTO "t"/);
});

test('formatMeta returns ext and mime for each format', () => {
  for (const fmt of FORMATS) {
    const m = formatMeta(fmt);
    assert.ok(m.ext && m.mime);
  }
  assert.equal(formatMeta('json').ext, 'json');
  assert.equal(formatMeta('csv').mime, 'text/csv');
  assert.equal(formatMeta('weird').ext, 'txt');
});

test('generateSerialized combines both steps', () => {
  const out = generateSerialized({ schema: 'user', count: 2, seed: 's' }, 'json');
  assert.equal(JSON.parse(out).length, 2);
});

test('csv of a preset includes nested address as JSON in a quoted cell', () => {
  const csv = serialize(generate({ schema: 'user', count: 1, seed: 'c' }), 'csv');
  const header = csv.split('\n')[0];
  assert.ok(header.includes('address'));
  assert.match(csv, /"\{""street""/);
});

test('every preset serializes to all formats without throwing', () => {
  for (const schema of ['user', 'product', 'order', 'blog', 'employee']) {
    const recs = generate({ schema, count: 3, seed: 'all' });
    for (const fmt of FORMATS) {
      const out = serialize(recs, fmt, { table: schema });
      assert.ok(typeof out === 'string' && out.length > 0, `${schema}/${fmt} empty`);
    }
  }
});
