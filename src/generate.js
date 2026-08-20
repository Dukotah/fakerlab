// generate.js — orchestrates building a dataset and serializing it. This is the
// public core the UI calls. Everything is deterministic given (seed, schema,
// count, locale, fields): same inputs -> byte-identical output. Pure, no DOM.

import { makeRng } from './rng.js';
import { PRESETS } from './schemas.js';
import { FIELD_TYPES, num, fieldJsType } from './fields.js';
import { DEFAULT_LOCALE } from '../data/corpus.js';

export const MAX_ROWS = 10000;
export const FORMATS = ['json', 'jsonl', 'csv', 'sql', 'ts', 'zod'];

/**
 * Build an array of records.
 *
 * @param {object} opts
 * @param {string} opts.schema   preset id, OR 'custom'
 * @param {Array<{name:string,type:string,options?:object,nullRate?:number}>} [opts.fields]  for schema==='custom'
 * @param {number} opts.count    1..MAX_ROWS
 * @param {string|number} [opts.seed='fakerlab']
 * @param {string} [opts.locale='en-US']
 * @returns {object[]}
 */
export function generate({ schema, fields = [], count, seed = 'fakerlab', locale = DEFAULT_LOCALE }) {
  const n = clampCount(count);
  const rng = makeRng(seed);
  const out = new Array(n);

  if (schema === 'custom') {
    const cols = normalizeCustomFields(fields);
    if (cols.length === 0) {
      throw new Error('Custom schema needs at least one field.');
    }
    for (let i = 0; i < n; i++) {
      // One shared per-record context gives coherence: a name field and an
      // email field in the same record resolve the same person identity.
      const ctx = { locale, identity: null };
      const rec = {};
      for (const col of cols) {
        rec[col.name] = genCell(rng, col, ctx);
      }
      out[i] = rec;
    }
    return out;
  }

  const preset = PRESETS[schema];
  if (!preset) throw new Error(`Unknown schema: ${schema}`);
  for (let i = 0; i < n; i++) out[i] = preset.build(rng, i + 1, { locale });
  return out;
}

/**
 * Generate one custom-field cell, honoring per-field options, a null/blank
 * rate, and shared record context. The rng is always advanced deterministically
 * even when the value is nulled, so the null rate does not desync the stream.
 */
export function genCell(rng, col, ctx) {
  const def = FIELD_TYPES[col.type];
  const value = def.gen(rng, col.options || {}, ctx);
  const rate = clampRate(col.nullRate);
  if (rate > 0 && rng.bool(rate)) return null;
  return value;
}

/** Clamp a null/blank fraction into [0, 1]. */
export function clampRate(v) {
  const r = Number(v);
  if (!Number.isFinite(r) || r <= 0) return 0;
  if (r >= 1) return 1;
  return r;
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
 * Preserves each field's `options` and `nullRate` if present.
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
    const col = { name, type: raw.type };
    if (raw.options && typeof raw.options === 'object') col.options = raw.options;
    if (raw.nullRate !== undefined) col.nullRate = clampRate(raw.nullRate);
    out.push(col);
  }
  return out;
}

// ── Serializers ─────────────────────────────────────────────────────────────

/**
 * @param {object[]} records
 * @param {string} format  one of FORMATS
 * @param {object} [opts]
 * @param {string} [opts.table='records']  table name for SQL / TS / Zod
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
    case 'ts':
      return toTypeScript(records, opts.table || 'records');
    case 'zod':
      return toZod(records, opts.table || 'records');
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

// ── Shape inference (for DDL / TS / Zod) ─────────────────────────────────────

/**
 * Infer a per-column shape from the actual generated records: the JS type of
 * the first non-null value and whether any value in the column was null. This
 * makes exports honest even when a null-rate produced optional columns.
 */
export function inferShape(records) {
  const cols = collectColumns(records);
  const shape = {};
  for (const c of cols) shape[c] = { type: 'string', nullable: false, seen: false };
  for (const r of records) {
    for (const c of cols) {
      const v = r[c];
      if (v === null || v === undefined) {
        shape[c].nullable = true;
        continue;
      }
      if (!shape[c].seen) {
        shape[c].seen = true;
        shape[c].type = jsShapeType(v);
      }
    }
  }
  return { cols, shape };
}

function jsShapeType(v) {
  if (typeof v === 'boolean') return 'boolean';
  if (typeof v === 'number') return Number.isInteger(v) ? 'integer' : 'number';
  if (Array.isArray(v)) return 'array';
  if (v && typeof v === 'object') return 'object';
  return 'string';
}

function sqlColumnType(t) {
  switch (t) {
    case 'boolean': return 'BOOLEAN';
    case 'integer': return 'INTEGER';
    case 'number': return 'NUMERIC';
    default: return 'TEXT';
  }
}

