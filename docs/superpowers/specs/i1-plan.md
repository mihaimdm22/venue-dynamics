# I1 — Database (Neon + pgvector + Drizzle) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make `packages/db` + `packages/catalog` a production-grade, self-contained data layer on Neon Postgres + pgvector + Drizzle — correct driver split with `transaction()`, full journaled schema, hand-authored `CREATE EXTENSION vector` + HNSW, idempotent seeders loading the **real Star Global catalog v2**, `db:reset` ergonomics, and **real ≥90%-coverage tests against an ephemeral Postgres**.

**Architecture:** One Neon database holds relational + vector data. Reads use `drizzle-orm/neon-http` (`db()`); transactional writes + a programmatic migrator use `@neondatabase/serverless` Pool (`txDb()` / `transaction()`); `drizzle-kit` migrations use `DATABASE_URL_UNPOOLED`. `packages/catalog` stays the single source of truth (typed `as const` + Zod), **preserving its existing public API** (`CATALOG`, `findItem`, `THRESHOLDS` — the engine lane I4 imports them) and **extending** it with the real v2 datasets (banquet venues, 26 photo locations, the Forward Music artist roster, album cover extras). Tests run the **real migrations** against in-memory **PGlite** (with the `vector` extension), seed, and assert real behavior — no DB mocking.

**Tech Stack:** TypeScript (ESM, `type: module`), Drizzle ORM 0.45 + drizzle-kit 0.31 + drizzle-zod, `@neondatabase/serverless` (HTTP + WS Pool), pgvector (HNSW, cosine), Zod, Vitest 4 + `@vitest/coverage-v8`, `@electric-sql/pglite` (+ `/vector` extension) for the ephemeral test DB, `tsx` for scripts.

---

## Context, constraints & decisions

### Hard constraints (from the brief + repo reality)

1. **Money is integer `bani`** (1 RON = 100 bani). No floats in pricing math.
2. **`packages/contracts` is FROZEN.** Use the existing types verbatim. The real `CatalogItem` shape there is `{ sku, name: Record<Locale,string>, priceBani, unit, tierGroup, minParticipants?, requires?, optIn? }` (NOT the idealized `id`/`CatalogItemId` shape sketched in the 10x plan §"Data model"). `EMBED_DIM = 1536`, `EMBED_MODEL = "text-embedding-3-small"`, `EUR_DISPLAY_RATE = 5.0`, `VAT_RATE = 21`. **`EMBED_DIM` is frozen — never change it** (it sizes stored vectors). New richer types (venues/artists/photo-locations) live **locally** in `packages/catalog` or `packages/db`.
3. **Preserve the catalog public API.** `packages/core/src/engine.ts` imports `findItem`; `apps/scraper`, `apps/web/(admin)`, and `packages/db/seed.ts` import `CATALOG`. `engine.test.ts` (the GC-R1 golden) depends on `PKG_EXPERT.priceBani === 20000` and `OUTDOOR.priceBani === 8000`. **Do not change existing SKUs/prices; only add new items and new exports.** The lane must compile + pass tests with zero dependency on the other 7 lanes.
4. **Additive `.env.example` only.** `DATABASE_URL` + `DATABASE_URL_UNPOOLED` already exist. `env.ts` validation belongs to I6 — only add variable _names_.
5. **No `push` in production paths.** Real journaled SQL + a programmatic migrate usable in CI/deploy.
6. **Real tests, ≥90% coverage, no DB mocking.** Ephemeral Postgres via PGlite + the real migrations + seed.

### Key design decisions

