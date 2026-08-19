// app.js — thin DOM glue. Every bit of generation logic lives in the pure
// modules it imports; this file only reads inputs, calls the core, and paints
// results. Values are only ever inserted via textContent, never innerHTML, so
// there is no XSS surface from custom field names.

import { PRESETS, PRESET_IDS } from './schemas.js';
import { FIELD_TYPES } from './fields.js';
import {
  generate, serialize, clampCount, formatMeta, MAX_ROWS, FORMATS,
} from './generate.js';

const $ = (id) => document.getElementById(id);

const state = {
  schema: 'user',
  count: 10,
  format: 'json',
  seed: 'fakerlab',
  fields: [
    { name: 'id', type: 'uuid' },
    { name: 'name', type: 'fullName' },
    { name: 'email', type: 'email' },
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
      ? 'Mix and match any fields you want'
      : PRESETS[id].description;
    label.append(input, name, desc);
    host.append(label);
  }
}

// ── Format segmented control ─────────────────────────────────────────────────
function renderFormats() {
  const host = $('formats');
  host.textContent = '';
  const names = { json: 'JSON', jsonl: 'JSON Lines', csv: 'CSV', sql: 'SQL' };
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
    });
    label.append(input, document.createTextNode(names[fmt]));
    host.append(label);
  }
}

// ── Custom field builder ─────────────────────────────────────────────────────
function renderCustomFields() {
  const host = $('custom-fields');
  host.textContent = '';
  state.fields.forEach((field, idx) => {
    const row = document.createElement('div');
    row.className = 'custom-row';

    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.value = field.name;
    nameInput.setAttribute('aria-label', 'Field name');
    nameInput.placeholder = 'field name';
    nameInput.addEventListener('input', () => {
      state.fields[idx].name = nameInput.value;
    });
    nameInput.addEventListener('change', run);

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

    row.append(nameInput, typeSelect, del);
    host.append(row);
  });
}

function addCustomField() {
  state.fields.push({ name: `field_${state.fields.length + 1}`, type: 'word' });
  renderCustomFields();
  run();
}

// ── Generate + paint ─────────────────────────────────────────────────────────
function run() {
  $('error').textContent = '';
  const count = clampCount($('count').value);
  state.count = count;
  state.seed = $('seed').value || 'fakerlab';
  try {
    state.records = generate({
      schema: state.schema,
      fields: state.fields,
      count,
      seed: state.seed,
    });
  } catch (err) {
    state.records = [];
    $('error').textContent = err.message;
  }
  paint();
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

// ── Copy + download ──────────────────────────────────────────────────────────
function currentText() {
  const table = state.schema === 'custom' ? 'records' : state.schema;
  return serialize(state.records, state.format, { table });
}

async function copyOutput() {
  if (state.records.length === 0) return;
  const text = currentText();
  try {
    await navigator.clipboard.writeText(text);
    toast('Copied to clipboard');
  } catch {
    // Fallback for browsers without async clipboard.
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.append(ta);
    ta.select();
    try { document.execCommand('copy'); toast('Copied to clipboard'); } catch { toast('Copy failed'); }
    ta.remove();
  }
}

function downloadOutput() {
  if (state.records.length === 0) return;
  const meta = formatMeta(state.format);
  const blob = new Blob([currentText()], { type: meta.mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${state.schema}-${state.records.length}.${meta.ext}`;
  document.body.append(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  toast(`Downloaded ${a.download}`);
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
  $('count').max = String(MAX_ROWS);
  renderPresets();
  renderFormats();
  renderCustomFields();
  $('custom-panel').hidden = state.schema !== 'custom';

  $('count').addEventListener('change', run);
  $('seed').addEventListener('change', run);
  $('reseed').addEventListener('click', () => {
    $('seed').value = Math.random().toString(36).slice(2, 10);
    run();
  });
  $('generate').addEventListener('click', run);
  $('add-field').addEventListener('click', addCustomField);
  $('copy').addEventListener('click', copyOutput);
  $('download').addEventListener('click', downloadOutput);

  run();
}

init();
