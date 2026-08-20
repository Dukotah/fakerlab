// fields.js — the atomic value generators. Each takes an Rng (and sometimes a
// small context) and returns one realistic value. These are the building blocks
// every preset schema composes. Pure functions of (rng), no DOM, no globals.

import {
  EMAIL_DOMAINS, COUNTRIES, PRODUCT_ADJ, PRODUCT_MATERIAL, PRODUCT_NOUN,
  PRODUCT_CATEGORIES, DEPARTMENTS, JOB_TITLES, ORDER_STATUSES, CURRENCIES,
  BLOG_TOPICS, BLOG_VERBS, TAGS, LOREM, DOMAINS_TLD, COMPANY_SUFFIX,
  COMPANY_WORDS, LOCALES, DEFAULT_LOCALE,
} from '../data/corpus.js';

// ── Locale resolution ────────────────────────────────────────────────────────

/** Resolve a locale id to its pack, falling back to the default. */
export function localePack(locale) {
  return LOCALES[locale] || LOCALES[DEFAULT_LOCALE];
}

// ── Text helpers ────────────────────────────────────────────────────────────

export function slugify(text) {
  return String(text)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function capitalize(s) {
  return s.length ? s[0].toUpperCase() + s.slice(1) : s;
}

/** Fold accented characters to plain ASCII (for emails/usernames). */
export function asciiFold(s) {
  return String(s)
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '') // strip combining diacritics
    .replace(/ß/g, 'ss')
    .replace(/[^\w.-]/g, '');
}

export function words(rng, n) {
  const out = [];
  for (let i = 0; i < n; i++) out.push(rng.pick(LOREM));
  return out.join(' ');
}

/** A sentence: capitalized, ending in a period. */
export function sentence(rng, minWords = 5, maxWords = 12) {
  const n = rng.int(minWords, maxWords);
  return capitalize(words(rng, n)) + '.';
}

/** A paragraph of `n` sentences. */
export function paragraph(rng, minSentences = 2, maxSentences = 4) {
  const n = rng.int(minSentences, maxSentences);
  const out = [];
  for (let i = 0; i < n; i++) out.push(sentence(rng));
  return out.join(' ');
}

/** `n` words of lorem, no capitalization/period, joined by spaces. */
export function loremWords(rng, min = 3, max = 10) {
  return words(rng, rng.int(min, max));
}

// ── People ──────────────────────────────────────────────────────────────────

/**
 * Pick a first name, optionally constrained to a gender, from a locale.
 * Returns { value, gender } so callers can keep derived fields coherent.
 */
export function firstNameWithGender(rng, { locale = DEFAULT_LOCALE, gender } = {}) {
  const pack = localePack(locale);
  const g = gender === 'male' || gender === 'female'
    ? gender
    : rng.bool() ? 'male' : 'female';
  const pool = g === 'male' ? pack.firstNamesMale : pack.firstNamesFemale;
  return { value: rng.pick(pool), gender: g };
}

export function firstName(rng, opts = {}) {
  return firstNameWithGender(rng, opts).value;
}

export function lastName(rng, { locale = DEFAULT_LOCALE } = {}) {
  return rng.pick(localePack(locale).lastNames);
}

export function fullName(rng, opts = {}) {
  return `${firstName(rng, opts)} ${lastName(rng, opts)}`;
}

export function username(rng, first = firstName(rng), last = lastName(rng)) {
  const sep = rng.pick(['', '.', '_', '-']);
  const num = rng.bool(0.5) ? String(rng.int(1, 999)) : '';
  const base = asciiFold(first.toLowerCase()) + sep + asciiFold(last.toLowerCase()) + num;
  return base.replace(/\s+/g, '');
}

export function email(rng, first = firstName(rng), last = lastName(rng)) {
  const local = username(rng, first, last);
  return `${local}@${rng.pick(EMAIL_DOMAINS)}`;
}

