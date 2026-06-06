# I7 — Testing & QA: 90% Real-Coverage Harness — Implementation Plan

> Lane I7 of the Initial 8. Builds the test infrastructure + the enforced **≥90% real-coverage**
> gate the whole repo is held to, plus the cross-cutting suites (e2e, a11y, evals) against `main`.
> Self-contained: works with zero dependency on the other 7 lanes.

## 1. Scope + owned files

**I own, exclusively:**

- `vitest.workspace.ts` + per-project `vitest.config.ts` files (node env for `packages/*`, jsdom for
  `packages/ui` + `apps/web`), coverage config (v8, thresholds), and test setup files
  (`@testing-library/jest-dom`, RTL cleanup).
- `e2e/**` (Playwright specs) + `playwright.config.ts`.
- `evals/**` (promptfoo configs + custom provider) + `promptfoo.*.yaml`.
- `TESTING.md` — the "what 'real' means" doc + how to run everything.
- Test **devDependencies** added to the relevant `package.json` files, and the
  `test` / `coverage` / `test:e2e` / `eval` scripts (root) for I8's CI to call.

**Out of scope / do NOT touch:** per-package unit tests owned by I1/I2/I4 (I provide env + gate +
patterns + cross-cutting suites; I don't write/rewrite their unit tests), product source code (test
against it, never change it), `packages/contracts` (frozen), `.github` CI YAML (I8 owns it — I expose
the scripts it runs).

## 2. The state of `main` (what is actually testable today)

- `packages/core` — pure pricing engine + `money`. Already has `engine.test.ts` (1 golden). Fully
  unit-testable in node env. **The proof that the node project + gate work.**
- `packages/catalog` — static data + `findItem`. Pure; node env.
- `packages/ai` — `tools` (deterministic `run` fns that call the engine), `prompts`, `provider`
  (reads env), `rag` (stub). Pure/node env. NOTE: the `ai` SDK / `MockLanguageModelV2` is **not** a
  dependency on `main` — chat is a keyword route, not an LLM agent yet. So the "deterministic mock
  model" pattern is **documented in TESTING.md** for I2, and the eval suite targets the current
  deterministic keyword route (key-free) + a key-gated LLM subset.
- `packages/ui` — `ClassPlanSummary` (RTL-testable), `cn`. jsdom env.
- `apps/web` — `lib/store` (pure), `api/chat/route` (route handler, deterministic engine-driven),
  `components/concierge-client` (RTL + mocked fetch), simple pages. jsdom env.
- `packages/db` — needs a live/ephemeral Postgres. **Excluded from the default coverage gate** and
  documented; a key-gated `db` test pattern is described in TESTING.md for I1. (Driver split + Neon;
  no DB in CI by default.)

## 3. Vitest workspace layout

