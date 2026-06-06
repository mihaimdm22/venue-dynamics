# Apogee — Two-Sided MVP (Admin Authoring + Director Concierge) — Design Spec

**Date:** 2026-06-06 · **Status:** approved (forks locked) · **Supersedes the MVP scope in** `docs/workspaces/00-MASTER-PLAN.md`

## 1. Goal

Turn Apogee from a one-sided buyer concierge into a **two-sided product** demoable as one
continuous loop:

> **Star Global uploads their 2025 offer PDF → Apogee extracts it into a live catalog → an
> admin refines a package in chat → a high-school class director (șef de promoție) opens their
> concierge and is quoted from _that exact catalog_ → builds a 150-grad plan priced by the
> engine (threshold unlocks + artist economics) → "book it" → QR-shareable plan.**

Both sides, **one real local database** (PGlite — runs offline on stage), no cloud dependency.

## 2. What already exists (leverage, do not rebuild)

- **DB models (14 tables, `packages/db/src/schema.ts`):** `items`, `packages`, `venues`,
  `artists`, `photo_locations`, `discount_rules`, `thresholds` (catalog as tables) + `vendors`,
  `ingestion_runs`, `classes`, `bookings` (`summary` jsonb), `booking_lines`, `users`, `rag_chunks`.
- **Extraction targets as Zod schemas** (`packages/catalog/src/schema.ts`): `packageSchema`,
  `artistSchema`, `banquetVenueSchema`, `photoLocationSchema`, `catalogItemSchema`.
- **Offline real Postgres:** `packages/db/src/local.ts` `runResetLocal()` (PGlite + pgvector,
  persistent) via `pnpm db:reset:local`.
- **Engine catalog DI seam** (`packages/core`): the engine already accepts catalog via
  `opts.items/bundles` — so it can read a DB-loaded catalog instead of the hardcoded import.
- **Real buyer concierge** (`packages/ai`, `api/chat/route.ts`) + live `ClassPlanSummary` card.
- **Read-only admin** (`apps/web/src/app/(admin)/admin`) + password gate.
- **5 real source docs** in `knowledge/*.txt` (already text) and the originals attached. Format
  is structured offers (e.g. artists: `INNA – 22000 euro + TVA` + rider). **4 of 5 have a text
  layer; `Toci personalizate` is a scanned image** → extraction must be multimodal.

## 3. Architecture — the one shift

Today the engine reads the catalog from hardcoded TS (`@venue/catalog`). To let admin edits
reach the director, **the catalog becomes DB-backed — the shared source of truth.**

```
 SUPPLY SIDE (admin)                         SHARED                      DEMAND SIDE (director)
 ┌───────────────────┐   extract    ┌──────────────────────┐   read    ┌────────────────────┐
 │ upload PDF (EXT)  │ ───────────▶ │  catalog tables       │ ────────▶ │ director concierge │
 │ multimodal LLM →  │   review +   │  (items/packages/     │  via DI   │ (engine prices it) │
 │ Zod → extractions │   publish    │   artists/venues/...) │   seam    │  → book → QR share │
 │ admin chat (ADM)  │ ───────────▶ │  on PGlite (offline)  │           └────────────────────┘
 └───────────────────┘              └──────────────────────┘
```

**Money invariant preserved:** admin edits _prices_ (data: `price_bani`, `fee_eur_cents`);
`packages/core` is still the **only** place a _total_ is computed. LLMs (both sides) propose;
the engine/DB dispose.

**Read path:** a `loadCatalog(db)` function returns the catalog in the engine's expected shape;
the concierge route injects it via the existing DI seam. Fallback to hardcoded `@venue/catalog`
if the DB is empty/unavailable (so a bare `next dev` never white-screens).

## 4. Components (lanes) — purpose · interface · depends-on

### Foundation (lands first — both sides build on it)

- **F1 — DB-backed catalog.** Add schema: `offers` (id, name, vendor, status draft|published,
  source, createdAt), `extractions` (id, sourceName, kind, rawJson, status pending|approved|rejected,
  createdAt), and a `sourceOffer` provenance column on catalog rows. Write `loadCatalog(db)` +
  wire the concierge route to inject it. Seed PGlite from `knowledge/` so there's real data with
  zero cloud. _Interface:_ `loadCatalog(db) → EngineCatalog`; migrations in `packages/db/drizzle`.
  _Depends:_ none.

### Supply side (Computer A)

- **A1 — PDF extraction pipeline.** `extractOffer(file) → { kind, rows }`: send the PDF to a
  **multimodal LLM** (OpenRouter, Claude vision) with the target Zod schema as the output
  contract; validate; write to `extractions` (staging, status=pending). Handles text + scanned
  PDFs. _Interface:_ a server action / `api/admin/extract` route. _Depends:_ F1.
