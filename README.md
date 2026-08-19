# FakerLab

**Pick a preset schema, set a record count, and download realistic fake JSON, JSON Lines, CSV, or SQL — no Mockaroo account, no daily limits.**

Live demo: **https://dukotah.github.io/fakerlab/**

FakerLab is a free, unlimited, zero-account fake data generator that runs entirely in your browser. Frontend developers, QA engineers, data engineers, and demo builders constantly need realistic mock datasets to test UI components, populate staging environments, and build demos. Mockaroo caps you at 1,000 rows/day. JSON Generator makes you learn a DSL. FakerLab just gives you the data — coherent, realistic, and reproducible — with a single click.

## Features

- **Five preset schemas** — Users, Products, Orders, Blog posts, Employees. Each keeps fields coherent within a record: usernames derive from names, order totals equal their line items plus tax and shipping, blog slugs derive from titles.
- **Custom schema builder** — mix and match 30+ field types: UUID, email, phone, address parts, price, rating, SKU, dates, hex color, IPv4, lorem text, tags, and more.
- **Four output formats** — `JSON` array, `JSON Lines` (NDJSON), `CSV` (nested objects safely embedded and quoted), and `SQL` `INSERT` statements ready to seed a database.
- **Deterministic + reproducible** — output is seeded. The same seed + schema + count always produces byte-identical data, so a teammate can reproduce your exact dataset by sharing the seed. Hit **Shuffle seed** for a fresh set.
- **Up to 10,000 records per run**, unlimited runs, no account, no daily cap.
- **100% client-side** — no backend, no API call, nothing uploaded. Works offline once loaded.
- **Copy to clipboard** or **download** as a properly-named file.
- **No PII** — names, emails, and companies come from a generic vocabulary; emails use reserved test domains like `example.com`.

## How it works

The core is a small seedable PRNG (mulberry32) feeding a set of pure field generators. Preset schemas compose those generators into coherent records, and serializers turn the record array into JSON / JSON Lines / CSV / SQL. Because generation is deterministic in the seed, the same inputs always yield the same output — which is what makes tests exact and datasets shareable.

All logic lives in dependency-free ES modules under [`src/`](src/) (`rng.js`, `fields.js`, `schemas.js`, `generate.js`) that import and run under plain Node with zero browser globals. `index.html` is the only file that touches the DOM. There is no build step and there are no runtime dependencies.

```
src/
  rng.js        seedable deterministic PRNG
  fields.js     atomic value generators + the field-type registry
  schemas.js    the five preset record shapes
  generate.js   dataset builder + JSON/JSONL/CSV/SQL serializers
  app.js        DOM glue (browser only)
data/
  corpus.js     word banks
  examples.js   documented shape examples
```

## Run tests locally

```bash
node --test
```

80+ tests cover the PRNG (determinism, ranges, distributions), every field generator, schema coherence (order totals, name/email consistency), custom-field normalization, and every serializer including CSV quoting and SQL escaping.

## Run the app locally

It is fully static. Serve the folder with any static server, for example:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## License

MIT © 2026 Dukotah
