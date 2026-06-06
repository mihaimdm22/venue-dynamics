# W18 — Testing & QA

> **STATUS — audited 2026-06-06.** ✅ **DONE** (shipped in I7), small demo gap. This brief's scope is built and on `main`.
> **Evidence:** `vitest.config.ts` (per-area 90/90/90 lines/functions/statements gate), `e2e/**` (Playwright specs + `a11y.spec.ts` axe), `evals/promptfoo.config.yaml` + `evals/provider.mjs`.
> **Demo gap:** → M9: hero-flow e2e smoke + 90-sec demo script + axe contrast fix. See [`00-MASTER-PLAN.md`](./00-MASTER-PLAN.md) Part F.

> **Wave 4 (parallel).** · **Depends on:** W01 (contracts; all other lanes are runtime deps, not
> build-time gates) · **Blocks:** nothing (W21 wires these into CI).
> Hardens the demo golden path with e2e smoke, component/route test infrastructure, and LLM evals.

## README

**Context.** The pricing engine's golden snapshots (W03) are the correctness gate for numbers.
This lane adds the surrounding test harness: a Vitest workspace config that makes components and
routes testable, Playwright e2e smoke over the rehearsed demo path in EN and RO, axe accessibility
checks, and promptfoo tool-selection evals. It is the insurance policy for the live demo
(Working demo 25%). It does not own per-package unit tests — those belong to their lanes. It
adds the cross-cutting layer that catches regressions across lane boundaries.

**Goal.** A test harness — Vitest workspace config, Playwright e2e smoke, axe a11y, and
promptfoo tool-selection evals — that protects the rehearsed demo path and gates the demo on
correctness.

**Scope (you own these, exclusively):**

- `e2e/**` — new directory; all Playwright specs and fixtures.
- `evals/**` — new directory; all promptfoo configs, YAML suites, and assertion fixtures.
- `playwright.config.ts` — root-level Playwright config.
- `promptfoo.*.yaml` — root-level promptfoo eval suite files.
- Vitest workspace config changes (`vitest.workspace.ts` or equivalent at the repo root) that
  register the `node` environment for `packages/*` and the `jsdom`/`happy-dom` environment for
  UI/web — but only the workspace config file itself; per-package test files remain owned by
  their lanes.

**Out of scope / do NOT touch:** per-package unit tests owned by their lanes — you add
cross-cutting, e2e, and evals; you do not rewrite or delete lane tests. Product source code —
test against it, do not change it. `packages/contracts` — W01; propose changes via
`.context/contract-changes.md`. CI pipeline files (`.github/**`) — W21 executes the test
commands you document; you write the commands and document them, not the workflow YAML.
`packages/core/src/engine.test.ts` — W03's golden tests; leave them untouched.

**Deliverables.**

1. A Vitest workspace config (`vitest.workspace.ts` at the repo root) registering: `node`
   environment for `packages/*` (engine, contracts, catalog, db, ai, booking, media,
   orchestrator) and `jsdom` or `happy-dom` for `apps/web` and `packages/ui`. Install
   `@testing-library/react`, `@testing-library/user-event`, and the chosen dom env as dev
   deps in the root `package.json`. Add a `pnpm coverage` script with a per-package threshold
   gate (e.g. 80% statements for `packages/core`; 60% for others — calibrate to what currently
   passes). This makes any lane's component or route testable without extra config.
2. Playwright e2e smoke of the demo golden path: navigate to `/concierge` → send a natural-language
   message → assert the live order card updates → confirm the booking → assert `/order/[id]`
   renders with the correct tier and headcount display. Run in EN (`/en/concierge`) and RO
   (`/ro/concierge`). Plus an axe accessibility check on `/concierge`, `/admin`, and
   `/order/[id]`. Fixtures use the GC-R1 canonical scenario (liceu, EXPERT, 150 grads).
3. promptfoo eval suites asserting the agent picks the correct tools:
   - EN happy path: class rep, liceu, EXPERT, 150 grads, Antonia — assert `fitArtists` +
     `computeClassPlan` tool calls in the correct order.
   - RO-only: same scenario in Romanian — assert the same tool sequence.
   - EN → RO code-switch with a mid-chat budget pivot — assert `optimizeForBudget` is called
     after the pivot request.
   - Over-cap edge case: headcount below minimum-participant threshold — assert a `Violation[]`
     response path, not a price.
4. Documented scripts: `pnpm test:e2e` (runs Playwright smoke) and `pnpm eval` (runs promptfoo
   suites). Both must be runnable locally with `pnpm dev` already started. Document the
   required env vars (`PLAYWRIGHT_BASE_URL`, `PROMPTFOO_*`) in a comment at the top of
   `playwright.config.ts` and in `evals/README.md`.
