// rng.js — a small, fast, seedable pseudo-random number generator.
//
// The whole point of a *deterministic* faker is that the same seed always
// yields the same dataset. That makes tests exact, makes "regenerate" a real
// choice (change the seed to reshuffle), and lets a shared seed reproduce a
// dataset byte-for-byte on another machine. No Math.random anywhere in the core.
//
// Algorithm: mulberry32 — a 32-bit generator with good statistical quality for
// this use, tiny code, and no external deps.

/** Hash an arbitrary string seed into a 32-bit unsigned integer. */
export function hashSeed(input) {
  const s = String(input);
  // FNV-1a 32-bit.
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * Create a random generator from a seed (string or number).
 * @param {string|number} seed
 * @returns {Rng}
 */
export function makeRng(seed) {
  let a = (typeof seed === 'number' ? seed >>> 0 : hashSeed(seed)) || 1;

  /** float in [0, 1) */
  function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** integer in [min, max] inclusive */
  function int(min, max) {
    if (max < min) [min, max] = [max, min];
    return min + Math.floor(next() * (max - min + 1));
  }

  /** pick one element from an array */
  function pick(arr) {
    if (!arr || arr.length === 0) return undefined;
    return arr[int(0, arr.length - 1)];
  }

  /** pick `n` distinct elements (or all, if n >= length), order shuffled */
  function sample(arr, n) {
    const copy = arr.slice();
    shuffle(copy);
    return copy.slice(0, Math.max(0, Math.min(n, copy.length)));
  }

  /** Fisher–Yates in place, using this rng */
  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = int(0, i);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  /** true with probability p (default 0.5) */
  function bool(p = 0.5) {
    return next() < p;
  }

  /** float in [min, max) rounded to `decimals` places */
  function float(min, max, decimals = 2) {
    const v = min + next() * (max - min);
    const f = Math.pow(10, decimals);
    return Math.round(v * f) / f;
  }

  return { next, int, pick, sample, shuffle, bool, float };
}

/** @typedef {ReturnType<typeof makeRng>} Rng */
