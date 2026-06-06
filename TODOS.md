# TODOS (deferred / fast-follow)

## v1.0.0 integration follow-ups (non-blocking — found during the I1–I7 consolidation)

- [ ] **Next 16 `middleware` → `proxy`:** rename `apps/web/src/middleware.ts` to the new `proxy` file convention (build emits a deprecation warning only; behavior unchanged). See https://nextjs.org/docs/messages/middleware-to-proxy.
- [x] **Color-contrast pass (design lane):** ~~the marketing landing and the `/concierge` empty-state hint fail axe `color-contrast` (serious)~~ **Done v1.3.2 (C2):** bumped landing `--text-mute` `#7d749b → #8a82a8` (≥4.5:1), cleared all 9 landing nodes; `/concierge` already passed (moved to `text-muted-foreground`). `KNOWN_BASELINE` in `e2e/a11y.spec.ts` is now empty. Visual delta still worth a `/design-review` glance.
- [ ] **`@venue/ai` cross-cutting test (I7 intent):** I7's `tools.test.ts` addition referenced a stale API (`conciergeTools`/`getProviderConfig`/`PROVIDER_FALLBACK_NOTE`) and was dropped in the merge; re-add a real cross-cutting agent test against the actual `buildConciergeTools` API if the extra coverage is wanted (current gate already passes via the per-tool tests).

## Repo hygiene (do first)

- [ ] Land the 10 `/review` fixes (currently uncommitted in the working tree) + the new journaled migration (`packages/db/drizzle/0000_*.sql` + `meta/`).
- [ ] Decide the untracked `brand/` "Apogee" SVGs: commit, delete, or `.gitignore brand/` (unexplained, not created by this work).
- [ ] Push branch `mihaimdm22/graduation-concierge-hackathon-plan` + open PR to `main` to see CI run.

## Skeleton & setup improvements (from skeleton audit)

### Tier 1 — high value, low effort (do before Lane B)

- [x] **Test setup beyond Node:** root `vitest.config.ts` with two projects (node env for `packages/**`, jsdom for `apps/web/**`), `@testing-library/react` + `@vitejs/plugin-react` + jsdom + `vitest.setup.ts` (jest-dom + `next/image`/`next/link` mocks), and `pnpm coverage` scoped to the lane. _Done in v0.2.0 (lane I5) for `web`; `packages/ui` drops into the same node/jsdom projects config._
- [ ] **Next reliability files:** `app/error.tsx`, `app/global-error.tsx`, `app/not-found.tsx`, `app/loading.tsx`, `app/icon.tsx`, and a `/api/health` route (DB ping when configured). Stops white-screens on error during the demo.
- [ ] **Initialize shadcn/ui** in `packages/ui` (`components.json`) + base primitives (Button, Card, Dialog, Input, Badge). Accelerates the chat/cart UI lane.
- [ ] **Repo conventions:** ~~`LICENSE`~~ ✅ (MIT, I6), ~~`SECURITY.md`~~ ✅ (I6), `VERSION` + `CHANGELOG.md` (unblock `/ship`), `.gitattributes` (`* text=auto eol=lf`, mark `pnpm-lock.yaml` generated).

### Tier 2 — strong (medium value/effort)

- [ ] **Enforce full import boundaries** (`import/no-restricted-paths` or `eslint-plugin-boundaries`): `ui↛db`, `ai↛apps`, `core↛*` already fenced. Protects the 4 parallel lanes from crossing wires.
- [ ] **Turbo polish:** add a `test` task, declare `globalEnv`/`env` (cache correctness), and route `verify` through `turbo run typecheck lint test` for caching + parallelism.
- [ ] **Team hygiene:** `.github/pull_request_template.md`, `CODEOWNERS` (map lanes→dirs), `CONTRIBUTING.md`, `.vscode/{extensions,settings}.json` (format-on-save + recommended extensions).
- [x] **DB ergonomics:** `db:reset` (guarded drop→migrate→seed) + `db:reset:local`, a programmatic migrate for CI/deploy, seed the **real catalog v2** (replaced `seed.ts` stub) — done in **I1** (v0.2.0). _Neon branch-per-PR → I8._

