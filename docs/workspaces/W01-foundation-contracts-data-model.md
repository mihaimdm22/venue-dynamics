# W01 — Foundation: Contracts & Data Model Expansion ★

> **STATUS — audited 2026-06-06.** ✅ **DONE** (shipped in I1 + skeleton). This brief's scope is built and on `main`.
> **Evidence:** `packages/contracts/src/index.ts` (frozen types, Zod tool schemas, `EMBED_DIM=1536`); `packages/db/src/schema.ts` (14 `pgTable`s); `packages/db/drizzle/000{0,1,2}_*.sql` (migrations exist).
> **Demo gap:** → M1 (1 optional `Cart.artistSlug?` field; `Cart` currently `{sku,qty}`-only). See [`00-MASTER-PLAN.md`](./00-MASTER-PLAN.md) Part F.

> **Wave 0 (run + merge FIRST).** Shared seam. · **Depends on:** nothing · **Blocks:** everyone.
> This is the interface-first commit. Nothing else is collision-free until this lands on `main`.

## README

**Context.** Apogee is a lane-partitioned monorepo whose keystone is the FROZEN
`packages/contracts`. Every lane imports it; nobody edits it after this. Today it covers the
single-cart graduation flow. The 19 downstream workspaces need the contract + DB schema grown
to cover **class-scale pricing, two personas, the artist roster, photo locations, vendors,
bookings, projects/CRM, magic-link reps, and whitelabel tenants** — all at once, here, so the
freeze holds and nobody else has to touch shared types.

**Goal.** Expand `@venue/contracts` and the Drizzle schema to the full target data model, wire
the `.context/` coordination bus, write `.context/ownership.md` for all 21 lanes, then re-freeze.

**Scope (you own these, exclusively):**

- `packages/contracts/src/**` — types, Zod tool schemas, enums, `EMBED_DIM`.
- `packages/db/src/schema.ts`, `packages/db/src/client.ts`, `packages/db/drizzle/**` (migrations `0001-0009`).
- `.context/ownership.md`, `.context/contract.md`, `.context/contract-changes.md`,
  `.context/integration-log.md`, `.context/decisions.md`.

**Out of scope / do NOT touch:** `packages/core` (engine — W03), `packages/catalog` (seed data —
W04), `seed.ts` (W04), `vector.ts` (W09), any `apps/web` page, any other package. You define the
_shapes_; other lanes fill the _behavior_.

**Deliverables.**

1. **Contracts** — extend the type system (keep existing names; add, don't rename):
   - Personas: `Persona = 'class_rep' | 'individual'`; `EducationLevel = 'gimnaziu' | 'liceu' | 'facultate'`.
   - Class-scale: `ClassConfig { persona; level; headcount; outdoor; tier: PackageTier }`,
     `PackageTier = 'BASE' | 'EXPERT' | 'VIP'`.
   - Catalog growth: `Venue`, `PhotoLocation` (conditions, min spend bani, availability window),
     `Artist` (feeEurBani, rider, tier), `Toca` (print/hand-painted), album offers.
   - Engine outputs: extend `BookingSummary` for per-grad totals, threshold unlocks
     (`unlocks: { liveBand: boolean; nationalArtist: boolean }`), artist-fit results.
   - New tool Zod schemas (referenced by W05): `setPersona`, `setClassSize`, `setEducationLevel`,
     `selectPackageTier`, `setOutdoor`, `selectVenue`, `addEntertainment`, `fitArtists`,
     `pickPhotoLocation`, `designToca`. Each `inputSchema` references `z.enum` of catalog ids so
     the model cannot invent items.
   - Platform: `Vendor`, `Project`, `Lead` (CRM), `Booking`/`BookingSlot` (availability),
     `RepToken` (magic link), `Tenant` (whitelabel: eventType, theme key, locale defaults).
   - Keep `EMBED_DIM`/`EMBED_MODEL` frozen (do not change — invalidates stored vectors).
2. **DB schema** — Drizzle tables for all of the above + a journaled migration (`0001_*`). Keep the
   Neon driver split (`db()` http reads / `txDb()` ws writes) and pgvector `rag_chunks` intact.
   Money columns are integer bani. EN/RO label columns where user-facing.
3. **`.context/ownership.md`** — the Part C registry table as the enforced who-touches-what.
   **`.context/contract.md`** — human-readable summary of frozen types + tool schemas + canonical
   numbers + R-rules. **`.context/contract-changes.md`** — empty append-only queue with a one-line
   how-to. Seed `decisions.md` (provider/persistence) and `integration-log.md`.
4. **Re-freeze note** — top of `contracts/src/index.ts`: "FROZEN — change via `.context/contract-changes.md`."

**Definition of done.** `pnpm verify` green (contracts + db typecheck; `db:generate` produces a
clean migration). No file outside scope changed. The contract is a superset of today's (no
breaking renames). PR open titled `feat(contracts): expand data model for class-scale + platform`.

