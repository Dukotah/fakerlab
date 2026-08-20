// app.js — thin DOM glue. Every bit of generation logic lives in the pure
// modules it imports; this file only reads inputs, calls the core, and paints
// results. Values are only ever inserted via textContent, never innerHTML, so
// there is no XSS surface from custom field names.

import { PRESETS, PRESET_IDS } from './schemas.js';
import { FIELD_TYPES } from './fields.js';
import { LOCALES, LOCALE_IDS, DEFAULT_LOCALE } from '../data/corpus.js';
import {
  generate, serialize, clampCount, clampRate, formatMeta, MAX_ROWS, FORMATS,
} from './generate.js';
import { encodeState, decodeState } from './share.js';

const $ = (id) => document.getElementById(id);
const LS_KEY = 'fakerlab.customSchema.v2';

const state = {
  schema: 'user',
  count: 10,
  format: 'json',
  seed: 'fakerlab',
  locale: DEFAULT_LOCALE,
  fields: [
    { name: 'id', type: 'uuid', options: {}, nullRate: 0 },
    { name: 'name', type: 'fullName', options: {}, nullRate: 0 },
    { name: 'email', type: 'email', options: {}, nullRate: 0 },
  ],
  records: [],
};

// ── Build the preset picker ──────────────────────────────────────────────────
function renderPresets() {
  const host = $('presets');
  host.textContent = '';
  const ids = [...PRESET_IDS, 'custom'];
  for (const id of ids) {
    const label = document.createElement('label');
    label.className = 'preset' + (state.schema === id ? ' selected' : '');
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'preset';
    input.value = id;
    input.checked = state.schema === id;
    input.addEventListener('change', () => {
      state.schema = id;
      renderPresets();
      $('custom-panel').hidden = id !== 'custom';
      run();
    });
    const name = document.createElement('div');
    name.className = 'p-name';
    name.textContent = id === 'custom' ? 'Custom' : PRESETS[id].label;
    const desc = document.createElement('div');
    desc.className = 'p-desc';
    desc.textContent = id === 'custom'
      ? 'Mix and match any fields, with per-field options'
      : PRESETS[id].description;
    label.append(input, name, desc);
    host.append(label);
  }
}

// ── Locale picker ────────────────────────────────────────────────────────────
function renderLocales() {
  const sel = $('locale');
  if (!sel) return;
  sel.textContent = '';
  for (const id of LOCALE_IDS) {
    const opt = document.createElement('option');
    opt.value = id;
    opt.textContent = LOCALES[id].label;
    if (id === state.locale) opt.selected = true;
    sel.append(opt);
  }
}

// ── Format segmented control ─────────────────────────────────────────────────
function renderFormats() {
  const host = $('formats');
  host.textContent = '';
  const names = { json: 'JSON', jsonl: 'JSON Lines', csv: 'CSV', sql: 'SQL', ts: 'TypeScript', zod: 'Zod' };
  for (const fmt of FORMATS) {
    const label = document.createElement('label');
    label.className = state.format === fmt ? 'selected' : '';
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'format';
    input.value = fmt;
    input.checked = state.format === fmt;
    input.addEventListener('change', () => {
      state.format = fmt;
      renderFormats();
      paint();
      syncHash();
    });
    label.append(input, document.createTextNode(names[fmt]));
    host.append(label);
  }
}

// ── Custom field builder ─────────────────────────────────────────────────────
function ensureFieldDefaults(field) {
  if (!field.options) field.options = {};
  if (field.nullRate === undefined) field.nullRate = 0;
  return field;
}

