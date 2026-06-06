# W12 — Class-Rep Magic Links

> **STATUS — audited 2026-06-06.** ⛔ **CUT from the demo MVP** (backlog; brief retained). No tokenized magic-link mint/verify exists; reps cannot land pre-identified with class context. Deferred.
> **Already built:** not started — no `(rep)` route group, no `apps/web/src/lib/links`, and no `RepToken`/`Tenant` types in `packages/contracts`.
> See [`00-MASTER-PLAN.md`](./00-MASTER-PLAN.md) Part F. Revisit post-demo.

> **Wave 2 (parallel).** · **Depends on:** W01 (RepToken + Tenant types) · **Blocks:** nothing (W10 can surface generation; W09's imported class lists feed it).
> Mint and verify pregenerated tokenized URLs per class rep so they land already identified, no login, and drop straight into the concierge with their class context.

## README

**Context.** The product screenshot calls out "Șefi de clase (reprezentant grup) / view special direct no login URL code to know who they are — pregenerated." Class reps are the hero persona who books the whole promotion. Asking them to create an account before they even see the concierge is friction the demo cannot afford. The fix is pregenerated opaque tokens: an admin mints one URL per class, sends it over WhatsApp/email, and the rep lands already identified — class, headcount, education level pre-seeded — with no login screen in sight.

**Goal.** Mint and verify pregenerated magic-link tokens bound to a class/rep/tenant, plus the no-login landing that resolves a token into an identified concierge session pre-seeded with class context.

**Scope (you own these, exclusively):**

- `apps/web/src/app/(rep)/**` — the new `(rep)` route group: `[token]/page.tsx`, `[token]/loading.tsx`, `expired/page.tsx`.
- `apps/web/src/lib/links/**` — token mint, verify, batch-generate, rate-limit logic.
- `packages/db/drizzle/**` migration files `0030`–`0034` (rep_tokens table).

**Out of scope / do NOT touch:** `apps/web/src/middleware.ts` — W19 owns it; propose your `(rep)` matcher entry via `.context/contract-changes.md`. The concierge chat internals (W06) and the chat route (W05) — you drop the rep in with pre-seeded context via query params / session write, you do not rebuild chat. `packages/contracts` — W01 owns RepToken and Tenant types; propose any additions via `.context/contract-changes.md` and code against a local type until they land. The admin generation UI (W10 may surface a generation button; you own only the lib + the landing). `packages/core` — no price logic here.

**Deliverables.**

1. **Token mint + verify in `lib/links`** — `mintToken(classId, repName, tenantId, opts)` returns an opaque HMAC-signed token (no PII in the URL string itself); `verifyToken(raw)` returns `{ classId, repName, tenantId, persona, headcount?, educationLevel? }` or throws a typed `TokenError`. Supports expiry (configurable TTL) and single-use vs. reusable modes (tracked in DB).
2. **Batch pregeneration** — `batchMintTokens(classList)` accepts the shape W09's class-import produces (or a CSV fallback), inserts rows in migration band `0030`–`0034`, returns a list of `{ className, repName, url }` objects exportable to CSV so an admin can paste links into a message blast.
3. **The `(rep)/[token]` landing** — resolves token → reads class row → writes a signed session cookie with `{ persona: 'class_rep', classId, tenantId, headcount, educationLevel }` → redirects to the concierge route. The concierge picks up the pre-seeded context from the session; no login required.
4. **Safety without login** — rate-limit verify calls (max 10/min per IP via in-memory or Upstash limiter); opaque token in URL, no PII; DB audit row on each use (timestamp, IP hash). Single-use tokens are invalidated on first successful resolve.
5. **Graceful error states** — `expired/page.tsx` renders a friendly message with a "contact your organizer" CTA for expired, already-used, or malformed tokens. Never leak internal error details.

**Definition of done.** A pregenerated link opens an identified rep session in the concierge with class context pre-seeded (persona, classId, headcount, educationLevel visible in session); tokens verify, expire correctly, and enforce rate limits; batch export produces a valid CSV; `pnpm verify` green; PR open.

**Rubric tie-in.** Feasibility 10% (no-login UX, real deployment path) + Solution 20% (the class-rep hero persona lands seamlessly).

**Key references.** Product screenshot (class reps / no-login / pregenerated); W01's `RepToken` + `Tenant` types in `packages/contracts`; 10x plan §0.5 B (the class-rep hero persona); master-plan Part D (middleware seam owned by W19, migration band 0030–0034 allocated to W12).

---

## Initial prompt (paste into the Conductor workspace)

```
You are the Class-Rep Magic Links lane (W12) for Apogee. Read, in order: CLAUDE.md,
ARCHITECTURE.md, docs/workspaces/00-MASTER-PLAN.md, docs/workspaces/W12-class-rep-magic-links.md,
and the current packages/contracts/src/index.ts (for RepToken + Tenant types). Then read 10x plan
§0.5 B (class-rep hero persona) in docs/superpowers/specs/2026-06-05-graduation-concierge-10x-plan.md.

Your job: implement pregenerated magic-link tokens that let a class rep land in the concierge
already identified — no login. Deliver: (1) token mint + verify in apps/web/src/lib/links/**
(HMAC-signed opaque tokens, expiry, single-use vs. reusable, typed TokenError); (2) batch
pregeneration that accepts a class list (W09 shape or CSV) and exports { className, repName, url }
rows; (3) the (rep)/[token] landing in apps/web/src/app/(rep)/** that resolves a token → writes a
signed session cookie { persona: 'class_rep', classId, tenantId, headcount, educationLevel } →
redirects to the concierge; (4) rate-limit verify (10/min per IP), opaque URL (no PII beyond the
token), DB audit row on use, single-use invalidation; (5) a graceful expired/invalid-token page.

You own ONLY: apps/web/src/app/(rep)/**, apps/web/src/lib/links/**, and DB migrations 0030–0034
(rep_tokens table). Do NOT touch apps/web/src/middleware.ts — W19 owns it; propose your (rep)
matcher entry in .context/contract-changes.md instead. Do NOT touch packages/contracts (W01 owns
RepToken/Tenant — propose additions in .context/contract-changes.md and use a local type until they
land). Do NOT edit the concierge chat route (W05) or chat UI (W06) — you seed context into the
session; you don't rebuild chat. Do NOT touch packages/core. The app already exists — do NOT
scaffold. New DB migrations go in the 0030–0034 band only.

Workflow: (1) restate your scope and owned dirs in one paragraph; (2) write an implementation plan
to docs/superpowers/specs/w12-plan.md; (3) run /autoplan docs/superpowers/specs/w12-plan.md and
apply approved decisions; (4) implement with TDD — test mintToken/verifyToken/batchMint logic first,
then build the landing; keep pnpm verify green; (5) verify: a pregenerated link resolves to an
identified rep session; rate-limit fires; expired token shows the error page; pnpm verify green;
(6) run /ship to open a PR to main — call out any .context/contract-changes.md proposals for the
integrator.
```

## Workflow

1. **Orient** — read the docs; restate scope + owned dirs in one paragraph; confirm W01's RepToken + Tenant types are available (or note you'll use a local stub).
2. **Plan** — `docs/superpowers/specs/w12-plan.md` (token schema, mint/verify API, landing flow, rate-limit strategy, migration).
3. **Review** — `/autoplan docs/superpowers/specs/w12-plan.md`; apply approved decisions.
4. **TDD** — write unit tests for `mintToken`/`verifyToken`/`batchMint` first; then build the landing and session write; keep `pnpm verify` green throughout.
5. **Verify** — end-to-end: pregenerated link → identified rep session; expired/used token → error page; rate-limit fires; `pnpm verify` green.
6. **Ship** — `/ship`; PR to `main`; call out any `.context/contract-changes.md` proposals (middleware matcher, contract additions) for the integrator.
