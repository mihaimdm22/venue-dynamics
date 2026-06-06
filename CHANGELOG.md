# Changelog

All notable changes to this project are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com); versioning is [SemVer](https://semver.org).

## [0.3.0] - 2026-06-06

Pricing & rules engine (I4): the pure individual-graduate booking engine, correct to the bani.

### Added

- `packages/core` (individual booking flow): rules R1–R13 and the canonical R10 discount order — bundle pricing (Essentials/Classic/Grand), R5 group-guest tiers, R6 photo+video combo, R9 early-bird, embedded 21% VAT — plus `optimizeForBudget` value-ranked swaps and the `formatMoney` display helper (`"1.631,15 RON"` / `"326,23 EUR"`). 80 golden/rule/boundary + malformed-input tests including the canonical **163,115-bani** worked example; ≥92% branch coverage on `packages/core`.
- `applyMutation` mutation algebra (`add`/`remove`/`setQty`/`setBundle`/`setCeremonyDate`/`setGuestAge`/`confirm`) with R1 auto-add, R2/R3 cascade, R8 hard-block, R11 tier exclusivity, R13 confirm gate. New args are optional, so existing `applyMutation(cart)` callers are unchanged.

### Notes

- The individual-flow SKUs/bundles (CEREMONY_TICKET, GOWN_RENTAL, Essentials/Classic/Grand, …) ship as **inline fixtures local to `packages/core`**; I1's catalog v2 is the class-scale catalog, so promoting the individual SKUs into `@venue/catalog` stays a follow-up (tracked in `.context/contract-changes.md` + TODOS). The class-scale per-graduate path is untouched.

## [0.2.0] - 2026-06-06

**I1 — Database lane.** Production-grade data layer on Neon Postgres + pgvector + Drizzle, seeded with the real Star Global Academic catalog v2. Self-contained: compiles and tests green with zero dependency on the other lanes.

### Added

- `packages/catalog`: the real catalog v2 (typed `as const` + Zod) — ceremony tiers (BASE/EXPERT/VIP), per-graduate extras + album covers, **14 banquet venues** (real price bands + a sourced anchor), all **26 photo-session locations** with real conditions, and the **48-artist Forward Music roster** (`feeEurCents`). Adds `validateCatalog()`, `Sku`/`VenueSlug`/`ArtistSlug`/`PhotoLocationSlug` union types, and an adoption README. 100% test coverage.
- `packages/db`: full schema (catalog, vendors + ingestion runs, classes, bookings + lines with a persisted engine snapshot, minimal users, `rag_chunks`) shipped as an **additive `0001` migration**; `transaction()` for atomic multi-statement writes; `searchKnowledge()` pgvector cosine similarity; `getItems/getVenues/getArtists/getPhotoLocations` read helpers; idempotent `seedDatabase()`. ~97% statement coverage on real Postgres.
- DB ergonomics: programmatic `db:migrate` (CI/deploy-safe), **guarded `db:reset`** (requires `DB_RESET_ALLOW=1`, refuses production targets, no pooled-URL fallback), and `db:reset:local` (seeds a local PGlite DB with zero cloud access).
- Ephemeral test substrate: in-process **PGlite + pgvector** runs the real journaled migrations + seed, so DB tests use genuine Postgres semantics — no mocking, no network.

### Changed

- `packages/catalog` is split into per-entity data files (`items`/`venues`/`photo-locations`/`artists`/`config`); the existing `CATALOG`/`findItem`/`THRESHOLDS` exports are preserved unchanged, so the pricing engine and apps are unaffected (full-repo typecheck + engine golden test stay green).
>>>>>>> origin/main

## [0.1.1] - 2026-06-05

Planning + workspace tooling for the parallel build-out (no runtime changes).

### Added

- `docs/workspaces/`: the parallel build-out plan — a master plan with the business analysis, target architecture, and the ownership/conflict map that keeps parallel agents from colliding; **21 backlog workspace briefs** (W01–W21); and an independent **"Initial 8"** wave (`initial-8/`, run-now). Each brief carries a README, a paste-ready Conductor prompt, and a workflow.
- Conductor workspace setup: `scripts/conductor-setup.sh` (install → load env → conditional `db:migrate`) wired via `conductor.json`; `.worktreeinclude` copies local env (`.env.local`/`.env`) into new workspaces.

### Fixed

- CodeQL workflow: save SARIF as a build artifact (`upload: never`) instead of failing the upload on a private repo without GitHub Advanced Security; drop the now-unneeded `security-events: write` permission.

## [0.1.0] - 2026-06-05

Initial monorepo skeleton for the Graduation Concierge (Apogee by Venew Dynamics) — Hack A Ton 2026.

### Added

- pnpm + Turborepo monorepo: `apps/web` (Next 15 App Router) + `apps/scraper`; packages `contracts`, `core`, `catalog`, `db`, `ai`, `ui`, `config`.
- Deterministic pricing/rules engine (integer bani) with golden tests; frozen contract types + `EMBED_DIM`.
- Neon + Drizzle with HTTP/WebSocket driver split; journaled pgvector migration (extension + tables + HNSW index).
- Conversational concierge stub (`/api/chat`) driving the engine; live order card; shareable order page; EN/RO (next-intl).
- Tooling: ESLint flat (security/a11y/Next), Prettier, Vitest, husky + lint-staged + commitlint + pre-push verify, knip, syncpack, `doctor`, env validation.
- CI (cost-optimized): verify + build + gitleaks; CodeQL (main + weekly); Dependabot. Security headers.
- Apogee brand + media kit under `brand/`.

### Fixed (pre-landing review)

- Admin gate no longer redirects to a nonexistent `/admin/login` (returns 401).
- `txDb()` wires `neonConfig.webSocketConstructor` (was guaranteed to throw on Node).
- `db:migrate` now creates a real schema (journaled migration + extension ordering).
- ESLint import boundary scoped to `packages/core`/`catalog` (no longer warns app imports).
- `/api/chat` validates input; `env.ts` fails with a clear message; `vector.ts` validates dimension.

[0.1.1]: https://github.com/mihaimdm22/venue-dynamics/releases/tag/v0.1.1
[0.1.0]: https://github.com/mihaimdm22/venue-dynamics/releases/tag/v0.1.0
