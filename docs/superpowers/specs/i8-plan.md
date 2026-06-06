# I8 — Vercel + Neon deploy + CI/CD + observability (plan)

> Lane: **I8** (platform + ops). Built on `main` only; independent of the other 7 lanes.
> Rubric tie-in: Post-event feasibility 10% + Tech & Architecture 15%.

## 1. Scope restated — every file I own

**Create:**

- `.github/workflows/deploy.yml` — Vercel preview (PR) + production (`main`) deploy.
- `.github/pull_request_template.md` — PR checklist.
- `.github/CODEOWNERS` — map lanes → dirs.
- `CONTRIBUTING.md` — contributor + lane-ownership guide.
- `vercel.json` — build/runtime settings, regions, scraper cron.
- `apps/web/src/app/api/health/route.ts` — `/api/health` (DB ping when configured, healthy stub otherwise).
- `apps/web/src/app/error.tsx`, `global-error.tsx`, `not-found.tsx`, `loading.tsx` — reliability surfaces.
- `apps/web/src/lib/request-log.ts` — thin request-log util wrapping the existing `pino` logger.
- `.gitattributes` — `* text=auto eol=lf`; mark `pnpm-lock.yaml` generated.
- `.vscode/extensions.json`, `.vscode/settings.json` — format-on-save + recommended extensions.
- `vitest.config.ts` — minimal transform config so component/route tests run (see §8, coordination note).
- Tests: `apps/web/src/app/api/health/route.test.ts`, `apps/web/src/app/reliability.test.tsx`,
  `apps/web/src/lib/request-log.test.ts`.

**Edit (additive only):**

- `.github/workflows/ci.yml` — add documented placeholder for I7's `pnpm coverage` (90% gate) + `pnpm test:e2e`; align Node to the repo engine (`>=22`).
- `turbo.json` — add a `test` task + declare `globalEnv`/`env` for cache correctness (task wiring only).
- `apps/web/src/app/layout.tsx` — mount Vercel `<Analytics />` + `<SpeedInsights />`.
- `apps/web/package.json` — add `@vercel/analytics` + `@vercel/speed-insights`.
- root `package.json` / `pnpm-lock.yaml` — add `@vitejs/plugin-react` devDep (test transform).
- `CHANGELOG.md` — add the I8 entry (`VERSION` + `CHANGELOG.md` already exist).

**Do NOT touch:** `packages/contracts` (frozen), `apps/web/src/env.ts` (I6 — env validation), DB
schema/migrations/seeders (I1), feature source, `packages/{core,ai,db,catalog,ui}`, the real vitest
_workspace/jsdom/testing-library_ config + coverage gate (I7).

## 2. Current state (verified by inspection)

- `ci.yml`, `codeql.yml`, `dependabot.yml` already exist (CI runs `pnpm verify` + builds web, gitleaks,
  non-blocking audit). I8 enhances it (placeholder + Node alignment), not replaces it.
- `VERSION` (`0.1.1`) and `CHANGELOG.md` exist.
- `apps/web/src/lib/logger.ts` already wires `pino` (redaction set). I add a thin **request-log util** on top — no new logger.
- `apps/web/src/env.ts` (I6) validates `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `OPENAI_API_KEY`,
  `OPENAI_BASE_URL`, `APP_PASSWORD`, `NEXT_PUBLIC_DEFAULT_LOCALE` and exposes `assertDb()`. I reuse `assertDb`/`env`; I do not modify validation.
- `.env.example` already lists the env var names (OpenAI-compatible provider via LLMok; `AI_GATEWAY_API_KEY`, `EMBEDDING_API_KEY`). The Neon-Vercel doc documents these **names** (never values).
- No `vitest.config.ts`, no `.vscode/`, no `vercel.json`, no `.gitattributes`, no CODEOWNERS/PR-template/CONTRIBUTING yet.
- **DB ping path:** `packages/db` exposes a `db()` neon-http client. To stay independent of I1's surface, the health route does a driver-level `sql\`select 1\``against`DATABASE_URL` rather than importing lane code, so it compiles with zero dependency on I1.

