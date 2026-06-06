# W20 — Performance, DB Indexes & Persistence

> **STATUS — audited 2026-06-06.** ✅ **DONE** (shipped in I1/I8). This brief's scope is built and on `main`.
> **Evidence:** `packages/db/src/schema.ts` (`rag_chunks_embedding_idx` HNSW `vector_cosine_ops`), `packages/db/src/client.ts` (driver split: `db()` neon-http reads / `txDb()` WebSocket `Pool` writes + `transaction()` guard).
> **Demo gap:** none. See [`00-MASTER-PLAN.md`](./00-MASTER-PLAN.md) Part F.

> **Wave 4 (parallel).** · **Depends on:** W01 (contracts, schema, base migrations) · **Blocks:** nothing.
> This lane tunes the hot paths and consolidates persistence so the demo never stalls and the "single vector db / single booking store" concern is resolved.

## README

**Context.** The screenshot flags two problems: "Optimizări index db" (missing indexes on hot query paths) and "One db pt booking, un singur vector db (persistency issue)" (the app risks having multiple in-memory or ad-hoc booking/vector stores that reset on reload). This lane adds additive performance migrations, fixes N+1 patterns on the demo path, and establishes one documented source of truth per concern — one Neon-backed booking store, one pgvector store — without touching the schema base (W01) or feature logic (W11, W09).

**Goal.** DB indexes + query optimization + a persistence consolidation (one booking store, one vector store) that measurably speeds the critical demo path and resolves the screenshot's persistency concern.

**Scope (you own these, exclusively):**

- `packages/db/drizzle/**` — performance-only migrations in the **0040–0049** number band (additive indexes, no table changes).
- `packages/db/src/indexes.ts` (or equivalent) — index definitions co-located for documentation.
- `packages/db/src/store.ts` (or equivalent) — the documented store-interface consolidation (one booking source of truth, one vector store interface).
- Caching layer for read-heavy catalog/RAG reads (e.g., `packages/db/src/cache.ts` or an in-process LRU — no new external service required).
- A `packages/db/src/driver-check.ts` (or note in existing client file) — driver-split sanity comment confirming `db()` http for reads vs `txDb()` ws for writes.

**Out of scope / do NOT touch:** the schema table definitions in `packages/db/src/schema.ts` (owned by W01 — you add indexes via migrations, you do not alter column definitions or add tables); booking business logic in `packages/booking/**` (W11 — you index their tables, you do not change their behavior); RAG ingestion logic in `apps/scraper/**` or `packages/db/src/vector.ts` (W09); `packages/contracts` (W01 — propose any needed change via `.context/contract-changes.md`); feature code in `apps/web/src/app/**`.

**Deliverables.**

1. pgvector HNSW index tuning on `rag_chunks` — add an HNSW index migration (band 0040) and document the single-vector-store standard: exactly one `pgvector` instance in Neon, no parallel in-memory vector stores; resolve the "single vector db / persistency" concern with a clear note in `packages/db/src/store.ts`.
2. B-tree / GIN indexes on hot query paths — bookings by `(venue_id, date)`, leads by `status`, catalog lookups by `(event_type, tier)` — in one or more migrations in the 0041–0049 band; each migration is additive and named clearly.
3. Fix N+1 query patterns on the demo critical path — identify and batch queries that load venue + catalog + pricing items in separate round-trips; use Drizzle `with` / `leftJoin` or `inArray` patterns; no raw SQL unless unavoidable.
4. Persistence consolidation — document and enforce one booking source of truth in Neon, shared by the chat agent (`api/chat`) and the admin UI, durable across reload; replace any ad-hoc in-memory booking state with a call to the documented store interface; document the interface in `packages/db/src/store.ts`.
5. Caching for read-heavy catalog and RAG reads — an in-process LRU (or `next/cache` revalidate tags) for catalog lookups and top-k vector results that do not change between requests; configurable TTL.
6. Driver-split sanity check — confirm (with a comment or a short test) that `db()` (neon-http) is used for reads and `txDb()` (neon-ws) is used for writes; flag any misuse.
7. A short before/after performance note on the demo critical path (concierge load → first catalog response) committed to `docs/perf-notes.md`; concrete numbers or query counts, not just prose. Migrations are additive in your number band only and must not conflict with W01 (0001-0009), W04 (0010-0014), W09 (0015-0019), W11 (0020-0024), W10 (0025-0029), W12 (0030-0034), W13 (0035-0039).