export function toSQL(records, table = 'records') {
  if (records.length === 0) return '';
  const { cols, shape } = inferShape(records);
  const tableIdent = sqlIdent(table);

  // CREATE TABLE DDL so the INSERTs can seed a fresh database.
  const ddlCols = cols.map((c) => {
    const s = shape[c];
    const nn = s.nullable ? '' : ' NOT NULL';
    return `  ${sqlIdent(c)} ${sqlColumnType(s.type)}${nn}`;
  });
  const ddl = `CREATE TABLE ${tableIdent} (\n${ddlCols.join(',\n')}\n);`;

  const colList = cols.map(sqlIdent).join(', ');
  const inserts = records.map((r) => {
    const vals = cols.map((c) => sqlLiteral(r[c])).join(', ');
    return `INSERT INTO ${tableIdent} (${colList}) VALUES (${vals});`;
  });
  return [ddl, '', ...inserts].join('\n');
}

// ── TypeScript / Zod exports ─────────────────────────────────────────────────

/** Convert a table name to a PascalCase type name (fallback: Record). */
export function pascalCase(name) {
  const parts = String(name).replace(/[^A-Za-z0-9]+/g, ' ').replace(/_+/g, ' ').trim().split(/\s+/).filter(Boolean);
  const pascal = parts.map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join('');
  // Strip a trailing plural 's' so "users" -> "User".
  const singular = pascal.replace(/s$/, '') || pascal;
  return /^[A-Za-z_]/.test(singular) ? singular : 'Record';
}

/** A safe TS/Zod object key: bare identifier or a quoted string. */
export function tsKey(name) {
  return /^[A-Za-z_$][\w$]*$/.test(name) ? name : JSON.stringify(name);
}

function tsTypeFor(sampleValue, shapeType) {
  switch (shapeType) {
    case 'boolean': return 'boolean';
    case 'integer':
    case 'number': return 'number';
    case 'array': {
      const el = Array.isArray(sampleValue) && sampleValue.length ? sampleValue[0] : null;
      return `${el === null ? 'unknown' : tsTypeFor(el, jsShapeType(el))}[]`;
    }
    case 'object': return tsInlineObject(sampleValue);
    default: return 'string';
  }
}

function tsInlineObject(obj) {
  if (!obj || typeof obj !== 'object') return 'Record<string, unknown>';
  const entries = Object.entries(obj).map(([k, v]) => `${tsKey(k)}: ${tsTypeFor(v, jsShapeType(v))}`);
  return `{ ${entries.join('; ')} }`;
}

/** Find the first record with a non-null value for a column, for shape hints. */
function firstNonNull(records, col) {
  for (const r of records) {
    if (r[col] !== null && r[col] !== undefined) return r[col];
  }
  return null;
}

export function toTypeScript(records, table = 'records') {
  if (records.length === 0) return '';
  const { cols, shape } = inferShape(records);
  const typeName = pascalCase(table);
  const lines = cols.map((c) => {
    const s = shape[c];
    const sample = firstNonNull(records, c);
    const t = tsTypeFor(sample, s.type);
    const opt = s.nullable ? '?' : '';
    return `  ${tsKey(c)}${opt}: ${t}${s.nullable ? ' | null' : ''};`;
  });
  return `export interface ${typeName} {\n${lines.join('\n')}\n}\n`;
}

function zodTypeFor(sampleValue, shapeType) {
  switch (shapeType) {
    case 'boolean': return 'z.boolean()';
    case 'integer': return 'z.number().int()';
    case 'number': return 'z.number()';
    case 'array': {
      const el = Array.isArray(sampleValue) && sampleValue.length ? sampleValue[0] : null;
      return `z.array(${el === null ? 'z.unknown()' : zodTypeFor(el, jsShapeType(el))})`;
    }
    case 'object': return zodInlineObject(sampleValue);
    default: return 'z.string()';
  }
}

function zodInlineObject(obj) {
  if (!obj || typeof obj !== 'object') return 'z.record(z.unknown())';
  const entries = Object.entries(obj).map(([k, v]) => `${tsKey(k)}: ${zodTypeFor(v, jsShapeType(v))}`);
  return `z.object({ ${entries.join(', ')} })`;
}

export function toZod(records, table = 'records') {
  if (records.length === 0) return '';
  const { cols, shape } = inferShape(records);
  const typeName = pascalCase(table);
  const schemaName = typeName.charAt(0).toLowerCase() + typeName.slice(1) + 'Schema';
  const lines = cols.map((c) => {
    const s = shape[c];
    const sample = firstNonNull(records, c);
    let t = zodTypeFor(sample, s.type);
    if (s.nullable) t += '.nullable()';
    return `  ${tsKey(c)}: ${t},`;
  });
  return `import { z } from 'zod';\n\nexport const ${schemaName} = z.object({\n${lines.join('\n')}\n});\n\nexport type ${typeName} = z.infer<typeof ${schemaName}>;\n`;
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
    case 'ts':
      return { ext: 'ts', mime: 'text/typescript' };
    case 'zod':
      return { ext: 'ts', mime: 'text/typescript' };
    default:
      return { ext: 'txt', mime: 'text/plain' };
  }
}

/** Convenience: generate + serialize in one call. */
export function generateSerialized(opts, format, serOpts) {
  return serialize(generate(opts), format, serOpts);
}