- **D-A (Extend, don't replace `packages/catalog`).** Keep `CATALOG`, `findItem`, `THRESHOLDS` exactly. **Add** the missing §0.5 C2 extras as new `CatalogItem`s, plus new exports `BANQUET_VENUES`, `PHOTO_LOCATIONS`, `ARTISTS`, `ALBUM_COVER_EXTRAS`, `DISCOUNT_RULES`, `CATALOG_CONFIG`, and local Zod schemas + `validateCatalog()`. New entity types are local to `packages/catalog`.
- **D-B (`searchKnowledge` takes a query _embedding_, not text).** Signature: `searchKnowledge(queryEmbedding: number[], k: number, conn?) → Promise<KnowledgeHit[]>`. Generating embeddings from text is the AI lane's (I2) job; making the DB lane call a model would break independence and hermetic tests. Ordering uses pgvector cosine distance (`<=>`). Documented for I2.
- **D-C (Injectable connection for testability).** `transaction()` and `searchKnowledge()` accept an optional Drizzle handle defaulting to the Neon singleton, and the seeder is a pure `seedDatabase(conn)` function. Tests pass a **PGlite-backed** Drizzle handle → real SQL, no network, no mocks. The CLI wrappers (`seed.ts`, `migrate.ts`, `reset.ts`) call the functions with the Neon clients.
- **D-D (Test substrate = PGlite + `vector`).** `@electric-sql/pglite` runs real Postgres in-process (WASM); its `vector` extension provides pgvector. Tests instantiate PGlite with the extension, run the **real** journaled migrations via `drizzle-orm/pglite/migrator`, seed, and assert. **Task 0 is a de-risking spike** that proves `CREATE EXTENSION vector` + `CREATE INDEX … USING hnsw (… vector_cosine_ops)` succeed in PGlite. _(Fallback if HNSW is unsupported in PGlite — see Task 0.)_
- **D-E (Clean baseline migration).** This is greenfield (nothing is deployed; the existing `0000` migration has never run against a real DB in this lane and the `bookings` table needs a PK redesign). **Regenerate one clean baseline migration `0000`** from the final schema, hand-authoring `CREATE EXTENSION IF NOT EXISTS vector;` as the first statement (before any `vector` column) and the HNSW index after the table. This yields the cleanest reviewable SQL and avoids fragile `ALTER`s. Satisfies "CREATE EXTENSION + HNSW in the first migration."
- **D-F (Per-package test config).** Add `packages/db/vitest.config.ts` + `packages/catalog/vitest.config.ts` (coverage include + `thresholds: 90`) and package-local `test`/`coverage` scripts — **no root vitest config** (that file is shared/I7 territory; keep changes inside my lane to avoid merge conflicts). Root `pnpm test` still discovers these tests (hermetic PGlite) so `pnpm verify` stays green.

### ⚠️ Decisions to surface in `/autoplan` (and reconcile)

- **DA-1 — Migration rebaseline vs additive `0001`.** D-E rebaselines `0000`. The brief's key-refs say "pgvector HNSW in migration 0001." Rebaseline is cleaner for greenfield but rewrites the skeleton's existing `0000`. _Alternative:_ keep `0000`, add `0001` for new tables (HNSW stays in `0000`). Recommend rebaseline; flag for sign-off.
- **DA-2 — `bookings` PK.** Redesign to surrogate `id uuid` + `booking_ref text unique` (industry standard) vs keep `id` text = ref. No runtime consumer reads the table yet (web uses an in-memory store). Recommend surrogate + ref.
- **DA-3 — Banquet venue prices are bands, not per-venue numbers.** §0.5 C4 gives bands (≈540–580 representative; 600–750 premium) and the GC-R1 anchor (560). Each venue stores a concrete `pricePerPersonBani` within its real band (anchored to 560) **plus** `bandMinRon`/`bandMaxRon` + `tier`, with a sourced code comment. Confirm this is acceptable vs "do not invent."
- **DA-4 — `fee_eur_bani` semantics.** Artist fees are EUR; column name from the brief is `fee_eur_bani`. We store **integer euro-cents** (e.g. INNA €22,000 → `2_200_000`) so artist-economics stays integer: `costPerGradBani = round(fee_eur_bani × EUR_DISPLAY_RATE / classSize)` → INNA/200 = 55,000 bani = 550 RON ✓. Keep brief's column name with a clear comment, or rename to `fee_eur_cents`? Recommend keep + comment.
- **DA-5 — `discount_rules`/`thresholds` config tables.** Rule _mechanics_ live in the engine (I4). We seed the canonical numbers (live-band ≥150, national-artist ≥200, afterparty min 50 RON/grad, early-bird 5%) as config rows the engine _may_ read. Confirm scope boundary.
- **DA-6 — `bundles` table.** The brief lists it, but real-data v2 has no bundles (the v1 Essentials/Classic/Grand were superseded by per-graduate tiers). Create the table for completeness, seed empty, document. Confirm OK.
- **DA-7 — RON↔EUR rounding for artist economics.** We **store** fees only; the engine owns `roundBani`. Confirm the DB lane exposes no rounding (avoids a second source of truth).

### Owned files

```
packages/catalog/
  src/index.ts            (MODIFY — preserve API, extend + re-export)
  src/schema.ts           (CREATE — Zod schemas + local entity types)
  src/items.ts            (CREATE — CATALOG (preserved+extended) + packages/extras/albums views)
  src/venues.ts           (CREATE — BANQUET_VENUES)
  src/photo-locations.ts  (CREATE — PHOTO_LOCATIONS (26))
  src/artists.ts          (CREATE — ARTISTS (Forward Music roster))
  src/config.ts           (CREATE — CATALOG_CONFIG, DISCOUNT_RULES, THRESHOLDS re-export)
  src/index.test.ts       (CREATE — Zod round-trip + helpers + API-preservation)
  vitest.config.ts        (CREATE)
  package.json            (MODIFY — add zod dep, vitest devdeps, test/coverage scripts)

packages/db/
  src/schema.ts           (MODIFY — full schema)
  src/client.ts           (MODIFY — add transaction(); keep db()/txDb()/closeDb())
  src/vector.ts           (MODIFY — add searchKnowledge())
  src/validation.ts       (MODIFY — drizzle-zod for new tables)
  src/seed.ts             (MODIFY — thin CLI wrapper)
  src/seeder.ts           (CREATE — pure idempotent seedDatabase(conn))
  src/migrate.ts          (CREATE — programmatic migrate, Neon WS)
  src/reset.ts            (CREATE — drop → migrate → seed)
  src/index.ts            (MODIFY — export transaction, searchKnowledge, seeder, types)
  src/testing.ts          (CREATE — makeTestDb(): PGlite + migrate + helpers)
  src/*.test.ts           (CREATE — client/vector/seeder/schema tests)
  drizzle/0000_*.sql      (REGENERATE — clean baseline + hand-authored ext/HNSW)
  drizzle/meta/*          (REGENERATE)
  drizzle.config.ts       (verify — already uses DATABASE_URL_UNPOOLED)
  vitest.config.ts        (CREATE)
  package.json            (MODIFY — add pglite devdep, scripts: migrate(programmatic)/reset/test/coverage)

.env.example              (MODIFY — additive: confirm DATABASE_URL*, add TEST note)
package.json (root)       (MODIFY — add db:reset alias only)
```

**Out of scope (do NOT touch):** `packages/contracts`, `packages/core`, `packages/ai`, `apps/web/**`, `apps/scraper/**` (W09 owns ingestion of `knowledge/*.txt` into `rag_chunks`), any `env.ts`, Vercel/Neon platform wiring.

---

## Canonical data appendix (real numbers — source-cited; "do not invent")

> All prices integer **bani** = RON × 100. Sources: 10x plan **§0.5 C** (canonical) + `knowledge/*.txt` (raw source docs). EUR fees stored as euro-cents.

### Ceremony packages — `PACKAGES` (§0.5 C1)

| sku        | tier   | RON/grad |  bani | min/class | outdoorAddOnBani |
| ---------- | ------ | -------: | ----: | --------: | ---------------: |
| PKG_BASE   | BASE   |      100 | 10000 |        25 |             8000 |
| PKG_EXPERT | EXPERT |      200 | 20000 |        20 |             8000 |
| PKG_VIP    | VIP    |      260 | 26000 |        20 |             8000 |

`OUTDOOR` add-on = +80 RON/grad = **8000** bani (existing SKU, preserved).

### Per-grad / per-class extras — add to `CATALOG` (§0.5 C2)

| sku (new unless noted)   | EN                              | RO                           |  bani | unit         | optIn |
| ------------------------ | ------------------------------- | ---------------------------- | ----: | ------------ | ----- |
| TOCA*PRINT *(exists)\_   | Personalized cap (print)        | Tocă personalizată (print)   |  9000 | per_graduate | true  |
| TOCA*PAINTED *(exists)\_ | Personalized cap (hand-painted) | Tocă personalizată (pictată) | 20000 | per_graduate | true  |
| CAP_CUSTOM_GRAPHIC       | Custom cap graphic              | Capac custom graphic         | 10000 | per_graduate | true  |
| TEACHER_FLOWERS          | Teacher bouquets                | Buchete flori diriginți      | 10000 | per_booking  | true  |
| CANDY_BAR                | Candy bar                       | Candy bar                    |  5000 | per_graduate | true  |
| GOWN_PRODUCTION          | Gown production (kept)          | Producție robă (kept)        |  7000 | per_graduate | true  |
| LED_SCREEN               | LED screen                      | Ecran LED                    |  3000 | per_graduate | true  |
| FIREWORKS_CONFETTI       | Daily fireworks/confetti        | Artificii/confetti           |  3000 | per_graduate | true  |
| PROSECCO_COFFEE          | Prosecco stand & coffee bike    | Prosecco & coffee bike       |  4000 | per_graduate | true  |
| CHIAVARI_CHAIR           | Chiavari companion chair        | Scaun chiavari               |  1500 | per_attendee | true  |

Existing preserved SKUs unchanged: `OUTDOOR` 8000, `BANQUET` 56000 (per_attendee, min 100), `AFTERPARTY` 5000, `ALBUM_I` 11000, `ALBUM_II` 14000.

### Albums — `ALBUM_COVER_EXTRAS` (§0.5 C3; base albums already in CATALOG, min 20/class)

| sku                 | EN            |  bani |
| ------------------- | ------------- | ----: |
| ALBUM_COVER_PLUSH   | Plush cover   |  6000 |
| ALBUM_COVER_LEATHER | Leather cover | 10000 |
| ALBUM_CANVAS_PRINT  | Canvas print  |  7000 |

Note: diriginte gets a free album at ≥20 (rule belongs to engine I4; record as a `DISCOUNT_RULES` row).

### Banquet venues — `BANQUET_VENUES` (§0.5 C4; food min 100; prices within real bands, anchored to GC-R1 560 — see DA-3)

| name                        | tier           | pricePerPersonBani | bandMinRon | bandMaxRon |
| --------------------------- | -------------- | -----------------: | ---------: | ---------: |
| Porto del Sole              | representative |              56000 |        540 |        580 |
| Del Mar Ballroom            | representative |              56000 |        540 |        580 |
| Black Sea Horses (Nazarcea) | representative |              54000 |        540 |        580 |
| The View                    | representative |              58000 |        540 |        580 |
| Imago                       | representative |              56000 |        540 |        580 |
| Colonadelor                 | representative |              54000 |        540 |        580 |
| B'Arca                      | representative |              58000 |        540 |        580 |
| Ego Ballroom                | premium        |              70000 |        600 |        750 |
| Grand Melody                | premium        |              70000 |        600 |        750 |
| Le Diplomatic               | premium        |              75000 |        600 |        750 |
| Miraj by the Lake           | premium        |              68000 |        600 |        750 |
| Fratelli Lounge & Club      | beach_club     |              56000 |        540 |        580 |
| Zoom Beach                  | beach_club     |              54000 |        540 |        580 |
| Neversea Beach              | beach_club     |              54000 |        540 |        580 |

Threshold unlocks (real): live band INCLUDED ≥150 grads; national artist INCLUDED ≥200 grads; afterparty at sunrise +min 50 RON/grad (5000 bani) — Neversea / Zoom / Alezzi Beach.

### Photo locations — `PHOTO_LOCATIONS` (26; full source: `knowledge/Locații…2025…txt`)

Private (17): each `{ slug, name, area?, schedule, availableFrom?, minSpendBani | ticketBani | null, note }`.

| name                         | schedule               | from   | condition (bani)                                         |
| ---------------------------- | ---------------------- | ------ | -------------------------------------------------------- |
| Crama Rasova                 | Mon–Fri 10:00–17:30    | —      | 75 RON/pers incl. soft drinks + plăcintă → minSpend 7500 |
| Forest M                     | Mon–Thu 10:00–16:00    | —      | min 50 RON/grad → minSpend 5000                          |
| Perryland Urban Farm         | Mon–Fri                | —      | consumption, no min/max → null                           |
| Restaurant 1896              | Mon–Fri                | —      | consumption, no min/max → null                           |
| Sandalandala (Vama Veche)    | Mon–Fri                | —      | consumption, no min/max → null                           |
| Zoom Beach                   | Mon–Fri                | —      | consumption, no min/max → null                           |
| Pescăria lui Matei           | —                      | —      | beach only → null                                        |
| Neversea Beach               | Mon–Fri                | Jun 1  | min 30 RON/grad → minSpend 3000                          |
| La Scoica Land (Mamaia)      | Mon–Fri                | —      | null                                                     |
| Ruby Fish                    | Mon–Fri until 12:00    | —      | consumption, no min/max → null                           |
| Club Nautic Pinguin (Mamaia) | Mon–Fri                | —      | consumption, no min/max → null                           |
| Velier Limanu                | Mon–Fri                | —      | null                                                     |
| JT Watersports               | Mon–Fri                | —      | green zone only → null                                   |
| Portobella Beach             | Mon–Fri                | Jun 10 | consumption, no min/max → null                           |
| Microrezervație (Delfinariu) | Mon–Sun 9:30–16:00     | —      | ticket 2 RON student → ticketBani 200                    |
| Shut Up Beach                | Mon–Fri                | Jun 1  | consumption, no min/max → null                           |
| Zbor Hub (Constanța)         | Mon–Sun (availability) | —      | null                                                     |

Public/free (9): Ovidius Park, Santa Maria Bay, Parcul Tăbăcăriei, Faleza Cazino, Faleza 23 August, Faleza Ovidiu, Portul Turistic Tomis, Digul de la Plaja între Diguri, Cheile Dobrogei — all `{ minSpendBani: null, isPublic: true }`. VIP also includes an extra studio session at **Framed**.

### Artist roster — `ARTISTS` (Forward Music Agency; `knowledge/FWD_OFERTA_ARTISTI…txt` + §0.5 C6). `feeEurBani` = euro-cents.

National headliners: INNA 2*200_000 (rider: 1 suite, 1 sng+7 dbl, transport 2 EUR/km +VAT); Carla's Dreams 1_200_000 *(band 12–15k)_; The Motans 1_200_000 _(12–15k)_; Irina Rimes 1_200_000 _(12–15k)_; Parazitii 1_200_000; Grasu XXL 1_000_000; Puya 1_000_000; Minelli 900_000; Killa Fonic (band) 900_000; Iuliana Beregoi 850_000 _(§0.5 C6)\_; Alexandra Stan 800_000; Erika 800_000; Antonia 750_000; Alina Eremia 750_000; Nicole Cherry 750_000; Guess Who 700_000; La Familia 700_000; Mira 650_000; Satra B.E.N.Z. 650_000; Feli 600_000; Rares Band 600_000; Randi 590_000; Killa Fonic (DJ set) 590_000; Emaa 550_000; Ami 550_000.

Mid/DJ/band: Speak 500_000; Stefania 500_000; Rares DJ 500_000; Satoshi Band 500_000; Vescan 450_000; Live Band 450_000; Andrei Ursu (WRS) 400_000; Holy Molly 400_000; Majii 400_000; Florian Rus 350_000; Olivia Addams 350_000; Satoshi DJ 350_000; Dara 300_000; Bitza 300_000; Eva Timush 300_000; Adi Istrate 280_000; Yuka Band 280_000; Yuka DJ 230_000; Tobi Ibitoye 200_000; Dayana 200_000; Faust 200_000; Dangerosu 200_000; Raku 200_000.

Each artist: `{ slug, name, feeEurBani, category: "national"|"mid"|"dj_band", rider?: string, feeNote?: string }`. Artist-economics rule (Star Global): "Artist Național min 250 RON/abs" → €7,500 ÷ 150 = 250 RON/grad ✓ (engine I4 computes; we only store).

### Config — `CATALOG_CONFIG` + `DISCOUNT_RULES` + `THRESHOLDS` (preserved)

```ts
export const CATALOG_CONFIG = {
  eurDisplayRate: EUR_DISPLAY_RATE, // 5.0 (re-exported from contracts; not redefined)
  vatRatePct: VAT_RATE, // 21
  currency: "RON",
} as const;
// THRESHOLDS preserved exactly: { liveBandIncludedMinGraduates: 150, nationalArtistIncludedMinGraduates: 200 }
export const DISCOUNT_RULES = [
  { code: "EARLY_BIRD", kind: "pct", value: 5, scope: "subtotal", note: "R9 −5% early bird" },
  {
    code: "FREE_ALBUM_DIRIGINTE",
    kind: "free_unit",
    value: 1,
    scope: "ALBUM_I",
    note: "diriginte free album at ≥20",
  },
] as const;
```

---

## Tasks

> Run all commands from the repo root unless noted. Each task ends with a commit. After Task 0, dependency installs are done once (Task 1).

### Task 0: De-risk spike — prove PGlite + pgvector + HNSW (no commit; throwaway)

**Files:** Create throwaway `packages/db/scratch-spike.mts` (delete after).

- [ ] **Step 1: Add the test dep**

```bash
# 0.5.x split the vector extension into its own package; pin both (peer-pins pglite 0.5.1).
pnpm --filter @venue/db add -D @electric-sql/pglite@0.5.1 @electric-sql/pglite-pgvector
```

- [ ] **Step 2: Write the spike**

```ts
// packages/db/scratch-spike.mts
import { PGlite } from "@electric-sql/pglite";
import { vector } from "@electric-sql/pglite-pgvector"; // 0.5.x moved the ext out of /vector

const db = await new PGlite({ extensions: { vector } });
await db.exec(`CREATE EXTENSION IF NOT EXISTS vector;`);
await db.exec(`CREATE TABLE t (id serial primary key, e vector(3));`);
await db.exec(`CREATE INDEX t_e_idx ON t USING hnsw (e vector_cosine_ops);`); // the risky one
await db.exec(`INSERT INTO t (e) VALUES ('[1,0,0]'), ('[0,1,0]'), ('[0.9,0.1,0]');`);
const r = await db.query(`SELECT id FROM t ORDER BY e <=> '[1,0,0]' LIMIT 2;`);
console.log("HNSW OK; nearest ids:", r.rows);
```

- [ ] **Step 3: Run it**

Run: `pnpm --filter @venue/db exec tsx scratch-spike.mts`
Expected: prints `HNSW OK; nearest ids: [ { id: 1 }, { id: 3 } ]` (or similar ordered result).

- [ ] **Step 4: Record the outcome + delete the spike**

- If it **succeeds** → confirm D-D primary path (migrations run unmodified on PGlite). Proceed.
- If `CREATE INDEX … USING hnsw` **throws** in PGlite → adopt **Fallback F-0**: `makeTestDb()` runs migrations with a statement-level runner that executes each `--> statement-breakpoint`-split statement and **tolerates only** the known HNSW `CREATE INDEX` statement on PGlite (cosine ordering via `<=>` is still correct without the index — it just seq-scans). The HNSW index stays in the committed migration (correct for Neon/prod); the test path documents the single tolerated statement. (If even the `vector` type fails, switch tests to a disposable Neon branch gated by `TEST_DATABASE_URL` — last resort, non-hermetic.)

```bash
rm packages/db/scratch-spike.mts
```

---

### Task 1: `packages/catalog` deps + Zod schemas + local entity types

**Files:**

- Modify: `packages/catalog/package.json`
- Create: `packages/catalog/src/schema.ts`
- Create: `packages/catalog/vitest.config.ts`

- [ ] **Step 1: Add deps**

```bash
pnpm --filter @venue/catalog add zod
pnpm --filter @venue/catalog add -D vitest @vitest/coverage-v8
```

- [ ] **Step 2: vitest config (coverage ≥90%)**

```ts
// packages/catalog/vitest.config.ts
import { defineConfig } from "vitest/config";
export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      exclude: ["src/**/*.test.ts"],
      thresholds: { lines: 90, functions: 90, statements: 90, branches: 85 },
    },
  },
});
```

- [ ] **Step 3: Zod schemas + local types**

```ts
// packages/catalog/src/schema.ts
import { z } from "zod";

// Mirror the FROZEN @venue/contracts CatalogItem shape (do not re-import to keep this validatable standalone).
export const localeStr = z.object({ en: z.string().min(1), ro: z.string().min(1) });
export const unitEnum = z.enum(["per_graduate", "per_class", "per_booking", "per_attendee"]);

export const catalogItemSchema = z.object({
  sku: z.string().min(1),
  name: localeStr,
  priceBani: z.number().int().nonnegative(),
  unit: unitEnum,
  tierGroup: z.enum(["package", "photo", "video", "album", "artist"]).nullable(),
  minParticipants: z.number().int().positive().optional(),
  requires: z.array(z.string()).optional(),
  optIn: z.boolean().optional(),
});

export const packageSchema = z.object({
  sku: z.string(),
  tier: z.enum(["BASE", "EXPERT", "VIP"]),
  priceBani: z.number().int().positive(),
  minParticipants: z.number().int().positive(),
  outdoorAddOnBani: z.number().int().nonnegative(),
  highlights: z.array(z.string()).min(1),
});

export const banquetVenueSchema = z.object({
  slug: z.string(),
  name: z.string(),
  tier: z.enum(["representative", "premium", "beach_club"]),
  pricePerPersonBani: z.number().int().positive(),
  bandMinRon: z.number().int().positive(),
  bandMaxRon: z.number().int().positive(),
});

export const photoLocationSchema = z.object({
  slug: z.string(),
  name: z.string(),
  area: z.string().optional(),
  isPublic: z.boolean(),
  schedule: z.string().optional(),
  availableFrom: z.string().optional(), // ISO-ish "06-01" or free text
  minSpendBani: z.number().int().nonnegative().nullable(),
  ticketBani: z.number().int().nonnegative().optional(),
  note: z.string().optional(),
});

export const artistSchema = z.object({
  slug: z.string(),
  name: z.string(),
  feeEurBani: z.number().int().positive(), // euro-cents (see DA-4)
  category: z.enum(["national", "mid", "dj_band"]),
  rider: z.string().optional(),
  feeNote: z.string().optional(),
});

export const discountRuleSchema = z.object({
  code: z.string(),
  kind: z.enum(["pct", "free_unit"]),
  value: z.number(),
  scope: z.string(),
  note: z.string(),
});

export type Package = z.infer<typeof packageSchema>;
export type BanquetVenue = z.infer<typeof banquetVenueSchema>;
export type PhotoLocation = z.infer<typeof photoLocationSchema>;
export type Artist = z.infer<typeof artistSchema>;
export type DiscountRule = z.infer<typeof discountRuleSchema>;
```

- [ ] **Step 4: Commit**

```bash
git add packages/catalog/package.json packages/catalog/src/schema.ts packages/catalog/vitest.config.ts pnpm-lock.yaml
git commit -m "feat(catalog): add zod + local entity schemas for real catalog v2"
```

---

### Task 2: `packages/catalog` — extend `CATALOG` (items) + packages, TDD

**Files:**

- Create: `packages/catalog/src/items.ts`
- Create: `packages/catalog/src/index.test.ts` (start it here)
- Modify: `packages/catalog/src/index.ts`

- [ ] **Step 1: Failing test — API preserved + extras present + Zod-valid**

```ts
// packages/catalog/src/index.test.ts
import { describe, expect, it } from "vitest";
import { CATALOG, THRESHOLDS, findItem, PACKAGES } from "./index";
import { catalogItemSchema, packageSchema } from "./schema";

describe("catalog items", () => {
  it("preserves the engine-facing public API (SKUs + prices I4 depends on)", () => {
    expect(findItem("PKG_EXPERT")?.priceBani).toBe(20000);
    expect(findItem("OUTDOOR")?.priceBani).toBe(8000);
    expect(THRESHOLDS.liveBandIncludedMinGraduates).toBe(150);
    expect(THRESHOLDS.nationalArtistIncludedMinGraduates).toBe(200);
  });
  it("adds the §0.5 C2 extras", () => {
    for (const sku of ["CANDY_BAR", "LED_SCREEN", "GOWN_PRODUCTION", "CHIAVARI_CHAIR"]) {
      expect(findItem(sku), sku).toBeDefined();
    }
    expect(findItem("CANDY_BAR")?.priceBani).toBe(5000);
  });
  it("every CATALOG row Zod-validates and SKUs are unique", () => {
    const seen = new Set<string>();
    for (const item of CATALOG) {
      expect(() => catalogItemSchema.parse(item), item.sku).not.toThrow();
      expect(seen.has(item.sku)).toBe(false);
      seen.add(item.sku);
    }
  });
  it("PACKAGES (BASE/EXPERT/VIP) Zod-validate", () => {
    expect(PACKAGES).toHaveLength(3);
    for (const p of PACKAGES) expect(() => packageSchema.parse(p)).not.toThrow();
  });
});
```

- [ ] **Step 2: Run → fails** (`findItem` from "./index" missing new exports / extras).

Run: `pnpm --filter @venue/catalog exec vitest run`
Expected: FAIL (CANDY_BAR undefined; PACKAGES not exported).

- [ ] **Step 3: Implement `items.ts`** — move CATALOG here, preserve existing rows verbatim, append extras, add PACKAGES. (Use the Canonical data appendix tables.)

```ts
// packages/catalog/src/items.ts
import type { CatalogItem } from "@venue/contracts";
import type { Package } from "./schema";

export const CATALOG = [
  // --- preserved verbatim (engine I4 + golden tests depend on these) ---
  {
    sku: "PKG_BASE",
    name: { en: "Ceremony — Base", ro: "Festivitate — Base" },
    priceBani: 10000,
    unit: "per_graduate",
    tierGroup: "package",
    minParticipants: 25,
  },
  {
    sku: "PKG_EXPERT",
    name: { en: "Ceremony — Expert", ro: "Festivitate — Expert" },
    priceBani: 20000,
    unit: "per_graduate",
    tierGroup: "package",
    minParticipants: 20,
  },
  {
    sku: "PKG_VIP",
    name: { en: "Ceremony — VIP", ro: "Festivitate — VIP" },
    priceBani: 26000,
    unit: "per_graduate",
    tierGroup: "package",
    minParticipants: 20,
  },
  {
    sku: "OUTDOOR",
    name: { en: "Outdoor add-on", ro: "Supliment outdoor" },
    priceBani: 8000,
    unit: "per_graduate",
    tierGroup: null,
  },
  {
    sku: "TOCA_PRINT",
    name: { en: "Personalized cap (print)", ro: "Tocă personalizată (print)" },
    priceBani: 9000,
    unit: "per_graduate",
    tierGroup: null,
    optIn: true,
  },
  {
    sku: "TOCA_PAINTED",
    name: { en: "Personalized cap (hand-painted)", ro: "Tocă personalizată (pictată)" },
    priceBani: 20000,
    unit: "per_graduate",
    tierGroup: null,
    optIn: true,
  },
  {
    sku: "ALBUM_I",
    name: { en: "Album — Offer I (20x20)", ro: "Album — Oferta I (20x20)" },
    priceBani: 11000,
    unit: "per_graduate",
    tierGroup: "album",
    minParticipants: 20,
  },
  {
    sku: "ALBUM_II",
    name: { en: "Album — Offer II (20x30)", ro: "Album — Oferta II (20x30)" },
    priceBani: 14000,
    unit: "per_graduate",
    tierGroup: "album",
    minParticipants: 20,
  },
  {
    sku: "BANQUET",
    name: { en: "Banquet (per person)", ro: "Banchet (de persoană)" },
    priceBani: 56000,
    unit: "per_attendee",
    tierGroup: null,
    minParticipants: 100,
  },
  {
    sku: "AFTERPARTY",
    name: { en: "Afterparty at sunrise", ro: "Afterparty at sunrise" },
    priceBani: 5000,
    unit: "per_graduate",
    tierGroup: null,
  },
  // --- new §0.5 C2 extras ---
  {
    sku: "CAP_CUSTOM_GRAPHIC",
    name: { en: "Custom cap graphic", ro: "Capac custom graphic" },
    priceBani: 10000,
    unit: "per_graduate",
    tierGroup: null,
    optIn: true,
  },
  {
    sku: "TEACHER_FLOWERS",
    name: { en: "Teacher bouquets", ro: "Buchete flori diriginți" },
    priceBani: 10000,
    unit: "per_booking",
    tierGroup: null,
    optIn: true,
  },
  {
    sku: "CANDY_BAR",
    name: { en: "Candy bar", ro: "Candy bar" },
    priceBani: 5000,
    unit: "per_graduate",
    tierGroup: null,
    optIn: true,
  },
  {
    sku: "GOWN_PRODUCTION",
    name: { en: "Gown production (kept)", ro: "Producție robă (kept)" },
    priceBani: 7000,
    unit: "per_graduate",
    tierGroup: null,
    optIn: true,
  },
  {
    sku: "LED_SCREEN",
    name: { en: "LED screen", ro: "Ecran LED" },
    priceBani: 3000,
    unit: "per_graduate",
    tierGroup: null,
    optIn: true,
  },
  {
    sku: "FIREWORKS_CONFETTI",
    name: { en: "Daily fireworks/confetti", ro: "Artificii/confetti" },
    priceBani: 3000,
    unit: "per_graduate",
    tierGroup: null,
    optIn: true,
  },
  {
    sku: "PROSECCO_COFFEE",
    name: { en: "Prosecco stand & coffee bike", ro: "Prosecco & coffee bike" },
    priceBani: 4000,
    unit: "per_graduate",
    tierGroup: null,
    optIn: true,
  },
  {
    sku: "CHIAVARI_CHAIR",
    name: { en: "Chiavari companion chair", ro: "Scaun chiavari" },
    priceBani: 1500,
    unit: "per_attendee",
    tierGroup: null,
    optIn: true,
  },
] as const satisfies readonly CatalogItem[];

export function findItem(sku: string): CatalogItem | undefined {
  return CATALOG.find((i) => i.sku === sku);
}

export const PACKAGES: readonly Package[] = [
  {
    sku: "PKG_BASE",
    tier: "BASE",
    priceBani: 10000,
    minParticipants: 25,
    outdoorAddOnBani: 8000,
    highlights: [
      "robă rental",
      "tocă (kept)",
      "eșarfă + insignă",
      "diplomă pe catifea",
      "gift box",
      "1 photographer/class",
      "post-ceremony photo session",
      "server access",
    ],
  },
  {
    sku: "PKG_EXPERT",
    tier: "EXPERT",
    priceBani: 20000,
    minParticipants: 20,
    outdoorAddOnBani: 8000,
    highlights: [
      "BASE + medals & diplomas",
      "orange-carpet session",
      "photobooth + 360 videobooth",
      "nostalgia photocorner",
      "mascot",
      "3 photo corners",
      "livestream",
      "4K film + after-movie",
      "1 pro session in 20+ locations",
      "full organization (MC, sound, fireworks, crew, transport)",
    ],
  },
  {
    sku: "PKG_VIP",
    tier: "VIP",
    priceBani: 26000,
    minParticipants: 20,
    outdoorAddOnBani: 8000,
    highlights: [
      "EXPERT + trophies/distinctions",
      "walk-of-fame video",
      "year-book",
      "studio session",
      "prosecco van + drinks bars",
      "grand entrance",
      "presenter",
      "cold-drinks free bar",
      "premium boxes",
    ],
  },
];
```

- [ ] **Step 4: Re-export from `index.ts`** (preserve existing exports, add new). Replace the inline CATALOG with re-exports:

```ts
// packages/catalog/src/index.ts
export * from "./items"; // CATALOG, findItem, PACKAGES
export { THRESHOLDS } from "./config";
// (venues/photo-locations/artists/config exports added in Tasks 3–4)
```

(Keep `THRESHOLDS` value identical — it moves to `config.ts` in Task 4; until then, temporarily keep it in `index.ts`. To avoid a broken intermediate, define `THRESHOLDS` in `config.ts` now — Step 5.)

- [ ] **Step 5: Minimal `config.ts` (THRESHOLDS only for now)**

```ts
// packages/catalog/src/config.ts
export const THRESHOLDS = {
  liveBandIncludedMinGraduates: 150,
  nationalArtistIncludedMinGraduates: 200,
} as const;
```

- [ ] **Step 6: Run → pass.** Run: `pnpm --filter @venue/catalog exec vitest run` → PASS. Then verify engine still compiles: `pnpm --filter @venue/core typecheck && pnpm --filter @venue/core exec vitest run` → PASS (GC-R1 golden green).

- [ ] **Step 7: Commit**

```bash
git add packages/catalog/src
git commit -m "feat(catalog): extend CATALOG with real v2 extras + PACKAGES (API preserved)"
```

---

### Task 3: `packages/catalog` — venues, photo-locations, artists datasets, TDD

**Files:**

- Create: `packages/catalog/src/venues.ts`, `src/photo-locations.ts`, `src/artists.ts`
- Modify: `packages/catalog/src/index.test.ts`, `src/index.ts`

- [ ] **Step 1: Failing tests** (append to `index.test.ts`) — every dataset Zod-validates, counts match, helpers work, slugs unique.

```ts
import {
  BANQUET_VENUES,
  PHOTO_LOCATIONS,
  ARTISTS,
  findVenue,
  findArtist,
  findPhotoLocation,
} from "./index";
import { banquetVenueSchema, photoLocationSchema, artistSchema } from "./schema";

describe("catalog datasets", () => {
  it("banquet venues validate + include the GC-R1 560 anchor", () => {
    expect(BANQUET_VENUES.length).toBeGreaterThanOrEqual(14);
    for (const v of BANQUET_VENUES) expect(() => banquetVenueSchema.parse(v)).not.toThrow();
    expect(findVenue("porto-del-sole")?.pricePerPersonBani).toBe(56000);
  });
  it("has all 26 photo locations, validated, 9 public", () => {
    expect(PHOTO_LOCATIONS).toHaveLength(26);
    for (const p of PHOTO_LOCATIONS) expect(() => photoLocationSchema.parse(p)).not.toThrow();
    expect(PHOTO_LOCATIONS.filter((p) => p.isPublic)).toHaveLength(9);
    expect(findPhotoLocation("crama-rasova")?.minSpendBani).toBe(7500);
    expect(findPhotoLocation("delfinariu")?.ticketBani).toBe(200);
  });
  it("artist roster validates + INNA economics check", () => {
    expect(ARTISTS.length).toBeGreaterThanOrEqual(20);
    for (const a of ARTISTS) expect(() => artistSchema.parse(a)).not.toThrow();
    const inna = findArtist("inna")!;
    // costPerGrad for 200 grads = round(feeEurBani * 5.0 / 200) bani = 55000 = 550 RON
    expect(Math.round((inna.feeEurBani * 5.0) / 200)).toBe(55000);
  });
});
```

- [ ] **Step 2: Run → fails** (datasets/helpers missing).

- [ ] **Step 3: Implement the three dataset files** using the Canonical data appendix. Each `as const satisfies readonly T[]`, with a `find*` helper and a sourced header comment citing §0.5 + the `knowledge/` file. (Full rows: 14 venues, 26 photo locations, ~46 artists — transcribe from the appendix; `slug` = kebab-case of name.)

- [ ] **Step 4: Wire exports in `index.ts`**

```ts
export * from "./venues"; // BANQUET_VENUES, findVenue
export * from "./photo-locations"; // PHOTO_LOCATIONS, findPhotoLocation
export * from "./artists"; // ARTISTS, findArtist
```

- [ ] **Step 5: Run → pass.** Run: `pnpm --filter @venue/catalog exec vitest run`.

- [ ] **Step 6: Commit**

```bash
git add packages/catalog/src
git commit -m "feat(catalog): real banquet venues, 26 photo locations, Forward Music roster"
```

---

### Task 4: `packages/catalog` — config + `validateCatalog()` + ≥90% coverage gate

**Files:**

- Modify: `packages/catalog/src/config.ts`, `src/index.ts`, `src/index.test.ts`

- [ ] **Step 1: Failing test — `validateCatalog()` returns ok + config exposes contract constants**

```ts
import { validateCatalog, CATALOG_CONFIG, DISCOUNT_RULES } from "./index";
it("validateCatalog() validates the whole catalog at once", () => {
  expect(validateCatalog()).toEqual({ ok: true, errors: [] });
});
it("config re-exports the FROZEN contract rates (no redefinition)", () => {
  expect(CATALOG_CONFIG.eurDisplayRate).toBe(5.0);
  expect(CATALOG_CONFIG.vatRatePct).toBe(21);
  expect(DISCOUNT_RULES.find((d) => d.code === "EARLY_BIRD")?.value).toBe(5);
});
```

- [ ] **Step 2: Run → fails.**

- [ ] **Step 3: Implement config + aggregate validator**

```ts
// packages/catalog/src/config.ts (extend)
import { EUR_DISPLAY_RATE, VAT_RATE } from "@venue/contracts";
import type { DiscountRule } from "./schema";

export const THRESHOLDS = {
  liveBandIncludedMinGraduates: 150,
  nationalArtistIncludedMinGraduates: 200,
} as const;
export const CATALOG_CONFIG = {
  eurDisplayRate: EUR_DISPLAY_RATE,
  vatRatePct: VAT_RATE,
  currency: "RON",
} as const;
export const DISCOUNT_RULES: readonly DiscountRule[] = [
  { code: "EARLY_BIRD", kind: "pct", value: 5, scope: "subtotal", note: "R9 −5% early bird" },
  {
    code: "FREE_ALBUM_DIRIGINTE",
    kind: "free_unit",
    value: 1,
    scope: "ALBUM_I",
    note: "diriginte free album at ≥20",
  },
];
```

```ts
// packages/catalog/src/validate.ts
import { CATALOG } from "./items";
import { BANQUET_VENUES } from "./venues";
import { PHOTO_LOCATIONS } from "./photo-locations";
import { ARTISTS } from "./artists";
import { catalogItemSchema, banquetVenueSchema, photoLocationSchema, artistSchema } from "./schema";

export function validateCatalog(): { ok: boolean; errors: string[] } {
  const errors: string[] = [];
  const check = (
    name: string,
    rows: readonly unknown[],
    schema: { safeParse: (x: unknown) => { success: boolean; error?: unknown } },
  ) => {
    rows.forEach((r, i) => {
      const res = schema.safeParse(r);
      if (!res.success) errors.push(`${name}[${i}]: ${String(res.error)}`);
    });
  };
  check("CATALOG", CATALOG, catalogItemSchema);
  check("BANQUET_VENUES", BANQUET_VENUES, banquetVenueSchema);
  check("PHOTO_LOCATIONS", PHOTO_LOCATIONS, photoLocationSchema);
  check("ARTISTS", ARTISTS, artistSchema);
  return { ok: errors.length === 0, errors };
}
```

Add `export * from "./config"; export * from "./validate";` to `index.ts`.

- [ ] **Step 4: Run + coverage ≥90%.** Run: `pnpm --filter @venue/catalog exec vitest run --coverage` → PASS, all thresholds met. Add tests for any uncovered helper branch.

- [ ] **Step 5: Add scripts + commit**

Add to `packages/catalog/package.json` scripts: `"test": "vitest run"`, `"coverage": "vitest run --coverage"`.

```bash
git add packages/catalog
git commit -m "feat(catalog): config + validateCatalog() + 90% coverage gate"
```

---

### Task 5: `packages/db` — full schema

**Files:** Modify `packages/db/src/schema.ts`; create `packages/db/src/schema.test.ts`.

- [ ] **Step 1: Failing test — schema exports the new tables with key columns**

```ts
// packages/db/src/schema.test.ts
import { describe, expect, it } from "vitest";
import * as schema from "./schema";
describe("schema", () => {
  it("exposes the catalog + ops + booking + rag tables", () => {
    for (const t of [
      "items",
      "packages",
      "extras",
      "albums",
      "venues",
      "artists",
      "photoLocations",
      "discountRules",
      "thresholds",
      "bundles",
      "vendors",
      "ingestionRuns",
      "schools",
      "classes",
      "bookings",
      "bookingLines",
      "ragChunks",
      "users",
    ]) {
      expect(schema[t as keyof typeof schema], t).toBeDefined();
    }
  });
});
```

- [ ] **Step 2: Run → fails.**

- [ ] **Step 3: Implement `schema.ts`** — full tables (money columns integer bani; EN/RO `*_en`/`*_ro` for user-facing labels; `vector(EMBED_DIM)` for embeddings). Key shapes:

```ts
import { EMBED_DIM } from "@venue/contracts";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { vector } from "./vector";

export const items = pgTable("items", {
  sku: text("sku").primaryKey(),
  nameEn: text("name_en").notNull(),
  nameRo: text("name_ro").notNull(),
  priceBani: integer("price_bani").notNull(),
  unit: text("unit").notNull(),
  tierGroup: text("tier_group"),
  minParticipants: integer("min_participants"),
  optIn: boolean("opt_in").notNull().default(false),
  requires: jsonb("requires").$type<string[]>(),
});
export const packages = pgTable("packages", {
  sku: text("sku").primaryKey(),
  tier: text("tier").notNull(),
  priceBani: integer("price_bani").notNull(),
  minParticipants: integer("min_participants").notNull(),
  outdoorAddOnBani: integer("outdoor_add_on_bani").notNull().default(0),
  highlights: jsonb("highlights").$type<string[]>().notNull(),
});
export const extras = pgTable("extras", {
  // view-like subset of items (optIn / non-package)
  sku: text("sku").primaryKey(),
  nameEn: text("name_en").notNull(),
  nameRo: text("name_ro").notNull(),
  priceBani: integer("price_bani").notNull(),
  unit: text("unit").notNull(),
});
export const albums = pgTable("albums", {
  sku: text("sku").primaryKey(),
  nameEn: text("name_en").notNull(),
  nameRo: text("name_ro").notNull(),
  priceBani: integer("price_bani").notNull(),
  minParticipants: integer("min_participants"),
});
export const venues = pgTable("venues", {
  slug: text("slug").primaryKey(),
  name: text("name").notNull(),
  tier: text("tier").notNull(),
  pricePerPersonBani: integer("price_per_person_bani").notNull(),
  bandMinRon: integer("band_min_ron").notNull(),
  bandMaxRon: integer("band_max_ron").notNull(),
});
export const artists = pgTable("artists", {
  slug: text("slug").primaryKey(),
  name: text("name").notNull(),
  feeEurBani: integer("fee_eur_bani").notNull(), // euro-cents (see plan DA-4)
  category: text("category").notNull(),
  rider: text("rider"),
  feeNote: text("fee_note"),
});
export const photoLocations = pgTable("photo_locations", {
  slug: text("slug").primaryKey(),
  name: text("name").notNull(),
  area: text("area"),
  isPublic: boolean("is_public").notNull().default(false),
  schedule: text("schedule"),
  availableFrom: text("available_from"),
  minSpendBani: integer("min_spend_bani"),
  ticketBani: integer("ticket_bani"),
  note: text("note"),
});
export const discountRules = pgTable("discount_rules", {
  code: text("code").primaryKey(),
  kind: text("kind").notNull(),
  value: integer("value").notNull(),
  scope: text("scope").notNull(),
  note: text("note"),
});
export const thresholds = pgTable("thresholds", {
  // config rows (engine I4 may read)
  key: text("key").primaryKey(),
  value: integer("value").notNull(),
  note: text("note"),
});
export const bundles = pgTable("bundles", {
  // reserved; v2 has none (plan DA-6)
  id: text("id").primaryKey(),
  nameEn: text("name_en").notNull(),
  nameRo: text("name_ro").notNull(),
  priceBani: integer("price_bani").notNull(),
  includes: jsonb("includes").$type<{ sku: string; qty: number }[]>(),
});
export const vendors = pgTable("vendors", {
  id: serial("id").primaryKey(),
  kind: text("kind").notNull(),
  name: text("name").notNull(),
  data: jsonb("data"),
  source: text("source"),
});
export const ingestionRuns = pgTable("ingestion_runs", {
  id: serial("id").primaryKey(),
  source: text("source").notNull(),
  status: text("status").notNull().default("running"),
  chunks: integer("chunks").notNull().default(0),
  startedAt: timestamp("started_at").defaultNow().notNull(),
  finishedAt: timestamp("finished_at"),
  error: text("error"),
});
export const schools = pgTable("schools", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  level: text("level"),
  city: text("city"),
});
export const classes = pgTable("classes", {
  id: serial("id").primaryKey(),
  schoolId: integer("school_id").references(() => schools.id),
  school: text("school").notNull(),
  level: text("level").notNull(),
  classSize: integer("class_size").notNull(),
  ceremonyDate: text("ceremony_date"),
  locale: text("locale").notNull().default("ro"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
export const bookings = pgTable(
  "bookings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    bookingRef: text("booking_ref").notNull(), // e.g. SGA-7F3K
    classId: integer("class_id").references(() => classes.id),
    status: text("status").notNull().default("draft"),
    totalBani: integer("total_bani").notNull().default(0),
    locale: text("locale").notNull().default("ro"),
    summary: jsonb("summary"), // full engine BookingSummary snapshot
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({ refUq: uniqueIndex("bookings_booking_ref_uq").on(t.bookingRef) }),
);
export const bookingLines = pgTable("booking_lines", {
  id: serial("id").primaryKey(),
  bookingId: uuid("booking_id")
    .references(() => bookings.id)
    .notNull(),
  sku: text("sku").notNull(),
  qty: integer("qty").notNull().default(1),
  lineTotalBani: integer("line_total_bani").notNull().default(0),
});
export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    email: text("email").notNull(),
    role: text("role").notNull().default("viewer"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({ emailUq: uniqueIndex("users_email_uq").on(t.email) }),
);
export const ragChunks = pgTable(
  "rag_chunks",
  {
    id: serial("id").primaryKey(),
    content: text("content").notNull(),
    source: text("source"),
    metadata: jsonb("metadata"),
    embedding: vector("embedding", EMBED_DIM),
  },
  (t) => ({
    embIdx: index("rag_chunks_embedding_idx").using("hnsw", t.embedding.op("vector_cosine_ops")),
  }),
);
```

- [ ] **Step 4: Run → pass.** `pnpm --filter @venue/db exec vitest run schema.test.ts`.

- [ ] **Step 5: Commit**

```bash
git add packages/db/src/schema.ts packages/db/src/schema.test.ts
git commit -m "feat(db): full schema — catalog, ops, bookings, rag, users"
```

---

### Task 6: `packages/db` — regenerate clean baseline migration (ext + HNSW)

**Files:** Regenerate `packages/db/drizzle/0000_*.sql` + `drizzle/meta/*`.

- [ ] **Step 1: Remove old baseline + regenerate**

```bash
rm -f packages/db/drizzle/0000_*.sql
rm -rf packages/db/drizzle/meta
pnpm --filter @venue/db generate     # drizzle-kit generate
```

- [ ] **Step 2: Hand-author `CREATE EXTENSION` first + verify HNSW present.** Open the generated `drizzle/0000_*.sql`; ensure the **first** statement is `CREATE EXTENSION IF NOT EXISTS vector;` (drizzle places it because of the vector column; if not first, move it above any `vector(1536)` table) and the HNSW index line exists:

```sql
CREATE INDEX IF NOT EXISTS "rag_chunks_embedding_idx" ON "rag_chunks" USING hnsw ("embedding" vector_cosine_ops);
```

- [ ] **Step 3: Sanity-check the SQL** compiles by running it through the PGlite harness in Task 9 (deferred). For now: `git add -n` review the diff; confirm money columns are `integer`, FKs present, `bookings.id uuid`, unique indexes present.

- [ ] **Step 4: Commit**

```bash
git add packages/db/drizzle
git commit -m "feat(db): clean baseline migration with CREATE EXTENSION vector + HNSW"
```

---

### Task 7: `packages/db` — `transaction()` + driver-split docs, TDD (PGlite)

**Files:** Modify `packages/db/src/client.ts`; create `packages/db/src/testing.ts` + `client.test.ts`.

- [ ] **Step 1: `testing.ts` — ephemeral PGlite DB running the REAL migrations**

```ts
// packages/db/src/testing.ts  (test-support; excluded from coverage include)
import { PGlite } from "@electric-sql/pglite";
import { vector } from "@electric-sql/pglite-pgvector"; // 0.5.x moved the ext out of /vector
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import * as schema from "./schema";

const migrationsFolder = resolve(dirname(fileURLToPath(import.meta.url)), "../drizzle");

export type TestDb = ReturnType<typeof drizzle<typeof schema>> & { $client: PGlite };
export async function makeTestDb(): Promise<TestDb> {
  const client = await new PGlite({ extensions: { vector } });
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder }); // runs the REAL journaled SQL (ext + HNSW)
  return Object.assign(db, { $client: client });
}
```

_(If Task 0 chose Fallback F-0, replace `migrate(...)` with the tolerant statement-runner described there.)_

- [ ] **Step 2: Failing test — `transaction()` commits atomically + rolls back**

```ts
// packages/db/src/client.test.ts
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { makeTestDb, type TestDb } from "./testing";
import { transaction } from "./client";
import { bookings, bookingLines } from "./schema";

let db: TestDb;
beforeAll(async () => {
  db = await makeTestDb();
});
afterAll(async () => {
  await db.$client.close();
});

describe("transaction()", () => {
  it("commits a booking + lines atomically", async () => {
    await transaction(async (tx) => {
      const [b] = await tx
        .insert(bookings)
        .values({ bookingRef: "SGA-OK", totalBani: 4200000 })
        .returning();
      await tx.insert(bookingLines).values([
        { bookingId: b.id, sku: "PKG_EXPERT", qty: 150, lineTotalBani: 3000000 },
        { bookingId: b.id, sku: "OUTDOOR", qty: 150, lineTotalBani: 1200000 },
      ]);
    }, db);
    const lines = await db.select().from(bookingLines);
    expect(lines).toHaveLength(2);
  });
  it("rolls back the whole booking on error (no orphan lines)", async () => {
    const before = (await db.select().from(bookings)).length;
    await expect(
      transaction(async (tx) => {
        const [b] = await tx
          .insert(bookings)
          .values({ bookingRef: "SGA-BAD", totalBani: 1 })
          .returning();
        await tx
          .insert(bookingLines)
          .values({ bookingId: b.id, sku: "X", qty: 1, lineTotalBani: 1 });
        throw new Error("boom");
      }, db),
    ).rejects.toThrow("boom");
    expect((await db.select().from(bookings)).length).toBe(before);
    expect(
      await db
        .select()
        .from(bookingLines)
        .where(sql`sku = 'X'`),
    ).toHaveLength(0);
  });
});
```

- [ ] **Step 3: Run → fails** (`transaction` not exported).

- [ ] **Step 4: Implement `transaction()` in `client.ts`** (keep existing `db()`/`txDb()`/`closeDb()`; make `txDb()` use the **pooled** `DATABASE_URL` for runtime tx — correct — and add the helper; accept an injected handle for tests):

```ts
// add to client.ts
type AnyTxRunner = { transaction: <T>(fn: (tx: never) => Promise<T>) => Promise<T> };
/**
 * Run a function inside a DB transaction so a booking + N lines commit atomically.
 * Uses the WebSocket Pool (txDb) by default; tests pass a PGlite-backed handle.
 * NOTE: db() (neon-http) has NO transactions — never pass it here.
 */
export async function transaction<T>(
  fn: (tx: never) => Promise<T>,
  conn: AnyTxRunner = txDb() as unknown as AnyTxRunner,
): Promise<T> {
  return conn.transaction(fn);
}
```

(Refine the generic typing to the Drizzle tx type during implementation; the test pins behavior.)

- [ ] **Step 5: Run → pass.** `pnpm --filter @venue/db exec vitest run client.test.ts`.

- [ ] **Step 6: Commit**

```bash
git add packages/db/src/testing.ts packages/db/src/client.ts packages/db/src/client.test.ts
git commit -m "feat(db): atomic transaction() + ephemeral PGlite test harness"
```

---

### Task 8: `packages/db` — `searchKnowledge()` ordered similarity, TDD (PGlite)

**Files:** Modify `packages/db/src/vector.ts`; create `vector.test.ts`.

- [ ] **Step 1: Failing test — ordered cosine hits**

```ts
// packages/db/src/vector.test.ts
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { makeTestDb, type TestDb } from "./testing";
import { searchKnowledge } from "./vector";
import { ragChunks } from "./schema";
import { EMBED_DIM } from "@venue/contracts";

const e = (fill: (i: number) => number) => Array.from({ length: EMBED_DIM }, (_, i) => fill(i));
let db: TestDb;
beforeAll(async () => {
  db = await makeTestDb();
  await db.insert(ragChunks).values([
    { content: "near", embedding: e((i) => (i === 0 ? 1 : 0)) },
    { content: "far", embedding: e((i) => (i === 1 ? 1 : 0)) },
    { content: "close", embedding: e((i) => (i === 0 ? 0.9 : i === 1 ? 0.1 : 0)) },
  ]);
});
afterAll(async () => {
  await db.$client.close();
});

describe("searchKnowledge", () => {
  it("returns k hits ordered by cosine similarity to the query embedding", async () => {
    const hits = await searchKnowledge(
      e((i) => (i === 0 ? 1 : 0)),
      2,
      db,
    );
    expect(hits.map((h) => h.content)).toEqual(["near", "close"]);
    expect(hits[0].distance).toBeLessThanOrEqual(hits[1].distance);
  });
});
```

- [ ] **Step 2: Run → fails.**

- [ ] **Step 3: Implement `searchKnowledge` in `vector.ts`** (keep the `vector` customType; add the helper using cosine distance `<=>`):

```ts
import { sql } from "drizzle-orm";
import { EMBED_DIM } from "@venue/contracts";
// ...existing vector() customType...

export interface KnowledgeHit {
  id: number;
  content: string;
  source: string | null;
  distance: number;
}
type Queryable = { execute: (q: unknown) => Promise<{ rows?: KnowledgeHit[] } | KnowledgeHit[]> };

/** Top-k RAG chunks ordered by cosine distance to a query EMBEDDING (text→embedding is the AI lane's job). */
export async function searchKnowledge(
  queryEmbedding: number[],
  k = 5,
  conn: unknown,
): Promise<KnowledgeHit[]> {
  if (queryEmbedding.length !== EMBED_DIM)
    throw new Error(`searchKnowledge expects ${EMBED_DIM} dims`);
  const lit = `[${queryEmbedding.join(",")}]`;
  const q = sql`select id, content, source, (embedding <=> ${lit}::vector) as distance
                from rag_chunks where embedding is not null order by distance asc limit ${k}`;
  const res = await (conn as Queryable).execute(q);
  const rows = Array.isArray(res) ? res : (res.rows ?? []);
  return rows.map((r) => ({ ...r, distance: Number(r.distance) }));
}
```

(During impl, default `conn` to `db()` for production ergonomics: `conn: Queryable = db()` — import `db` from `./client`; keep the 3rd arg optional so the public call is `searchKnowledge(embedding, k)`.)

- [ ] **Step 4: Run → pass.** `pnpm --filter @venue/db exec vitest run vector.test.ts`.

- [ ] **Step 5: Commit**

```bash
git add packages/db/src/vector.ts packages/db/src/vector.test.ts
git commit -m "feat(db): searchKnowledge() pgvector cosine similarity helper"
```

---

### Task 9: `packages/db` — idempotent seeder, TDD (catalog round-trip + idempotency)

**Files:** Create `packages/db/src/seeder.ts`; modify `src/seed.ts`; create `seeder.test.ts`.

- [ ] **Step 1: Failing test — seeds the real catalog, round-trips, idempotent**

```ts
// packages/db/src/seeder.test.ts
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { makeTestDb, type TestDb } from "./testing";
import { seedDatabase } from "./seeder";
import { items, packages, venues, photoLocations, artists, thresholds } from "./schema";
import { CATALOG, PHOTO_LOCATIONS, ARTISTS } from "@venue/catalog";

let db: TestDb;
beforeAll(async () => {
  db = await makeTestDb();
});
afterAll(async () => {
  await db.$client.close();
});

describe("seedDatabase", () => {
  it("loads the real catalog v2 and round-trips values", async () => {
    await seedDatabase(db);
    expect(await db.select().from(items)).toHaveLength(CATALOG.length);
    expect(await db.select().from(packages)).toHaveLength(3);
    expect(await db.select().from(photoLocations)).toHaveLength(PHOTO_LOCATIONS.length);
    expect(await db.select().from(artists)).toHaveLength(ARTISTS.length);
    const exp = (await db.select().from(items)).find((i) => i.sku === "PKG_EXPERT");
    expect(exp?.priceBani).toBe(20000);
    const t = await db.select().from(thresholds);
    expect(t.find((r) => r.key === "live_band_min_graduates")?.value).toBe(150);
  });
  it("is idempotent: a second run does not duplicate rows", async () => {
    const before = (await db.select().from(items)).length;
    await seedDatabase(db); // re-run
    expect((await db.select().from(items)).length).toBe(before);
    expect((await db.select().from(venues)).length).toBe(14);
  });
});
```

- [ ] **Step 2: Run → fails.**

- [ ] **Step 3: Implement `seeder.ts`** — pure `seedDatabase(conn)` using `onConflictDoUpdate` (upsert) on every PK so re-runs don't duplicate. Map `@venue/catalog` → tables (items, packages, extras, albums, venues, artists, photo_locations, discount_rules, thresholds). Example shape:

```ts
// packages/db/src/seeder.ts
import {
  ARTISTS,
  BANQUET_VENUES,
  CATALOG,
  DISCOUNT_RULES,
  PACKAGES,
  PHOTO_LOCATIONS,
  THRESHOLDS,
} from "@venue/catalog";
import {
  artists,
  discountRules,
  items,
  packages,
  photoLocations,
  thresholds,
  venues,
} from "./schema";

type Conn = { insert: (t: never) => any };
export async function seedDatabase(conn: Conn): Promise<void> {
  for (const i of CATALOG)
    await (conn as any)
      .insert(items)
      .values({
        sku: i.sku,
        nameEn: i.name.en,
        nameRo: i.name.ro,
        priceBani: i.priceBani,
        unit: i.unit,
        tierGroup: i.tierGroup,
        minParticipants: i.minParticipants ?? null,
        optIn: i.optIn ?? false,
        requires: i.requires ?? null,
      })
      .onConflictDoUpdate({
        target: items.sku,
        set: { priceBani: i.priceBani, nameEn: i.name.en, nameRo: i.name.ro },
      });
  for (const p of PACKAGES)
    await (conn as any)
      .insert(packages)
      .values(p)
      .onConflictDoUpdate({ target: packages.sku, set: { priceBani: p.priceBani } });
  for (const v of BANQUET_VENUES)
    await (conn as any)
      .insert(venues)
      .values(v)
      .onConflictDoUpdate({
        target: venues.slug,
        set: { pricePerPersonBani: v.pricePerPersonBani },
      });
  for (const l of PHOTO_LOCATIONS)
    await (conn as any)
      .insert(photoLocations)
      .values(l)
      .onConflictDoUpdate({
        target: photoLocations.slug,
        set: { minSpendBani: l.minSpendBani ?? null },
      });
  for (const a of ARTISTS)
    await (conn as any)
      .insert(artists)
      .values(a)
      .onConflictDoUpdate({ target: artists.slug, set: { feeEurBani: a.feeEurBani } });
  for (const d of DISCOUNT_RULES)
    await (conn as any)
      .insert(discountRules)
      .values(d)
      .onConflictDoUpdate({ target: discountRules.code, set: { value: d.value } });
  const thr = [
    {
      key: "live_band_min_graduates",
      value: THRESHOLDS.liveBandIncludedMinGraduates,
      note: "live band INCLUDED",
    },
    {
      key: "national_artist_min_graduates",
      value: THRESHOLDS.nationalArtistIncludedMinGraduates,
      note: "national artist INCLUDED",
    },
    { key: "afterparty_min_bani_per_grad", value: 5000, note: "afterparty at sunrise" },
  ];
  for (const r of thr)
    await (conn as any)
      .insert(thresholds)
      .values(r)
      .onConflictDoUpdate({ target: thresholds.key, set: { value: r.value } });
  // (extras/albums map from CATALOG subsets; transcribe similarly)
}
```

(Tighten `Conn`/`any` typing during impl; the tests pin correctness. Run inserts inside a `transaction()` for atomicity if desired.)

- [ ] **Step 4: Thin CLI wrapper `seed.ts`**

```ts
// packages/db/src/seed.ts
import { closeDb, txDb } from "./client";
import { seedDatabase } from "./seeder";
async function main() {
  await seedDatabase(txDb());
  console.log("[seed] catalog v2 seeded.");
  await closeDb();
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
```

- [ ] **Step 5: Run → pass.** `pnpm --filter @venue/db exec vitest run seeder.test.ts`.

- [ ] **Step 6: Commit**

```bash
git add packages/db/src/seeder.ts packages/db/src/seed.ts packages/db/src/seeder.test.ts
git commit -m "feat(db): idempotent seeder loads real catalog v2 (upserts)"
```

---

### Task 10: `packages/db` — programmatic migrate + reset + validation + scripts

**Files:** Create `migrate.ts`, `reset.ts`; modify `validation.ts`, `index.ts`, `package.json`; modify root `package.json`.

- [ ] **Step 1: Programmatic migrate (Neon WS — works in CI/deploy)**

```ts
// packages/db/src/migrate.ts
import { neonConfig, Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import { migrate } from "drizzle-orm/neon-serverless/migrator";
import ws from "ws";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
neonConfig.webSocketConstructor = ws;
const folder = resolve(dirname(fileURLToPath(import.meta.url)), "../drizzle");
async function main() {
  const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL_UNPOOLED is not set");
  const pool = new Pool({ connectionString: url });
  await migrate(drizzle(pool), { migrationsFolder: folder });
  await pool.end();
  console.log("[migrate] applied.");
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
```

- [ ] **Step 2: `reset.ts` (drop → migrate → seed)**

```ts
// packages/db/src/reset.ts
import { neonConfig, Pool } from "@neondatabase/serverless";
import ws from "ws";
import { execFileSync } from "node:child_process";
neonConfig.webSocketConstructor = ws;
async function main() {
  const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL_UNPOOLED is not set");
  const pool = new Pool({ connectionString: url });
  await pool.query("DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;");
  await pool.end();
  execFileSync("tsx", ["src/migrate.ts"], { stdio: "inherit" });
  execFileSync("tsx", ["src/seed.ts"], { stdio: "inherit" });
  console.log("[reset] drop → migrate → seed complete.");
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
```

- [ ] **Step 3: `validation.ts` — drizzle-zod for new tables** (extend; keep existing exports). Add insert/select schemas for `items`, `bookings`, `bookingLines`.

- [ ] **Step 4: `index.ts` — export the new surface**

```ts
export * from "./client"; // db, txDb, transaction, closeDb
export * from "./vector"; // searchKnowledge, vector
export * from "./seeder"; // seedDatabase
export * as schema from "./schema";
export * from "./validation";
```

- [ ] **Step 5: `packages/db/package.json` scripts**

```jsonc
"scripts": {
  "generate": "drizzle-kit generate",
  "migrate": "tsx src/migrate.ts",          // programmatic (was: drizzle-kit migrate)
  "migrate:kit": "drizzle-kit migrate",     // keep CLI path available
  "push": "drizzle-kit push",
  "reset": "tsx src/reset.ts",
  "seed": "tsx src/seed.ts",
  "studio": "drizzle-kit studio",
  "test": "vitest run",
  "coverage": "vitest run --coverage",
  "typecheck": "tsc --noEmit"
}
```

- [ ] **Step 6: Root `package.json` — add `db:reset` (only)**

```jsonc
"db:reset": "pnpm --filter @venue/db reset",
```

- [ ] **Step 7: Commit**

```bash
git add packages/db/src/migrate.ts packages/db/src/reset.ts packages/db/src/validation.ts packages/db/src/index.ts packages/db/package.json package.json
git commit -m "feat(db): programmatic migrate + db:reset + ergonomics scripts"
```

---

### Task 11: `packages/db` — vitest config, full assertion suite, coverage ≥90%

**Files:** Create `packages/db/vitest.config.ts`; ensure tests from Tasks 7–9 cover the brief's required assertions.

- [ ] **Step 1: vitest config (exclude scripts + test-support from coverage; threshold 90)**

```ts
// packages/db/vitest.config.ts
import { defineConfig } from "vitest/config";
export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    testTimeout: 30_000, // PGlite cold-start + migrate
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      exclude: [
        "src/**/*.test.ts",
        "src/testing.ts",
        "src/seed.ts",
        "src/migrate.ts",
        "src/reset.ts",
      ],
      thresholds: { lines: 90, functions: 90, statements: 90, branches: 80 },
    },
  },
});
```

- [ ] **Step 2: Confirm the brief's 4 required assertions exist** (add any missing): catalog round-trips + Zod (Task 4 catalog + Task 9 DB round-trip); atomic booking commit + rollback (Task 7); `searchKnowledge` ordered (Task 8); seeder idempotent (Task 9). Add a `seeder.ts`-covering test for the empty-DB→seeded path if coverage gaps remain.

- [ ] **Step 3: Run coverage** Run: `pnpm --filter @venue/db exec vitest run --coverage` → PASS, ≥90% lines/functions/statements. Fill gaps with targeted tests.

- [ ] **Step 4: Commit**

```bash
git add packages/db/vitest.config.ts packages/db/src
git commit -m "test(db): 90% real-coverage suite on ephemeral PGlite"
```

---

### Task 12: `.env.example` + full verify + ship

**Files:** Modify `.env.example`; verify whole repo; ship.

- [ ] **Step 1: `.env.example` — additive only.** `DATABASE_URL` + `DATABASE_URL_UNPOOLED` already exist. Append a comment documenting the optional test override:

```bash
# ---- DB tests ----
# Tests use in-memory PGlite by default (no config needed). To run the suite against a
# disposable Neon branch instead, set TEST_DATABASE_URL (optional; I8 wires branch-per-PR).
TEST_DATABASE_URL=""
```

- [ ] **Step 2: Full verify** Run: `pnpm install && pnpm verify` → typecheck + lint + test all green (db + catalog tests run hermetically on PGlite). Run: `pnpm --filter @venue/db exec vitest run --coverage && pnpm --filter @venue/catalog exec vitest run --coverage` → both ≥90%.

- [ ] **Step 3: `pnpm db:reset` smoke against a scratch DB.** If a Neon scratch URL is available, set `DATABASE_URL`/`DATABASE_URL_UNPOOLED` and run `pnpm db:reset` → "drop → migrate → seed complete." If no Neon is available in this lane, document that the **PGlite harness already executes the identical migrate+seed path in CI** (real Postgres semantics), and that `db:reset` is verified against Neon by I8 at integration.

- [ ] **Step 4: Ship** Use `/ship` → bump VERSION/CHANGELOG, commit, push `mihaimdm22/douala-v1`, open PR to `main`. In the PR body, list the `.env.example` vars added (`TEST_DATABASE_URL`) for I6/I8, and the decisions DA-1…DA-7.

---

## Self-review

**1. Spec coverage (brief deliverables 1–8 + DoD):**

- (1) Driver split + `transaction()` → Task 7. ✓
- (2) Schema (catalog/vendors/ingestion/classes/schools/bookings+lines snapshot/rag_chunks/users) → Task 5. ✓
- (3) pgvector CREATE EXTENSION + HNSW + `searchKnowledge` → Tasks 6, 8. ✓
- (4) Journaled migrations + programmatic migrate → Tasks 6, 10. ✓
- (5) Idempotent seeders (real catalog v2) → Task 9. ✓
- (6) Ergonomics `db:generate/migrate/push/studio/seed/reset` → Task 10 + root alias. ✓
- (7) Real catalog v2 typed + Zod (`as const`, integer bani, §0.5 C numbers) → Tasks 1–4. ✓
- (8) Real ≥90% tests on ephemeral Postgres (4 required assertions, no mocks) → Tasks 7–11. ✓
- DoD: `db:reset` to seeded state (Task 12), journaled+programmatic, pgvector+HNSW, ≥90% both packages, `pnpm verify` green, PR open, compiles without other lanes. ✓

**2. Placeholder scan:** Data tasks reference the Canonical data appendix (real, source-cited numbers) — execution transcribes full rows from there. The only intentional "transcribe the full list" steps are Task 3 (26 photo locations / ~46 artists / 14 venues), all enumerated in the appendix. No "TODO/TBD/add validation" placeholders.

**3. Type consistency:** `searchKnowledge(queryEmbedding, k, conn?)`, `transaction(fn, conn?)`, `seedDatabase(conn)`, `makeTestDb()→TestDb`, `findItem/findVenue/findArtist/findPhotoLocation` used consistently. Table export names in `schema.test.ts` match `schema.ts` (`photoLocations`, `bookingLines`, `ragChunks`, `ingestionRuns`). `feeEurBani` (euro-cents) consistent across schema/catalog/tests. `bookings.id uuid` ↔ `bookingLines.bookingId uuid` consistent.

**4. Backward-compat:** `CATALOG`/`findItem`/`THRESHOLDS` preserved (Task 2 Step 6 re-runs the engine golden test); only additive SKUs/exports. `@venue/db`/`@venue/catalog` public surfaces extended, not broken.

---

## Open risks (carry into /autoplan + execution)

- **R1 — HNSW in PGlite** (Task 0 gate). Primary path assumed; Fallback F-0 documented.
- **R2 — Banquet venue prices** are band-anchored, not per-venue source numbers (DA-3) — call it out in the PR.
- **R3 — Migration rebaseline** (DA-1/DA-2) rewrites the skeleton's `0000` — confirm with `/autoplan`.
- **R4 — drizzle-zod / drizzle-kit version drift** — pin to the installed `drizzle-orm@0.45` / `drizzle-kit@0.31`; verify `index.using("hnsw", …op("vector_cosine_ops"))` emits the expected SQL (Task 6 Step 2).

---

# /autoplan Review Report — APPLIED DECISIONS (authoritative; supersedes conflicting task text above)

> Run: 2026-06-06 · Branch `mihaimdm22/douala-v1` · Plan `docs/superpowers/specs/i1-plan.md`
> **This section is the source of truth.** Where a decision below changes an earlier Task, the decision wins; execution must reconcile the task to it.

## Voices & degradation

- **Codex (gpt-5.x): UNAVAILABLE** — all three `codex exec` calls failed auth (`refresh_token_reused` / `token_expired`). Per the degradation matrix, every phase ran **[subagent-only]**. Re-auth with `codex login` to get the second model voice on a re-run.
- **Claude subagents (independent, no shared context): 3/3 returned** — CEO/strategy, Eng/architecture, DX. Eng subagent web-verified the npm/pglite packaging and extracted the bundled pgvector SQL.

## Consensus tables (subagent-only)

```
CEO — Claude subagent | Codex N/A
  Right problem?            YES        Reuse discipline good
  Scope calibration?        DISAGREE   over-built (bundles/schools/users/extras/albums); under-built (no DB read path)
  Premises sound?           YES (with the read-path caveat)
  Demo-day regret?          FLAGGED    verify-doesn't-run + nothing reads the DB in the demo

ENG — Claude subagent | Codex N/A
  Architecture sound?       YES (driver split, injectable handle)
  Test substrate?           CRITICAL   pglite vector import broken in 0.5.x (NEW); HNSW itself WORKS
  Migration strategy?       MIXED      rebaseline ok for greenfield BUT collides w/ master-plan seam
  Backward-compat?          YES (no runtime consumer of bookings; engine golden stays green)
  Coverage/hermetic verify? AT RISK    root vitest won't honor per-pkg config; extras/albums unimplemented

DX — Claude subagent | Codex N/A
  API ergonomics?           DISAGREE   searchKnowledge conn untyped/required; export Sku unions
  db:reset safe?            CRITICAL   unguarded DROP SCHEMA + pooled-prod fallback
  Adopt-by-one-file?        BROKEN     6-file split contradicts the product promise; docs unupdated
  Units/labels consistent?  DISAGREE   fee_eur_bani misleading; EN/RO modeled 3 ways
```

## Cross-phase themes (flagged independently by 2+ reviewers — high-confidence)

1. **`db:reset` is a loaded gun** (CEO + DX + Eng): unguarded `DROP SCHEMA … CASCADE` with a `?? DATABASE_URL` pooled-prod fallback. **The single highest-severity issue.**
2. **"Real data" is asserted, not shown** (CEO + Eng): everything reads via injected PGlite; nothing reads seeded data through `db()`; `pnpm verify` may not even run the DB tests. The 25% demo edge needs a real read path + proof.
3. **Over-build vs the 48h two-consumer reality** (CEO + DX): bundles (empty), schools (dup), users (I6's), extras/albums (dup of items).

## Decision audit trail

| #       | Phase      | Finding (consolidated)                                                                                                                                            | Sev  | Class                     | Principle | Decision                                                                                                                                                                                                                                                                                                                                                                       |
| ------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| C1      | Eng        | `@electric-sql/pglite/vector` import removed in 0.5.x → ext now `@electric-sql/pglite-pgvector` (peer-pins 0.5.1). HNSW+`<=>` confirmed working (pgvector 0.8.1). | CRIT | Mechanical                | P1        | **APPLIED.** Pin `@electric-sql/pglite@0.5.1 @electric-sql/pglite-pgvector`; import `{ vector } from "@electric-sql/pglite-pgvector"` (patched inline in Tasks 0/7). **R1 resolved favorably → Fallback F-0 demoted to a footnote (not needed).** Keep Task 0 spike as a 2-min guard.                                                                                          |
| C2      | Eng/CEO    | Root `pnpm test` (bare `vitest run`, no workspace config) won't honor per-package `vitest.config.ts` (timeouts/coverage).                                         | CRIT | Mechanical+Taste          | P1,P6     | **APPLIED (in-lane):** test files set their own `beforeAll`/`it` timeouts (≥30s) so root discovery is reliable; coverage gate enforced by explicit `pnpm --filter @venue/{db,catalog} coverage` in Tasks 11–12. **Task 12 must RUN `pnpm verify` from root and paste output (prove, don't assert).** Root `vitest.workspace.ts` = **TASTE T-A** (touches I7 seam).             |
| C3      | DX/CEO/Eng | `db:reset` unguarded `DROP SCHEMA CASCADE`; `?? DATABASE_URL` pooled-prod fallback.                                                                               | CRIT | Mechanical                | P1,safety | **APPLIED:** reset.ts requires `DB_RESET_ALLOW=1` **and** host allowlist (localhost/`*.neon.tech` branch containing dev/preview/scratch); **drop the `?? DATABASE_URL` fallback** (use `_UNPOOLED` only, error if unset); print target host; add a refusal test.                                                                                                               |
| C4      | Eng/DX     | `transaction(fn:(tx:never))` typing trap; default `conn=txDb()` untested; pooled/PgBouncer interactive-tx concern; neon-http guard only JSDoc.                    | HIGH | Mechanical                | P5        | **APPLIED:** type `fn` against Drizzle's real tx type (not `never`); runtime duck-type guard `if(!conn?.transaction) throw "transaction() needs txDb()/Pool — db() (neon-http) has no transactions"`; document that interactive tx runs on the Pool over `DATABASE_URL` (neon-serverless holds one backend per `.transaction()`); add a `closeDb`/throw-without-env unit test. |
| C5      | Eng/DX     | `searchKnowledge(…, conn:unknown)` required/untyped vs documented optional `db()` default; hand-rolled vector literal duplicates validation.                      | HIGH | Mechanical                | P4,P5     | **APPLIED:** lock `searchKnowledge(queryEmbedding:number[], k=5, conn:ReadConn=db()): Promise<KnowledgeHit[]>`; share `toVectorLiteral()` with `vector.ts` (finiteness + dim, error includes actual length); bind as a parameter; one assertion exercises the 2-arg default path.                                                                                              |
| C6      | Eng/DX/CEO | `extras`/`albums` tables + `ALBUM_COVER_EXTRAS` specified but never implemented; duplicate `items`.                                                               | HIGH | Mechanical                | P4,P5     | **APPLIED:** **DROP `extras` + `albums` tables**; consumers filter `items` by `tier_group`/`opt_in`. Add cover extras as `CatalogItem`s in `CATALOG` (`ALBUM_COVER_PLUSH` 6000, `ALBUM_COVER_LEATHER` 10000, `ALBUM_CANVAS_PRINT` 7000, unit `per_graduate`, optIn). Remove them from `schema.test.ts` table list + seeder.                                                    |
| C12     | CEO        | No DB **read path**: seeded data never read through `db()`; engine/demo read catalog in-memory.                                                                   | HIGH | Mechanical                | P1,P2     | **APPLIED:** add `reads.ts` thin helpers `getItems()/getVenues()/getArtists()/getPhotoLocations()` via `db()`, tested on PGlite. Gives the app a real DB read surface for the 25% demo.                                                                                                                                                                                        |
| C13/C23 | DX         | 6-file catalog split breaks "adopt by editing one file"; README scripts table + `index.ts` header stale.                                                          | HIGH | Mechanical(in-scope)+Flag | P5        | **APPLIED (in-scope):** add `packages/catalog/README.md` "How to adopt" mapping the files; fix the `index.ts` header comment. **FLAG in PR** (out of my owned files): root `README.md` "edit one file" line + Scripts table need the foundation/docs owner.                                                                                                                    |
| C14     | DX         | EN/RO modeled 3 ways (`{en,ro}` / `*_en`/`*_ro` / single `name`).                                                                                                 | MED  | Mechanical                | P5        | **APPLIED:** document the convention — DB persists flattened `*_en`/`*_ro`; TS boundary uses `{en,ro}`; seeder is the only translation layer; venue/artist/photo-location names are proper nouns → single `name` (commented). Add `toDbLabel/fromDbLabel` helpers.                                                                                                             |
| C15     | CEO        | `thresholds`/`discount_rules`/artist-economics straddle the engine boundary (CLAUDE.md: engine is the ONLY price computer).                                       | MED  | Mechanical                | P4        | **APPLIED:** keep config rows **inert data only**; **delete the artist-economics arithmetic assertion** from the catalog test (store the fee; engine I4 owns + tests the formula). PR note: "config rows non-authoritative."                                                                                                                                                   |
| C16     | DX         | Zero-Neon onboarding: `db:reset`/`db:seed` hard-require Neon.                                                                                                     | HIGH | Mechanical                | P1        | **APPLIED:** add `db:reset:local` (+ `db:seed:local`) running `migrate`+`seedDatabase` against a persisted PGlite (`.pglite/`), gitignored. True clone→reset→inspect with zero cloud. Document in `packages/catalog`/`db` README.                                                                                                                                              |
| C17     | DX         | No exported `Sku`/slug union types for type-safe consumers.                                                                                                       | MED  | Mechanical                | P5        | **APPLIED:** export `Sku = (typeof CATALOG)[number]["sku"]`, `VenueSlug`, `ArtistSlug`, `PhotoLocationSlug`; document sku-vs-slug.                                                                                                                                                                                                                                             |
| C18     | Eng        | Branch thresholds 80/85 < the brief's ≥90; client.ts default branches untested.                                                                                   | MED  | Mechanical                | P1        | **APPLIED:** add cheap unit tests (db()/txDb() throw without env; closeDb no-op); set coverage thresholds to **90 across lines/functions/statements/branches** (justify in PR if a branch is genuinely unreachable).                                                                                                                                                           |
| C19     | CEO        | index.ts re-export refactor can silently break admin/scraper; plan only typechecks core.                                                                          | MED  | Mechanical                | P1        | **APPLIED:** Task 2 exit + Task 12 run full-repo `pnpm typecheck` (turbo), not just `--filter core`.                                                                                                                                                                                                                                                                           |
| C20     | Eng/DX     | Seeder is per-row, not batched/transactional (~100 Neon round-trips).                                                                                             | LOW  | Mechanical                | P3        | **APPLIED:** batch `.values(rows[])` per table; wrap `seedDatabase` in `transaction()` to dogfood + atomic seed.                                                                                                                                                                                                                                                               |
| C21     | Eng        | `TEST_DATABASE_URL` is a dead var.                                                                                                                                | LOW  | Mechanical                | P5        | **APPLIED:** wire a real toggle in `testing.ts` (`if (process.env.TEST_DATABASE_URL)` → neon-serverless, else PGlite) OR comment "reserved for I8". Prefer wiring it.                                                                                                                                                                                                          |
| C22     | Eng        | `reset.ts` `execFileSync` relies on cwd/PATH.                                                                                                                     | LOW  | Mechanical                | P5        | **APPLIED:** pass absolute `cwd`/paths (folded into the C3 reset.ts rewrite).                                                                                                                                                                                                                                                                                                  |
| C24     | CEO        | `.context/ownership.md` referenced by CLAUDE.md is **missing** (pre-existing).                                                                                    | LOW  | Flag                      | —         | **FLAG in PR** (REPO_MODE unknown → don't fix another lane's file).                                                                                                                                                                                                                                                                                                            |
| —       | Eng        | **HNSW/`<=>` work in PGlite; drizzle `op("vector_cosine_ops")` SQL-gen is correct** (existing 0000 proves it).                                                    | —    | Informational             | —         | **R1 + R4 RESOLVED.** Simplifies Task 0/6.                                                                                                                                                                                                                                                                                                                                     |

## Gated decisions (NOT auto-decided — your call)

**Premise gate (autoplan-mandatory).** The plan's premises — (1) self-contained production-grade Neon+pgvector+Drizzle layer; (2) hermetic PGlite tests running the REAL migrations; (3) **extend, not replace** `packages/catalog` to preserve the engine API; (4) real v2 numbers from §0.5 C + `knowledge/*.txt` — are all **sound and confirmed** (premise 2 is now de-risked: pgvector 0.8.1 works in PGlite). The reviews add one premise correction: **the DB must be readable in the demo** (C12), now folded in. Confirm these premises.

**T-A — Migration strategy** (my DA-1/DA-2 vs CEO-F4/F5). Recommended: **additive `0001` + keep `bookings.id` text-ref PK** (honors the master-plan migration-number seam "each lane appends NNNN, never edits another's", keeps the existing 0000's CREATE EXTENSION+HNSW, and additive-only = clean drizzle diff with no fragile text→uuid alters). Alternative: rebaseline 0000 + uuid PK (cleaner single baseline, but merge-hostile against W01/foundation).

**T-B — Scope trim** (brief lists these tables; CEO/DX say over-built). Recommended: **drop `bundles` (empty in v2) + `schools` (dup of `classes.school`); keep a minimal `users` table** (brief explicitly asks for it; ~zero cost; I6 owns the auth logic). Alternative: build all three as the brief literally lists.

**T-C — Banquet venue prices** (my DA-3 vs CEO-F7 "do not invent"). Recommended: store the real **band** (`bandMinRon/bandMaxRon/tier`) as truth + a single sourced anchor (GC-R1 560 RON for representative, a documented premium anchor) applied **uniformly**, and assert the band/anchor in tests — **not distinct fabricated per-venue numbers**. Alternative: keep distinct per-venue prices (richer demo, but invented).

**T-D — `fee_eur_bani` → `fee_eur_cents`** (brief's column name vs DX-F9 "bani means RON-cents everywhere → a permanent units trap"). Recommended: **rename to `fee_eur_cents`** (greenfield, no migration cost; a comment doesn't travel to SQL/CSV/LLM schemas). Alternative: keep the brief's literal `fee_eur_bani` + a branded type/`.describe()`.

## Status: DONE_WITH_CONCERNS

Plan is materially stronger and **executable** after the applied decisions. **Concerns:** Codex voice was unavailable (single-model review); T-A/T-B/T-D deviate from the brief's literal wording and need your sign-off; the Neon read-path proof (C12) and `pnpm verify`-runs-the-tests proof (C2) must be demonstrated at Task 12, not assumed.

## Decisions locked (2026-06-06 — user delegated "take best decisions")

- **T-A → ADDITIVE.** Keep the existing `0000` migration; add all new tables as `0001_*.sql` via `drizzle-kit generate`. Keep `bookings.id text` (= human booking ref, e.g. `SGA-7F3K`) as PK — **no uuid surrogate**. `booking_lines.bookingId` stays `text`. (Reverses DA-1 + DA-2; supersedes Task 5 `bookings`/`bookingLines` uuid columns and Task 6's rebaseline.)
- **T-B → TRIM.** **Drop `bundles` and `schools` tables.** Keep a minimal `users` table (brief-listed; I6 owns the auth logic). `classes` keeps its existing `school text` column; **no `school_id` FK.** (Supersedes Task 5 `bundles`, `schools`, `classes.schoolId`; update `schema.test.ts` table list to remove `bundles`, `schools`.)
- **T-C → BANDS.** Banquet venues store `bandMinRon`, `bandMaxRon`, `tier`, and a **uniform sourced anchor** `pricePerPersonBani` (56000 for representative per GC-R1; 70000 for premium per §0.5 C4 midpoint). Tests assert the band + the tier anchor — **not fabricated per-venue distinctions.** (Supersedes the distinct per-venue numbers in the Canonical data appendix.)
- **T-D → RENAME.** Field/column is **`fee_eur_cents` / `fee_eur_cents`** (integer euro-cents), with Zod `.describe("euro-cents, NOT bani")`. (Supersedes every `feeEurBani`/`fee_eur_bani` reference in the plan.)
- **Premises confirmed**, including the review's addition: the DB must be **readable in the demo** (C12 read helpers in `packages/db/src/reads.ts`).
