# F1 — DB-Backed Catalog (Foundation)

> **Computer A · Wave 0.** · **Depends on:** none (lands first) · **Owns:** `packages/db/src/{schema.ts (new tables/columns), seeder.ts, local.ts}`, `packages/db/drizzle/**` (new migrations), and a new `loadCatalog` helper in `packages/db/src/`.

## README

**Context.** Today the engine reads the catalog from hardcoded TS (`@venue/catalog`), so admin
edits can never reach the director. The design spec's one architectural shift is to make the
**DB the catalog source of truth**: a `loadCatalog(db)` returns the catalog in the engine's
expected shape, and the concierge route injects it through the engine's existing DI seam
(`packages/core` `EngineOptions` already accepts `items` / `bundles` — see
`packages/core/src/types.ts:42`). The DB runs **fully offline on PGlite** (`packages/db/src/local.ts`
`runResetLocal()`, persistent, no Neon, no cloud). The 14 catalog/org tables already exist
(`packages/db/src/schema.ts`); the seeder already mirrors `@venue/catalog` into them
(`packages/db/src/seeder.ts`). **You are the foundation BOTH computers build on — you land first.**
A1 (extraction) and A2 (admin chat) write into the new staging/offer tables you add; B1 (director
concierge) reads through your `loadCatalog`.

**Goal.** Make the catalog the DB source of truth so admin edits reach the director, while a bare
`next dev` with no DB still works (fallback to hardcoded `@venue/catalog`). Seed PGlite from the
real `knowledge/*.txt` source data so the demo has real rows with zero cloud.

**Scope you own (exclusively):**

- `packages/db/src/schema.ts` — new tables `offers`, `extractions`, and a `sourceOffer` provenance
  column on the existing catalog tables. **F1 owns all schema changes directly — no proposal-queue
  ceremony** (these are DB tables, not the FROZEN `@venue/contracts`).
- `packages/db/drizzle/**` — new migration(s), the **next free numbers** in the band (existing:
  `0000`, `0001`, `0002` → yours start at `0003`). Generate via `pnpm db:generate`; keep the
  hand-authored pgvector bits in `0000` intact.
- `packages/db/src/seeder.ts` and `packages/db/src/local.ts` — extend seeding to read `knowledge/`.
- A new `loadCatalog` helper (e.g. `packages/db/src/catalog.ts`) exported from `packages/db`.

**Out of scope / do NOT touch:** `packages/core` engine math (you return the shape it already
accepts via `EngineOptions`; never replicate pricing), `packages/catalog` data files (you import
`@venue/catalog` for the fallback + as the seed baseline; do not edit it), `packages/contracts`
(FROZEN), the chat route / concierge / admin UI (B1, A1, A2 own those — though you EXPORT the
`loadCatalog` they import), the extraction lib (A1) and admin agent (A2). Do not wire `loadCatalog`
into the chat route yourself unless the spec's read-path injection is trivially additive and B1
hasn't claimed it — coordinate; the safe deliverable is the **exported helper + fallback**.

**Deliverables.**

1. **Migrations for new tables + provenance** (`pnpm db:generate`, next free numbers):
   - `offers` — `{ id, name, vendor, status: 'draft'|'published', source, createdAt }`.
   - `extractions` — `{ id, sourceName, kind, rawJson: jsonb, status: 'pending'|'approved'|'rejected', createdAt }`.
   - a `sourceOffer text` provenance column on `items`, `packages`, `artists`, `venues`,
     `photo_locations` (nullable; identifies which uploaded offer a row came from).
     Status columns are plain `text` (no CHECK) consistent with the existing schema; the Zod gate at
     the write edge is the runtime guard.
2. **`loadCatalog(db) → EngineCatalog`** — read the DB catalog tables (`items`, `packages`,
   `venues`, `artists`, `photo_locations`, `thresholds`) and return the shape `packages/core`
   expects through its DI seam: `{ items: FixtureItem[], bundles: Record<string, BundleSpec> }`
   (plus any artist/venue/threshold data the engine reads — match what `EngineOptions` and
   `computeSummary` actually consume; see `packages/core/src/{types.ts,engine.ts,catalog.fixtures.ts}`).
   This is the read path the director concierge injects via `opts.items`/`opts.bundles`.