## 3. CI design

`ci.yml` (enhanced): on PR + push to `main` → checkout → pnpm + Node (repo engine `>=22`) → `pnpm install --frozen-lockfile` → `pnpm verify` → `pnpm turbo run build --filter=@venue/web` → non-blocking audit. Keep the existing gitleaks job.

Add a clearly-commented **placeholder block** after `verify`:

```yaml
# --- I7 (testing lane) will enable these once its config lands: ---
# - run: pnpm coverage      # enforces the 90% global gate (vitest --coverage)
# - run: pnpm test:e2e      # Playwright + axe smoke (load /concierge → message → cart)
```

Node version: **keep Node 24** (corrected in review — see report). `.nvmrc`=24, README says Node 24, `ci.yml` pins 24; `engines.node: >=22` is a floor, not a target. Do not touch the CI Node version.

## 4. Vercel deploy

- **Git integration is the primary path** (preview-per-PR + prod-on-`main`) — documented in the Neon-Vercel doc as the recommended zero-secret setup.
- `deploy.yml` provides a **CLI-based fallback** (`vercel/action` / `amondnet/vercel-action` style using `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`) gated on those secrets being present, so the repo also deploys without the dashboard integration. Preview on PR, `--prod` on `main`.
- `vercel.json`:
  - `framework: nextjs`, `buildCommand`/`installCommand` aligned to pnpm + turbo.
  - `regions`: `fra1` (EU-central, matches Neon `eu-central-1`).
  - `crons`: scraper ingestion entry pointing at `/api/cron/ingest` (daily). The **handler is owned by the ingestion lane** — I provide the platform wiring + document the contract; until the route exists the cron is inert config.

## 5. Neon–Vercel integration docs (`docs/deploy/neon-vercel.md`)

- Branch-per-preview: the Neon-Vercel integration creates a Neon branch per Vercel preview and injects `DATABASE_URL` + `DATABASE_URL_UNPOOLED` per environment.
- Env var **NAMES** required (values never committed): `DATABASE_URL`, `DATABASE_URL_UNPOOLED`,
  `OPENAI_API_KEY`, `OPENAI_BASE_URL`, `AI_PROVIDER`, `AI_GATEWAY_API_KEY`, `EMBEDDING_API_KEY`,
  `APP_PASSWORD`, `NEXT_PUBLIC_DEFAULT_LOCALE`. (`OPENROUTER_API_KEY` documented as the alternative
  provider-key name if the OpenRouter provider is selected — I2 owns provider choice.)
- How migrations run on deploy: `drizzle-kit migrate` over `DATABASE_URL_UNPOOLED` (direct, non-pooled) as a deploy/build step — owned operationally by I1; documented here as the integration contract.
- Conductor / dev-DB note (from TODOS): Neon branch-per-Conductor-workspace vs shared dev DB — documented as an open decision; the app also runs on a single long-lived `next dev` + in-memory store for the demo.

## 6. Health + reliability

- `/api/health` (`route.ts`, `runtime = "nodejs"`, `dynamic = "force-dynamic"`): returns
  `{ status: "ok", db: "skipped" | "up" | "down", ts }`.
  - No `DATABASE_URL` → healthy stub (`db: "skipped"`, 200).
  - `DATABASE_URL` set → `sql\`select 1\``ping: success →`db: "up"`200; failure →`db: "down"` 503.
  - DB ping uses `@neondatabase/serverless` `neon()` (already a dep via `packages/db`) at the driver level — no lane-code import.
- Four reliability pages, all minimal, on-brand, no white-screen:
  - `error.tsx` (`"use client"`) — route-segment error boundary with a `reset()` button.
  - `global-error.tsx` (`"use client"`) — renders its own `<html><body>`; root fallback.
  - `not-found.tsx` — 404 with a link home.
  - `loading.tsx` — route-level suspense fallback.

