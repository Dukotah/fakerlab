// generate.js — orchestrates building a dataset and serializing it. This is the
// public core the UI calls. Everything is deterministic given (seed, schema,
// count): same inputs -> byte-identical output. Pure, no DOM.

import { makeRng } from './rng.js';
import { PRESETS } from './schemas.js';
import { FIELD_TYPES } from './fields.js';

export const MAX_ROWS = 10000;
export const FORMATS = ['json', 'jsonl', 'csv', 'sql'];

/**
 * Build an array of records.
 *
 * @param {object} opts
 * @param {string} opts.schema   preset id, OR 'custom'
 * @param {Array<{name:string,type:string}>} [opts.fields]  for schema==='custom'
 * @param {number} opts.count    1..MAX_ROWS
 * @param {string|number} [opts.seed='fakerlab']
 * @returns {object[]}
 */
export function generate({ schema, fields = [], count, seed = 'fakerlab' }) {
  const n = clampCount(count);
  const rng = makeRng(seed);
  const out = new Array(n);

  if (schema === 'custom') {
    const cols = normalizeCustomFields(fields);
    if (cols.length === 0) {
      throw new Error('Custom schema needs at least one field.');
    }
    for (let i = 0; i < n; i++) {
      const rec = {};
      for (const col of cols) rec[col.name] = FIELD_TYPES[col.type].gen(rng);
      out[i] = rec;
    }
    return out;
  }

  const preset = PRESETS[schema];
  if (!preset) throw new Error(`Unknown schema: ${schema}`);
  for (let i = 0; i < n; i++) out[i] = preset.build(rng, i + 1);
  return out;
}

/** Clamp a requested row count into the allowed range. */
export function clampCount(count) {
  const c = Math.floor(Number(count));
  if (!Number.isFinite(c) || c < 1) return 1;
  if (c > MAX_ROWS) return MAX_ROWS;
  return c;
}

/**
 * Validate + de-duplicate custom field definitions.
 * Drops unknown types and unnamed fields; makes duplicate names unique.
 */
export function normalizeCustomFields(fields) {
  const seen = new Map();
  const out = [];
  for (const raw of fields || []) {
    if (!raw || !raw.type || !FIELD_TYPES[raw.type]) continue;
    let name = String(raw.name || raw.type).trim();
    if (!name) name = raw.type;
    // ensure a valid-ish key and uniqueness
    const base = name;
    let k = 1;
    while (seen.has(name)) name = `${base}_${++k}`;
    seen.set(name, true);
    out.push({ name, type: raw.type });
  }
  return out;
}

// ── Serializers ─────────────────────────────────────────────────────────────

/**
 * @param {object[]} records
 * @param {string} format  one of FORMATS
 * @param {object} [opts]
 * @param {string} [opts.table='records']  table name for SQL
 * @param {number} [opts.indent=2]         JSON indent
 * @returns {string}
 */
export function serialize(records, format, opts = {}) {
  switch (format) {
    case 'json':
      return JSON.stringify(records, null, opts.indent ?? 2);
    case 'jsonl':
      return records.map((r) => JSON.stringify(r)).join('\n');
    case 'csv':
      return toCSV(records);
    case 'sql':
      return toSQL(records, opts.table || 'records');
    default:
      throw new Error(`Unknown format: ${format}`);
  }
}

/** Collect the union of top-level keys across all records, preserving order. */
export function collectColumns(records) {
  const cols = [];
  const seen = new Set();
  for (const r of records) {
    for (const k of Object.keys(r)) {
      if (!seen.has(k)) {
        seen.add(k);
        cols.push(k);
      }
    }
  }
  return cols;
}

/** Serialize one cell for CSV: nested values become JSON, quotes escaped. */
export function csvCell(value) {
  let s;
  if (value === null || value === undefined) s = '';
  else if (typeof value === 'object') s = JSON.stringify(value);
  else s = String(value);
  if (/[",\n\r]/.test(s)) {
    s = '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}

export function toCSV(records) {
  if (records.length === 0) return '';
  const cols = collectColumns(records);
  const header = cols.map(csvCell).join(',');
  const rows = records.map((r) => cols.map((c) => csvCell(r[c])).join(','));
  return [header, ...rows].join('\n');
}

/** Serialize a value as a SQL literal. */
export function sqlLiteral(value) {
  if (value === null || value === undefined) return 'NULL';
  if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
  // Only finite numbers are valid SQL numeric literals; Infinity/NaN would
  // emit invalid SQL, so fall through and quote them as strings instead.
  if (typeof value === 'number') {
    return Number.isFinite(value) ? String(value) : `'${String(value)}'`;
  }
  const s = typeof value === 'object' ? JSON.stringify(value) : String(value);
  return `'${s.replace(/'/g, "''")}'`;
}

/**
 * Quote a SQL identifier (table or column name), escaping any embedded
 * double-quotes by doubling them, per the SQL standard. This keeps a custom
 * field name like `weird"col` from breaking (or injecting into) the statement.
 */
export function sqlIdent(name) {
  return `"${String(name).replace(/"/g, '""')}"`;
}

export function toSQL(records, table = 'records') {
  if (records.length === 0) return '';
  const cols = collectColumns(records);
  const colList = cols.map(sqlIdent).join(', ');
  const tableIdent = sqlIdent(table);
  const lines = records.map((r) => {
    const vals = cols.map((c) => sqlLiteral(r[c])).join(', ');
    return `INSERT INTO ${tableIdent} (${colList}) VALUES (${vals});`;
  });
  return lines.join('\n');
}

/** MIME type + file extension for a format, for download UX. */
export function formatMeta(format) {
  switch (format) {
    case 'json':
      return { ext: 'json', mime: 'application/json' };
    case 'jsonl':
      return { ext: 'jsonl', mime: 'application/x-ndjson' };
    case 'csv':
      return { ext: 'csv', mime: 'text/csv' };
    case 'sql':
      return { ext: 'sql', mime: 'application/sql' };
    default:
      return { ext: 'txt', mime: 'text/plain' };
  }
}

/** Convenience: generate + serialize in one call. */
export function generateSerialized(opts, format, serOpts) {
  return serialize(generate(opts), format, serOpts);
}
