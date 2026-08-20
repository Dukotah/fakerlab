# FakerLab

**Pick a preset schema (or build your own), set a record count, and export realistic, coherent fake data as JSON, JSON Lines, CSV, SQL, a TypeScript interface, or a Zod schema — the data *and* the matching type. No Mockaroo account, no daily limits.**

Live demo: **https://dukotah.github.io/fakerlab/**

FakerLab is a free, unlimited, zero-account fake data generator that runs entirely in your browser. Frontend developers, QA engineers, data engineers, and demo builders constantly need realistic mock datasets to test UI components, populate staging environments, and build demos. Mockaroo caps you at 1,000 rows/day. JSON Generator makes you learn a DSL. FakerLab just gives you the data — coherent, realistic, localized, and reproducible — with a single click, plus a **share link** that rebuilds the exact dataset on anyone else's machine.

## Features

- **Five preset schemas** — Users, Products, Orders, Blog posts, Employees. Each keeps fields coherent within a record: usernames and emails derive from names, order totals equal their line items plus tax and shipping, blog slugs derive from titles.
- **Deep custom schema builder** — mix and match 35+ field types (UUID, email, phone, address parts, price, rating, SKU, dates, hex color, IPv4, lorem text, tags, enums, nested address objects, and more). Every field takes real **per-field options** (integer/price/rating bounds, decimal places, date ranges, array lengths, word counts), a **Blank %** null rate to model nullable columns, and `one of` **enum** lists. Person fields (name/email/username) share one identity per record so they stay **coherent** — no more mismatched name and email.
- **Five locales** — `en-US`, `en-GB`, German, French, Spanish. Names, streets, cities, postal codes, and phone formats all follow the chosen locale, and names carry a gender so derived emails stay consistent. The embedded corpus runs to hundreds of names per locale, so regenerating hundreds of rows does not visibly recycle the same few dozen names.
- **Six output formats — data *and* the matching type** — `JSON` array, `JSON Lines` (NDJSON), `CSV` (nested objects safely embedded and quoted), `SQL` (a `CREATE TABLE` DDL *plus* `INSERT`s, ready to seed a fresh DB), a **TypeScript interface**, and a **Zod schema** (with an inferred type). The type is derived from the actual generated shape — nullable columns and nested objects included.
- **Shareable permalinks** — hit **Share link** and the entire state (seed, schema, count, format, locale, and your full custom field list with options) is packed into the URL hash. A teammate opening the link rebuilds your exact dataset — no verbally-relayed seed, no re-typing the schema. 100% client-side; no shortener, no backend.
- **Deterministic + reproducible** — output is seeded (mulberry32). The same seed + schema + count + locale always produces byte-identical data. Hit **Shuffle seed** for a fresh set.
- **Up to 10,000 records per run**, unlimited runs, no account, no daily cap.
- **100% client-side** — no backend, no API call, nothing uploaded. Works offline once loaded. Your custom schema persists across reloads, and downloads are named with the seed (e.g. `users-seed-1a2b3c-1000.json`).
- **No PII** — names, emails, and companies come from a generic vocabulary; emails use reserved test domains like `example.com`.

## What's new in 2.0

Version 2.0 turns FakerLab from a polished preset generator into a genuine Mockaroo alternative, all within the zero-dependency / browser-only / no-build invariant:

- **10–50× bigger corpus + locales.** The homegrown ~40-name US-only corpus grew to hundreds of gender-tagged names, streets, cities, and regions across **five locales** (en-US, en-GB, de, fr, es), so output stops recycling and can look non-US.
- **Shareable state URL.** State serializes into the `location.hash` (URL-safe base64) so the README's reproducibility promise is now literally true — share a link, get the exact dataset. `packState` / `unpackState` / `encodeState` / `decodeState` are pure and fully tested.
- **Deep, coherent custom builder.** Per-field options, a null/blank rate that never desyncs the deterministic stream, enum lists, nested address objects, and per-record identity coherence for custom person fields.
- **Developer-magnet exports.** TypeScript interface and Zod schema export (shape inferred from the real records, nullability preserved), plus `CREATE TABLE` DDL prepended to the SQL so the dump can seed a fresh database.
- **Polish.** Seed-tagged download filenames, `localStorage` persistence of the custom schema, a record-count badge, and honest copy that leads with the now-true strengths.

## How it works

The core is a small seedable PRNG (mulberry32) feeding a set of pure field generators. Preset schemas compose those generators into coherent records, and serializers turn the record array into JSON / JSON Lines / CSV / SQL. Because generation is deterministic in the seed, the same inputs always yield the same output — which is what makes tests exact and datasets shareable.

All logic lives in dependency-free ES modules under [`src/`](src/) (`rng.js`, `fields.js`, `schemas.js`, `generate.js`, `share.js`) that import and run under plain Node with zero browser globals. `index.html` / `app.js` are the only files that touch the DOM. There is no build step and there are no runtime dependencies.

```
src/
  rng.js        seedable deterministic PRNG
  fields.js     atomic value generators + the field-type registry (options, enums, locales)
  schemas.js    the five preset record shapes
  generate.js   dataset builder + JSON/JSONL/CSV/SQL/TypeScript/Zod serializers
  share.js      URL-hash state serialization (share links)
  app.js        DOM glue (browser only)
data/
  corpus.js     locale-aware word banks (hundreds of gender-tagged names)
  examples.js   documented shape examples
```

## Run tests locally

```bash
node --test
```

149 tests cover the PRNG (determinism, ranges, distributions), every field generator, schema coherence (order totals, name/email consistency), locales and gender-consistent names, per-field options/enums/null-rate, share-link encode/decode round-trips, custom-field normalization, and every serializer including CSV quoting, SQL DDL + escaping, and the TypeScript/Zod shape inference.

## Run the app locally

It is fully static. Serve the folder with any static server, for example:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## License

MIT © 2026 Dukotah