function renderCustomFields() {
  const host = $('custom-fields');
  host.textContent = '';
  state.fields.forEach((field, idx) => {
    ensureFieldDefaults(field);
    const row = document.createElement('div');
    row.className = 'custom-row';

    const top = document.createElement('div');
    top.className = 'custom-row-top';

    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.value = field.name;
    nameInput.setAttribute('aria-label', 'Field name');
    nameInput.placeholder = 'field name';
    nameInput.addEventListener('input', () => {
      state.fields[idx].name = nameInput.value;
    });
    nameInput.addEventListener('change', () => { run(); });

    const typeSelect = document.createElement('select');
    typeSelect.setAttribute('aria-label', 'Field type');
    for (const [key, def] of Object.entries(FIELD_TYPES)) {
      const opt = document.createElement('option');
      opt.value = key;
      opt.textContent = def.label;
      if (key === field.type) opt.selected = true;
      typeSelect.append(opt);
    }
    typeSelect.addEventListener('change', () => {
      state.fields[idx].type = typeSelect.value;
      state.fields[idx].options = {}; // reset options for the new type
      renderCustomFields();
      run();
    });

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'icon-btn';
    del.textContent = 'Remove';
    del.setAttribute('aria-label', `Remove field ${field.name}`);
    del.addEventListener('click', () => {
      state.fields.splice(idx, 1);
      renderCustomFields();
      run();
    });

    top.append(nameInput, typeSelect, del);
    row.append(top);

    // Per-field options + null rate.
    const opts = document.createElement('div');
    opts.className = 'custom-opts';
    const def = FIELD_TYPES[field.type];
    if (def && def.options) {
      for (const o of def.options) {
        const wrap = document.createElement('label');
        wrap.className = 'opt';
        const cap = document.createElement('span');
        cap.textContent = o.label;
        const inp = document.createElement('input');
        inp.type = o.kind === 'number' ? 'number' : 'text';
        inp.value = field.options[o.key] !== undefined ? field.options[o.key] : o.default;
        inp.setAttribute('aria-label', `${field.name} ${o.label}`);
        if (o.kind === 'enumList') inp.placeholder = 'a,b,c';
        inp.addEventListener('change', () => {
          state.fields[idx].options[o.key] = inp.value;
          run();
        });
        wrap.append(cap, inp);
        opts.append(wrap);
      }
    }

    // Null / blank rate (every field).
    const nullWrap = document.createElement('label');
    nullWrap.className = 'opt';
    const nullCap = document.createElement('span');
    nullCap.textContent = 'Blank %';
    const nullInp = document.createElement('input');
    nullInp.type = 'number';
    nullInp.min = '0';
    nullInp.max = '100';
    nullInp.step = '5';
    nullInp.value = String(Math.round((field.nullRate || 0) * 100));
    nullInp.setAttribute('aria-label', `${field.name} blank percent`);
    nullInp.addEventListener('change', () => {
      const pct = Number(nullInp.value);
      state.fields[idx].nullRate = clampRate((Number.isFinite(pct) ? pct : 0) / 100);
      run();
    });
    nullWrap.append(nullCap, nullInp);
    opts.append(nullWrap);

    row.append(opts);
    host.append(row);
  });
}

function addCustomField() {
  state.fields.push({ name: `field_${state.fields.length + 1}`, type: 'word', options: {}, nullRate: 0 });
  renderCustomFields();
  run();
}

// ── Generate + paint ─────────────────────────────────────────────────────────
function run() {
  $('error').textContent = '';
  const count = clampCount($('count').value);
  state.count = count;
  state.seed = $('seed').value || 'fakerlab';
  if ($('locale')) state.locale = $('locale').value || DEFAULT_LOCALE;
  try {
    state.records = generate({
      schema: state.schema,
      fields: state.fields,
      count,
      seed: state.seed,
      locale: state.locale,
    });
  } catch (err) {
    state.records = [];
    $('error').textContent = err.message;
  }
  persistCustom();
  paint();
  syncHash();
}

function paint() {
  const out = $('output');
  const badge = $('count-badge');
  if (state.records.length === 0) {
    out.textContent = '';
    out.classList.add('empty');
    out.textContent = 'Nothing to show yet — pick a schema and generate.';
    badge.textContent = '';
    return;
  }
  out.classList.remove('empty');
  const table = state.schema === 'custom' ? 'records' : state.schema;
  const text = serialize(state.records, state.format, { table });
  // Cap what we render to keep the DOM snappy on 10k rows; download is full.
  const MAX_PREVIEW = 200000;
  out.textContent = text.length > MAX_PREVIEW
    ? text.slice(0, MAX_PREVIEW) + `\n\n… preview truncated (${state.records.length} records). Download for the full dataset.`
    : text;
  badge.textContent = `${state.records.length} record${state.records.length === 1 ? '' : 's'}`;
}