- **A2 — Admin authoring chat + review UI.** An agent with write-tools (`createPackage`,
  `editItem`, `setPrice`, `addArtist`, `publishOffer`, `approveExtraction`) that mutate the DB;
  an upload + extraction-review surface in `(admin)/admin`. "LLM proposes, admin confirms, DB
  persists." _Depends:_ F1, A1.

### Demand side (Computer B)

- **B1 — Director concierge on the DB catalog.** The prior MVP fixes, now reading F1's catalog:
  **M1** engine hero math (threshold unlocks + artist economics + canonical GC-R1), **M2** agent
  tools → real engine (+`fitArtists`), **M3** `confirmOrder` completes + per-session cart.
  _Depends:_ F1 (catalog interface), M-numbers from the master plan.
- **B2 — Order + QR (M4).** `/order` renders the real `ClassPlanSummary` from a stateless
  URL-encoded `BookingSummary` + QR. _Depends:_ none (consumes the frozen `BookingSummary` shape).

### Cross

- **C1 — Landing update.** Tell the two-sided story (supply: upload one PDF → live catalog;
  demand: book by chat). _Depends:_ none.
- **C2 — QA + full-loop demo script.** e2e of upload→publish→quote→book→share; the 90-sec script.
  _Depends:_ the lanes it tests.

## 5. Data flow (the loop)

1. Admin uploads `Ofertă festivitate + banchet 2025.pdf` → **A1** multimodal-extracts packages +
   venues against `packageSchema`/`banquetVenueSchema` → `extractions` (pending).
2. Admin opens review, edits in chat ("set EXPERT to 200 RON/grad, publish") → **A2** writes
   `packages`/`items` and flips an `offers` row to `published`.
3. Director opens `/concierge` → **B1** `loadCatalog(db)` returns the just-published catalog →
   engine prices the 150-grad plan (band INCLUDED ≥150; +Antonia €7,500 → 250/grad).
4. "Book it" → `bookingRef` + stateless `/order?d=…` + QR (**B2**).

## 6. Error handling & demo safety

- **Extraction failures / low confidence:** stage to `extractions` with `status=pending` and show
  the raw LLM output for admin correction — never auto-publish a hallucinated price.
- **Demo safety net:** the PGlite DB is **pre-seeded** from `knowledge/` (deterministic), so the
  catalog is always populated. The live "upload & extract one PDF" is a _moment on top of_ the
  seed; if a live parse wobbles, the seeded catalog still drives the director demo.
- **No DB at all:** `loadCatalog` falls back to hardcoded `@venue/catalog`.
- **Live-LLM latency:** keep the existing offline keyword fallback for the director side.

## 7. New data model (delta only)

```ts
offers       { id, name, vendor, status: 'draft'|'published', source, createdAt }
extractions  { id, sourceName, kind, rawJson: jsonb, status: 'pending'|'approved'|'rejected', createdAt }
// + provenance column `sourceOffer text` on items/packages/artists/venues/photo_locations
```

F1 owns these migrations (next free numbers in the band). No other contract changes; the engine
and `BookingSummary` shapes are unchanged.

## 8. Testing

- **F1:** `loadCatalog` round-trips DB rows → engine shape; seeded PGlite has the canonical SKUs.
- **A1:** extraction validates against the Zod schema; a golden fixture (the artist roster text)
  extracts to the known rows (INNA 22000, Antonia 7500, …); a scanned-PDF path returns rows.
- **A2:** each write-tool mutates the DB and is idempotent; publish flips status.
- **B1:** the canonical **GC-R1 golden** (engine = test = deck) is the cross-lane gate; agent
  surfaces "band INCLUDED at 150".
- **C2:** Playwright e2e of the full loop, offline, on PGlite.

## 9. Two-computer dispatch

- **Computer A (supply):** **F1 first** (foundation), then **A1 → A2**.
- **Computer B (demand):** **B1** (M1→M2→M3 on the F1 catalog interface) + **B2**, plus **C1**,
  **C2**. B1 can start against F1's `loadCatalog` interface + the seed while A1/A2 build.
- **Integration:** F1 lands first. The GC-R1 golden + a `loadCatalog` contract test are the gates.

## 10. Non-goals (still cut)

RAG retrieval in the concierge, booking/availability, magic links, whitelabel, multi-agent
orchestration. The admin is authoring-focused (offers/packages), not a full CRM. Neon is the prod
target; the demo runs on PGlite.

## 11. Risks

- **R1 — scanned-PDF extraction** (`Toci`): mitigated by multimodal LLM + staging review; seed is
  the net.
- **R2 — DB-backed read path regressions:** the `loadCatalog` fallback + a contract test guard it.
- **R3 — scope creep (admin → full CRM):** authoring only; CRM stays cut.
- **R4 — GC-R1 number drift:** pin the canonical case first (master plan Part C).
