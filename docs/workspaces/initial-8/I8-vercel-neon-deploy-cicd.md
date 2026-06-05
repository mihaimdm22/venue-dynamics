# I8 — Vercel + Neon deploy + CI/CD + observability

> **Initial 8 (independent — run now).** · **Depends on:** `main` only · **Independent of:** the other 7.
> The platform + ops layer: GitHub Actions CI, Vercel preview deploys with the Neon integration,
> observability, and Next.js reliability surfaces — so the demo never white-screens and "deploy
> Monday" is true.

## README

**Context.** The app skeleton lives on `main` and `pnpm verify` + `turbo run build` already run
locally — this lane turns those into enforced gates. It owns everything between the code and the
running URL: CI workflows, Vercel config, the Neon–Vercel integration (branch-per-preview DB env
wiring, not the DB code), and the reliability surfaces that stop the demo white-screening on error.
I1 owns the Neon DB code (schema/migrations/seeders); I8 owns the Vercel platform + the Neon-Vercel
**integration** (env var names, branch-per-preview docs). I7 owns test authoring; I8 executes I7's
scripts in CI. I6 owns `env.ts` validation; I8 wires env var **names** in Vercel, never the values
or validation logic.

**Goal.** GitHub Actions CI, Vercel preview deploys with the Neon integration, observability, and
Next reliability surfaces — the production deployment + ops layer.

**Scope (you own these, exclusively):**

- `.github/**` — Actions workflows, PR template, CODEOWNERS, CONTRIBUTING.md.
- `vercel.json` — build/runtime settings, regions, cron entry.
- `apps/web/src/app/api/health/**` — the `/api/health` route.
- Next.js reliability files: `apps/web/src/app/error.tsx`, `apps/web/src/app/global-error.tsx`,
  `apps/web/src/app/not-found.tsx`, `apps/web/src/app/loading.tsx`.
- Logging wiring for the existing `pino` logger (request-level log util).
- Vercel analytics + speed-insights wiring in `apps/web`.
- Release/hygiene files: `VERSION`, `CHANGELOG.md`, `.gitattributes`.
- `.vscode/extensions.json`, `.vscode/settings.json`.

**Out of scope / do NOT touch:** feature source code, `packages/contracts`, `env.ts` validation
(I6 owns it — you wire env var NAMES in Vercel, not the validation), DB schema/migrations/seeders
(I1), test authoring (I7 owns it — you execute its scripts in CI), `packages/core`, `packages/ai`,
`packages/db`, `packages/catalog`.

**Deliverables.**

1. **GitHub Actions CI** — install (pnpm + Node 22) → `pnpm verify` → `turbo run build`; a
   documented placeholder comment to add `pnpm coverage` (90% gate) + `pnpm test:e2e` once I7
   lands. Runs on every PR and push to `main`.
2. **Vercel deploy** — preview deploy per PR (Vercel Git integration or CLI action) + production
   deploy on `main`; `vercel.json` with build/runtime settings, regions, and a cron entry for the
   scraper.
