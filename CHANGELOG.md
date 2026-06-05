# Changelog

All notable changes to this project are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com); versioning is [SemVer](https://semver.org).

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

[0.1.1]: https://github.com/mihaimdm22/venue-dynamics/releases/tag/v0.1.1
[0.1.0]: https://github.com/mihaimdm22/venue-dynamics/releases/tag/v0.1.0
