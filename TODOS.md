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
- [ ] **Repo conventions:** ~~`LICENSE`~~ ✅ (MIT, I6), ~~`SECURITY.md`~~ ✅ (I6), `VERSION` + `CHANGELOG.md` (unblock `/ship`), `.gitattributes` (`* text=auto eol=lf`, mark `pnpm-lock.yaml` generated).

### Tier 2 — strong (medium value/effort)

- [ ] **Enforce full import boundaries** (`import/no-restricted-paths` or `eslint-plugin-boundaries`): `ui↛db`, `ai↛apps`, `core↛*` already fenced. Protects the 4 parallel lanes from crossing wires.
- [ ] **Turbo polish:** add a `test` task, declare `globalEnv`/`env` (cache correctness), and route `verify` through `turbo run typecheck lint test` for caching + parallelism.
- [ ] **Team hygiene:** `.github/pull_request_template.md`, `CODEOWNERS` (map lanes→dirs), `CONTRIBUTING.md`, `.vscode/{extensions,settings}.json` (format-on-save + recommended extensions).
- [ ] **DB ergonomics:** `db:reset` (drop→migrate→seed), a programmatic migrate for CI/deploy, seed the **real catalog** (replace `seed.ts` stub), document Neon branch-per-PR (Neon Vercel integration).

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

## Lane D — ingestion + i18n

- Parse `knowledge/*.txt` -> vendors/venues/artists/photo-locations; embeddings.
- Full EN/RO message coverage + language toggle.

## Deferred tooling (post-floor)

- Storybook, Playwright + axe e2e, promptfoo evals, multi-job CI, heavy security/a11y ESLint plugins.

## Decisions to confirm

- Neon branch-per-Conductor-workspace vs shared dev DB.
- ~~Auth: minimal password (current) vs Clerk.~~ **RESOLVED (I6):** keep the minimal env/password
  gate for the demo; documented Clerk/NextAuth upgrade path in `SECURITY.md` + `middleware.ts`.