3. **Neon–Vercel integration docs** — branch-per-preview DB documented: the env var NAMES required
   (`DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `OPENROUTER_API_KEY`, and others — names only, never
   values), how migrations run on deploy, and the Conductor-workspace / dev-DB note from TODOS.
4. **`/api/health` route** (`apps/web/src/app/api/health/route.ts`) — returns `{ status: "ok" }`
   - a DB ping when `DATABASE_URL` is set, else a healthy stub; plus all four Next.js reliability
     pages (`error.tsx`, `global-error.tsx`, `not-found.tsx`, `loading.tsx`) so the demo never
     white-screens.
5. **Observability** — request logging via the existing `pino` logger (one thin log util) + Vercel
   analytics + speed-insights wired into `apps/web`.
6. **Release + team hygiene** — `VERSION` + `CHANGELOG.md` (so `/ship` works), `.gitattributes`
   (`* text=auto eol=lf`; mark `pnpm-lock.yaml` binary/generated), PR template, CODEOWNERS
   (mapping lanes to their dirs), CONTRIBUTING.md, `.vscode/extensions.json` +
   `.vscode/settings.json` (format-on-save, recommended extensions).
7. **Turbo polish** — add a `test` task in `turbo.json`, declare `globalEnv`/`env` for cache
   correctness; coordinate to avoid conflicting with I7's test config (add only the turbo task
   wiring, not the vitest config).

**Definition of done.** CI runs `verify` + `build` (and opens preview deploys) on PRs; `/api/health`

- all four reliability pages exist and render; pino logging + Vercel analytics wired; `VERSION` /
  `CHANGELOG` / `.gitattributes` + team-hygiene files present; Neon–Vercel integration documented;
  **≥90% real coverage** on the code added here (health route, reliability pages, log util); `pnpm
verify` green; PR open. Independent of the other 7.

**Rubric tie-in.** Post-event feasibility 10% + Tech & Architecture 15%.

**Key references.** Skeleton plan §8/§9 (CI, Conductor, Vercel) in
`docs/superpowers/specs/2026-06-05-repo-skeleton-architecture-plan.md`; `TODOS.md` Tier 1
(reliability files, `/api/health`) + Tier 2 (CI, team hygiene, turbo polish); 10x plan
§"Deliverables Checklist"; current root `package.json` scripts + `conductor.json` + `turbo.json`.

---

## Initial prompt (paste into the Conductor workspace)

```
You are the Deploy + CI/CD lane (I8) for the Apogee monorepo — one of 8 INDEPENDENT initial
workspaces. Read, in order: CLAUDE.md, ARCHITECTURE.md, docs/workspaces/00-MASTER-PLAN.md (the
"REVISION" + locked-stack section), docs/workspaces/initial-8/I8-vercel-neon-deploy-cicd.md,
TODOS.md, the current root package.json scripts, conductor.json, turbo.json, and skeleton plan
§8/§9 in docs/superpowers/specs/2026-06-05-repo-skeleton-architecture-plan.md.

Your job: build the platform + ops layer. Deliver:

(1) GitHub Actions CI workflow (.github/workflows/ci.yml): install with pnpm + Node 22, run `pnpm
verify`, then `turbo run build`. Include a clearly documented placeholder comment where I7's
`pnpm coverage` (90% gate) and `pnpm test:e2e` steps will be added once that lane lands. Runs
on PRs and pushes to main.

(2) Vercel deploy: preview deploy per PR (Vercel Git integration or the Vercel CLI GitHub Action)
+ production deploy on main; vercel.json with build/runtime settings, regions, and a cron entry
for the scraper.

(3) Neon-Vercel integration documented: branch-per-preview DB, the env var NAMES required
(DATABASE_URL, DATABASE_URL_UNPOOLED, OPENROUTER_API_KEY, and others — NAMES only, never values),
how migrations run on deploy, and a note on the Conductor-workspace / dev-DB decision from
TODOS.md.

(4) /api/health route (apps/web/src/app/api/health/route.ts): return { status: "ok" } + a DB ping
when DATABASE_URL is set, else a healthy stub. Plus the four Next.js reliability pages
(apps/web/src/app/error.tsx, global-error.tsx, not-found.tsx, loading.tsx) so the demo never
white-screens.

(5) Observability: a thin request-log util wiring the existing pino logger, plus Vercel analytics
+ speed-insights in apps/web.

(6) Release + team hygiene: VERSION + CHANGELOG.md (so /ship works), .gitattributes (* text=auto
eol=lf; mark pnpm-lock.yaml binary/generated), .github/pull_request_template.md, CODEOWNERS
(map lanes->dirs), CONTRIBUTING.md, .vscode/extensions.json + .vscode/settings.json
(format-on-save + recommended extensions).

(7) Turbo polish per TODOS Tier 2: add a `test` task in turbo.json, declare globalEnv/env for
cache correctness. Add only the turbo task wiring — do NOT touch vitest config (I7 owns it).

Independence + anti-merge-hell rules:
- Build on main only. Do NOT import another lane's new code. Do NOT edit packages/contracts.
- The app already exists — do NOT scaffold (no create-next-app, no shadcn init). Add deps to the
  relevant package.json files; add env var NAMES (never values) to .env.example — additive only.
- I6 owns env.ts validation — you wire env var NAMES in Vercel, not the validation logic.
- I1 owns the Neon DB code (schema/migrations/seeders) — you document the Neon-Vercel integration.
- I7 owns test authoring — you execute its scripts in CI (and leave the placeholder).
- Money is integer bani; packages/core is the ONLY place prices compute. Nothing numeric belongs
  here.

Testing (REAL, >=90% coverage on the code YOU add — no fake tests):
- /api/health: assert it returns { status: "ok" } when DATABASE_URL is absent (healthy stub) AND
  when a real/mock DB connection is present (db ping path).
- Reliability pages: render tests asserting each page (error.tsx, global-error.tsx, not-found.tsx,
  loading.tsx) mounts and displays its UI without crashing.
- Log util: assert it emits the expected fields (method, path, status) on a mocked pino instance.
Real assertions, not filler. "Is defined" assertions or empty snapshot tests are rejected.

Workflow: (1) restate scope + list all owned files; (2) write
docs/superpowers/specs/i8-plan.md (CI design, Vercel setup, Neon integration plan, health/
reliability plan, observability approach, hygiene checklist, test plan); (3) run /autoplan
docs/superpowers/specs/i8-plan.md and apply the decisions; (4) TDD — write health route + page
render + log util tests first, then implement to green; (5) pnpm verify + coverage >=90% on the
code you add; (6) /ship a PR to main. Must compile + pass tests with zero dependency on the
other 7 lanes.
```

## Workflow

1. **Orient** — read the docs + current root `package.json` + `conductor.json` + `turbo.json`; restate scope; list every owned file.
2. **Plan** — `docs/superpowers/specs/i8-plan.md` (CI workflow design, Vercel + Neon integration, health/reliability, observability, hygiene checklist, test approach).
3. **Review** — `/autoplan docs/superpowers/specs/i8-plan.md`; apply decisions.
4. **TDD** — health route + page render + log util tests first; implement CI, health route, reliability pages, observability, hygiene files to green.
5. **Verify** — `pnpm verify`; coverage ≥90% (real) on the code added here (health route, reliability pages, log util).
6. **Ship** — `/ship`; PR to `main`. Note the env var NAMES added for I6 wiring and the CI placeholder for I7's coverage/e2e steps.
