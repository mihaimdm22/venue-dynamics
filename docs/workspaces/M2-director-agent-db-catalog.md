# M2 — Director Agent on the DB Catalog

> **Computer B · Wave 1 · Depends: F1 (`loadCatalog(db)`), M1 (engine hero math) · Owns: `packages/ai/**`+`apps/web/src/app/api/chat/route.ts`.\*\*

> The class director (șef de promoție) is quoted from the **admin-authored catalog**: the route loads the catalog from the DB via F1's `loadCatalog(db)` and injects it into the engine's DI seam; the class-flow tools call the real M1 engine, and the agent **coaches** ("the live band is INCLUDED at 150"). LLM proposes, the engine disposes — every number comes from `packages/core`.

## README

**Context.** `packages/ai` is the agent lane: `concierge.ts` runs a real AI-SDK-v6 tool-loop
(`streamText` + `stepCountIs(8)`), `tools.ts` holds the typed tools, each `execute()` calling
`applyMutation` from `@venue/core` and streaming a reconciled `data-cart` part. Two gaps block the
director demo: (1) `tools.ts:132` `optimizeForBudget` still runs a **LOCAL tier loop** marked
`// I4 drop-in seam` instead of the engine, and there is **no `fitArtists` tool** though
`fitArtistsSchema` already exists in `packages/contracts/src/index.ts:98`; and (2) the catalog the
agent quotes from is the **hardcoded** `@venue/catalog` import — so admin edits never reach the
director. The design spec's one architectural shift (§3) is: **the catalog becomes DB-backed**, and
`loadCatalog(db)` (F1) returns it in the engine's expected shape for the route to inject via the
existing DI seam (`EngineOptions.items/bundles`, threaded through `applyMutation(cart, mutation,
opts)` — see `packages/core/src/types.ts`). The chat route (`route.ts:11`) already injects deps:
`handleConciergeChat(req, { loadCart, saveCart })`.