## 7. Observability

- `request-log.ts`: a thin `logRequest({ method, path, status, durationMs?, requestId? })` that calls the existing `pino` `logger.info`, plus a `withRequestLog` helper for route handlers. No new logger instance.
- `layout.tsx`: mount `@vercel/analytics/next` `<Analytics />` + `@vercel/speed-insights/next` `<SpeedInsights />` in `<body>`. Both no-op locally; zero env needed.

## 8. Test plan (TDD, real assertions, ≥90% on added code)

Transform constraint (verified empirically): `tsconfig` uses `jsx: "preserve"`, so vitest cannot
transform `.tsx` without help, and **no vitest config exists yet**. Resolution: add a **minimal root
`vitest.config.ts`** (`@vitejs/plugin-react` + `environment: "node"`) — the smallest thing that makes
_any_ component test runnable. Render via `react-dom/server` `renderToStaticMarkup` → **no jsdom / no
testing-library** needed. **Coordination note:** I7 owns the full test config (jsdom env, RTL,
coverage gate); this minimal file is the additive seed they expand. Flagged in the PR.

- `route.test.ts` — health route:
  - `DATABASE_URL` absent → `{ status: "ok", db: "skipped" }`, HTTP 200.
  - DB ping mocked to succeed → `db: "up"`, 200.
  - DB ping mocked to throw → `db: "down"`, 503.
- `reliability.test.tsx` — render each of the 4 pages via `renderToStaticMarkup`; assert each mounts and shows its expected copy (404 text, error message + reset control present, loading indicator). Real content assertions, not "is defined".
- `request-log.test.ts` — mock the `pino` logger; assert `logRequest` emits `method`, `path`, `status` (and a passed `durationMs`).

Coverage measured scoped to the added files (`route.ts`, 4 pages, `request-log.ts`) → target ≥90%.

## 9. Hygiene checklist

- [x] `VERSION` + `CHANGELOG.md` exist → add I8 changelog entry.
- [ ] `.gitattributes` (`* text=auto eol=lf`; `pnpm-lock.yaml linguist-generated -diff`).
- [ ] `.github/pull_request_template.md` (summary, lane, checklist: verify green / coverage / no contract edits).
- [ ] `.github/CODEOWNERS` (lanes → dirs from `.context/ownership.md`).
- [ ] `CONTRIBUTING.md` (setup, lane boundaries, verify, commit conventions).
- [ ] `.vscode/extensions.json` (eslint, prettier, tailwind) + `.vscode/settings.json` (format-on-save, eslint fix).

## 10. Turbo polish

- Add `test` task to `turbo.json` (`{ "dependsOn": ["^build"], "outputs": [...coverage] }` minimal — no vitest config).
- Declare `globalEnv` (`NODE_ENV`, `CI`, `VERCEL*`, `TURBO_*`) + per-task `env`
  (`DATABASE_URL*`, `OPENAI_*`, `AI_*`, `APP_PASSWORD`, `NEXT_PUBLIC_*`) for cache correctness. Names only.

## 11. Definition of done

CI runs `verify` + `build` (+ opens previews) on PRs; `/api/health` + 4 reliability pages render;
pino request-log + Vercel analytics wired; `VERSION`/`CHANGELOG`/`.gitattributes` + team-hygiene
present; Neon-Vercel documented; ≥90% real coverage on added code; `pnpm verify` green; PR open.
Zero dependency on the other 7 lanes.

## GSTACK REVIEW REPORT

Ran `/autoplan` (CEO + Eng + DX phases). Codex CLI unavailable on this host → single-model
(Claude-subagent-only) dual-voice. Three independent subagents converged on the same critical
findings (high-confidence signal). Decisions applied below.

### Consensus (CEO / Eng / DX agreed)

