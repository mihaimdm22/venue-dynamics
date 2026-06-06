# W09 — RAG Ingestion, Vendors & Knowledge

> **STATUS — audited 2026-06-06.** ⛔ **CUT from the demo MVP** (backlog; brief retained). `packages/ai/src/rag.ts` `searchKnowledge` is a no-op — returns `[]` unless a `RetrieverFn` is injected, and nothing in the app/agent injects one (grep confirms no caller wires it). No vendor/knowledge data is ingested. Deferred.
> **Already built:** the retrieval seam (`ai/rag.ts`), an unused pgvector helper (`packages/db/src/vector.ts` `searchKnowledge`), `rag_chunks` table + HNSW index in schema, and `apps/scraper` (`ingest.ts`/`embed.ts`) which exists but is an explicit stub, not wired into web/ai.
> See [`00-MASTER-PLAN.md`](./00-MASTER-PLAN.md) Part F. Revisit post-demo.

> **Wave 2 (parallel).** · **Depends on:** W01 (schema: `rag_chunks`, `vendors` tables) · **Blocks:** nothing (W05 calls `searchKnowledge`; W10/W12 consume imported data).
> Grounds the conversation in real vendor/venue/artist data — RAG informs conversation, never prices (the deterministic engine stays sovereign).

## README

**Context.** Apogee's concierge must cite real places and real vendors without hallucinating.
The RAG layer is that grounding: PDF/text source docs from Star Global (knowledge/) are parsed
into normalized rows and embedded into a single pgvector store in Neon. The screenshot ideas
captured here are "strip down the scraping → manual introduction / CSV maybe", "RAG vector db,
vendors, suppliers", and "one single vector db (persistency issue)". This workspace resolves
all three: a CSV/manual-entry path replaces live scraping (deferred), a single Neon pgvector
store resolves the persistence concern, and the ingest worker is off the demo critical path —
a one-shot or scheduled worker, never a request-path dependency.

**Goal.** An idempotent ingestion pipeline (PDF/text → normalized vendor/venue/artist/photo-location
rows + embeddings) plus a CSV/manual-entry path, all feeding ONE Neon pgvector store; and a
`searchKnowledge(query)` helper for W05 to call.

**Scope (you own these, exclusively):**

- `apps/scraper/src/**` — `ingest.ts`, `embed.ts`, and any new files (`csv-import.ts`, `run.ts`, etc.)
- `knowledge/**` — source PDFs/text docs and any extracted text artefacts
- `packages/db/src/vector.ts` — the pgvector similarity-query helper (`searchKnowledge`)
- Migrations in band **`0015-0019`** (vendors, venues, photo-locations, artists, ingestion_runs)

**Out of scope / do NOT touch:** `packages/db/src/schema.ts` (W01 owns `rag_chunks` + `vendors`
base tables — you ADD migrations in your band only), the agent's retrieval-tool wiring (W05 calls
your documented `searchKnowledge`), prices/catalog (W04 owns catalog seed), `packages/contracts`
(W01 — propose additions via `.context/contract-changes.md`), any `apps/web` file.

**Deliverables.**

1. **Ingest pipeline** — parses the Star Global source docs in `knowledge/` (PDF and plain text),
   normalises them into `vendors`, `venues`, `artists`, and `photo_locations` rows; idempotent,
   tracked via an `ingestion_runs` table (migration in your band); re-running produces no
   duplicates and updates changed rows.
2. **CSV import + manual-entry path** — a `pnpm csv-import` command (or `pnpm ingest --csv`)
   that reads a well-documented `knowledge/vendors.csv` (and `artists.csv`, `venues.csv`) so
   data can be added or corrected WITHOUT live web scraping; live scraping stays deferred.
3. **Chunk → embed → pgvector** — text chunks from (1) and (2) are embedded using the FROZEN
   `EMBED_MODEL`/`EMBED_DIM` from `@venue/contracts`; written to `rag_chunks` with an HNSW
   index; ONE Neon pgvector store (resolves "single vector db" concern); migration `0015_*`
   adds the index if W01 did not.
4. **`packages/db/src/vector.ts`** — exports `searchKnowledge(query: string, limit?: number)`
   doing a cosine-similarity query against `rag_chunks`, returning typed `RagHit[]` for W05
   to wire into its retrieval tool.
5. **Off critical path** — the worker is invoked via `pnpm ingest` + `pnpm embed-knowledge`
   scripts, not on the request path; an optional cron/schedule note in the README is welcome
   but not required for demo.