3. **Seed PGlite from `knowledge/*.txt`** — extend `seeder.ts` / `local.ts` `runResetLocal()` so the
   PGlite DB is populated from the 5 real source docs (`knowledge/`: `Ofertă_festivitate_+_banchet_2025.txt`,
   `FWD_OFERTA_ARTISTI_[09-2024].txt`, `Locații_ședințe_foto_2025…txt`, `Oferta_Absolvire_2025__.txt`,
   `Toci_personalizate_CNMB_2025.txt`). Keep the existing `@venue/catalog` seed as the deterministic
   baseline; the `knowledge/`-derived rows are real demo data. Re-runnable (idempotent upserts, as
   today). **Zero cloud — PGlite only.**
4. **Fallback to hardcoded `@venue/catalog`** when the DB is empty/unavailable, so a bare
   `next dev` (no DB, no keys) **never white-screens**. `loadCatalog` detects an empty/missing DB
   and returns the same engine shape built from `@venue/catalog`.
5. **Contract test** (`packages/db/src/catalog.test.ts`): seed a PGlite DB, call `loadCatalog(db)`,
   and assert it **round-trips DB rows → engine shape** and that the canonical SKUs are present
   (`PKG_EXPERT`, `PKG_BASE`, `PKG_VIP`, `OUTDOOR`, `AFTERPARTY`, etc.). Also assert the empty-DB
   path returns the `@venue/catalog` fallback. (Use the existing PGlite test infra in
   `packages/db/src/testing.ts` / `local.ts`.)

**Definition of done.** New migrations generated and applied (`pnpm db:reset:local` green, prints a
seeded item count); `loadCatalog` round-trip + fallback contract test green; `pnpm verify` green;
only owned files changed; PR open to `main` (not auto-merged) with the new tables, the `loadCatalog`
interface, and a note for A1/A2/B1 that the foundation has landed.

**Rubric tie-in.** Tech & Architecture 15% + Post-event feasibility 10% (the DB-backed shared
source of truth is the architectural spine of the two-sided product).

**Key references.** Design spec `docs/superpowers/specs/2026-06-06-two-sided-admin-concierge-design.md`
§3 (the one shift), §7 (new data model delta), §8 (F1 testing). `packages/db/src/{schema.ts,seeder.ts,local.ts,testing.ts}`;
`packages/db/drizzle/**`; `packages/core/src/{types.ts,engine.ts,catalog.fixtures.ts}` (the shape
`loadCatalog` returns); `packages/catalog/src/index.ts` (the fallback + seed baseline); `knowledge/*.txt`.

---

## Initial prompt (paste into the Conductor workspace)

