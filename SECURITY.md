# Security Policy

**Apogee** by **Venue Dynamics** — Graduation Concierge. This document covers responsible
disclosure, the security baseline, the authentication decision, and our dependency policy.

> **Scope reminder.** This repository is a **hackathon demo**, not a production deployment. It
> stores no real personal data, processes no payments, and runs against demo catalog data. The
> hardening below is real and applied, but the threat model is "public demo," not "regulated
> production." Production hardening items are called out explicitly.

## Reporting a vulnerability

Please **do not** open a public GitHub issue for security reports.

- **Contact:** open a private security advisory via GitHub, or email the maintainer at the
  address on the repository owner's GitHub profile.
- **What to include:** affected route/file, reproduction steps, impact, and a suggested fix if
  you have one.
- **Response:** for the demo period we aim to acknowledge within a few days. There is no bug
  bounty. We will credit reporters who request it.

## Security baseline (what's enforced today)

All of the following live in lane **I6** and apply to the whole app via two seams,
`apps/web/src/middleware.ts` and `apps/web/src/env.ts`:

- **Security headers on every response** (set in middleware):
  - `Content-Security-Policy` — `default-src 'self'`; **per-request nonce** for `script-src`
    with `'strict-dynamic'` (no blanket `unsafe-inline`/`unsafe-eval` for scripts in production;
    dev adds only what the Next.js dev server requires); `connect-src` allows `'self'` + the
    OpenRouter API origins for AI SDK streaming; `frame-ancestors 'none'`, `object-src 'none'`,
    `base-uri 'self'`, `form-action 'self'`.
  - `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`,
    `Referrer-Policy: strict-origin-when-cross-origin`,
    `Permissions-Policy: camera=(), microphone=(), geolocation=(), browsing-topics=()`.
- **Fail-fast environment validation** (`env.ts`): a Zod schema validates all server vars at
  startup; required secrets use `min(1)` so a present-but-empty value (`KEY=""`) is rejected,
  not silently treated as unset. The module imports `server-only`, so a secret name can never be
  bundled into a `'use client'` graph. A regression test scans every `'use client'` module to
  confirm none import `env.ts` or reference a secret name.
- **Input validation at trust boundaries:** every `app/api/**/route.ts` that reads
  `request.json()` parses it through a Zod schema before use. (Today the only such route,
  `api/chat/route.ts`, validates via its `bodySchema`.)
- **Rate limiting** on `/api/chat`: a reusable fixed-window limiter
  (`lib/security/rate-limit.ts`), enforced in middleware, returns `429 Too Many Requests` with a
  `Retry-After` header past the threshold (default 20 req/min/client). In-memory by default;
  uses Upstash Redis when `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` are configured.
- **Secrets hygiene:** `eslint-plugin-no-secrets` runs as part of `pnpm verify` (via
  `pnpm lint`) and flags high-entropy strings committed to source.

## Authentication decision

**Current (demo): minimal env/password gate.** The `(admin)` route group is gated in
middleware: when `APP_PASSWORD` is set, an unauthenticated request to `/admin` receives a `401`
(the `app_auth` cookie must equal `APP_PASSWORD`). This is intentionally dependency-free for the
hackathon and never dead-ends on a missing login page.

**Recommendation / upgrade path (production): Clerk or NextAuth.** The `(admin)` route group plus
the middleware matcher already isolate the auth seam, so replacing the password check in
`middleware.ts` with a real session/identity check is a localized change — no route files move.
This closes the "Decisions to confirm → Auth" item in `TODOS.md`.

A commented **magic-link placeholder** is reserved in `middleware.ts` so the future class-rep
tokenized-link wave (backlog W12) keeps a single owner for this file.

## Dependency policy

- `pnpm audit --audit-level high` is run before shipping. **High/critical advisories block a
  ship** and must be patched or explicitly waived here.
- Lower-severity advisories are tracked and patched on a best-effort basis for the demo.

### Current audit status (run 2026-06-06)

`pnpm audit --audit-level high` → **clean** (exit 0, no high/critical advisories).

`pnpm audit` (all levels) reports **2 moderate** advisories, both in **dev-only, transitive**
dependencies that are not part of the deployed runtime:

| Severity | Package   | Path                                                   | Advisory                                                                 | Note                                                                                   |
| -------- | --------- | ------------------------------------------------------ | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| moderate | `esbuild` | `packages/db > drizzle-kit > @esbuild-kit/* > esbuild` | [GHSA-67mh-4wv8-2f99](https://github.com/advisories/GHSA-67mh-4wv8-2f99) | Dev server request issue; affects local `drizzle-kit` only, not production.            |
| moderate | `postcss` | `apps/web > next > postcss`                            | [GHSA-qx2v-qp2m-jg93](https://github.com/advisories/GHSA-qx2v-qp2m-jg93) | CSS-stringify XSS; transitive via Next's build toolchain, resolved when Next bumps it. |

Neither is reachable in the deployed app; both will clear when the upstream toolchains
(`drizzle-kit`, `next`) bump their pinned versions.