`vitest.workspace.ts` defines projects so a weak lane can't hide behind a strong one — **coverage is
configured and asserted per project** (root `coverage` merges, but each project carries its own
`include` + the same thresholds applied via the root config's `thresholds.perFile`/project scoping).

Decision: use **one root `vitest.config.ts`** holding the coverage provider + thresholds, and a
`vitest.workspace.ts` enumerating projects. Coverage `include` is the **union of currently-tested
source**; every included file is ≥90% real-covered now. Exclusions are listed + justified.

Projects:

1. **`node`** — `environment: 'node'`, globs `packages/core`, `packages/catalog`, `packages/ai`
   test files. Pure logic.
2. **`ui`** — `environment: 'jsdom'`, `@vitejs/plugin-react`, setup `@testing-library/jest-dom` +
   RTL `cleanup`. Globs `packages/ui` test files.
3. **`web`** — `environment: 'jsdom'`, plugin-react + setup. Globs `apps/web` test files. Route
   handler tests run here too (jsdom is a superset; `Request`/`Response` are global in node 22).

One command (`pnpm test` / `pnpm coverage`) runs all projects.

## 4. Coverage gate (the headline)

- Provider: `@vitest/coverage-v8` (already a root devDep).
- Thresholds: **lines 90 / functions 90 / statements 90 / branches 85** (branches honestly lower
  per the master plan). Below threshold → non-zero exit → CI fails.
- `coverage.include` = exactly the source files exercised by real tests today (listed explicitly,
  not a blanket `src/**`), so the number is honest and every counted file is genuinely covered.
- `coverage.exclude` (documented, each with a reason in TESTING.md):
  - type-only / re-export barrels (`**/index.ts` that only `export *`, `contracts/src/index.ts`),
  - generated (`packages/db/drizzle/**`), config (`*.config.*`, `vitest.workspace.ts`),
  - `packages/db/**` (needs ephemeral Postgres — gated, documented pattern),
  - RSC/async server pages + framework glue (`apps/web/src/app/**/layout.tsx`, `i18n/request.ts`,
    `middleware.ts`, `env.ts`, `lib/logger.ts`) — covered by Playwright e2e or owned by I6/I8.
  - `apps/scraper/**` — off the demo critical path.
- **Growth contract** (TESTING.md): each feature lane adds its source dir to `coverage.include` and
  writes real tests to clear the gate. The gate is additive, never a place to hide.
- **Prove it bites:** delete one assertion / raise a threshold → `pnpm coverage` must go red. Show
  the failing run in the PR.

## 5. What "real" means (TESTING.md, enforced in review)

Tests assert **behavior + values**:

- engine → exact golden numbers (bani + RON + perGraduate + VAT literals),
- db → real migrations + seed against ephemeral Postgres (documented pattern),
- components → user-visible interactions via Testing Library (render, click, see values),
- agent → deterministic `MockLanguageModelV2` assertions (documented for I2; today: deterministic
  tool-`run` + keyword-route assertions),
- e2e → real navigation + DOM in Playwright.

**Banned as fake:** `expect(fn).toBeDefined()`, snapshot-only tests with no behavioral assertion,
tests that mock the unit under test, `expect(true).toBe(true)` padding. A PR that hits 90% with
filler is rejected.

## 6. Playwright e2e

- `playwright.config.ts`: `webServer` builds + starts the app (`pnpm --filter @venue/web build` then
  `start`) on a fixed port; `baseURL`; chromium project; deterministic (model mocked at the network
  edge via `page.route('**/api/chat', ...)` — the route is keyword-deterministic on `main` already,
  but we still intercept so it stays key-free + stable when I2 swaps in the LLM).
- Specs:
  - `demo.spec.ts` — load `/concierge` → type a message → Send → cart/summary updates → (confirm
    path is stubbed on main, assert the summary renders with the engine total). Run **EN + RO**.
  - `landing.spec.ts` — `/` loads; every nav/app-switcher link (`/concierge`, `/admin`) resolves
    (no 404).
- a11y: `axe.spec.ts` using `@axe-core/playwright` — scan `/`, `/concierge`, `/admin`, `/order/[id]`;
  assert **no serious/critical** violations.

## 7. promptfoo evals (`evals/**`)

- `promptfoo.config.yaml` — tool-selection suites: happy path, RO, EN↔RO code-switch, over-cap,
  budget pivot — asserting the agent picks the right tools / produces the right cart.
- Custom **deterministic provider** wrapping the current keyword route logic (`evals/provider.*`) so
  the suite runs **key-free** in CI (the mocked subset). A key-gated section targets a real LLM when
  `OPENAI_API_KEY` is present.
- `pnpm eval` runs the mocked subset; documented how to run the keyed subset.

## 8. Scripts (root `package.json`, for I8's CI)

- `test` → `vitest run` (all projects). _(exists)_
- `coverage` → `vitest run --coverage` (gate enforced). _(exists — gains real thresholds via config)_
- `test:e2e` → `playwright test`.
- `eval` → `promptfoo eval -c promptfoo.config.yaml` (mocked subset).
- `test:e2e:install` → `playwright install --with-deps chromium` (CI helper).

## 9. Dependencies to add (to the right package.json, no scaffolding)

- Root devDeps: `@vitejs/plugin-react`, `jsdom`, `@testing-library/react`, `@testing-library/dom`,
  `@testing-library/user-event`, `@testing-library/jest-dom`, `@playwright/test`,
  `@axe-core/playwright`, `promptfoo`. (`vitest`, `vite`, `@vitest/coverage-v8` already present.)
- These are dev-only; they don't change product runtime deps.

## 10. Build order

1. Install deps; add vitest workspace + per-project config + setup files.
2. Wire coverage config + thresholds; scope `include`/`exclude`.
3. Write cross-cutting real tests proving each project:
   - node: keep engine golden; add catalog-integrity + ai tool-selection determinism + money edges.
   - ui: `ClassPlanSummary` RTL (EN + RO formatting, perGraduate) + `cn`.
   - web: `store`, `api/chat/route` (engine-driven values + 400), `concierge-client` (mocked fetch).
4. Turn the gate ON; prove it fails when an assertion is removed / threshold raised.
5. Playwright e2e (demo EN/RO + landing) + axe a11y.
6. promptfoo evals (deterministic provider + suites).
7. `TESTING.md`.
8. `pnpm coverage` (gate) + `pnpm test:e2e` + `pnpm eval` + `pnpm verify` green → `/ship`.

## 11. Definition of done

`pnpm coverage` enforces ≥90% and fails when under; e2e smoke + axe + eval run green locally against
`main`; `TESTING.md` defines "real" + run commands; harness proven with real tests on current code;
`pnpm verify` green; PR open. Works without any other lane.
