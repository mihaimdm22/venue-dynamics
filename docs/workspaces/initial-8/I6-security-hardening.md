# I6 — Security Hardening

> **Initial 8 (independent — run now).** · **Depends on:** `main` only · **Independent of:** the other 7.
> The coherent security baseline: one validated middleware, hardened env, CSP/headers, rate limiting,
> secrets hygiene, and the OSS-disclosure files — owning the two most contended seams so other lanes inherit
> them without conflict.

## README

**Context.** `apps/web/src/middleware.ts` is the **single most contended file** in the monorepo
(noted explicitly in the skeleton-plan `/autoplan` review): every lane that adds a route or touches
auth is downstream of it. `apps/web/src/env.ts` today validates only a handful of vars and carries
an OpenAI key reference that will become stale as the stack solidifies on OpenRouter. This lane owns
both seams — plus all security-adjacent surface area — so the other 7 lanes inherit a hardened
baseline and never need to edit these files themselves. It is defensive and self-contained: no
feature code, no new route groups, no UI.

**Goal.** One coherent `middleware.ts` that gates admin, sets security headers on every response,
and is structured for a future magic-link matcher; a hardened, fail-fast `env.ts` (Zod, server-only
secrets, a documented "add a var" pattern); CSP + rate limiting; secrets hygiene enforced by lint;
and `SECURITY.md` + `LICENSE` satisfying the hackathon OSS requirement — all in one lane, ≥90% real
coverage.

**Scope (you own these, exclusively):**

- `apps/web/src/middleware.ts` — the single middleware file; you are its sole editor.
- `apps/web/src/env.ts` — Zod env validation schema + `assertDb()` helper.
- `apps/web/src/lib/security/**` — rate-limiter utility, CSP/header constants, any security helpers.
- `SECURITY.md` — OSS responsible-disclosure policy.
- `LICENSE` — hackathon OSS requirement.
- The `APP_PASSWORD`, `OPENROUTER_API_KEY`, `UPSTASH_*` (optional) var NAMES you add or clean up in
  `.env.example` (additive only — other lanes add their own var names).
- ESLint `eslint-plugin-no-secrets` wiring (already in `package.json`; confirm it is active + runs
  in `pnpm verify`).

**Out of scope / do NOT touch:**

- Feature code in any route group — you add guards/headers via middleware, not by editing routes.
- `packages/contracts` (frozen — do not edit).
- `apps/web/src/app/api/chat/route.ts` (I2 owns it — your rate-limit policy is enforced via
  middleware or a shared utility the route can call; you do not edit the route file itself).
- `packages/db` (I1), `packages/ai` (I2), `packages/ui` (I3), `packages/core` (I4).
- `.github` CI YAML (I8 owns CI — you expose the `pnpm audit` result and note it; you do not wire
  CI steps).

**Deliverables.**

1. **One coherent `middleware.ts`** — (a) admin auth gate: unauthenticated requests to `(admin)`
   routes return 401 with a clear message (current demo-gate pattern preserved and improved); (b)
   a next-intl-compatible locale hook (sets the default locale cookie, compatible with the existing
   pattern); (c) security headers on **all** responses (CSP, X-Frame-Options, X-Content-Type-Options,
   Referrer-Policy, Permissions-Policy); (d) a clearly commented placeholder for a future magic-link
   matcher so I6 stays the single owner when that wave lands. Matcher: all app routes, skip API +
   static as today.
2. **`env.ts` hardening** — Zod schema covers all server vars in use (including `OPENROUTER_API_KEY`
   replacing the stale `OPENAI_*` references); `z.string().min(1)` for required secrets (fail-fast
   on empty string, not just missing); server-only (`import 'server-only'`) guard so the module is
   never bundled client-side; zero secret key names exported to any `'use client'` module; a
   documented pattern in comments ("to add a new var: add to schema here + add KEY= to .env.example");
   `.env.example` as the single additive source of truth.
3. **Input validation at API trust boundaries** — confirm (do not rewrite) that every
   `apps/web/src/app/api/**/route.ts` reading `request.json()` passes it through a Zod schema. If
   any route is missing validation, add a minimal schema inline. Document the pattern.
4. **Rate limiting on `/api/chat`** — a reusable `rateLimit(key, opts)` utility in
   `apps/web/src/lib/security/rate-limit.ts`; an in-memory LRU limiter for dev/test; an Upstash
   Redis adapter when `UPSTASH_REDIS_REST_URL` is present (env-gated); the middleware (or the route
   via the utility) enforces the limit and returns `429 Too Many Requests` with a `Retry-After`
   header.
