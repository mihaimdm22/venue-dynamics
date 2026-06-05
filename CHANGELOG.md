# Changelog

All notable changes to this project are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com); versioning is [SemVer](https://semver.org).

## [0.1.2] - 2026-06-06

Testing & QA harness + the enforced ≥90% **real**-coverage gate (lane I7). Dev-tooling only — no
product runtime changes. Other lanes add their source to `coverage.include` + write real tests to
clear the gate.

### Added

- **Vitest workspace** (`vitest.config.ts`, Vitest 4 `test.projects`): a `node` project for pure
  logic (`packages/core`, `catalog`, `ai`, `apps/web` route handlers/lib) and a `jsdom` project for
  React components/pages (`packages/ui`, `apps/web`) via `@testing-library/react` + `jest-dom`
  (`test/setup-dom.ts`). One command runs both.
- **Coverage gate** (`@vitest/coverage-v8`): thresholds lines/functions/statements 90, branches 85,
  enforced globally **and per area** so a weak lane can't hide behind a strong one. `coverage.include`
  is an explicit list of really-tested files; exclusions documented. `pnpm coverage` fails CI below
  threshold (proven: exit 1 when coverage drops).
- **Cross-cutting real tests** proving the harness on current `main`: catalog integrity, agent
  tool-selection determinism (`packages/ai`), the chat route handler, the in-memory store,
  `ClassPlanSummary` + `cn` (`packages/ui`), the concierge client (mocked fetch), and the
  marketing/admin/concierge/order pages. 50 tests, ~98% coverage on the measured set.
- **Playwright e2e** (`playwright.config.ts`, `e2e/**`): demo path (`/concierge` → send → engine
  summary builds) in EN + RO, a landing/nav smoke, and `@axe-core/playwright` a11y on `/`,
  `/concierge`, `/admin`, `/order/[id]` (no serious/critical; one pre-existing contrast issue
  allowlisted + logged for the design lane). Model mocked at the network edge — key-free.
- **promptfoo evals** (`evals/**`): concierge tool-selection suites (happy path, RO, EN↔RO
  code-switch, over-cap, budget pivot, no-op) via a deterministic key-free provider; key-gated for a
  real LLM later.
- **`TESTING.md`**: the canonical definition of what a "real" test is (banning `toBeDefined`/snapshot-
  only/self-mocking/`expect(true)` filler), the coverage policy + documented exclusions, the
  ephemeral-Postgres db pattern, and how to run every layer.
- Scripts for I8's CI: `pnpm test:e2e`, `pnpm test:e2e:install`, `pnpm eval`, `pnpm eval:view`
  (`pnpm test` / `pnpm coverage` already existed; `coverage` now enforces the gate).

## [0.1.1] - 2026-06-05

Planning + workspace tooling for the parallel build-out (no runtime changes).

### Added

- `docs/workspaces/`: the parallel build-out plan — a master plan with the business analysis, target architecture, and the ownership/conflict map that keeps parallel agents from colliding; **21 backlog workspace briefs** (W01–W21); and an independent **"Initial 8"** wave (`initial-8/`, run-now). Each brief carries a README, a paste-ready Conductor prompt, and a workflow.
- Conductor workspace setup: `scripts/conductor-setup.sh` (install → load env → conditional `db:migrate`) wired via `conductor.json`; `.worktreeinclude` copies local env (`.env.local`/`.env`) into new workspaces.

### Fixed

- CodeQL workflow: save SARIF as a build artifact (`upload: never`) instead of failing the upload on a private repo without GitHub Advanced Security; drop the now-unneeded `security-events: write` permission.

## [0.1.0] - 2026-06-05

Initial monorepo skeleton for the Graduation Concierge (Apogee by Venew Dynamics) — Hack A Ton 2026.

### Added

- pnpm + Turborepo monorepo: `apps/web` (Next 15 App Router) + `apps/scraper`; packages `contracts`, `core`, `catalog`, `db`, `ai`, `ui`, `config`.
- Deterministic pricing/rules engine (integer bani) with golden tests; frozen contract types + `EMBED_DIM`.
- Neon + Drizzle with HTTP/WebSocket driver split; journaled pgvector migration (extension + tables + HNSW index).
- Conversational concierge stub (`/api/chat`) driving the engine; live order card; shareable order page; EN/RO (next-intl).
- Tooling: ESLint flat (security/a11y/Next), Prettier, Vitest, husky + lint-staged + commitlint + pre-push verify, knip, syncpack, `doctor`, env validation.
- CI (cost-optimized): verify + build + gitleaks; CodeQL (main + weekly); Dependabot. Security headers.
- Apogee brand + media kit under `brand/`.

### Fixed (pre-landing review)

- Admin gate no longer redirects to a nonexistent `/admin/login` (returns 401).
- `txDb()` wires `neonConfig.webSocketConstructor` (was guaranteed to throw on Node).
- `db:migrate` now creates a real schema (journaled migration + extension ordering).
- ESLint import boundary scoped to `packages/core`/`catalog` (no longer warns app imports).
- `/api/chat` validates input; `env.ts` fails with a clear message; `vector.ts` validates dimension.

[0.1.2]: https://github.com/mihaimdm22/venue-dynamics/releases/tag/v0.1.2
[0.1.1]: https://github.com/mihaimdm22/venue-dynamics/releases/tag/v0.1.1
[0.1.0]: https://github.com/mihaimdm22/venue-dynamics/releases/tag/v0.1.0