**Goal.** Wire the class-flow tools to the **real M1 engine** AND have the route **load the catalog
from the DB** (F1's `loadCatalog`) so the director is quoted from the admin-authored catalog — with
a **fallback to hardcoded `@venue/catalog`** when the DB is empty/unavailable (a bare `next dev`
must never white-screen). Add a `fitArtists` tool + a `setArtist` tool, and teach the system prompt
the threshold-coach line. The model never does arithmetic.

**Scope (you own these, exclusively):**

- `packages/ai/src/**` — `tools.ts` (replace the `tools.ts:132/138` placeholder; add `fitArtists`
  - `setArtist`; thread the injected catalog into every `execute()`), `concierge.ts` (extend
    `ConciergeDeps` with an injectable catalog + pass engine `opts` through `ToolContext` into
    `applyMutation`), `prompts.ts` (threshold-coach line), plus `*.test.ts`.
- `apps/web/src/app/api/chat/route.ts` — load the catalog from the DB via F1's `loadCatalog(db)`
  and pass it into `handleConciergeChat`; **fallback** to `@venue/catalog` when the DB is
  empty/unavailable.

**Out of scope / do NOT touch:** `packages/core` (**call it, never replicate** — M1 owns the math),
`packages/catalog` _data_ (import it for the fallback only), the chat UI / `concierge-client.tsx`
(M3), `packages/contracts` (`fitArtistsSchema` already exists; if you need another schema, append to
`.context/contract-changes.md` and use a local type), `store.ts` (M3), the order page (M4), any
admin/extraction code (Computer A's A1/A2), F1's `loadCatalog` internals (you call it; if its exact
signature isn't merged yet, code against the design-spec interface `loadCatalog(db) → EngineCatalog`
behind a thin adapter and note the dependency).

**The catalog-injection seam (the key change vs the old M-prompt).**

- `concierge.ts` `ConciergeDeps`: add an injectable catalog (e.g. `catalog?: EngineCatalog` or a
  `loadCatalog?()` thunk). Thread it into `ToolContext` so every `mutate()` calls
  `applyMutation(cart, mutation, { items, bundles })` (the M1 engine's DI seam) instead of the
  zero-arg `applyMutation(cart)`. The tools' SKU `z.enum` and `searchCatalog` must read from the
  **injected** catalog, not the static `CATALOG` import, so admin-authored SKUs are selectable.
- `route.ts`: build the catalog from the DB — `const catalog = await loadCatalog(db).catch(() =>
null)` — and pass it down; when `null`/empty, fall back to the hardcoded `@venue/catalog`. Keep
  the existing offline keyword fallback for the director side (no key → deterministic turn).

**Deliverables.**

1. **`optimizeForBudget` → real engine** — replace the `tools.ts:138` local tier loop. Select over
   **engine-computed** per-graduate totals (call `packages/core`); no money math in the tool.
2. **`fitArtists` tool** — `inputSchema` = `fitArtistsSchema` (already in contracts); given a
   per-grad budget, surface affordable artists using the **engine's** artist economics (M1's
   `costPerGradBani`) — read fees/slugs from the injected catalog / `findArtist`, never compute a
   price in the tool. Returns the recomputed `MutationResult`/`BookingSummary`.
3. **`setArtist` tool** — set `cart.artistSlug` (M1's optional field) → engine recompute → commit;
   `inputSchema` a `z.enum` of artist slugs from the injected catalog so the model can't invent one.
4. **System-prompt coaching** (`prompts.ts`) — when the engine reports the unlock, the agent says
   "the live band is **INCLUDED at 150** graduates" (and the national-artist-at-200 analogue).
   Business RULES stay in the engine; the prompt only narrates the engine's `why`/applied-rule.
5. **Catalog injection** — `ConciergeDeps` + `ToolContext` carry the injected catalog into the
   engine DI seam; `route.ts` loads it from the DB via `loadCatalog(db)` with the `@venue/catalog`
   fallback.
6. **Mock-model tests (TDD, `MockLanguageModelV2` + `simulateReadableStream` from `ai/test`)** —
   cover: **threshold-unlock** turn (150 grads → agent surfaces INCLUDED-at-150 from the engine's
   rule), **add-artist** turn (`setArtist` → +Antonia delta from the engine), **budget pivot**
   (`fitArtists`/`optimizeForBudget` re-tiers from engine totals). Add a test that an **injected
   catalog** (a stub differing from `@venue/catalog`) drives the quote, proving the DB read path.

**Definition of done.** A class-flow chat turn drives the **M1 engine** and streams a reconciled
cart quoted from the **injected catalog**; the agent surfaces "INCLUDED at 150"; `fitArtists` +
`setArtist` work; the route loads the catalog from the DB with a working `@venue/catalog` fallback
(bare `next dev` does not white-screen); mock-model tests green; `packages/core` untouched;
`pnpm verify` green; PR open (not auto-merged).

**Rubric tie-in.** Solution & Innovation **20%** + Working demo on real data **25%**.

**Key references.** MASTER-PLAN Parts B (Lane SPINE M2), C (the numbers the agent narrates), D
(seams); design spec §3 (the DB-backed catalog shift + `loadCatalog` read path), §4 (F1 + B1), §5
(the loop), §6 (fallbacks); `packages/ai/src/{concierge.ts (ConciergeDeps, ToolContext, the
data-cart write),tools.ts (the :132/138 seam),prompts.ts}`, `apps/web/src/app/api/chat/route.ts`
(the deps-injection point), `packages/core/src/{engine.ts,types.ts (EngineOptions DI seam)}` (what
you call), `packages/contracts/src/index.ts:98` (`fitArtistsSchema`), `packages/catalog/src/
artists.ts` (`findArtist`, fees — the fallback source). M1 must land (or its PR be available) for
the engine math; F1 provides `loadCatalog`.

---

## Initial prompt (paste into the Conductor workspace)

```
You are the Director-Agent lane (M2) for the Apogee monorepo (demand side, Computer B). The app
ALREADY EXISTS — do NOT scaffold. Read, in order: CLAUDE.md, ARCHITECTURE.md,
docs/superpowers/specs/2026-06-06-two-sided-admin-concierge-design.md (the design spec — esp. §3 the
DB-backed catalog shift, §4 F1/B1, §5 the loop), docs/workspaces/00-MASTER-PLAN.md (Parts B, C, D),
docs/workspaces/M1-engine-hero-math.md (the engine you call), then
packages/ai/src/{concierge.ts,tools.ts,prompts.ts,provider.ts}, apps/web/src/app/api/chat/route.ts,
packages/core/src/{engine.ts,types.ts} (the EngineOptions DI seam), packages/contracts/src/index.ts
(fitArtistsSchema at :98), and packages/catalog/src/artists.ts (findArtist + fees).

Restate, in one paragraph, your scope: you own packages/ai/** and apps/web/src/app/api/chat/route.ts.
You do NOT edit packages/core (call it — M1 owns the math), packages/catalog data (import for the
fallback only), concierge-client.tsx / store.ts (M3), the order page (M4), packages/contracts
(fitArtistsSchema already exists; new schema => .context/contract-changes.md + a local type), or any
admin/extraction code (Computer A).

Goal: wire the class-flow tools to the REAL M1 engine AND have the route load the catalog FROM THE DB
via F1's loadCatalog(db) so the director is quoted from the admin-authored catalog — with a fallback
to hardcoded @venue/catalog when the DB is empty/unavailable (a bare next dev must never white-screen).

THE KEY CHANGE (vs the prior wiring): the catalog is injected, not hardcoded.
- concierge.ts: extend ConciergeDeps with an injectable catalog (catalog?: EngineCatalog or a
  loadCatalog?() thunk). Thread it into ToolContext so every mutate() calls
  applyMutation(cart, mutation, { items, bundles }) — the M1 engine's DI seam — not zero-arg
  applyMutation(cart). The tools' SKU z.enum and searchCatalog must read from the INJECTED catalog so
  admin-authored SKUs are selectable.
- route.ts: const catalog = await loadCatalog(db).catch(() => null); pass it into handleConciergeChat;
  when null/empty, fall back to @venue/catalog. Keep the existing offline keyword fallback (no key =>
  deterministic turn). If F1's loadCatalog signature isn't merged yet, code against the design-spec
  interface loadCatalog(db) -> EngineCatalog behind a thin adapter and note the dependency.

Implement:
(1) optimizeForBudget -> real engine: replace the tools.ts:138 local tier loop; select over
    engine-computed per-grad totals; no money math in the tool.
(2) fitArtists tool: inputSchema = fitArtistsSchema (already in contracts); given a per-grad budget,
    surface affordable artists via the engine's artist economics (M1 costPerGradBani) — read
    fees/slugs from the injected catalog / findArtist, never compute a price in the tool; return the
    recomputed MutationResult.
(3) setArtist tool: set cart.artistSlug (M1's field) -> engine recompute -> commit; inputSchema a
    z.enum of artist slugs from the injected catalog.
(4) prompts.ts: when the engine reports the unlock, the agent says "the live band is INCLUDED at 150
    graduates" (and the national-artist-at-200 analogue). RULES stay in the engine; the prompt only
    narrates the engine's why/applied-rule.

Mock-model tests FIRST (TDD; MockLanguageModelV2 + simulateReadableStream from ai/test): threshold-
unlock turn (150 grads -> agent surfaces INCLUDED-at-150 from the engine), add-artist turn (setArtist
-> +Antonia delta from the engine), budget pivot (fitArtists/optimizeForBudget re-tiers from engine
totals), and a test where an INJECTED stub catalog (differing from @venue/catalog) drives the quote
— proving the DB read path.

Anti-merge-hell: packages/contracts is FROZEN (fitArtistsSchema exists; new schema => .context/
contract-changes.md + local type). Do NOT edit packages/core, packages/catalog data, the chat UI, or
any other lane. Money is integer bani; packages/core is the ONLY place prices compute — your tools
call it. Import only @venue/contracts + your lane's dirs + declared deps (@venue/core, @venue/catalog,
@venue/db for loadCatalog, ai).

Workflow: (1) restate scope; (2) write your plan to docs/superpowers/specs/m2-plan.md; (3) run
/autoplan docs/superpowers/specs/m2-plan.md and apply approved decisions; (4) TDD — mock-model tests
first, then implement until green; (5) verify: pnpm verify green (show output); manually confirm the
fallback (no DB => @venue/catalog still quotes); (6) /ship a PR to main (not auto-merge). Cross-
reference: F1 (loadCatalog), M1 (the engine + Cart.artistSlug), M3 (confirm flow), M4 (renders the
summary). Call out any contract-change proposals in the PR.
```

## Workflow

1. **Orient** — read the docs; restate scope + owned files; confirm M1's engine API (`applyMutation` DI seam, `Cart.artistSlug`) and F1's `loadCatalog(db)` interface.
2. **Plan** — `docs/superpowers/specs/m2-plan.md` (catalog injection through `ConciergeDeps`→`ToolContext`→engine `opts`; the `optimizeForBudget`/`fitArtists`/`setArtist` tools; the route DB-load + fallback; the prompt coach line; mock-model cases).
3. **Review** — `/autoplan docs/superpowers/specs/m2-plan.md`; apply approved decisions.
4. **TDD** — write mock-model tests first (threshold-unlock, add-artist, budget pivot, injected-catalog); implement to green.
5. **Verify** — `pnpm verify` green; manually confirm the `@venue/catalog` fallback (no DB still quotes); show evidence.
6. **Ship** — `/ship`; PR to `main` (not auto-merge). List any `.context/contract-changes.md` proposals.
