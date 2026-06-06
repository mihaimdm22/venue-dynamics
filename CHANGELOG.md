# Changelog

All notable changes to this project are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com); versioning is [SemVer](https://semver.org).

## [0.1.2] - 2026-06-06

Security hardening (lane I6) — the two most contended seams (`middleware.ts`, `env.ts`) plus a coherent security baseline the other lanes inherit. No new product surface.

### Added

- **Security headers on every response** (`apps/web/src/middleware.ts`): per-request nonce CSP (`script-src 'self' 'nonce-…' 'strict-dynamic'`, no blanket script `unsafe-inline` in production; `connect-src` allows OpenRouter for AI SDK streaming), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (camera/mic/geolocation/topics off). Applied to pass-through, 401, and 429 responses.
- **Rate limiting** (`apps/web/src/lib/security/rate-limit.ts`): reusable fixed-window `rateLimit()` (bounded in-memory LRU; env-gated Upstash Redis adapter) enforced on `/api/chat` via middleware → `429` + `Retry-After`.
- **`SECURITY.md`** (responsible disclosure, baseline, auth decision, dependency policy + audit status) and **`LICENSE`** (MIT) — satisfies the hackathon OSS-disclosure requirement.
- `server-only` dependency for the `env.ts` guard.

### Changed

- **`apps/web/src/env.ts`**: `import "server-only"` guard; Zod schema now rejects present-but-empty secrets (`min(1)`); `OPENROUTER_API_KEY`/`OPENROUTER_BASE_URL` replace the stale `OPENAI_*` refs; added optional `UPSTASH_*`; exported pure `parseEnv()`; documented "add a var" pattern.
- **`.env.example`** (additive): `OPENROUTER_API_KEY`, `OPENROUTER_BASE_URL`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`.
- **`TODOS.md`**: closed "Decisions to confirm → Auth" (keep minimal password gate for demo; Clerk/NextAuth upgrade path documented); marked `LICENSE` + `SECURITY.md` done.

### Tests

- ≥90% real coverage on `middleware.ts` + `env.ts` + `lib/security/**` (40 tests): admin gate (401), public pass-through, exact security-header values, `429` at threshold, env fail-fast on empty secret, `assertDb`, no-secret-in-client-bundle scan, rate-limit window/eviction/Upstash paths. `pnpm audit --audit-level high` clean.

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
