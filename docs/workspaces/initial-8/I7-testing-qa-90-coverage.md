# I7 — Testing & QA: 90% real-coverage harness

> **Initial 8 (independent — run now).** · **Depends on:** `main` only · **Independent of:** the other 7.
> The test infrastructure + the enforced **≥90% real-coverage** gate every lane is held to, plus
> end-to-end + a11y + LLM evals against what's on `main` today.

## README

**Context.** Today only the engine is unit-testable and there's no coverage gate, no component/route
test env, no e2e, no evals. This lane builds the **harness** and the **enforcement** so "≥90% real
coverage" is a CI fact, not a hope — and writes the cross-cutting tests (e2e smoke, a11y, evals) for
the current app. It also defines what "real" means so other lanes can't pad the number with filler.
It is self-contained: it sets up the harness + a coverage gate + tests against **`main` as it stands
now**; each feature lane then writes its own real tests to clear the gate (their briefs already
require it).

**Goal.** A test stack — Vitest (node + jsdom) + Testing Library + Playwright + axe + promptfoo —
with a **90% coverage threshold that fails CI**, plus real e2e/a11y/eval suites for the current app.

**Scope (you own these, exclusively):**

- `vitest.config.ts` / `vitest.workspace.ts` (node env for `packages/*`, jsdom for `ui`/`web`),
  coverage config (v8, thresholds), and the test setup files (`@testing-library/jest-dom`, RTL).
- `e2e/**` (Playwright specs + config), `playwright.config.ts`.
- `evals/**` (promptfoo configs), `promptfoo.*.yaml`.
- `TESTING.md` (the "what "real" means" doc + how to run everything).

**Out of scope / do NOT touch:** the **per-package unit tests owned by their lanes** (you provide the
env + gate + patterns + cross-cutting suites; you don't write or rewrite I1/I2/I4's unit tests),
product source code (test against it, don't change it), `packages/contracts` (I-rule: don't edit),
`.github` CI YAML (I8 owns it — you expose the `test`/`coverage`/`test:e2e`/`eval` scripts it runs).

**Deliverables.**

1. **Vitest workspace** — node environment for `packages/*` (pure logic), **jsdom/happy-dom** for
   `packages/ui` + `apps/web` (components/routes) with `@testing-library/react` +
   `@testing-library/jest-dom` + `@vitejs/plugin-react`. One command runs all projects.
2. **Coverage gate (the headline)** — `@vitest/coverage-v8` with **thresholds: lines 90 / functions
   90 / branches 85 / statements 90** (branches slightly lower is honest; tune per the master plan),
   failing the run below threshold. Configure per-project so a weak lane can't hide behind a strong
   one. Exclude only genuinely untestable files (type-only, generated, config) — and document each
   exclusion so exclusions aren't a coverage cheat.
3. **What "real" means** (`TESTING.md`, enforced in review) — tests assert **behavior + values**:
   exact golden numbers (engine), real migrations+seed against an ephemeral Postgres (db),
   user-visible interactions via Testing Library (components), deterministic `MockLanguageModelV2`
   assertions (agent), real navigation/DOM in Playwright. **Banned as "fake":** asserting a function
   "is defined", snapshot-only tests with no behavioral assertion, tests that mock the unit under
   test, `expect(true).toBe(true)` padding. A PR that hits 90% with filler is rejected.
4. **Playwright e2e** — a smoke of the real demo path on a built app: load `/concierge` → send a
   message → the cart updates → confirm → `/order/[id]` renders, run in EN and RO; plus a landing
   smoke (every nav/app-switcher link resolves). Mock the model at the network edge so e2e is
   deterministic and key-free.
5. **axe a11y** — automated accessibility checks on `/`, `/concierge`, `/admin`, `/order/[id]`
   (no serious/critical violations).
6. **promptfoo evals** (`evals/**`) — tool-selection suites (happy path, RO, EN↔RO code-switch,
   over-cap, budget pivot) asserting the agent picks the right tools; runnable with `pnpm eval`,
   key-gated so CI can run a mocked subset.
