# W19 — Security Hardening

> **STATUS — audited 2026-06-06.** ✅ **DONE** (shipped in I6). This brief's scope is built and on `main`.
> **Evidence:** `apps/web/src/middleware.ts` (CSP nonce, `/api/chat` rate-limit, `(admin)` `APP_PASSWORD` gate), `apps/web/src/lib/security/{headers,rate-limit}.ts`, `apps/web/src/env.ts` + `SECURITY.md`.
> **Demo gap:** none. See [`00-MASTER-PLAN.md`](./00-MASTER-PLAN.md) Part F.

> **Wave 4 (parallel; owns the middleware seam).** · **Depends on:** W01 (contracts, schema) · **Blocks:** nothing (W12/W08 propose middleware matcher entries you merge).
> This lane is the sole gatekeeper of `middleware.ts` and the overall security posture — every other lane defers to you on headers, validation, and secrets hygiene.

## README

**Context.** `apps/web/src/middleware.ts` is the single most contended file in the repo: auth gating for `(admin)`, locale prefix handling for i18n, the class-rep magic-link matcher, and security headers all converge here. Right now it is a placeholder. This lane owns it exclusively and assembles the one coherent middleware the whole app uses. Parallel lanes that need matcher entries (W12 magic-link `(rep)` routes, W08 locale) propose them in `.context/contract-changes.md`; you merge them into the single file. The lane is defensive only — it adds guards and validation patterns, never reimplements feature logic owned by other lanes.

**Goal.** One coherent, tested middleware plus a hardened security posture (headers, CSP, input validation at trust boundaries, rate limits, secrets hygiene) that supports the live demo and the feasibility story.

**Scope (you own these, exclusively):**

- `apps/web/src/middleware.ts` — the one middleware for the entire app.
- `SECURITY.md` — OSS-style disclosure document for the hackathon.
- Security header / CSP config (e.g., `apps/web/src/lib/security/` or inline in middleware).
- Rate-limit config (middleware-level or edge function; e.g., `apps/web/src/lib/rate-limit.*`).
- `apps/web/src/env.ts` hardening — fail-fast validation, audit for client-side secret exposure.

**Out of scope / do NOT touch:** any feature implementation in `(admin)`, `(class)`, `(rep)`, or `(marketing)` route groups (you add guards, not features); `packages/contracts` (W01 — propose any needed type via `.context/contract-changes.md`); the chat route handler (`apps/web/src/app/api/chat/route.ts`, owned by W05); W04 catalog data; W11 booking logic. If W12 has not yet landed, code the magic-link matcher against the proposed token shape from W01's contracts brief and leave a TODO for the rebase.

**Deliverables.**

1. One coherent `middleware.ts`: an auth gate for the `(admin)` route group, a locale-handling hook (next-intl compatible, defer to W08's final matcher config when it lands), the magic-link `(rep)` route matcher (absorb W12's proposal from `.context/contract-changes.md`), and security headers on all responses.
2. `apps/web/src/env.ts` hardening — fail-fast startup validation (server vars throw if missing; client bundle contains zero secret keys); audit that no `OPENAI_*`, `DATABASE_*`, `NEON_*`, or other secret env var is ever referenced from a `'use client'` module.
3. Input validation at trust boundaries — confirm every `api/` route that reads `request.json()` passes it through a Zod schema before use; add any missing guards; reference `@venue/contracts` tool schemas where relevant.
4. Rate limiting on `/api/chat` (AI spend protection) and the magic-link verify path (brute-force protection) — middleware-level or edge function, configurable via env.
5. CSP + security headers on all responses: `Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`.
6. Neon RLS / least-privilege notes in `SECURITY.md`; secrets hygiene pass — wire the already-present `eslint-plugin-no-secrets` (or confirm it is active in `.eslintrc`); confirm no key leaks into the client bundle by running a build and inspecting the output.
7. `SECURITY.md` (OSS disclosure: responsible-disclosure contact, known scope, dependency policy) + a `pnpm audit` pass with findings noted; run `pnpm audit --audit-level=high` and address or document any high/critical findings.

