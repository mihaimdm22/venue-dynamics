# W21 — Observability & CI/CD Deploy

> **STATUS — audited 2026-06-06.** ✅ **DONE** (shipped in I8). This brief's scope is built and on `main`.
> **Evidence:** `apps/web/src/app/api/health/route.ts` (driver-level `select 1`, 2.5s timeout, `degraded` 503 on failure), `.github/workflows/{ci,e2e,deploy,codeql}.yml`, `vercel.json`.
> **Demo gap:** none. See [`00-MASTER-PLAN.md`](./00-MASTER-PLAN.md) Part F.

> **Wave 4 (parallel).** · **Depends on:** W01 (contracts, schema) · **Blocks:** nothing (runs W18's tests in CI).
> This lane de-risks the live demo and proves the "deploy Monday" feasibility story by wiring CI, preview deploys, logging, and the reliability surfaces that prevent a white-screen on stage.

## README

**Context.** Apogee needs to be deployable and observable for the demo and for the post-event feasibility argument. Right now there is no CI workflow, no `/api/health` endpoint, no Next.js error/not-found boundary pages, and no Vercel project config. A white-screen during the pitch or an undeployable repo on Monday morning would cost rubric points across both the working-demo and feasibility criteria. This lane adds everything needed to make the repo shippable, observable, and resilient — without touching feature code.

**Goal.** CI/CD pipeline + observability + reliability surfaces that de-risk the live demo and prove post-event feasibility: GitHub Actions running `pnpm verify` + build + W18's Playwright smoke on every PR, Vercel preview deploys, request logging, analytics, error/not-found pages, and a one-command deploy story.

**Scope (you own these, exclusively):**

- `.github/workflows/**` — CI Actions (verify, build, Playwright smoke, Vercel preview).
- `apps/web/src/app/api/health/route.ts` — health endpoint (DB ping when configured).
- `apps/web/src/app/error.tsx`, `apps/web/src/app/global-error.tsx`, `apps/web/src/app/not-found.tsx`, `apps/web/src/app/loading.tsx` — Next.js reliability files (if not yet present; do NOT overwrite if another lane has already created them).
- `vercel.json` — Vercel project config (build settings, env var names, cron for scraper if used).
- Logging wiring via the existing pino logger (e.g., `apps/web/src/lib/logger.ts` or the existing pino instance) — request-level logs in the API routes.
- Vercel Analytics + Speed Insights wiring in `apps/web/src/app/layout.tsx` — coordinate with W02 (shell owner) via `.context/contract-changes.md` if `layout.tsx` needs a one-line import; do NOT edit layout.tsx directly without that proposal.
- `LICENSE` — add if missing (MIT or as decided).
- `CHANGELOG.md` / `VERSION` — create or sanity-check so `/ship` works cleanly.

**Out of scope / do NOT touch:** feature code in any route group (`(admin)`, `(class)`, `(rep)`, `(marketing)`); the security middleware (`apps/web/src/middleware.ts` — W19); test file authoring in `e2e/**` or `evals/**` (W18 owns those — you execute their tests in CI, you do not write them); `packages/contracts` (W01 — propose any change via `.context/contract-changes.md`); `apps/web/src/app/layout.tsx` (W02 — propose the analytics import via `.context/contract-changes.md`).

**Deliverables.**

1. GitHub Actions CI workflow (`.github/workflows/ci.yml`): `pnpm install` → `pnpm verify` (typecheck + lint + unit tests) → `pnpm build`, plus the Playwright smoke test from W18 (if `e2e/` exists; skip gracefully if not yet landed), plus a Vercel preview deploy comment on every PR via the Vercel GitHub integration or `vercel` CLI action.
2. `/api/health` endpoint — returns `{ status: "ok", ts: <iso> }` at minimum; when `DATABASE_URL` is configured, adds a Neon ping (`SELECT 1`) and includes `{ db: "ok" | "error" }`; never crashes the app on a missing env var. Plus the Next.js reliability files: `app/error.tsx` (client component with a retry button), `global-error.tsx` (root fallback), `not-found.tsx` (branded 404), `loading.tsx` (skeleton placeholder) — so the demo never white-screens.
3. Request logging via the existing pino logger — log method, path, status, and duration for all `/api/**` routes; configurable log level via `LOG_LEVEL` env var; no PII in log lines.
4. Vercel project config (`vercel.json`) — document the build command (`pnpm build`), output directory, framework preset (Next.js), and environment variable NAMES (never values) required for production; include a `crons` entry for the scraper ingestion job if `apps/scraper/` is on the deploy path; add a note on Neon branch-per-PR for preview environments.
5. `LICENSE` (MIT, current year, Venew Dynamics) if not already present; `CHANGELOG.md` and `VERSION` file created or validated so `/ship` runs cleanly and the version is consistent across `package.json` files.
6. A one-command deploy note in `docs/deploy.md` — the exact sequence from a fresh clone to a live Vercel preview, written for the pitch ("edit one catalog file and deploy Monday").

**Definition of done.** CI workflow runs `pnpm verify` + build (and the smoke test if W18 has landed) on every PR without errors; Vercel preview deploys trigger on PRs; `/api/health` returns 200; `error.tsx`, `global-error.tsx`, `not-found.tsx`, and `loading.tsx` exist and render without crashing; `pnpm verify` green; PR open.

**Rubric tie-in.** Feasibility 10% (deployable Monday, one-command story, Vercel config) + Tech & Architecture 15% (CI gate, logging, health endpoint, reliability boundaries).

**Key references.** Skeleton-plan §8/§9 (CI, Conductor, Vercel); `TODOS.md` Tier 1 (reliability files, `/api/health`) + Tier 2 (CI); 10x plan §Deliverables; current `package.json` scripts; `conductor.json`; `.github/` existing files (check for `dependabot.yml`).

---

## Initial prompt (paste into the Conductor workspace)

```
You are the Observability & CI/CD Deploy lane (W21) for the Apogee monorepo. Read, in order:
CLAUDE.md, ARCHITECTURE.md, docs/workspaces/00-MASTER-PLAN.md,
docs/workspaces/W21-observability-cicd-deploy.md, then TODOS.md, the root package.json scripts,
conductor.json, and any existing .github/workflows/ files. Also check whether e2e/ and
playwright.config.ts exist (W18's smoke tests — you run them in CI, you do not author them).
Read docs/superpowers/specs/2026-06-05-graduation-concierge-10x-plan.md §Deliverables and
skeleton-plan §8/§9 for the deploy and CI expectations.

Your job: wire the CI/CD pipeline (GitHub Actions verify + build + Playwright smoke + Vercel
preview deploy), add the /api/health endpoint and the Next.js reliability files (error.tsx,
global-error.tsx, not-found.tsx, loading.tsx) so the demo never white-screens, wire request
logging via the existing pino logger, add Vercel project config, and ensure LICENSE +
CHANGELOG/VERSION are present so /ship works cleanly. Write docs/deploy.md with the
one-command deploy story for the pitch.

Anti-merge-hell rules you must follow:
- packages/contracts is FROZEN. If you need a type or schema change, append a proposal to
  .context/contract-changes.md and use a local type. Do NOT edit packages/contracts directly.
- The app already exists — do NOT scaffold (no create-next-app, no shadcn init). Do not add
  new external observability services; use pino (already present) and Vercel's built-in
  analytics.
- Do NOT edit apps/web/src/middleware.ts (W19), apps/web/src/app/layout.tsx (W02 — propose
  the analytics import via .context/contract-changes.md), e2e/** test files (W18), or any
  feature route group. If layout.tsx needs a one-line Vercel Analytics import, write the
  proposal to .context/contract-changes.md and leave a TODO comment.
- Do NOT edit another lane's files. You run W18's smoke tests; you do not write them.
- Money is integer bani; packages/core is the ONLY place prices compute.
- No new DB migrations needed for this lane. If a schema change is required, propose it in
  .context/contract-changes.md.

Workflow: (1) restate your scope and list every owned file; (2) check whether e2e/ and
playwright.config.ts exist and note whether the smoke step will run or skip gracefully; (3)
write an implementation plan to docs/superpowers/specs/w21-plan.md; (4) run /autoplan
docs/superpowers/specs/w21-plan.md and apply approved decisions; (5) implement — CI workflow
first, then /api/health + reliability files, then logging, then vercel.json, then
LICENSE/CHANGELOG/VERSION, then docs/deploy.md; keep pnpm verify green throughout; (6) run
/ship to open a PR to main, calling out any .context/contract-changes.md proposals (e.g.,
layout.tsx analytics import) for W02 to absorb.
```

## Workflow

1. **Orient** — read the docs; check `.github/workflows/`, `e2e/`, `playwright.config.ts`, `TODOS.md`; restate scope and list every owned file.
2. **Plan** — `docs/superpowers/specs/w21-plan.md` (CI steps, health endpoint design, reliability file strategy, logging approach, Vercel config, deploy note).
3. **Review** — `/autoplan docs/superpowers/specs/w21-plan.md`; apply approved decisions.
4. **Build** — CI workflow → `/api/health` + `error.tsx`/`global-error.tsx`/`not-found.tsx`/`loading.tsx` → pino request logging → `vercel.json` → `LICENSE`/`CHANGELOG`/`VERSION` → `docs/deploy.md`; keep `pnpm verify` green throughout.
5. **Verify** — `pnpm verify`; confirm CI workflow parses (`act` dry-run or YAML lint); confirm `/api/health` returns 200 locally; confirm reliability files render without crashing.
6. **Ship** — `/ship`; PR to `main`; call out any `.context/contract-changes.md` proposals (layout.tsx analytics import for W02) and confirm the smoke-test step status (live or gracefully skipped pending W18).