| Finding                                                                                     | Severity | Decision (applied)                                                                                                                         |
| ------------------------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| CI Node downgrade 24→22 was wrong (`.nvmrc`/README/`ci.yml` = 24; `>=22` is a floor)        | CRITICAL | **Keep Node 24.** Don't touch CI Node version.                                                                                             |
| `vercel.json` cron → `/api/cron/ingest` 404s forever (crons fire, not inert)                | HIGH     | **Remove `crons`** from `vercel.json`; document the contract (+`CRON_SECRET`) for the scraper lane in the deploy doc.                      |
| CODEOWNERS source `.context/ownership.md` absent; fake handles silently disable enforcement | CRITICAL | **Self-contained CODEOWNERS:** `* @mihaimdm22` + frozen-path fences. Lane→dir map documented descriptively in CONTRIBUTING. (D2 confirmed) |
| Deploy-doc env set broader than `env.ts` validates; `OPENROUTER` not in validator           | HIGH     | **Anchor env table to `env.ts`**; split "boot-gating (validated)" vs "lane-owned, not yet validated".                                      |
| `/api/health` importing `env.ts` couples to a throwing validator; no ping timeout           | HIGH     | **Read `process.env` directly**, AbortController timeout (2.5s), try/catch → `up`/`down`/`skipped`.                                        |
| `@neondatabase/serverless` is a phantom dep of `apps/web`                                   | HIGH     | **Add it as an explicit `apps/web` dependency** (additive, lane-legal). (D1 confirmed)                                                     |

### Mechanical fixes auto-applied (6 principles)

- vitest config uses a `test.projects` array (one node project now) so I7 adds a jsdom project without rewriting `environment` — minimizes the merge-conflict surface. (P2/P5)
- `withRequestLog` is wired into `/api/health` so it's actually exercised, not speculative infra. (P4)
- `/api/health` JSON adds `version`/`commit` (`VERCEL_GIT_COMMIT_SHA`) + `region`; `ts` is ISO 8601 — useful for ops/judges. (P1)
- turbo `test` task added as `{}` (no `^build` dep, no fake coverage outputs — tests run at repo root); keep `globalEnv`/`env`, and put `NEXT_PUBLIC_DEFAULT_LOCALE` in the **build** task `env` (inlined at build). (P5)
- `.vscode/settings.json` pins `editor.defaultFormatter: esbenp.prettier-vscode` per-language + `codeActionsOnSave.source.fixAll.eslint: explicit` + flat-config — won't fight `lint-staged`. (P5)
- error.tsx test passes realistic `{ error, reset }` props; markup smoke only (honest — `reset()`/prod-only `global-error` activation deferred to I7's jsdom/Playwright). (P5)
- Add a short "Ops & reliability" subsection (health route + error surfaces) to the deploy doc for discoverability. (P1)

### Taste decisions (surfaced at gate — all confirmed recommendation)

- **D1 Health DB ping:** keep, implemented safely. ✓
- **D2 CODEOWNERS:** single owner + frozen-path fences. ✓
- **D3 Deploy:** Git-integration primary + secret-gated CLI fallback (`if: secrets.VERCEL_TOKEN` → inert by default, no double-deploy). ✓

### Note on "stale plan" flag

Reviewers flagged `vitest.config.ts` + `@vitejs/plugin-react` as "already exist on main". They are my
own uncommitted probe additions from this session (used to verify the TSX-transform path), not on
`main` — legitimate I8 work. Kept, now reshaped to the forward-compatible `projects` form.

### Watch-outs carried into implementation / PR

- `eol=lf` normalization in `.gitattributes` may surface large whitespace-only diffs; land in isolation. Flag in PR.
- `global-error.tsx` only activates in a production build (`next build && next start`), not `next dev`.
- `withRequestLog` is Node-runtime only (pino) — any consumer must set `runtime = "nodejs"`.
- CONTRIBUTING should link to (not duplicate) the README Configuration/Contributing sections.