**Definition of done.** `middleware.ts` gates `(admin)`, handles rep magic-link matcher and locale hook, and sets security headers on all responses; rate limits are live on `/api/chat` and the verify path; `env.ts` fails fast on missing secrets and no secret key reaches the client bundle; `pnpm audit --audit-level=high` is clean or findings documented; `pnpm verify` green; PR open.

**Rubric tie-in.** Tech & Architecture 15% (typed, tested seam ownership; rate limiting; input validation) + Feasibility 10% (production-grade posture for "deploy Monday").

**Key references.** 10x plan + skeleton-plan `/autoplan` review note "middleware.ts is the single most contended file"; `TODOS.md` (import boundaries, env validation); current `apps/web/src/middleware.ts` + `apps/web/src/env.ts`; `.context/ownership.md` Part C registry (W12 magic-link, W08 locale).

---

## Initial prompt (paste into the Conductor workspace)

```
You are the Security Hardening lane (W19) for the Apogee monorepo. Read, in order: CLAUDE.md,
ARCHITECTURE.md, docs/workspaces/00-MASTER-PLAN.md, docs/workspaces/W19-security-hardening.md,
then apps/web/src/middleware.ts, apps/web/src/env.ts, and TODOS.md. Also check
.context/contract-changes.md for any pending middleware-matcher proposals from W12 (magic links)
or W08 (locale) and absorb them into your implementation.

Your job: assemble the ONE coherent middleware.ts for the app (admin auth gate + locale hook +
magic-link rep matcher + security headers), harden env.ts (fail-fast, no secrets to the client),
add rate limiting on /api/chat and the magic-link verify path, add CSP + security headers, confirm
Zod validation at every API trust boundary, and write SECURITY.md. This lane is defensive only —
you add guards and hardening; you do not reimplement feature logic owned by other lanes.

Anti-merge-hell rules you must follow:
- packages/contracts is FROZEN. If you need a type or schema change, append a proposal to
  .context/contract-changes.md and use a local type until it lands. Do NOT edit
  packages/contracts directly.
- The app already exists — do NOT scaffold (no create-next-app, no shadcn init). Add deps to
  apps/web/package.json only if strictly necessary and note them in your PR.
- Do NOT edit files owned by other lanes: api/chat/route.ts (W05), (admin)/** feature code (W10),
  (rep)/** feature code (W12), packages/core (W03), packages/db/schema.ts (W01).
- Money is integer bani; packages/core is the ONLY place prices compute. You will not touch
  pricing logic.
- New DB migrations are not needed for this lane. If a schema change turns out necessary,
  propose it in .context/contract-changes.md.

Workflow: (1) restate your scope and list every owned file; (2) check .context/contract-changes.md
for pending W12/W08 middleware proposals and note what you will absorb; (3) write an implementation
plan to docs/superpowers/specs/w19-plan.md; (4) run /autoplan docs/superpowers/specs/w19-plan.md
and apply approved decisions; (5) implement — middleware first, then env hardening, then rate
limits, then headers/CSP, then SECURITY.md + audit pass; keep pnpm verify green throughout;
(6) run /ship to open a PR to main, calling out any .context/contract-changes.md proposals
absorbed and any remaining TODOs for W12/W08 rebase.
```

## Workflow

1. **Orient** — read the docs; check `.context/contract-changes.md` for W12/W08 proposals; restate scope and list every owned file.
2. **Plan** — `docs/superpowers/specs/w19-plan.md` (middleware structure, header/CSP policy, rate-limit strategy, env audit, secrets hygiene steps).
3. **Review** — `/autoplan docs/superpowers/specs/w19-plan.md`; apply approved decisions.
4. **Build** — middleware (auth + locale + rep matcher + headers) → env hardening → rate limits → CSP → SECURITY.md + `pnpm audit`; keep `pnpm verify` green.
5. **Verify** — `pnpm verify`; confirm no secret in client bundle (build + inspect); confirm rate-limit paths respond with 429 under load; `/qa` the admin gate and a rep-link redirect.
6. **Ship** — `/ship`; PR to `main`; call out absorbed W12/W08 proposals and any remaining rebase notes for those lanes.