### Tier 3 — later

- [ ] **Playwright + axe e2e smoke** (load `/concierge` → send a message → cart updates). Real insurance for the live-demo (25%) score — reconsider promoting to Tier 1 before Demo Day.
- [ ] Wire the unused `pino` logger (request logging) or add Sentry (needs DSN).
- [ ] Bundle-size budget (`@next/bundle-analyzer` or `size-limit`), OG/metadata images, per-package READMEs, shared `@venue/env` validation.

## Lane B (AI agent) — I2 delivered the layer (PR #6); fast-follows

Done in I2: OpenRouter provider + Vercel AI SDK v6 agent (`streamText`, `stopWhen: stepCountIs(8)`), 11 engine-routed typed tools (`z.enum` SKUs), streaming route with a stable `data-cart` part, `searchKnowledge` RAG interface (degrades to `[]`), `MockLanguageModelV3` tests at >=90% coverage, a no-key offline fallback, and legacy `{ message }` JSON back-compat.

Fast-follows:

- [x] **Chat UI** — `concierge-client.tsx` now uses `useChat` + `DefaultChatTransport` consuming the `data-cart` part (live cart card, quick-reply chips, `role="log"`/`aria-live`), verified end-to-end via `/browse`. _Done in this PR (pulled forward from W06)._ The route's legacy `{ message }` JSON branch is retained as a fallback — remove it once no client depends on it.
- [ ] **Structured output (brief #6, unused today):** `generateText` + `Output.object(BookingSummary)` for the confirmation message; `Output.choice(['en','ro'])` for locale/persona detection.
- [ ] **`confirmOrder` persistence:** on approval, write the booking to Neon (txDb), mint a `bookingRef`, render `/order/[id]` from the snapshot (today `confirmOrder` only returns the summary). _Overlaps Lane A "Persist bookings"._
- [ ] **Engine drop-in (depends I4):** replace the local `optimizeForBudget` seam in `tools.ts` (ranks by package list price, ignores per-grad add-ons, silently installs the cheapest tier when nothing fits) with `engine.optimizeForBudget(cart, budget)` doing full-cart fitting + an over-budget violation. _Overlaps Lane A "budget pivot"._
- [ ] **Prompt eval loop (rubric #1/#2 risk):** promptfoo-style evals (or an expanded live smoke) asserting the model proposes a BASE/EXPERT/VIP package unprompted and replies in RO (formal _dumneavoastră_) for RO input — this is prompt-dependent and only testable against a live model.
- [ ] **Resilience:** on an OpenRouter auth/5xx error, degrade to `offlineConciergeTurn` instead of only surfacing an error string; fetch model ids from OpenRouter `/v1/models` at build time rather than hardcoded defaults in `provider.ts`.
- [ ] **Concurrency (depends I1 store):** per-`chatId` serialization / read-modify-write so overlapping turns on the same chat don't lose cart updates (the dev in-memory `store.ts` is last-writer-wins; the hardcoded `"demo"` chatId is shared across browsers).
- [ ] **Offline heuristic:** tighten the headcount regex in `offlineConciergeTurn` so "2026 graduates" isn't parsed as headcount 2026 (offline-demo path only).
- [ ] **Demo/latency:** `DEMO_MODE` flag (canned streamed responses + the real engine); pick a fast model (e.g. Sonnet) for tool-loop latency; reconcile route `maxDuration=30` with an 8-step loop under fallback.
- [ ] **Class-scale tools:** the brief's backlog fast-follow — tools beyond the per-class cart flow.

- [ ] **RAG ingestion (depends Lane D):** wire `searchKnowledge`'s `RetrieverFn` to a real pgvector retriever over `rag_chunks`. Ingestion pipeline (`knowledge/*.txt` -> chunks -> embeddings) is Lane D below.
- [ ] **Env cleanup (cross-lane):** the AI layer now reads `AI_PROVIDER`/`OPENROUTER_*`/`LLMOK_*`; the legacy `OPENAI_*`/`AI_GATEWAY_API_KEY` are dead. Point `scripts/doctor.ts` at `OPENROUTER_API_KEY` (not `OPENAI_API_KEY`), and have `apps/web/src/env.ts` (I6) + README document the new vars. Kept in `.env.example` for now so nothing references a deleted var.

Providers: OpenRouter (default) + **LLMok** (`AI_PROVIDER=llmok`, OpenAI-compatible) are both wired and live-smoke verified. The provided LLMok key returned `budget_exceeded` (Max budget 0.0) — allocate budget on the key at llmok.app for sustained live use.

## Lane A (engine) — full rules

- Per-grad thresholds (live band >=150, national artist >=200), artist-economics (fee/classSize), budget pivot (optimizeForBudget), discounts. Golden tests per case.
- Persist bookings to Neon (txDb) + render /order/[id] from snapshot.

## I4 pricing engine — fast-follow (from build + /review)

Individual-flow engine shipped in PR #9 (`packages/core`). Per-grad thresholds, artist economics, and Neon persistence are already covered under **Lane A (engine)** above. Remaining, roughly by priority:

### Correctness / robustness

- [ ] **R8 multi-bundle (P1):** a 2nd+ bundle in a raw cart is priced 0 and its guests evade the cap. The mutation flow can't create this (`setBundle` enforces one bundle), but `computeSummary`/`validate` on a hand-built cart can. Add a `MULTIPLE_BUNDLES` violation, or coalesce/reject extra bundles in `partition`. (/review MED, not yet fixed.)
- [ ] **R9 `confirmed` wording (P3):** 10x-plan prose says early-bird applies when "confirmed 30+ days"; the engine gates on date-only (deliberate, so the live preview shows the discount before confirm). Reconcile when `confirmed` lands on the cart contract.

### Contract consolidation (see `.context/contract-changes.md`)

- [ ] Promote `BookingCart` fields (`guestAge`, `confirmed`) onto the frozen `Cart`.
- [ ] Promote `Mutation` / `Swap` / `BudgetResult` to `@venue/contracts` once I2/I3 share the individual flow.
- [ ] Move `FIXTURE_ITEMS` / `FIXTURE_BUNDLES` into `@venue/catalog` (I1) and delete the inline fixtures — the `opts.items/bundles` DI seam makes this a one-line default swap.
- [ ] Add `CatalogItem.requiresOneOf?` + a typed `Bundle` interface so R7 and bundle composition are typed at the source.
- [ ] Decide `BookingSummary.subtotal` semantics (per-persona meaning today): document, or split into `subtotalBeforeDiscounts` + `earlyBirdBani`.

### Cleanup (make the rules data-driven)

- [ ] Drive R2/R3/R7 from the catalog `requires`/`requiresOneOf` data instead of hardcoded SKU strings (the data exists; `validate` currently re-encodes it).
- [ ] Either wire `BundleSpec.ownsVideo` into the R6 guard and implement `EngineOptions.allowCoreDrops` in `optimizeForBudget`, or drop both (currently inert/decorative).

### Coverage / features

- [ ] `GUEST_FRONT_ROW` flow: modeled in fixtures + counted toward the R8 cap, but there's no mutation/validate path or test for the `EXTRA_GUEST` xor `GUEST_FRONT_ROW` rule (R11) or the front-row upcharge.
- [ ] `optimizeForBudget` bundle-tier downgrades (Grand→Classic→Essentials) as extra value-ranked swap levers (bundles are atomic in v1).

## Lane D — ingestion + i18n

- Parse `knowledge/*.txt` -> vendors/venues/artists/photo-locations; embeddings.
- Full EN/RO message coverage + language toggle.

## Deferred tooling (post-floor)

- Storybook, Playwright + axe e2e, promptfoo evals, multi-job CI, heavy security/a11y ESLint plugins.

## Decisions to confirm

- Neon branch-per-Conductor-workspace vs shared dev DB.
- ~~Auth: minimal password (current) vs Clerk.~~ **RESOLVED (I6):** keep the minimal env/password
  gate for the demo; documented Clerk/NextAuth upgrade path in `SECURITY.md` + `middleware.ts`.