/** Phone number formatted for the given locale. */
export function phone(rng, { locale = DEFAULT_LOCALE } = {}) {
  const fmt = localePack(locale).phoneFormat;
  switch (fmt) {
    case 'uk':
      return `+44 ${rng.int(1000, 9999)} ${rng.int(100000, 999999)}`;
    case 'de':
      return `+49 ${rng.int(30, 899)} ${rng.int(1000000, 9999999)}`;
    case 'fr': {
      const p = () => String(rng.int(10, 99));
      return `+33 ${rng.int(1, 9)} ${p()} ${p()} ${p()} ${p()}`;
    }
    case 'es':
      return `+34 ${rng.int(600, 799)} ${rng.int(100, 999)} ${rng.int(100, 999)}`;
    case 'us':
    default: {
      const area = rng.int(200, 989);
      const pre = rng.int(200, 999);
      const line = rng.int(1000, 9999);
      return `(${area}) ${pre}-${line}`;
    }
  }
}

export function avatarUrl(rng, seed = fullName(rng)) {
  // DiceBear-style deterministic avatar URL (no network call at gen time).
  return `https://api.dicebear.com/7.x/thumbs/svg?seed=${encodeURIComponent(seed)}`;
}

// ── Address ─────────────────────────────────────────────────────────────────

export function streetAddress(rng, { locale = DEFAULT_LOCALE } = {}) {
  const pack = localePack(locale);
  const num = rng.int(1, 9999);
  const name = rng.pick(pack.streetNames);
  const suffix = rng.pick(pack.streetSuffix);
  // German glues suffix onto the name (Hauptstraße); FR/ES lead with type.
  if (pack.phoneFormat === 'de') return `${name}${suffix} ${num}`;
  if (pack.phoneFormat === 'fr' || pack.phoneFormat === 'es') {
    return `${num} ${suffix} ${name}`;
  }
  return `${num} ${name} ${suffix}`;
}

export function city(rng, { locale = DEFAULT_LOCALE } = {}) {
  return rng.pick(localePack(locale).cities);
}

export function stateCode(rng, { locale = DEFAULT_LOCALE } = {}) {
  const states = localePack(locale).states;
  return states.length ? rng.pick(states)[0] : '';
}

export function stateName(rng, { locale = DEFAULT_LOCALE } = {}) {
  const states = localePack(locale).states;
  return states.length ? rng.pick(states)[1] : '';
}

export function zipCode(rng, { locale = DEFAULT_LOCALE } = {}) {
  const fmt = localePack(locale).phoneFormat;
  if (fmt === 'uk') {
    const L = 'ABCDEFGHKLMNOPRSTUVWXY';
    const a = L[rng.int(0, L.length - 1)] + L[rng.int(0, L.length - 1)];
    return `${a}${rng.int(1, 9)} ${rng.int(1, 9)}${L[rng.int(0, L.length - 1)]}${L[rng.int(0, L.length - 1)]}`;
  }
  if (fmt === 'de' || fmt === 'es' || fmt === 'fr') return String(rng.int(10000, 99999));
  return String(rng.int(10000, 99999));
}

export function country(rng, { locale } = {}) {
  if (locale && LOCALES[locale]) return LOCALES[locale].country;
  return rng.pick(COUNTRIES);
}

export function address(rng, { locale = DEFAULT_LOCALE } = {}) {
  const pack = localePack(locale);
  return {
    street: streetAddress(rng, { locale }),
    city: city(rng, { locale }),
    state: stateCode(rng, { locale }),
    zip: zipCode(rng, { locale }),
    country: pack.country,
  };
}

// ── Internet / IDs ──────────────────────────────────────────────────────────

const HEX = '0123456789abcdef';

/** RFC-4122-shaped v4 UUID, deterministic via rng. */
export function uuid(rng) {
  let out = '';
  for (let i = 0; i < 36; i++) {
    if (i === 8 || i === 13 || i === 18 || i === 23) {
      out += '-';
    } else if (i === 14) {
      out += '4';
    } else if (i === 19) {
      out += HEX[(rng.int(0, 15) & 0x3) | 0x8];
    } else {
      out += HEX[rng.int(0, 15)];
    }
  }
  return out;
}

export function domain(rng) {
  const w = rng.pick(COMPANY_WORDS).toLowerCase();
  return `${w}${slugify(rng.pick(COMPANY_SUFFIX))}.${rng.pick(DOMAINS_TLD)}`;
}

export function url(rng) {
  return `https://${domain(rng)}`;
}