**Definition of done.** Migrations applied via `pnpm db:migrate` with no errors; one vector store and one booking store are documented and in use; at least one measurable improvement on a hot query path (query count or latency); `pnpm verify` green; PR open.

**Rubric tie-in.** Tech & Architecture 15% (production-grade DB design, driver discipline, caching) + Feasibility 10% (persistency concern resolved, "deploy Monday" story).

**Key references.** The screenshot ("Optimizări index db" / "one booking db" / "single vector db" / "persistency issue"); 10x plan §"Order/cart state and persistence" + skeleton-plan §6/§7; W01's schema; W11's bookings (you index them, not change them); current `packages/db/src/schema.ts`, `packages/db/src/client.ts`, `packages/db/drizzle/`.

---

## Initial prompt (paste into the Conductor workspace)

```
You are the Performance, DB Indexes & Persistence lane (W20) for the Apogee monorepo. Read, in
order: CLAUDE.md, ARCHITECTURE.md, docs/workspaces/00-MASTER-PLAN.md,
docs/workspaces/W20-performance-db-indexes-persistence.md, then packages/db/src/schema.ts,
packages/db/src/client.ts, and the existing packages/db/drizzle/ migrations. Also read the
10x plan sections "Order/cart state and persistence" and skeleton-plan §6/§7 in
docs/superpowers/specs/2026-06-05-graduation-concierge-10x-plan.md.

Your job: add performance-only DB migrations (indexes — HNSW on rag_chunks, B-tree/GIN on hot
query paths), fix N+1 patterns on the demo critical path, establish a documented single-store
interface for bookings and for vector search (resolving the "one db / persistency" screenshot
concern), add a caching layer for read-heavy reads, and confirm the neon-http / neon-ws driver
split is used correctly.

Anti-merge-hell rules you must follow:
- packages/contracts is FROZEN. If you need a type change, append a proposal to
  .context/contract-changes.md and use a local type until it lands. Do NOT edit
  packages/contracts directly.
- The app already exists — do NOT scaffold. Do not add external services or new cloud
  providers; caching must be in-process (LRU) or next/cache revalidate tags.
- Do NOT edit packages/db/src/schema.ts table definitions (owned by W01 — you add indexes via
  additive migrations, never alter column or table definitions).
- Do NOT touch packages/booking/** feature logic (W11), apps/scraper/** or vector.ts (W09),
  or any apps/web/src/app/** feature code.
- Money is integer bani; packages/core is the ONLY place prices compute. You will not touch
  pricing logic.
- New migrations go ONLY in your allotted band: 0040–0049. Pick the next free number; never
  reuse or edit a migration from another band.

Workflow: (1) restate your scope and list every owned file/migration; (2) audit the existing
schema and query patterns for missing indexes and N+1 paths; (3) write an implementation plan
to docs/superpowers/specs/w20-plan.md; (4) run /autoplan docs/superpowers/specs/w20-plan.md
and apply approved decisions; (5) implement — migrations first (run pnpm db:generate after
each), then N+1 fixes, then store interface, then caching, then driver-split note, then
docs/perf-notes.md; keep pnpm verify green throughout; (6) run /ship to open a PR to main
with the before/after query-count or latency numbers as demo notes.
```

## Workflow

1. **Orient** — read the docs; audit `packages/db/src/schema.ts` and existing query patterns for hot paths and N+1 risks; restate scope and owned files.
2. **Plan** — `docs/superpowers/specs/w20-plan.md` (index strategy per table, N+1 fixes, store interface design, caching approach, driver-split audit).
3. **Review** — `/autoplan docs/superpowers/specs/w20-plan.md`; apply approved decisions.
4. **Build** — migrations (HNSW + B-tree/GIN, band 0040–0049) → N+1 query fixes → store interface consolidation → caching layer → driver-split note → `docs/perf-notes.md`; `pnpm db:generate` after each migration; keep `pnpm verify` green.
5. **Verify** — `pnpm db:migrate`; run the demo critical path and confirm query count or latency improvement; `pnpm verify` green.
6. **Ship** — `/ship`; PR to `main`; include before/after perf numbers and any `.context/contract-changes.md` proposals in the PR description.