**Rubric tie-in.** Tech & Architecture 15% (typed tools, frozen contract, the parallel-agent gate).

**Key references.** 10x plan §"Data model" (frozen types), §"Component/module map", §0.5 C–D
(real catalog v2, the new features); `ARCHITECTURE.md`; current `packages/contracts/src/index.ts`
and `packages/db/src/schema.ts` (extend, don't rewrite).

---

## Initial prompt (paste into the Conductor workspace)

```
You are the Foundation lane (W01) for the Apogee monorepo. Read, in order: CLAUDE.md,
ARCHITECTURE.md, docs/workspaces/00-MASTER-PLAN.md, docs/workspaces/W01-foundation-contracts-data-model.md,
and the current packages/contracts/src/index.ts + packages/db/src/schema.ts. Then read the 10x
plan sections "Data model", "Component / module map", and §0.5 C–D in
docs/superpowers/specs/2026-06-05-graduation-concierge-10x-plan.md.

Your job: expand packages/contracts and the Drizzle schema to the full target data model
(personas, class-scale config, venues/photo-locations/artists/toca, vendors/projects/CRM,
bookings/availability, rep magic-link tokens, whitelabel tenants) and the new tool Zod schemas,
WITHOUT renaming or breaking anything that exists. Money stays integer bani. Keep EMBED_DIM and
the Neon driver split and rag_chunks pgvector intact. Then write the .context/ coordination bus
(ownership.md from the Part C registry, contract.md summary, an empty contract-changes.md queue,
decisions.md, integration-log.md) and add a "FROZEN" note to contracts.

You own ONLY: packages/contracts/src/**, packages/db/src/schema.ts, packages/db/src/client.ts,
packages/db/drizzle/** (migrations 0001-0009), and .context/**. Do NOT touch packages/core,
packages/catalog, seed.ts, vector.ts, or any apps/web file — you define shapes, other lanes fill
behavior.

Workflow: (1) restate your scope; (2) write an implementation plan to
docs/superpowers/specs/w01-plan.md; (3) run /autoplan docs/superpowers/specs/w01-plan.md and
apply approved decisions; (4) implement; run `pnpm db:generate` to journal the migration; keep
`pnpm verify` green; (5) verify the contract is a strict superset of today's (no breaking
renames) — typecheck the whole repo; (6) run /ship to open a PR to main. This is Wave 0 and
blocks every other workspace, so optimize for a clean, additive, well-documented contract.
```

## Workflow

1. **Orient** — read the docs; restate scope + owned dirs in one paragraph.
2. **Plan** — `docs/superpowers/specs/w01-plan.md` (the type/table additions, the migration, the `.context` files).
3. **Review** — `/autoplan docs/superpowers/specs/w01-plan.md`; apply approved decisions.
4. **Build** — additive types + Zod schemas + Drizzle tables; `pnpm db:generate`; keep verify green.
5. **Verify** — full-repo typecheck (other packages still compile against the superset); `pnpm verify`.
6. **Ship** — `/ship`; PR to `main`. **Merge this before fanning out the rest.**
