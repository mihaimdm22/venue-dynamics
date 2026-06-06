# A2 — Admin Authoring Chat + Review

> **Computer A · Wave 2.** · **Depends on:** F1 (DB catalog tables + `offers` + `loadCatalog`) and A1 (the `extractions` staging rows + the extract route) · **Owns:** `apps/web/src/app/(admin)/admin/**` (upload + review UI + chat) and a new admin agent (admin write-tools) in `packages/ai`.

## README

**Context.** A2 is the supply-side climax: an **admin chat where "the LLM proposes, the admin
confirms, the DB persists."** The admin authors offers/packages/items by conversation and reviews +
publishes the rows A1 staged into `extractions`. This mirrors the buyer-side concierge
(`packages/ai/src/{concierge.ts,tools.ts}` — a real OpenRouter tool-loop with engine-routed tools)
but on the **write** side: the tools mutate the DB catalog tables F1 created, and publishing flips an
`offers` row to `published` so the director (B1) is quoted from that exact catalog through F1's
`loadCatalog`. The existing admin route is read-only with a password gate
(`apps/web/src/app/(admin)/admin/page.tsx`, layout `(admin)/layout.tsx`) — you extend it into the
authoring + review surface. **Money invariant:** the admin edits **PRICES (data)** — `price_bani`,
`fee_eur_cents`; `packages/core` stays the **only** place a TOTAL is computed. The LLM proposes a
price; the DB stores it; the engine (on the director side) disposes it.

**Goal.** An admin chat that authors offers/packages/items and reviews + publishes staged
extractions, persisting to the DB catalog so admin edits reach the director.

**Scope (you own these, exclusively):**

- `apps/web/src/app/(admin)/admin/**` — the upload surface, the extraction-review UI, and the admin
  chat (extend the existing read-only page; keep the password gate).
- A new **admin agent** + write-tools in `packages/ai` (e.g. `packages/ai/src/admin-agent.ts` +
  `packages/ai/src/admin-tools.ts`), distinct from the buyer `concierge.ts` / `tools.ts`.

**Out of scope / do NOT touch:** F1's `packages/db/src/schema.ts` / migrations (you WRITE rows via
Drizzle to the tables F1 created; you do not alter the schema), A1's extraction lib + extract route
(you CALL the extract route and READ the `extractions` rows it staged; you don't re-implement
extraction), `packages/core` (no totals — your tools set prices as DATA; never replicate engine
math), `packages/catalog` data files (the DB is now the source of truth; don't edit the hardcoded
catalog), the buyer concierge `concierge.ts` / `tools.ts` / the `api/chat` route (B1 — keep your
admin agent separate), `packages/contracts` (FROZEN). Your write-tools mutate the **DB catalog
tables**, not contracts and not the engine.

**Deliverables.**