```
You are the DB-Backed Catalog FOUNDATION lane (F1) for the Apogee monorepo. You land FIRST — both
computers build on you. Read, in order: CLAUDE.md, ARCHITECTURE.md, docs/superpowers/specs/
2026-06-06-two-sided-admin-concierge-design.md (your source of truth — §3 the one shift, §7 data
model delta, §8 testing), docs/workspaces/00-MASTER-PLAN.md, then packages/db/src/{schema.ts,
seeder.ts,local.ts,testing.ts}, packages/db/drizzle/**, packages/core/src/{types.ts,engine.ts,
catalog.fixtures.ts} (the engine DI seam + the shape you must return), packages/catalog/src/index.ts
(the fallback + seed baseline), and the 5 real source docs in knowledge/*.txt.

Restate your scope in one paragraph before doing anything.

Your job: make the catalog the DB source of truth so admin edits reach the director, running fully
offline on PGlite, with a hardcoded-catalog fallback so a bare `next dev` never white-screens.

Deliverables:
(1) Migrations (run `pnpm db:generate`; next free numbers — existing are 0000/0001/0002, so yours
start at 0003): new table `offers` {id, name, vendor, status 'draft'|'published', source, createdAt};
new table `extractions` {id, sourceName, kind, rawJson jsonb, status 'pending'|'approved'|'rejected',
createdAt}; and a nullable `sourceOffer text` provenance column on items, packages, artists, venues,
photo_locations. Status columns are plain text (match the existing schema; the Zod gate is the
runtime guard). Keep the hand-authored pgvector bits in migration 0000 intact.

(2) loadCatalog(db) -> EngineCatalog: a new helper (e.g. packages/db/src/catalog.ts, exported from
packages/db) that reads the DB catalog tables and returns EXACTLY the shape packages/core accepts
through its DI seam (EngineOptions.items: FixtureItem[], EngineOptions.bundles, plus whatever artist/
venue/threshold data computeSummary consumes — match what the engine actually reads; do not invent a
shape). This is the read path the director concierge (B1) injects via opts.items/opts.bundles.

(3) Seed PGlite from knowledge/*.txt: extend seeder.ts / local.ts runResetLocal() so the PGlite DB
is populated from the 5 real source docs, keeping the existing @venue/catalog seed as the
deterministic baseline. Idempotent upserts (re-runnable). ZERO cloud — PGlite only.

(4) Fallback: when the DB is empty/unavailable, loadCatalog returns the same engine shape built from
hardcoded @venue/catalog, so a bare `next dev` with no DB never white-screens.

(5) Contract test (packages/db/src/catalog.test.ts): seed a PGlite DB, call loadCatalog(db), assert
it round-trips DB rows -> engine shape AND the canonical SKUs are present (PKG_EXPERT, PKG_BASE,
PKG_VIP, OUTDOOR, AFTERPARTY, ...). Assert the empty-DB path returns the @venue/catalog fallback.
Use the existing PGlite test infra (packages/db/src/testing.ts / local.ts).

Rules:
- F1 owns ALL schema changes directly — no proposal-queue ceremony (these are DB tables, NOT the
  FROZEN @venue/contracts). packages/contracts stays frozen and untouched.
- The app already exists — do NOT scaffold (no create-next-app, no drizzle init).
- Do NOT edit packages/core (return the shape it already accepts; never replicate pricing) or
  packages/catalog data files (import them for the fallback/baseline only). Do not own the chat
  route / concierge / admin UI — you EXPORT loadCatalog; B1 wires it.
- Money is integer bani; packages/core is the ONLY place a TOTAL is computed. You move DATA, not math.
- Import only @venue/contracts + your lane's dir (packages/db) + declared deps (@venue/catalog for
  fallback/baseline, drizzle, PGlite).

Workflow: (1) restate scope in one paragraph; (2) write your plan to docs/superpowers/specs/f1-plan.md;
(3) run /autoplan docs/superpowers/specs/f1-plan.md and apply approved decisions; (4) build TDD —
write the loadCatalog round-trip + fallback contract test FIRST, then implement until green;
(5) verify: `pnpm db:reset:local` prints a seeded item count and `pnpm verify` is green — show the
output; (6) run /ship to open a PR to main (do NOT auto-merge). In the PR, announce that the
foundation has landed and document the loadCatalog interface + new tables for A1 (extractions), A2
(offers/admin writes), and B1 (director read path).
```

## Workflow

1. **Orient** — read the docs; restate scope + owned files; confirm the exact engine DI shape (`EngineOptions.items`/`bundles`) `loadCatalog` must return and the next free migration number.
2. **Plan** — `docs/superpowers/specs/f1-plan.md` (schema delta, migration, `loadCatalog` shape, `knowledge/` seeding strategy, fallback, test cases).
3. **Review** — `/autoplan docs/superpowers/specs/f1-plan.md`; apply approved decisions.
4. **TDD** — write the `loadCatalog` round-trip + fallback contract test first; implement to green.
5. **Verify** — `pnpm db:reset:local` seeds offline; `pnpm verify` green; show evidence.
6. **Ship** — `/ship`; PR to `main` (not auto-merge). Announce the foundation + document the `loadCatalog` interface and new tables for A1, A2, B1.