**Definition of done.** `pnpm ingest` + `pnpm embed-knowledge` populate Neon `vendors`/`venues`/
`artists`/`photo_locations` + `rag_chunks`; `searchKnowledge` returns grounded results verified
by a unit test with a seeded fixture; CSV import produces correct rows; `pnpm verify` green; PR open.

**Rubric tie-in.** Feasibility 10% (CSV/manual path, one persistent store) + Tech & Architecture 15%
(pgvector HNSW, clean ingest/embed split).

**Key references.** 10x plan §"RAG pipeline" + skeleton plan §7 in
`docs/superpowers/specs/2026-06-05-graduation-concierge-10x-plan.md` and
`docs/superpowers/specs/2026-06-05-repo-skeleton-architecture-plan.md`; the screenshot ideas
(CSV import, vendors/suppliers, single vector db); current `apps/scraper/src/ingest.ts` +
`apps/scraper/src/embed.ts` + `packages/db/src/vector.ts`; W01 schema for `rag_chunks` and
`vendors` table shapes.

---

## Initial prompt (paste into the Conductor workspace)

```
You are the RAG Ingestion, Vendors & Knowledge lane (W09) for Apogee. Read, in order: CLAUDE.md,
ARCHITECTURE.md, docs/workspaces/00-MASTER-PLAN.md, docs/workspaces/W09-rag-ingestion-vendors-knowledge.md,
the current apps/scraper/src/ingest.ts + apps/scraper/src/embed.ts + packages/db/src/vector.ts,
packages/db/src/schema.ts (for rag_chunks + vendors shapes), and @venue/contracts (for EMBED_DIM,
EMBED_MODEL, and the Vendor/Artist/PhotoLocation types). Also read the 10x plan sections "RAG pipeline"
and §7 of the skeleton plan in docs/superpowers/specs/2026-06-05-graduation-concierge-10x-plan.md and
docs/superpowers/specs/2026-06-05-repo-skeleton-architecture-plan.md.

Your job: build an idempotent RAG ingestion pipeline that parses Star Global source docs in knowledge/
into normalised vendor/venue/artist/photo-location rows; add a CSV/manual-entry import path (replacing
live scraping, which stays deferred); chunk → embed using the FROZEN EMBED_MODEL/EMBED_DIM → write to
rag_chunks with an HNSW pgvector index in ONE Neon store; and expose searchKnowledge(query) in
packages/db/src/vector.ts for W05 to call.

Anti-merge-hell rules:
- packages/contracts is FROZEN — if you need a type change, append it to .context/contract-changes.md
  and use a local type until it lands.
- The app already exists — do NOT scaffold (no create-next-app, no shadcn init).
- Do not edit files owned by other lanes (packages/db/src/schema.ts is W01; apps/web is W02/W05/W06/W10+).
- Money is integer bani; packages/core is the ONLY place prices compute — do not compute prices here.
- New DB migrations go in your allotted band: 0015-0019. Use the next free number in that band.

Workflow: (1) orient — restate your scope and owned dirs in one paragraph; (2) write an implementation
plan to docs/superpowers/specs/w09-plan.md; (3) run /autoplan docs/superpowers/specs/w09-plan.md and
apply the approved decisions; (4) build with TDD — unit-test searchKnowledge against a seeded fixture
before wiring the real embed call; keep pnpm verify green; (5) run pnpm ingest + pnpm embed-knowledge
and confirm rag_chunks is populated + searchKnowledge returns grounded results; run pnpm verify; (6)
run /ship to open a PR to main, noting the CSV import path and any contract-changes.md proposals for
the integrator.
```

## Workflow

1. **Orient** — read the docs; restate scope + owned dirs (`apps/scraper/src/**`, `knowledge/**`, `packages/db/src/vector.ts`, migrations `0015-0019`).
2. **Plan** — `docs/superpowers/specs/w09-plan.md` (ingest stages, CSV schema, embed chunking strategy, `searchKnowledge` signature, migration plan).
3. **Review** — `/autoplan docs/superpowers/specs/w09-plan.md`; apply approved decisions.
4. **TDD** — unit-test `searchKnowledge` against a seeded fixture; implement ingest + embed; keep `pnpm verify` green.
5. **Verify** — `pnpm ingest` + `pnpm embed-knowledge` populate Neon; `searchKnowledge` returns grounded hits; `pnpm verify` green.
6. **Ship** — `/ship`; PR to `main`, calling out any `.context/contract-changes.md` proposals.