1. **Admin agent + write-tools** that mutate the DB catalog tables, each `execute()` performing a
   Drizzle upsert (re-use the seeder's idempotent-upsert pattern, `packages/db/src/seeder.ts`):
   - `createPackage`, `editItem`, `setPrice`, `addArtist` — author/edit catalog rows
     (`packages`, `items`, `artists`), writing `price_bani` / `fee_eur_cents` as **data**.
   - `approveExtraction` — flip an `extractions` row to `approved` and write its `rawJson` into the
     live catalog table for its `kind`; (reject path flips to `rejected`).
   - `publishOffer` — flip the `offers` row's `status` to `published` and write the live catalog
     (the rows tagged with that offer's `sourceOffer` become the director-visible catalog).
2. **An upload surface** in `(admin)/admin` that calls **A1's extract route** and shows the staged
   rows so the admin can **review/edit them in chat** before approving (the design spec's "open a
   review, edit in chat" beat, §5 step 2).
3. **Publish flips `offers.status`** and writes the live catalog — after publish, F1's
   `loadCatalog(db)` returns the just-published rows, so the director concierge (B1) is quoted from
   that exact catalog (design spec §5 steps 2→3).
4. **Idempotent-mutation tests per tool** — each write-tool, applied twice, leaves the DB in the same
   state (no duplicate rows); `publishOffer` flips status and is safe to re-run; `approveExtraction`
   moves a pending row to the live catalog exactly once. Use the existing PGlite test infra
   (`packages/db/src/testing.ts`). Mock the LLM for the agent-loop tests
   (`MockLanguageModelV2` + `simulateReadableStream` from `ai/test`, per the buyer concierge tests).

**Money invariant.** The admin edits **PRICES (data)**: `price_bani` (RON integer bani) and
`fee_eur_cents` (euro-cents). `packages/core` stays the **only** place a TOTAL is computed. Your
tools persist numbers; they never sum a cart or quote a total.

**Definition of done.** The admin chat authors a package/item and reviews + publishes a staged
extraction, all persisting to the DB; publish flips `offers.status` and the director read path
(F1 `loadCatalog`) reflects it; per-tool idempotent-mutation tests green; agent-loop mock tests
green; `pnpm verify` green; only owned files changed; PR open to `main` (not auto-merged).

**Rubric tie-in.** Solution & Innovation 20% + Post-event feasibility 10% (the "LLM proposes, admin
confirms, DB persists" authoring loop is the supply-side product and the self-serve-onboarding
feasibility story).

**Key references.** Design spec `docs/superpowers/specs/2026-06-06-two-sided-admin-concierge-design.md`
§4 (A2), §5 steps 1–2 (upload → review → publish), §6 (never auto-publish a hallucinated price), §8
(A2 testing). F1's `offers`/`extractions` tables + `loadCatalog` (`docs/workspaces/F1-db-backed-catalog.md`);
A1's extract route (`docs/workspaces/A1-pdf-extraction-pipeline.md`); the buyer-side pattern to mirror
(`packages/ai/src/{concierge.ts,tools.ts}` + their `.test.ts`); `packages/db/src/seeder.ts` (idempotent
upserts) and `testing.ts`; the existing admin page `apps/web/src/app/(admin)/admin/page.tsx`.

---

## Initial prompt (paste into the Conductor workspace)

```
You are the Admin Authoring Chat + Review lane (A2) for the Apogee monorepo. You depend on F1 (DB
catalog tables + offers + loadCatalog) and A1 (the extractions staging rows + the extract route).
Read, in order: CLAUDE.md, ARCHITECTURE.md, docs/superpowers/specs/2026-06-06-two-sided-admin-
concierge-design.md (your source of truth — §4 A2, §5 steps 1-2, §6, §8 testing), docs/workspaces/
00-MASTER-PLAN.md, docs/workspaces/F1-db-backed-catalog.md (offers/extractions tables + loadCatalog),
docs/workspaces/A1-pdf-extraction-pipeline.md (the extract route + staged rows you consume), then
packages/ai/src/{concierge.ts,tools.ts} and their .test.ts (the buyer-side pattern you MIRROR on the
write side), packages/db/src/{schema.ts,seeder.ts,testing.ts} (the tables + idempotent-upsert
pattern + PGlite test infra), and apps/web/src/app/(admin)/admin/page.tsx (the read-only page you
extend; keep the password gate).

Restate your scope in one paragraph before doing anything.

Your job: an admin chat where "the LLM proposes, the admin confirms, the DB persists" — author
offers/packages/items by conversation and review + publish the rows A1 staged into extractions, all
persisting to the DB catalog so admin edits reach the director (B1) via F1's loadCatalog.

Deliverables:
(1) An admin agent + write-tools in packages/ai (new admin-agent.ts + admin-tools.ts, separate from
the buyer concierge.ts/tools.ts). Tools, each execute() doing a Drizzle upsert (reuse the seeder's
idempotent-upsert pattern): createPackage, editItem, setPrice, addArtist (author/edit packages/
items/artists rows, writing price_bani / fee_eur_cents as DATA), approveExtraction (flip an
extractions row to approved and write its rawJson into the live catalog table for its kind; reject
path flips to rejected), publishOffer (flip the offers row status to published and write the live
catalog).

(2) An upload surface in (admin)/admin that calls A1's extract route and shows the staged rows so the
admin can review/edit them in chat before approving.

(3) Publish flips offers.status and writes the live catalog — after publish, F1's loadCatalog(db)
returns the just-published rows, so the director concierge (B1) is quoted from that exact catalog.

(4) Idempotent-mutation tests per tool: each write-tool applied twice leaves the DB in the same
state (no duplicate rows); publishOffer flips status and is re-run safe; approveExtraction moves a
pending row to the live catalog exactly once. Use the PGlite test infra (packages/db/src/testing.ts).
Mock the LLM for agent-loop tests (MockLanguageModelV2 + simulateReadableStream from ai/test, like
the buyer concierge tests).

MONEY INVARIANT: the admin edits PRICES (data) — price_bani (RON integer bani) and fee_eur_cents
(euro-cents). packages/core stays the ONLY place a TOTAL is computed. Your tools persist numbers;
they NEVER sum a cart or quote a total.

Rules:
- Do NOT edit F1's packages/db/src/schema.ts or migrations (you WRITE rows via Drizzle to F1's
  tables). Do NOT re-implement A1's extraction (CALL the extract route; READ the extractions rows).
- Do NOT edit packages/core (no totals — your tools set prices as DATA, never replicate engine math).
- Do NOT edit packages/catalog data files (the DB is the source of truth now). Do NOT touch the buyer
  concierge.ts/tools.ts or the api/chat route (B1) — keep your admin agent separate.
- packages/contracts is FROZEN — do not edit it.
- NEVER auto-publish a hallucinated price: staged extractions are reviewed before approve/publish.
- The app already exists — do NOT scaffold. Import only @venue/contracts + your lane (packages/ai,
  apps/web admin) + declared deps (@venue/db, AI SDK/OpenRouter).

Workflow: (1) restate scope in one paragraph; (2) write your plan to docs/superpowers/specs/a2-plan.md;
(3) run /autoplan docs/superpowers/specs/a2-plan.md and apply approved decisions; (4) build TDD —
write the per-tool idempotent-mutation tests (+ a mocked agent-loop test) FIRST, then implement until
green; (5) verify: pnpm verify green, and a published offer is visible through loadCatalog — show the
output; run /qa the admin authoring + review flow; (6) run /ship to open a PR to main (do NOT
auto-merge).
```

## Workflow

1. **Orient** — read the docs; restate scope + owned files; confirm F1's `offers`/`extractions` columns + `loadCatalog`, A1's extract route shape, and the buyer-side tool-loop pattern to mirror.
2. **Plan** — `docs/superpowers/specs/a2-plan.md` (admin agent + write-tools, the upload/review surface, the publish path, test cases).
3. **Review** — `/autoplan docs/superpowers/specs/a2-plan.md`; apply approved decisions.
4. **TDD** — write per-tool idempotent-mutation tests + a mocked agent-loop test first; implement to green.
5. **Verify** — `pnpm verify` green; a published offer is visible through F1 `loadCatalog`; `/qa` the admin flow; show evidence.
6. **Ship** — `/ship`; PR to `main` (not auto-merge).