5. A "demo golden path" e2e spec (`e2e/demo-golden-path.spec.ts`) that mirrors the pitch script
   beat for beat: open the concierge → class rep persona → set liceu / EXPERT / 150 grads →
   add Antonia → see 187,500 RON total → confirm → QR renders on `/order/[id]`. This is the
   spec the presenter can run the morning of the demo.

**Definition of done.** `pnpm test:e2e` smoke passes locally against `pnpm dev`. `pnpm eval`
runs all four promptfoo suites. The coverage gate is wired (`pnpm coverage` exits non-zero if
thresholds are missed). `pnpm verify` green. Only owned files changed. PR open with a CI run
screenshot or local output log showing green.

**Rubric tie-in.** Working demo 25% (the golden-path spec is live insurance) + Tech &
Architecture 15% (test coverage + eval harness).

**Key references.** 10x plan §"Evals / tests for correctness"; `TODOS.md` Tier 1 (test setup)

- Tier 3 (Playwright + axe); master-plan Part B (target architecture — `e2e/`, `evals/`);
  master-plan Appendix (GC-R1 canonical numbers); `packages/core/src/engine.test.ts` (the
  golden suite to build on, not replace).

---

## Initial prompt (paste into the Conductor workspace)

```
You are the Testing & QA lane (W18) for Apogee. Read, in order: CLAUDE.md, ARCHITECTURE.md,
docs/workspaces/00-MASTER-PLAN.md, docs/workspaces/W18-testing-qa.md, TODOS.md, the current
packages/core/src/engine.test.ts (the golden pricing suite you must not touch), and 10x plan
§"Evals / tests for correctness" in docs/superpowers/specs/2026-06-05-graduation-concierge-10x-plan.md.
Also read the existing vitest config (if any) and playwright.config.ts (if it exists).

Your job: build the cross-cutting test harness — (1) a Vitest workspace config registering node
env for packages/* and jsdom/happy-dom for apps/web + packages/ui, with a pnpm coverage threshold
gate; (2) Playwright e2e smoke of the demo golden path (concierge → order card → /order/[id]) in
EN and RO, plus axe a11y checks; (3) promptfoo tool-selection evals for the four scenarios (EN
happy path, RO-only, EN<->RO code-switch + budget pivot, over-cap edge case); (4) pnpm test:e2e
and pnpm eval scripts; (5) a demo-golden-path.spec.ts that mirrors the pitch script to the bani
(GC-R1: liceu EXPERT 150 grads + Antonia = 187,500 RON).

You own ONLY: e2e/**, evals/**, playwright.config.ts, promptfoo.*.yaml, and the root-level
vitest.workspace.ts (workspace config only — not per-package test files). Do NOT touch product
source code — test against it, do not change it. Do NOT edit packages/core/src/engine.test.ts
(W03's golden tests — leave them). Do NOT touch .github/** (W21 wires CI). Do NOT edit any other
lane's files.

Anti-merge-hell rules: packages/contracts is FROZEN — propose changes via
.context/contract-changes.md only. The app already exists — do NOT scaffold or run create-next-app.
Add new dev deps to the root package.json (not a per-package one) and note them. Money is integer
bani and packages/core is the ONLY place prices compute (your tests assert outputs, never
re-compute).

Workflow: (1) restate your scope in one paragraph; (2) write an implementation plan to
docs/superpowers/specs/w18-plan.md covering the Vitest workspace config, the e2e spec list, the
eval suite design, and the script wiring; (3) run /autoplan docs/superpowers/specs/w18-plan.md
and apply approved decisions; (4) implement in order: Vitest config first (keeps pnpm verify
green), then Playwright smoke, then promptfoo evals, then the demo golden path spec; (5) run
pnpm test:e2e and pnpm eval locally (document the output), run pnpm verify; (6) run /ship to
open a PR to main with the test output log as evidence and any .context/contract-changes.md
proposals noted for the integrator.
```

## Workflow

1. **Orient** — read the docs; restate scope + owned dirs; note existing test config and any
   deps already installed.
2. **Plan** — `docs/superpowers/specs/w18-plan.md` (Vitest workspace config design, e2e spec
   list with GC-R1 fixtures, eval suite design, script names and env vars).
3. **Review** — `/autoplan docs/superpowers/specs/w18-plan.md`; apply approved decisions.
4. **Build** — Vitest workspace config first (keep `pnpm verify` green), then Playwright smoke
   - axe, then promptfoo evals, then `demo-golden-path.spec.ts`.
5. **Verify** — `pnpm test:e2e` (capture output); `pnpm eval` (capture output); `pnpm coverage`;
   `pnpm verify`; confirm the demo golden path spec is green.
6. **Ship** — `/ship`; PR to `main` with test output log as evidence and any
   `.context/contract-changes.md` proposals noted for the integrator.