5. **CSP + security headers** — `Content-Security-Policy` (tight for an RSC app + AI SDK streaming;
   allow `'self'` + OpenRouter domain for `connect-src`; no `unsafe-inline` for scripts beyond what
   Next.js requires), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`,
   `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (camera/mic/geoloc off).
   Applied in middleware so they cover every response.
6. **Secrets hygiene** — activate `eslint-plugin-no-secrets` in the ESLint config (it is already in
   `package.json`; confirm it runs on `pnpm verify`); confirm via a `pnpm build` or bundle analysis
   that no key reaches the client bundle.
7. **`SECURITY.md`** — responsible-disclosure contact, scope (demo app, not production), dependency
   policy; **`LICENSE`** — MIT or Apache-2.0 (choose one consistent with the hackathon OSS
   requirement); a `pnpm audit --audit-level high` run with findings documented (clean or noted).
8. **Auth decision documented** — in a comment block in `middleware.ts` and/or a short note in
   `SECURITY.md`: recommend the current minimal env/password gate for the demo; note the upgrade
   path to Clerk or NextAuth with a pointer to `TODOS.md`; close the "Decisions to confirm" item.

**Definition of done.** `middleware.ts` gates admin, sets CSP + security headers on every response,
handles locale, and has a magic-link placeholder; `env.ts` fails fast on a missing/empty required
secret and no secret key reaches a `'use client'` module; rate limiting returns 429 after the
threshold; `eslint-plugin-no-secrets` active in `pnpm verify`; `SECURITY.md` + `LICENSE` present;
`pnpm audit --audit-level high` clean or findings documented; ≥90% **real** coverage on middleware +
env + security utils; `pnpm verify` green; PR open. Independent: compiles and tests pass without any
other lane.

**Rubric tie-in.** Tech & Architecture 15% + Post-event Feasibility 10%.

**Key references.**

- Skeleton-plan `/autoplan` review note: "middleware.ts is the single most contended file."
- `TODOS.md` — Tier 1: env validation, `SECURITY.md`, `LICENSE`; "Decisions to confirm": auth
  (minimal password vs Clerk).
- `eslint-plugin-no-secrets` already present in `package.json`.
- Current `apps/web/src/middleware.ts` (preserve + extend; never break the existing admin gate or
  locale cookie).
- Current `apps/web/src/env.ts` (harden in place; update stale `OPENAI_*` refs to `OPENROUTER_*`).

---

## Initial prompt (paste into the Conductor workspace)

