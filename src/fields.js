// fields.js — the atomic value generators. Each takes an Rng (and sometimes a
// small context) and returns one realistic value. These are the building blocks
// every preset schema composes. Pure functions of (rng), no DOM, no globals.

import {
  FIRST_NAMES, LAST_NAMES, EMAIL_DOMAINS, STREET_NAMES, STREET_SUFFIX,
  CITIES, STATES, COUNTRIES, PRODUCT_ADJ, PRODUCT_MATERIAL, PRODUCT_NOUN,
  PRODUCT_CATEGORIES, DEPARTMENTS, JOB_TITLES, ORDER_STATUSES, CURRENCIES,
  BLOG_TOPICS, BLOG_VERBS, TAGS, LOREM, DOMAINS_TLD, COMPANY_SUFFIX,
  COMPANY_WORDS,
} from '../data/corpus.js';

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

// ── People ──────────────────────────────────────────────────────────────────

export function firstName(rng) {
  return rng.pick(FIRST_NAMES);
}

export function lastName(rng) {
  return rng.pick(LAST_NAMES);
}

export function fullName(rng) {
  return `${firstName(rng)} ${lastName(rng)}`;
}

export function username(rng, first = firstName(rng), last = lastName(rng)) {
  const sep = rng.pick(['', '.', '_', '-']);
  const num = rng.bool(0.5) ? String(rng.int(1, 999)) : '';
  return (first.toLowerCase() + sep + last.toLowerCase() + num).replace(/\s+/g, '');
}

export function email(rng, first = firstName(rng), last = lastName(rng)) {
  const local = username(rng, first, last);
  return `${local}@${rng.pick(EMAIL_DOMAINS)}`;
}

/** US-style phone in a stable format. */
export function phone(rng) {
  const area = rng.int(200, 989);
  const pre = rng.int(200, 999);
  const line = rng.int(1000, 9999);
  return `(${area}) ${pre}-${line}`;
}

export function avatarUrl(rng, seed = fullName(rng)) {
  // DiceBear-style deterministic avatar URL (no network call at gen time).
  return `https://api.dicebear.com/7.x/thumbs/svg?seed=${encodeURIComponent(seed)}`;
}

// ── Address ─────────────────────────────────────────────────────────────────

export function streetAddress(rng) {
  return `${rng.int(1, 9999)} ${rng.pick(STREET_NAMES)} ${rng.pick(STREET_SUFFIX)}`;
}

export function city(rng) {
  return rng.pick(CITIES);
}

export function stateCode(rng) {
  return rng.pick(STATES)[0];
}

export function stateName(rng) {
  return rng.pick(STATES)[1];
}

export function zipCode(rng) {
  return String(rng.int(10000, 99999));
}

export function country(rng) {
  return rng.pick(COUNTRIES);
}

export function address(rng) {
  const st = rng.pick(STATES);
  return {
    street: streetAddress(rng),
    city: city(rng),
    state: st[0],
    zip: zipCode(rng),
    country: 'United States',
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

export function rating(rng) {
  return rng.float(1, 5, 1);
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

/** Registry of every field type usable by the custom schema builder. */
export const FIELD_TYPES = {
  uuid: { label: 'UUID', gen: uuid },
  firstName: { label: 'First name', gen: firstName },
  lastName: { label: 'Last name', gen: lastName },
  fullName: { label: 'Full name', gen: fullName },
  username: { label: 'Username', gen: (r) => username(r) },
  email: { label: 'Email', gen: (r) => email(r) },
  phone: { label: 'Phone', gen: phone },
  avatarUrl: { label: 'Avatar URL', gen: (r) => avatarUrl(r) },
  streetAddress: { label: 'Street address', gen: streetAddress },
  city: { label: 'City', gen: city },
  stateCode: { label: 'State code', gen: stateCode },
  stateName: { label: 'State name', gen: stateName },
  zipCode: { label: 'Zip code', gen: zipCode },
  country: { label: 'Country', gen: country },
  companyName: { label: 'Company name', gen: companyName },
  jobTitle: { label: 'Job title', gen: jobTitle },
  department: { label: 'Department', gen: department },
  domain: { label: 'Domain', gen: domain },
  url: { label: 'URL', gen: url },
  ipv4: { label: 'IPv4', gen: ipv4 },
  color: { label: 'Hex color', gen: color },
  boolean: { label: 'Boolean', gen: boolean },
  price: { label: 'Price', gen: (r) => price(r) },
  rating: { label: 'Rating (1–5)', gen: rating },
  sku: { label: 'SKU', gen: sku },
  productName: { label: 'Product name', gen: productName },
  productCategory: { label: 'Product category', gen: productCategory },
  orderStatus: { label: 'Order status', gen: orderStatus },
  currency: { label: 'Currency', gen: currency },
  blogTitle: { label: 'Blog title', gen: blogTitle },
  word: { label: 'Word', gen: (r) => r.pick(LOREM) },
  sentence: { label: 'Sentence', gen: (r) => sentence(r) },
  paragraph: { label: 'Paragraph', gen: (r) => paragraph(r) },
  isoDate: { label: 'ISO datetime', gen: (r) => isoDate(r) },
  dateOnly: { label: 'Date (YYYY-MM-DD)', gen: (r) => dateOnly(r) },
  integer: { label: 'Integer (0–1000)', gen: (r) => r.int(0, 1000) },
  tags: { label: 'Tags (array)', gen: (r) => tags(r) },
};