export function companyName(rng) {
  return `${rng.pick(COMPANY_WORDS)} ${rng.pick(COMPANY_SUFFIX)}`;
}

export function ipv4(rng) {
  return `${rng.int(1, 255)}.${rng.int(0, 255)}.${rng.int(0, 255)}.${rng.int(1, 254)}`;
}

export function color(rng) {
  let h = '#';
  for (let i = 0; i < 6; i++) h += HEX[rng.int(0, 15)];
  return h;
}

export function boolean(rng) {
  return rng.bool();
}

// ── Numbers / money ─────────────────────────────────────────────────────────

export function price(rng, min = 1, max = 500) {
  const cents = rng.float(min, max, 2);
  // Nudge toward .99/.95 endings sometimes for realism.
  if (rng.bool(0.4)) return Math.floor(cents) + rng.pick([0.99, 0.95, 0.49]);
  return cents;
}

export function rating(rng, min = 1, max = 5) {
  return rng.float(min, max, 1);
}

export function sku(rng) {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let s = '';
  for (let i = 0; i < 3; i++) s += letters[rng.int(0, letters.length - 1)];
  return `${s}-${rng.int(1000, 9999)}`;
}

// ── Dates ───────────────────────────────────────────────────────────────────

const DAY_MS = 86400000;

/**
 * A date within `pastDays` before .. `futureDays` after the given base epoch.
 * Base defaults to a fixed epoch so datasets are reproducible across runs.
 */
export function date(rng, { pastDays = 365, futureDays = 0, base = Date.UTC(2025, 0, 1) } = {}) {
  const span = pastDays + futureDays;
  const offsetDays = rng.int(0, span) - pastDays;
  const ms = base + offsetDays * DAY_MS + rng.int(0, DAY_MS - 1);
  return new Date(ms);
}

export function isoDate(rng, opts) {
  return date(rng, opts).toISOString();
}

export function dateOnly(rng, opts) {
  return date(rng, opts).toISOString().slice(0, 10);
}

// ── Product / commerce ──────────────────────────────────────────────────────

export function productName(rng) {
  return `${rng.pick(PRODUCT_ADJ)} ${rng.pick(PRODUCT_MATERIAL)} ${rng.pick(PRODUCT_NOUN)}`;
}

export function productCategory(rng) {
  return rng.pick(PRODUCT_CATEGORIES);
}

export function orderStatus(rng) {
  return rng.pick(ORDER_STATUSES);
}

export function currency(rng) {
  return rng.pick(CURRENCIES);
}

export function department(rng) {
  return rng.pick(DEPARTMENTS);
}

export function jobTitle(rng) {
  return rng.pick(JOB_TITLES);
}

// ── Blog ────────────────────────────────────────────────────────────────────

export function blogTitle(rng) {
  return capitalize(`${rng.pick(BLOG_VERBS)} ${rng.pick(BLOG_TOPICS)}`);
}

export function tags(rng, min = 1, max = 4) {
  const n = rng.int(min, max);
  return rng.sample(TAGS, n);
}

// ── Field-type registry ──────────────────────────────────────────────────────
//
// Each entry:
//   label      : human name for the UI dropdown
//   gen        : (rng, options, ctx) => value   -- options honored where present
//   jsType     : one of 'string'|'number'|'integer'|'boolean'|'object'|'array'
//                used to derive TypeScript / Zod / SQL DDL exports
//   options    : optional array of option descriptors the UI can render:
//                { key, label, kind:'number'|'text'|'enumList', default }
//   coherent   : 'firstName'|'lastName'|'email'|'username'  -- if set, this
//                field reuses the per-record identity so name/email/username
//                stay consistent within one custom record.
//
// `ctx` carries { locale, identity } where identity is a lazily-built person
// { first, last, gender } shared across coherent fields in the same record.

function identityFirst(ctx, rng) {
  if (!ctx) ctx = {};
  if (!ctx.identity) {
    const fn = firstNameWithGender(rng, { locale: ctx?.locale });
    ctx.identity = { first: fn.value, gender: fn.gender, last: lastName(rng, { locale: ctx?.locale }) };
  }
  return ctx.identity;
}