7. **Scripts** — `pnpm test` (all), `pnpm coverage` (with the gate), `pnpm test:e2e`, `pnpm eval`,
   exposed for I8's CI. Make the engine's existing golden tests + a couple of real component/route
   tests (against `main`) pass so the harness is proven, not theoretical.

**Definition of done.** `pnpm coverage` enforces ≥90% and **fails** when under; the e2e smoke + axe +
eval suites run green locally against `main`; `TESTING.md` defines "real" and the run commands; the
harness itself is proven with real tests on current code; `pnpm verify` green; PR open. Works
**without** any other lane.

**Rubric tie-in.** Working demo 25% (the live demo's insurance) + Tech 15%.

**Key references.** 10x plan §"Evals/tests for correctness"; `TODOS.md` Tier 1 (test setup, coverage
gate) + Tier 3 (Playwright + axe); reference repo eval patterns (promptfoo); current
`packages/core/src/engine.test.ts` + `package.json` scripts.

---

## Initial prompt (paste into the Conductor workspace)

```
You are the Testing & QA lane (I7) for the Apogee monorepo — one of 8 INDEPENDENT initial workspaces.
Read, in order: CLAUDE.md, ARCHITECTURE.md, docs/workspaces/00-MASTER-PLAN.md (the "REVISION" +
locked-stack section — note the >=90% REAL coverage standard), docs/workspaces/initial-8/
I7-testing-qa-90-coverage.md, TODOS.md, the current package.json scripts + packages/core/src/engine.test.ts,
and 10x-plan §"Evals/tests for correctness".

Your job: build the test infrastructure and the ENFORCED >=90% real-coverage gate the whole repo is
held to, plus the cross-cutting suites for the current app. Deliver: a Vitest workspace (node for
packages/*, jsdom + @testing-library/react for ui/web); a coverage gate (@vitest/coverage-v8,
thresholds lines/functions/statements 90, branches 85) that FAILS CI under threshold, configured
per-project; a TESTING.md defining what "real" means (behavior + values; banning "is defined",
snapshot-only, self-mocking, and expect(true) filler); a Playwright e2e smoke of the demo path (EN
+ RO) with the model mocked at the network edge; axe a11y checks; promptfoo tool-selection evals;
and the pnpm test/coverage/test:e2e/eval scripts for I8's CI. Prove the harness with REAL tests on
current code (engine goldens + a couple of real component/route tests).

The user was explicit: REAL tests, not fake ones. A PR that reaches 90% with filler is a failure.

Independence + anti-merge-hell rules:
- Build on main only. You own the env + gate + cross-cutting suites; do NOT write or rewrite the per-
  package UNIT tests owned by I1/I2/I4 — their briefs require their own coverage. Don't change product
  source. Don't edit packages/contracts. Don't edit .github CI YAML (I8 owns it — expose scripts).
- The app already exists — do NOT scaffold. Add test deps to the right package.json files.

Workflow: (1) restate scope + list owned files; (2) write docs/superpowers/specs/i7-plan.md (the
vitest workspace layout, the threshold policy + per-project config, the e2e/axe/eval plan, the
"real" definition); (3) run /autoplan docs/superpowers/specs/i7-plan.md and apply decisions;
(4) build the harness, then write the cross-cutting real tests, then turn the gate ON and confirm it
fails when you delete an assertion; (5) `pnpm coverage` (gate enforced) + `pnpm test:e2e` + `pnpm eval`
green; `pnpm verify` green; (6) /ship a PR to main. Works with zero dependency on the other 7 lanes.
```

## Workflow

1. **Orient** — read the docs + current scripts + the engine test; restate scope.
2. **Plan** — `docs/superpowers/specs/i7-plan.md` (vitest workspace, threshold policy, e2e/axe/eval plan, the "real" definition).
3. **Review** — `/autoplan docs/superpowers/specs/i7-plan.md`; apply decisions.
4. **Build** — harness → cross-cutting real tests → turn the gate ON; prove it fails when an assertion is removed.
5. **Verify** — `pnpm coverage` (gate enforced) + `pnpm test:e2e` + `pnpm eval` + `pnpm verify` green.
6. **Ship** — `/ship`; PR to `main`. Hand the `test`/`coverage`/`test:e2e`/`eval` scripts to I8 for CI.
