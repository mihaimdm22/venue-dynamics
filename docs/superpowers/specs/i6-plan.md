# I6 — Security Hardening — Implementation Plan

> Lane I6 of the Initial-8. Owns the two most contended seams (`middleware.ts`, `env.ts`)
> plus all security-adjacent surface. Defensive, self-contained, ≥90% real coverage.
> Builds on `main` only; imports no other lane's new code.

## Owned files (exclusive)

- `apps/web/src/middleware.ts` — sole editor.
- `apps/web/src/env.ts` — Zod env schema + `assertDb()`.
- `apps/web/src/lib/security/**` — `headers.ts`, `rate-limit.ts`, helpers + tests.
- `SECURITY.md`, `LICENSE` (repo root).
- Additive `.env.example` var names: `OPENROUTER_API_KEY`, `UPSTASH_REDIS_REST_URL`,
  `UPSTASH_REDIS_REST_TOKEN` (optional), keep `APP_PASSWORD`.
- `apps/web/package.json` — add `server-only` dep only (needed for the guard).

Out of scope: `api/chat/route.ts` (I2), `packages/*` (I1–I4), `packages/contracts` (frozen),
`.github` YAML (I8), `packages/config/eslint.base.mjs` (I3 — `no-secrets` is **already wired**
there at `warn`; I only confirm it runs in `pnpm verify`, I do not edit it).

## 1. `middleware.ts`

A single async `middleware(req)` that, in order:

1. **Rate limit `/api/chat`** — if `pathname` starts with `/api/chat`, call the shared
   `rateLimit()` utility keyed by client IP. Over threshold → return `429` with `Retry-After`.
   (The matcher is extended to include `/api/chat` precisely because I cannot edit the
   I2-owned route file; this is the only honest way to enforce the limit in production
   without touching the route. All other `/api/**` stay excluded.)
2. **Admin gate** — `pathname` starts with `/admin` and `APP_PASSWORD` is set and the
   `app_auth` cookie ≠ password → `401` inline (preserve current demo-gate; no dead-end
   redirect to a nonexistent login page). Improved: gate also returns security headers.
3. **Locale cookie** — set `locale` cookie to `NEXT_PUBLIC_DEFAULT_LOCALE ?? "en"` when absent
   (next-intl-compatible; preserve current behavior).
4. **Security headers on every response** — generate a per-request CSP **nonce**, set the CSP
   on both the forwarded request headers (so Next.js applies the nonce to its own scripts) and
   the response, plus the static header set. Applied to the pass-through, the 401, and the 429.
5. **Magic-link placeholder** — a clearly commented block reserving the `(rep)` token matcher so
   I6 stays the single owner when W12 lands.

Matcher:

```
["/((?!api|_next/static|_next/image|favicon.ico).*)", "/api/chat/:path*"]
```

Auth decision (documented in a comment block + SECURITY.md): **keep the minimal env/password
gate for the demo**; upgrade path is Clerk or NextAuth (`(admin)` route group + middleware
matcher already isolate the seam). Closes TODOS.md "Decisions to confirm → Auth".

## 2. `env.ts`

- `import "server-only";` at the top — module can never be bundled into a `'use client'` graph.
- Zod schema covering server vars in use + the ones I own. All secrets are **optional but
  non-empty**: `z.string().min(1).optional()` → `undefined` passes, `""` fails fast.
  - `DATABASE_URL`, `DATABASE_URL_UNPOOLED` (url, optional)
  - `OPENROUTER_API_KEY` (replaces stale `OPENAI_API_KEY`), `OPENROUTER_BASE_URL` (url)
  - `AI_GATEWAY_API_KEY`, `EMBEDDING_API_KEY`, `APP_PASSWORD` (min(1) optional)
  - `UPSTASH_REDIS_REST_URL` (url), `UPSTASH_REDIS_REST_TOKEN` (min(1)) — optional
  - `NODE_ENV` (enum), `NEXT_PUBLIC_DEFAULT_LOCALE` (enum en|ro, default en)
- Exported pure `parseEnv(raw)` for testing the throw path without mutating `process.env`.
- Module-level parse throws a clear aggregated message on invalid env.
- `assertDb()` retained — throws clear message when `DATABASE_URL` missing (fail-fast at use).
- Documented "add a var" pattern in a comment: add to schema here + add `KEY=` to `.env.example`.

## 3. `lib/security/headers.ts`