```
You are the Security Hardening lane (I6) for the Apogee monorepo — one of 8 INDEPENDENT initial
workspaces. Read, in order: CLAUDE.md, ARCHITECTURE.md, docs/workspaces/00-MASTER-PLAN.md
(especially the "REVISION" + locked-stack section), docs/workspaces/initial-8/
I6-security-hardening.md, TODOS.md, the current apps/web/src/middleware.ts, apps/web/src/env.ts,
apps/web/src/app/api/chat/route.ts, and the package.json at the root + apps/web to confirm
eslint-plugin-no-secrets is present.

Your job: harden the two most contended seams (middleware.ts + env.ts) and establish a coherent
security baseline. Deliver:

(1) One coherent middleware.ts — admin auth gate (preserve + improve the current demo gate);
next-intl-compatible locale cookie; security headers on ALL responses (CSP, X-Frame-Options,
X-Content-Type-Options, Referrer-Policy, Permissions-Policy); a clearly commented magic-link
placeholder. Matcher: all app routes, skip API + static.

(2) env.ts hardening — Zod schema covering all server vars (update stale OPENAI_* to
OPENROUTER_API_KEY); z.string().min(1) for required secrets (fail-fast on empty string); import
'server-only' guard; zero secret keys reachable from any 'use client' module; documented
"add a var" pattern; .env.example as the additive source of truth.

(3) Input validation at API trust boundaries — confirm every apps/web/src/app/api/**/route.ts
reading request.json() passes it through a Zod schema; add a minimal schema where missing.

(4) Rate limiting on /api/chat — a reusable rateLimit(key, opts) utility in
apps/web/src/lib/security/rate-limit.ts; in-memory LRU limiter for dev/test; Upstash Redis
adapter when UPSTASH_REDIS_REST_URL is present (env-gated); middleware or utility returns
429 + Retry-After header at threshold.

(5) CSP + security headers — tight CSP for RSC + AI SDK streaming (allow 'self' + OpenRouter
for connect-src; no unsafe-inline beyond Next.js requirements), X-Frame-Options: DENY,
X-Content-Type-Options: nosniff, Referrer-Policy: strict-origin-when-cross-origin,
Permissions-Policy (camera/mic/geoloc off). Applied in middleware on every response.

(6) Secrets hygiene — activate eslint-plugin-no-secrets in ESLint config; confirm no key
reaches the client bundle via pnpm build or bundle analysis.

(7) SECURITY.md (responsible-disclosure, scope, dependency policy) + LICENSE (MIT or Apache-2.0
for the hackathon OSS requirement) + pnpm audit --audit-level high (clean or document findings).

(8) Auth decision documented in a comment in middleware.ts or SECURITY.md: recommend the current
minimal env/password gate for the demo; note the upgrade path to Clerk/NextAuth; close the
TODOS.md "Decisions to confirm" item.

Owned files ONLY: apps/web/src/middleware.ts, apps/web/src/env.ts,
apps/web/src/lib/security/**, SECURITY.md, LICENSE, and additive lines in .env.example.

INDEPENDENCE + anti-merge-hell rules:
- Build on main only. Do NOT edit packages/contracts — keep any new types local.
- Do NOT edit apps/web/src/app/api/chat/route.ts (I2 owns it). For rate limiting: apply via
  middleware or expose a utility the route can call; never edit the route file.
- Do NOT edit packages/db (I1), packages/ai (I2), packages/ui (I3), packages/core (I4), or
  any .github YAML (I8).
- Do NOT add feature code to any route group — middleware adds guards/headers, not features.
- The app already exists — do NOT scaffold. Add deps to apps/web/package.json only if needed.
- Money is integer bani; packages/core is the ONLY place prices compute. This lane has no
  pricing logic.

Testing (REAL, >=90% coverage — no fake tests): use vitest + the existing test env. Write:
- middleware tests: (a) a request to /admin without the auth cookie redirects or gets 401;
  (b) a request to a public route passes through with status 200; (c) every response from
  middleware includes the expected security headers (assert specific header values, not just
  presence).
- env validation tests: (a) parsing a process.env missing a required secret throws with a
  clear message; (b) importing env.ts in a 'use client' context (or checking the server-only
  guard) confirms no secret is exposed to the client bundle.
- rate-limit tests: (a) calling rateLimit() under the threshold returns allowed: true;
  (b) calling it over the threshold returns allowed: false with a retryAfter value; (c) the
  middleware returns 429 + Retry-After when the rate limit is exceeded.
Assert specific values — not "header is defined", not snapshots.

Workflow:
(1) Orient — read the docs + current middleware.ts + env.ts + route files; restate owned files
and the "single most contended seam" constraint in one paragraph.
(2) Plan — write docs/superpowers/specs/i6-plan.md (middleware structure, env schema changes,
header policy + CSP directives, rate-limit design, secrets-hygiene steps, test plan, auth
decision rationale).
(3) Review — run /autoplan docs/superpowers/specs/i6-plan.md and apply the approved decisions.
(4) TDD build — write middleware + env + rate-limit tests first; implement to green; keep
pnpm verify green throughout.
(5) Verify — pnpm verify (typecheck + lint including eslint-plugin-no-secrets) + coverage >=90%
on middleware + env + security utils; pnpm audit --audit-level high and document findings.
(6) Ship — /ship to open a PR to main. Note the .env.example vars added/updated. Flag any CSP
directives that downstream lanes may need to widen (e.g. adding a media-src for I3/I14).
```

## Workflow

1. **Orient** — read the docs + current `middleware.ts` + `env.ts` + API route files; restate owned files and the "single most contended seam" constraint.
2. **Plan** — `docs/superpowers/specs/i6-plan.md` (middleware structure, env schema, header/CSP policy, rate-limit design, secrets-hygiene steps, test plan, auth decision rationale).
3. **Review** — `/autoplan docs/superpowers/specs/i6-plan.md`; apply decisions.
4. **TDD** — middleware + env + rate-limit tests first (admin gate, public pass-through, header values, env throws on missing secret, 429 at threshold); implement to green; `pnpm verify` green throughout.
5. **Verify** — `pnpm verify` (typecheck + lint including `eslint-plugin-no-secrets`) + coverage ≥90% on middleware + env + security utils; `pnpm audit --audit-level high` and document.
6. **Ship** — `/ship`; PR to `main`. Note `.env.example` changes; flag any CSP directives downstream lanes may need to extend.
