# I1 — Database: Neon + pgvector + Drizzle (migrations + seeders)

> **Initial 8 (independent — run now).** · **Depends on:** `main` only · **Independent of:** the other 7.
> The data foundation: one Neon database holding both relational + vector data, with journaled
> migrations, idempotent seeders, an ephemeral test DB, and the real catalog seeded.

## README

**Context.** `packages/db` owns the Drizzle schema + Neon client; `packages/catalog` owns the typed
catalog data the engine reads. Today both are thin. This lane makes them production-grade and
**self-contained**: relational tables + `pgvector` in one Neon Postgres, the correct driver split,
real journaled migrations, idempotent seeders (including the **real Star Global catalog v2**), an
**ephemeral test database** so DB tests are real, and the `db:*` ergonomics scripts. Industry
standard, best practices, no shortcuts.

**Goal.** A trustworthy data layer anyone can stand up with one command, seed with real data, and
test against a real Postgres — with the relational + vector store unified in a single Neon DB
(resolves the "one db / single vector db / persistency" TODO).

**Scope (you own these, exclusively):**

- `packages/db/**` — `schema.ts`, `client.ts`, `vector.ts`, `validation.ts`, `seed.ts`, `index.ts`,
  `drizzle.config.ts`, `drizzle/**` (journaled migrations + meta).
- `packages/catalog/**` — the typed catalog (`as const` + Zod) that the seed loads.
- The `DATABASE_URL*` / pgvector lines you add to `.env.example` (additive only).

**Out of scope / do NOT touch:** `packages/contracts` (use the existing frozen types; keep any new
type **local to `packages/db` or `packages/catalog`**), `packages/core` (the engine — I4 reads your
catalog read-only), `packages/ai` (I2), any `apps/web` file, `env.ts` validation (I6 owns it — just
add the var names to `.env.example`), Vercel/Neon platform wiring (I8 owns the integration; you own
the DB code + migrations + seeders).

**Deliverables.**

1. **Driver split (correctness, not a detail).** `db()` = `drizzle-orm/neon-http` for serverless
   reads; `txDb()` = `@neondatabase/serverless` Pool (WebSocket) for **transactional writes** and
   for `drizzle-kit` migrations via `DATABASE_URL_UNPOOLED`. Expose `transaction()` from day one so
   a booking + N lines commit atomically. Document which to use when.
2. **Schema** (`schema.ts`) — money columns are integer **bani**; EN/RO label columns where
   user-facing. Tables: catalog (`items`, `bundles`, `packages` BASE/EXPERT/VIP, `extras`, `venues`,
   `artists` with `fee_eur_bani`+rider, `photo_locations` with conditions/min-spend/availability,
   `albums`), `discount_rules`, `thresholds`; `vendors` + `ingestion_runs`; `schools`/`classes`;
   `bookings` + `booking_lines` (status, `booking_ref`, `total_bani`, persisted engine snapshot);
   `rag_chunks` (`content`, `embedding vector(N)`, `source`, `metadata`); minimal `users`/roles.
3. **pgvector, done right.** Hand-write `CREATE EXTENSION IF NOT EXISTS vector` + an **HNSW** index
   in the first migration; `vector(N)` dimension comes from the existing `EMBED_DIM` in contracts —
   **frozen** (changing it invalidates stored vectors). `vector.ts` exposes a typed
   `searchKnowledge(query, k)` similarity helper.
4. **Migrations** — journaled via `drizzle-kit generate` (`pnpm db:generate`), applied with a
   programmatic migrate that works in CI/deploy (not just the CLI). Real, reviewed SQL — no `push`
   in production paths.
5. **Idempotent seeders** (`seed.ts`) — load the **real catalog v2** from `packages/catalog`
   (re-runnable: upsert, never duplicate). `pnpm db:seed` populates a fresh DB to a demo-ready state.
6. **Ergonomics scripts** — `db:generate`, `db:migrate`, `db:push` (dev only), `db:studio`,
   `db:seed`, and **`db:reset`** (drop → migrate → seed). Wire into `packages/db/package.json`.
7. **Real catalog data** (`packages/catalog`) — typed `as const`, Zod-validated, with the real
   Star Global v2 numbers as integer bani (ceremony tiers, extras, albums, banquet venues, photo
   locations, artist roster; `eurDisplayRate: 5.0`, `vatRatePct: 21`). Pull numbers from the 10x
   plan §0.5 C — do not invent.
8. **Real, ≥90%-coverage tests** — against an **ephemeral Postgres** (PGlite, `pglite`/`@electric-sql/pglite`
   with the `vector` extension, or a disposable Neon test branch): run the real migrations, seed,
   then assert: catalog round-trips and Zod-validates; a transactional booking write commits
   atomically and rolls back on error; `searchKnowledge` returns ordered hits; the seeder is
   idempotent (run twice → same row counts). No mocking the DB.