- `STATIC_SECURITY_HEADERS`: exact values —
  `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`,
  `Referrer-Policy: strict-origin-when-cross-origin`,
  `Permissions-Policy: camera=(), microphone=(), geolocation=(), browsing-topics=()`.
- `buildCsp(nonce, { dev })`: `default-src 'self'`; `script-src 'self' 'nonce-…' 'strict-dynamic'`
  (+ `'unsafe-eval'` in dev for HMR); `style-src 'self' 'unsafe-inline'`;
  `img-src 'self' data: blob:`; `font-src 'self'`;
  `connect-src 'self' https://openrouter.ai https://*.openrouter.ai` (+ `ws:` in dev);
  `frame-ancestors 'none'`; `object-src 'none'`; `base-uri 'self'`; `form-action 'self'`.
  Downstream lanes that need wider sources (e.g. I3/I14 media → `media-src`/`img-src`) widen here.
- `generateNonce()`: base64 of 16 random bytes via Web Crypto (`crypto.getRandomValues`).
- `applySecurityHeaders(headers, { nonce, dev })`: mutate a `Headers` with CSP + static set.

## 4. `lib/security/rate-limit.ts`

- `rateLimit(key, opts)` → `Promise<{ allowed, limit, remaining, retryAfter }>`.
  Fixed-window counter. `opts`: `{ limit=20, windowMs=60_000, now?, fetchImpl?, store? }`
  (`now`/`fetchImpl` injectable for deterministic tests).
- In-memory store: bounded `Map` (LRU eviction at `maxKeys`, TTL by window) — default for dev/test.
- Upstash adapter: used when `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` present; uses
  REST `INCR` + `PEXPIRE` pipeline via `fetch` (injectable). Env-gated; falls back to memory.
- `tooManyRequestsResponse(retryAfter)` → `NextResponse` `429` + `Retry-After` header + JSON body.

## 5. Secrets hygiene

- Confirm `eslint-plugin-no-secrets` runs in `pnpm verify` (already wired in `eslint.base.mjs`).
- Test (real): scan every `apps/web/src/**/*.{ts,tsx}` that begins with `'use client'`; assert
  none import `@/env` or reference secret env names (`APP_PASSWORD`, `OPENROUTER_API_KEY`,
  `DATABASE_URL*`, `*_TOKEN`, `*_KEY`).
- `pnpm build` + grep `.next/` for secret values → document result in SECURITY.md (best-effort).

## 6. OSS files

- `LICENSE` — MIT.
- `SECURITY.md` — responsible-disclosure contact, scope (demo, not production), dependency
  policy, auth decision + upgrade path, `pnpm audit --audit-level high` result.

## 7. Test plan (Vitest, node env, real assertions — no snapshots)

`middleware.test.ts`:

- `/admin` without/with wrong `app_auth` cookie (APP_PASSWORD set) → 401 + body message.
- `/admin` with correct cookie → pass-through 200-ish (no 401), headers present.
- public route → pass-through, sets `locale` cookie when absent.
- every middleware response includes **exact** `X-Frame-Options: DENY`,
  `X-Content-Type-Options: nosniff`, `Referrer-Policy: …`, `Permissions-Policy: …`, and a CSP
  containing `default-src 'self'`, `frame-ancestors 'none'`, the OpenRouter `connect-src`, and a
  `nonce-` token.
- `/api/chat` over the threshold → `429` + numeric `Retry-After`.

`env.test.ts`:

- `parseEnv` with empty-string secret (`OPENROUTER_API_KEY=""`) throws clear message.
- `parseEnv` with valid minimal env succeeds; `NEXT_PUBLIC_DEFAULT_LOCALE` defaults to `en`.
- `assertDb()` throws clear message when `DATABASE_URL` absent; returns url when present.
- no `'use client'` module references a secret / imports `@/env`.

`rate-limit.test.ts`:

- under threshold → `allowed: true`, `remaining` decrements.
- over threshold → `allowed: false`, positive `retryAfter`.
- window reset (advance injected `now`) → allowed again.
- `tooManyRequestsResponse` → status 429, `Retry-After` header equals input.
- Upstash path (injected `fetch`) → respects returned count.

Coverage gate: ≥90% on `middleware.ts` + `env.ts` + `lib/security/**` (`vitest run --coverage`).

## 8. Verify + ship

- `pnpm verify` (typecheck + lint incl. `no-secrets` + tests) green.
- `pnpm audit --audit-level high` → document clean/findings in SECURITY.md.
- `/ship` PR to `main`; note `.env.example` additions + CSP directives downstream may widen.
