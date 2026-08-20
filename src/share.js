// share.js — shareable-state permalink support. Serializes the full generator
// state (seed, schema, count, format, locale, and the entire custom field list
// with per-field options) into a compact, URL-safe string that lives in
// location.hash. On load, the hash hydrates the app so a teammate opening the
// link reproduces the exact dataset — no backend, no shortener.
//
// Pure functions only: encode/decode operate on plain objects and strings, so
// they run and are tested under node with no DOM.

const VERSION = 1;

/**
 * Reduce the app state to the minimal shape worth sharing. Unknown/extra keys
 * are dropped so the payload stays small and forward-stable.
 */
export function packState(state) {
  const out = {
    v: VERSION,
    s: state.schema,
    n: clampInt(state.count, 1, 1000000, 10),
    f: state.format,
    seed: String(state.seed ?? ''),
  };
  if (state.locale) out.l = state.locale;
  if (state.schema === 'custom' && Array.isArray(state.fields)) {
    out.c = state.fields.map((field) => {
      const col = { k: String(field.name ?? ''), t: String(field.type ?? '') };
      if (field.options && Object.keys(field.options).length) col.o = field.options;
      if (Number(field.nullRate) > 0) col.z = Number(field.nullRate);
      return col;
    });
  }
  return out;
}

/** Expand a packed payload back into an app-state-shaped object. */
export function unpackState(packed) {
  if (!packed || typeof packed !== 'object') return null;
  const state = {
    schema: typeof packed.s === 'string' ? packed.s : 'user',
    count: clampInt(packed.n, 1, 1000000, 10),
    format: typeof packed.f === 'string' ? packed.f : 'json',
    seed: typeof packed.seed === 'string' ? packed.seed : 'fakerlab',
  };
  if (typeof packed.l === 'string') state.locale = packed.l;
  if (Array.isArray(packed.c)) {
    state.fields = packed.c.map((col) => {
      const field = { name: String(col.k ?? ''), type: String(col.t ?? '') };
      if (col.o && typeof col.o === 'object') field.options = col.o;
      if (Number(col.z) > 0) field.nullRate = Number(col.z);
      return field;
    });
  }
  return state;
}

function clampInt(v, min, max, fallback) {
  const n = Math.floor(Number(v));
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

// ── URL-safe base64 of a UTF-8 JSON string ──────────────────────────────────
// Uses only primitives available in both the browser and node.

/** UTF-8 encode a string to a byte array. */
function utf8Bytes(str) {
  if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(str);
  // node fallback
  return Uint8Array.from(Buffer.from(str, 'utf8'));
}

function bytesToUtf8(bytes) {
  if (typeof TextDecoder !== 'undefined') return new TextDecoder().decode(bytes);
  return Buffer.from(bytes).toString('utf8');
}

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function base64Encode(bytes) {
  if (typeof btoa === 'function') {
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }
  // Pure fallback (node without btoa in some contexts, or to stay dependency-free).
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const b = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const c = i + 2 < bytes.length ? bytes[i + 2] : 0;
    const n = (a << 16) | (b << 8) | c;
    out += B64[(n >> 18) & 63] + B64[(n >> 12) & 63];
    out += i + 1 < bytes.length ? B64[(n >> 6) & 63] : '=';
    out += i + 2 < bytes.length ? B64[n & 63] : '=';
  }
  return out;
}

function base64Decode(str) {
  if (typeof atob === 'function') {
    const bin = atob(str);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }
  const clean = str.replace(/=+$/, '');
  const bytes = [];
  let buffer = 0;
  let bits = 0;
  for (const ch of clean) {
    const val = B64.indexOf(ch);
    if (val === -1) continue;
    buffer = (buffer << 6) | val;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >> bits) & 0xff);
    }
  }
  return Uint8Array.from(bytes);
}

function toUrlSafe(b64) {
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromUrlSafe(s) {
  return s.replace(/-/g, '+').replace(/_/g, '/');
}

/** Encode app state into a compact URL-safe hash fragment (no leading '#'). */
export function encodeState(state) {
  const json = JSON.stringify(packState(state));
  return toUrlSafe(base64Encode(utf8Bytes(json)));
}

/**
 * Decode a hash fragment back to app-state. Accepts an optional leading '#'.
 * Returns null if the fragment is empty or malformed (caller keeps defaults).
 */
export function decodeState(fragment) {
  if (!fragment) return null;
  let frag = String(fragment);
  if (frag.startsWith('#')) frag = frag.slice(1);
  if (frag.startsWith('s=')) frag = frag.slice(2); // tolerate a "s=" key form
  if (!frag) return null;
  try {
    const bytes = base64Decode(fromUrlSafe(frag));
    const json = bytesToUtf8(bytes);
    const packed = JSON.parse(json);
    return unpackState(packed);
  } catch {
    return null;
  }
}