**Definition of done.** `pnpm db:reset` brings a blank Neon (or test) DB to a seeded, demo-ready
state; migrations are journaled + programmatic; pgvector + HNSW present; `packages/db` and
`packages/catalog` at **≥90% real coverage**; `pnpm verify` green; PR open. Compiles + tests pass
**without** any other lane.

**Rubric tie-in.** Tech & Architecture 15% + Working demo on real data 25% (real catalog in a real DB).

**Key references.** 10x plan §"Data model" + §0.5 C (real catalog numbers); skeleton plan §6/§7;
the `/autoplan` review notes (neon-http has no transactions; freeze `EMBED_DIM`; pgvector HNSW in
migration 0001); `TODOS.md` (DB ergonomics, seed real catalog, db:reset); current `packages/db/src/*`

- `packages/catalog/src/index.ts`.

---

## Initial prompt (paste into the Conductor workspace)

```
You are the Database lane (I1) for the Apogee monorepo — one of 8 INDEPENDENT initial workspaces.
Read, in order: CLAUDE.md, ARCHITECTURE.md, docs/workspaces/00-MASTER-PLAN.md (especially the
"REVISION" + locked-stack section), docs/workspaces/initial-8/I1-database-neon-pgvector-drizzle.md,
TODOS.md, the current packages/db/src/* + packages/catalog/src/index.ts, and 10x-plan §"Data model"
+ §0.5 C in docs/superpowers/specs/2026-06-05-graduation-concierge-10x-plan.md.

Your job: make the data layer production-grade and self-contained on Neon Postgres + pgvector +
Drizzle. Deliver: the correct driver split (neon-http reads / neon-serverless ws writes+migrations)
with transaction() exposed; the full schema (catalog, vendors, classes, bookings+lines with a
persisted engine snapshot, rag_chunks with vector(EMBED_DIM) + a hand-written CREATE EXTENSION
vector + HNSW index in the first migration); journaled migrations + a programmatic migrate; idempotent
seeders that load the REAL Star Global catalog v2 (integer bani, numbers from 10x §0.5 C — do not
invent); db:reset/db:studio/db:seed ergonomics; and the typed Zod-validated packages/catalog data.

Industry standard, best practices. Money is integer bani. EMBED_DIM is frozen — do not change it.

Independence + anti-merge-hell rules:
- Build on main only. Do NOT import another lane's new code. Do NOT edit packages/contracts — use the
  existing frozen types; keep any new type local to packages/db or packages/catalog.
- The app already exists — do NOT scaffold. Add deps to the package's own package.json; add only the
  DATABASE_URL* var NAMES to .env.example (additive). env.ts validation belongs to I6 (Security).
- Do NOT touch packages/core (I4), packages/ai (I2), apps/web, or Vercel/Neon platform wiring (I8).

Testing (REAL, >=90% coverage — no fake tests): use an ephemeral Postgres (PGlite with the vector
extension, or a disposable Neon test branch). Run the REAL migrations + seed, then assert catalog
round-trip + Zod validation, an atomic transactional booking write (commit + rollback), ordered
searchKnowledge results, and seeder idempotency (run twice -> same counts). Never mock the DB.

Workflow: (1) restate scope + list owned files; (2) write docs/superpowers/specs/i1-plan.md;
(3) run /autoplan docs/superpowers/specs/i1-plan.md and apply decisions; (4) TDD — stand up the
ephemeral test DB + real assertions first, then schema/migrations/seeders to green; (5) `pnpm db:reset`
on a scratch DB, then `pnpm verify` + coverage >=90% on packages/db and packages/catalog; (6) /ship a
PR to main. You must compile + pass tests with zero dependency on the other 7 lanes.
```

## Workflow

1. **Orient** — read the docs + current `packages/db`/`packages/catalog`; restate scope; confirm `EMBED_DIM`.
2. **Plan** — `docs/superpowers/specs/i1-plan.md` (driver split, tables, migration 0001 with pgvector+HNSW, seeders, test-DB approach).
3. **Review** — `/autoplan docs/superpowers/specs/i1-plan.md`; apply decisions.
4. **TDD** — ephemeral Postgres + real assertions first (migrate→seed→assert); implement to green; idempotent seeders.
5. **Verify** — `pnpm db:reset` on a scratch DB; `pnpm verify`; coverage ≥90% (real) on `db` + `catalog`.
6. **Ship** — `/ship`; PR to `main`. Note the `.env.example` vars you added for I6/I8.