// ── Copy + download + share ──────────────────────────────────────────────────
function currentText() {
  const table = state.schema === 'custom' ? 'records' : state.schema;
  return serialize(state.records, state.format, { table });
}

async function writeClipboard(text, okMsg) {
  try {
    await navigator.clipboard.writeText(text);
    toast(okMsg);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.append(ta);
    ta.select();
    try { document.execCommand('copy'); toast(okMsg); } catch { toast('Copy failed'); }
    ta.remove();
  }
}

async function copyOutput() {
  if (state.records.length === 0) return;
  await writeClipboard(currentText(), 'Copied to clipboard');
}

async function copyShareLink() {
  const hash = encodeState(state);
  const base = location.href.split('#')[0];
  const link = `${base}#${hash}`;
  // Reflect it into the address bar too, so a manual copy works.
  history.replaceState(null, '', `#${hash}`);
  await writeClipboard(link, 'Share link copied — same seed, schema & fields');
}

/** A short, human-readable hash of the seed for filenames. */
function seedTag(seed) {
  let h = 0;
  const s = String(seed);
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36).slice(0, 6);
}

function downloadOutput() {
  if (state.records.length === 0) return;
  const meta = formatMeta(state.format);
  const blob = new Blob([currentText()], { type: meta.mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const base = state.schema === 'custom' ? 'records' : state.schema;
  a.download = `${base}-seed-${seedTag(state.seed)}-${state.records.length}.${meta.ext}`;
  document.body.append(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  toast(`Downloaded ${a.download}`);
}

// ── Share-state hash sync + persistence ──────────────────────────────────────
let hashTimer;
function syncHash() {
  // Debounced so typing does not thrash history.
  clearTimeout(hashTimer);
  hashTimer = setTimeout(() => {
    try {
      const hash = encodeState(state);
      history.replaceState(null, '', `#${hash}`);
    } catch { /* ignore */ }
  }, 250);
}

function persistCustom() {
  if (state.schema !== 'custom') return;
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(state.fields));
  } catch { /* storage may be unavailable */ }
}

function restoreCustom() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return;
    const fields = JSON.parse(raw);
    if (Array.isArray(fields) && fields.length) {
      state.fields = fields.map(ensureFieldDefaults);
    }
  } catch { /* ignore */ }
}

/** Hydrate from the URL hash if present; returns true if it applied. */
function hydrateFromHash() {
  const decoded = decodeState(location.hash);
  if (!decoded) return false;
  state.schema = decoded.schema || state.schema;
  state.count = decoded.count || state.count;
  state.format = FORMATS.includes(decoded.format) ? decoded.format : state.format;
  state.seed = decoded.seed || state.seed;
  if (decoded.locale && LOCALES[decoded.locale]) state.locale = decoded.locale;
  if (Array.isArray(decoded.fields) && decoded.fields.length) {
    state.fields = decoded.fields.map(ensureFieldDefaults);
  }
  return true;
}

let toastTimer;
function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 1800);
}

// ── Wire up ──────────────────────────────────────────────────────────────────
function init() {
  restoreCustom();
  const fromHash = hydrateFromHash();

  $('count').max = String(MAX_ROWS);
  $('count').value = String(state.count);
  $('seed').value = state.seed;

  renderPresets();
  renderLocales();
  renderFormats();
  renderCustomFields();
  $('custom-panel').hidden = state.schema !== 'custom';

  $('count').addEventListener('change', run);
  $('seed').addEventListener('change', run);
  if ($('locale')) $('locale').addEventListener('change', run);
  $('reseed').addEventListener('click', () => {
    $('seed').value = Math.random().toString(36).slice(2, 10);
    run();
  });
  $('generate').addEventListener('click', run);
  $('add-field').addEventListener('click', addCustomField);
  $('copy').addEventListener('click', copyOutput);
  $('download').addEventListener('click', downloadOutput);
  if ($('share')) $('share').addEventListener('click', copyShareLink);

  run();
  void fromHash;
}

init();
