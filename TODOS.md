# TODOS (deferred / fast-follow)

## Repo hygiene (do first)

- [ ] Land the 10 `/review` fixes (currently uncommitted in the working tree) + the new journaled migration (`packages/db/drizzle/0000_*.sql` + `meta/`).
- [ ] Decide the untracked `brand/` "Apogee" SVGs: commit, delete, or `.gitignore brand/` (unexplained, not created by this work).
- [ ] Push branch `mihaimdm22/graduation-concierge-hackathon-plan` + open PR to `main` to see CI run.

## Skeleton & setup improvements (from skeleton audit)

### Tier 1 — high value, low effort (do before Lane B)

- [ ] **Test setup beyond Node:** add `vitest.config.ts`/workspace (node env for `packages/*`, jsdom for `ui`/`web`), `@testing-library/react` + `@vitejs/plugin-react` + jsdom/happy-dom, and a coverage threshold gate (`pnpm coverage`). Unblocks component/route tests (today only the engine is testable).
- [ ] **Next reliability files:** `app/error.tsx`, `app/global-error.tsx`, `app/not-found.tsx`, `app/loading.tsx`, `app/icon.tsx`, and a `/api/health` route (DB ping when configured). Stops white-screens on error during the demo.
- [ ] **Initialize shadcn/ui** in `packages/ui` (`components.json`) + base primitives (Button, Card, Dialog, Input, Badge). Accelerates the chat/cart UI lane.
- [ ] **Repo conventions:** `LICENSE` (hackathon requires OSS disclosure), `SECURITY.md`, `VERSION` + `CHANGELOG.md` (unblock `/ship`), `.gitattributes` (`* text=auto eol=lf`, mark `pnpm-lock.yaml` generated).

### Tier 2 — strong (medium value/effort)

- [ ] **Enforce full import boundaries** (`import/no-restricted-paths` or `eslint-plugin-boundaries`): `ui↛db`, `ai↛apps`, `core↛*` already fenced. Protects the 4 parallel lanes from crossing wires.
- [ ] **Turbo polish:** add a `test` task, declare `globalEnv`/`env` (cache correctness), and route `verify` through `turbo run typecheck lint test` for caching + parallelism.
- [ ] **Team hygiene:** `.github/pull_request_template.md`, `CODEOWNERS` (map lanes→dirs), `CONTRIBUTING.md`, `.vscode/{extensions,settings}.json` (format-on-save + recommended extensions).
- [x] **DB ergonomics:** `db:reset` (guarded drop→migrate→seed) + `db:reset:local`, a programmatic migrate for CI/deploy, seed the **real catalog v2** (replaced `seed.ts` stub) — done in **I1** (v0.2.0). _Neon branch-per-PR → I8._

### Tier 3 — later

- [ ] **Playwright + axe e2e smoke** (load `/concierge` → send a message → cart updates). Real insurance for the live-demo (25%) score — reconsider promoting to Tier 1 before Demo Day.
- [ ] Wire the unused `pino` logger (request logging) or add Sentry (needs DSN).
- [ ] Bundle-size budget (`@next/bundle-analyzer` or `size-limit`), OG/metadata images, per-package READMEs, shared `@venue/env` validation.

## Lane B (agent) — make the chat real

- Replace `apps/web/src/app/api/chat/route.ts` keyword stub with AI SDK `streamText` + tools (adapt `@venue/ai` conciergeTools), provider factory + Gateway fallback, streaming UIMessage parts.
- Wire RAG: `ragSearch` -> pgvector similarity on `rag_chunks`.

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
- Auth: minimal password (current) vs Clerk.