export const FIELD_TYPES = {
  uuid: { label: 'UUID', jsType: 'string', gen: (r) => uuid(r) },

  firstName: {
    label: 'First name', jsType: 'string', coherent: 'firstName',
    gen: (r, o, ctx) => identityFirst(ctx, r).first,
  },
  lastName: {
    label: 'Last name', jsType: 'string', coherent: 'lastName',
    gen: (r, o, ctx) => identityFirst(ctx, r).last,
  },
  fullName: {
    label: 'Full name', jsType: 'string', coherent: 'fullName',
    gen: (r, o, ctx) => { const id = identityFirst(ctx, r); return `${id.first} ${id.last}`; },
  },
  username: {
    label: 'Username', jsType: 'string', coherent: 'username',
    gen: (r, o, ctx) => { const id = identityFirst(ctx, r); return username(r, id.first, id.last); },
  },
  email: {
    label: 'Email', jsType: 'string', coherent: 'email',
    gen: (r, o, ctx) => { const id = identityFirst(ctx, r); return email(r, id.first, id.last); },
  },

  phone: { label: 'Phone', jsType: 'string', gen: (r, o, ctx) => phone(r, { locale: ctx?.locale }) },
  avatarUrl: { label: 'Avatar URL', jsType: 'string', gen: (r, o, ctx) => { const id = identityFirst(ctx, r); return avatarUrl(r, `${id.first} ${id.last}`); } },

  streetAddress: { label: 'Street address', jsType: 'string', gen: (r, o, ctx) => streetAddress(r, { locale: ctx?.locale }) },
  city: { label: 'City', jsType: 'string', gen: (r, o, ctx) => city(r, { locale: ctx?.locale }) },
  stateCode: { label: 'State/region code', jsType: 'string', gen: (r, o, ctx) => stateCode(r, { locale: ctx?.locale }) },
  stateName: { label: 'State/region name', jsType: 'string', gen: (r, o, ctx) => stateName(r, { locale: ctx?.locale }) },
  zipCode: { label: 'Postal code', jsType: 'string', gen: (r, o, ctx) => zipCode(r, { locale: ctx?.locale }) },
  country: { label: 'Country', jsType: 'string', gen: (r, o, ctx) => country(r, { locale: ctx?.locale }) },
  address: { label: 'Address (object)', jsType: 'object', gen: (r, o, ctx) => address(r, { locale: ctx?.locale }) },

  companyName: { label: 'Company name', jsType: 'string', gen: (r) => companyName(r) },
  jobTitle: { label: 'Job title', jsType: 'string', gen: (r) => jobTitle(r) },
  department: { label: 'Department', jsType: 'string', gen: (r) => department(r) },
  domain: { label: 'Domain', jsType: 'string', gen: (r) => domain(r) },
  url: { label: 'URL', jsType: 'string', gen: (r) => url(r) },
  ipv4: { label: 'IPv4', jsType: 'string', gen: (r) => ipv4(r) },
  color: { label: 'Hex color', jsType: 'string', gen: (r) => color(r) },
  boolean: { label: 'Boolean', jsType: 'boolean', gen: (r) => boolean(r) },

  price: {
    label: 'Price', jsType: 'number',
    options: [
      { key: 'min', label: 'Min', kind: 'number', default: 1 },
      { key: 'max', label: 'Max', kind: 'number', default: 500 },
    ],
    gen: (r, o = {}) => price(r, num(o.min, 1), num(o.max, 500)),
  },
  rating: {
    label: 'Rating', jsType: 'number',
    options: [
      { key: 'min', label: 'Min', kind: 'number', default: 1 },
      { key: 'max', label: 'Max', kind: 'number', default: 5 },
    ],
    gen: (r, o = {}) => rating(r, num(o.min, 1), num(o.max, 5)),
  },
  sku: { label: 'SKU', jsType: 'string', gen: (r) => sku(r) },
  productName: { label: 'Product name', jsType: 'string', gen: (r) => productName(r) },
  productCategory: { label: 'Product category', jsType: 'string', gen: (r) => productCategory(r) },
  orderStatus: { label: 'Order status', jsType: 'string', gen: (r) => orderStatus(r) },
  currency: { label: 'Currency', jsType: 'string', gen: (r) => currency(r) },

  blogTitle: { label: 'Blog title', jsType: 'string', gen: (r) => blogTitle(r) },
  word: { label: 'Word', jsType: 'string', gen: (r) => r.pick(LOREM) },
  sentence: { label: 'Sentence', jsType: 'string', gen: (r) => sentence(r) },
  paragraph: { label: 'Paragraph', jsType: 'string', gen: (r) => paragraph(r) },
  text: {
    label: 'Text (word count)', jsType: 'string',
    options: [
      { key: 'min', label: 'Min words', kind: 'number', default: 3 },
      { key: 'max', label: 'Max words', kind: 'number', default: 10 },
    ],
    gen: (r, o = {}) => loremWords(r, Math.max(1, num(o.min, 3)), Math.max(1, num(o.max, 10))),
  },

  isoDate: {
    label: 'ISO datetime', jsType: 'string',
    options: [
      { key: 'pastDays', label: 'Days in past', kind: 'number', default: 365 },
      { key: 'futureDays', label: 'Days in future', kind: 'number', default: 0 },
    ],
    gen: (r, o = {}) => isoDate(r, { pastDays: Math.max(0, num(o.pastDays, 365)), futureDays: Math.max(0, num(o.futureDays, 0)) }),
  },
  dateOnly: {
    label: 'Date (YYYY-MM-DD)', jsType: 'string',
    options: [
      { key: 'pastDays', label: 'Days in past', kind: 'number', default: 365 },
      { key: 'futureDays', label: 'Days in future', kind: 'number', default: 0 },
    ],
    gen: (r, o = {}) => dateOnly(r, { pastDays: Math.max(0, num(o.pastDays, 365)), futureDays: Math.max(0, num(o.futureDays, 0)) }),
  },

  integer: {
    label: 'Integer', jsType: 'integer',
    options: [
      { key: 'min', label: 'Min', kind: 'number', default: 0 },
      { key: 'max', label: 'Max', kind: 'number', default: 1000 },
    ],
    gen: (r, o = {}) => {
      let min = Math.floor(num(o.min, 0));
      let max = Math.floor(num(o.max, 1000));
      if (max < min) [min, max] = [max, min];
      return r.int(min, max);
    },
  },
  float: {
    label: 'Decimal', jsType: 'number',
    options: [
      { key: 'min', label: 'Min', kind: 'number', default: 0 },
      { key: 'max', label: 'Max', kind: 'number', default: 100 },
      { key: 'decimals', label: 'Decimals', kind: 'number', default: 2 },
    ],
    gen: (r, o = {}) => {
      let min = num(o.min, 0);
      let max = num(o.max, 100);
      if (max < min) [min, max] = [max, min];
      const dec = Math.max(0, Math.min(8, Math.floor(num(o.decimals, 2))));
      return r.float(min, max, dec);
    },
  },

  tags: {
    label: 'Tags (array)', jsType: 'array',
    options: [
      { key: 'min', label: 'Min length', kind: 'number', default: 1 },
      { key: 'max', label: 'Max length', kind: 'number', default: 4 },
    ],
    gen: (r, o = {}) => {
      let min = Math.max(0, Math.floor(num(o.min, 1)));
      let max = Math.max(min, Math.floor(num(o.max, 4)));
      return tags(r, min, max);
    },
  },

  enum: {
    label: 'One of (enum)', jsType: 'string',
    options: [
      { key: 'values', label: 'Values (comma separated)', kind: 'enumList', default: 'free,pro,enterprise' },
    ],
    gen: (r, o = {}) => {
      const list = enumValues(o.values);
      return list.length ? r.pick(list) : '';
    },
  },
};

/** Coerce an option value to a finite number, or fall back to a default. */
export function num(v, fallback) {
  if (v === undefined || v === null || v === '') return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

/** Parse an enum list from a comma-separated string or an array. */
export function enumValues(raw) {
  if (Array.isArray(raw)) return raw.map((x) => String(x).trim()).filter(Boolean);
  if (typeof raw === 'string') return raw.split(',').map((x) => x.trim()).filter(Boolean);
  return [];
}

/** The concrete jsType a field produces, respecting an enum's declared values. */
export function fieldJsType(type) {
  const def = FIELD_TYPES[type];
  return def ? def.jsType : 'string';
}
