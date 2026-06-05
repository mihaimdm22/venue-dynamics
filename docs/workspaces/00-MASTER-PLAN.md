# Apogee — Build-Out Master Plan (Parallel Workspaces)

> **What this is.** A software-architect + business-analyst plan that decomposes "what's
> next" for the product into **21 Conductor workspaces** that can be built **in parallel
> overnight** with minimal merge conflict. Each workspace has its own brief in this folder
> (`W01-*.md` … `W21-*.md`) containing a **README**, a paste-ready **initial prompt**, and a
> **workflow**. This master plan is the shared contract they all reference.
>
> **Read order:** this file → your workspace's brief → `CLAUDE.md` → `ARCHITECTURE.md` →
> `.context/ownership.md` → the relevant sections of the 10x plan
> (`docs/superpowers/specs/2026-06-05-graduation-concierge-10x-plan.md`).

---

## ▶ REVISION (current directive) — run the **Initial 8** first; stack is locked

The first wave is **8 fully independent workspaces** (see [`initial-8/`](./initial-8/)). Each builds
**only on what is already on `main`** and **none imports another's new code**, so all 8 run in
parallel tonight and merge cleanly. They lay the production-grade foundation + the public landing.
The 21 feature workspaces in Part C remain the **backlog** for the waves that follow.

**Locked stack decisions — apply to ALL workspaces, and supersede any older phrasing:**

- **AI:** **OpenRouter** through the **Vercel AI SDK** (`ai` + `@openrouter/ai-sdk-provider`).
  This replaces the old LLMok/Gateway wording everywhere (Gateway is optional, later).
- **UI:** **shadcn/ui** in `packages/ui`, themed with the Apogee brand tokens from `brand/`.
- **DB:** **Neon Postgres + pgvector + Drizzle** — journaled migrations, idempotent seeders,
  `db:reset` / `db:studio`, and an **ephemeral test DB**. Relational + vector in one Neon database.
- **Deploy:** **Vercel**, with the **Neon–Vercel integration** (branch-per-preview DB).
- **Testing:** **≥90% REAL coverage**, enforced by a CI gate. "Real" = golden values, real
  migrations+seed against an ephemeral Postgres, real component interactions, deterministic
  mock-model assertions. **No trivial/snapshot filler to pad the number** — the gate measures
  behavior, and reviewers reject coverage games.
- **Security & best practices** are a baseline in every lane (input validation at trust
  boundaries, no secrets in the client bundle, conventional tooling).

**The Initial 8 (independent — launch all in parallel):**

| #      | Workspace                                             | Owns (disjoint)                                                        | Clears TODOs                                     |
| ------ | ----------------------------------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------ |
| **I1** | DB: Neon + pgvector + Drizzle (migrations + seeders)  | `packages/db/**`, `packages/catalog/**`                                | DB ergonomics, seed real catalog, db:reset       |
| **I2** | AI: OpenRouter + Vercel AI SDK + agent/tools          | `packages/ai/**`, `api/chat/route.ts`                                  | Lane B agent real, RAG interface                 |
| **I3** | Design system: shadcn/ui + theme + app shell + navbar | `packages/ui/**`, `packages/config/**`, `layout.tsx`, `components/nav` | shadcn init, import boundaries                   |
| **I4** | Pricing & rules engine (+ golden tests)               | `packages/core/**`                                                     | Lane A full R1–R13 + optimizeForBudget           |
| **I5** | Landing: About · Story · Market · Everything · Team   | `apps/web/src/app/(marketing)/**`                                      | OG/metadata, marketing surface                   |
| **I6** | Security hardening                                    | `middleware.ts`, `env.ts`, `SECURITY.md`, `LICENSE`                    | env validation, SECURITY.md, auth decision       |
| **I7** | Testing & QA: 90% real-coverage harness               | `vitest` config, `e2e/**`, `evals/**`, coverage gate                   | test setup, Playwright+axe, coverage gate        |
| **I8** | Vercel + Neon deploy + CI/CD + observability          | `.github/**`, `vercel.json`, `api/health/**`, reliability pages        | reliability files, CI, team hygiene, pino/Sentry |

**Independence rules for the 8 (this is what makes them parallel-safe):**

1. **Build only on `main`.** No lane imports another lane's _new_ code. Where a lane needs a peer's
   data (e.g. the engine reads the catalog), it codes against the **existing typed stub + inline
   fixtures** so it compiles and tests green on its own; the peer's richer version is drop-in at merge.
2. **Do not edit `packages/contracts` in the 8.** Use the existing frozen contract as-is; keep any
   new types **local to your package**. A later "contracts consolidation" pass (backlog W01) promotes
   shared types before the feature waves. This is the one deliberate debt the 8 incur, and it is what
   removes the single worst shared-file seam.
3. **Disjoint file footprints** (see the table). The only shared touchpoints are the root
   **lockfile**, **`.env.example`** (additive `KEY=` lines), and **brand tokens** — all trivially
   reconciled by one `pnpm install` at the morning integration.
4. **Scope = production-grade version of _current_ `main`.** Class-scale richness (per-graduate
   pricing, threshold unlocks, artist economics, dual persona, photo picker, toca, RAG ingestion,
   admin/CRM, booking, magic links, whitelabel, media, multi-agent, i18n) is the **backlog** that
   fans out _after_ the 8 land + contracts consolidate.

---

## Part A — Business analysis (the "why", compressed)

**Product.** **Apogee** by **Venew Dynamics** — _"Every event has a peak."_ A conversational
booking + operations platform for high-emotion, multi-stakeholder, deadline-driven events.
The launch vertical is **academic celebrations** (graduations), grounded in **Star Global
Academic's real 2025 catalog** (Constanța / Mamaia — the demo city). The architecture is
**multi-event and whitelabel-ready** from day one (graduation today; weddings, proms,
corporate galas next).

**The inviolable principle.** _LLM proposes, the deterministic engine disposes._ The model
converses, infers intent, and **selects** catalog SKUs via typed tools. `packages/core` is
the **only** place a price is ever computed (integer **bani**). Nothing numeric is
hallucinated. This single decision wins demo correctness and de-risks every live moment.

**Two personas, one engine.**

1. **HERO — Class Representative** (șef de promoție / diriginte / parent committee) books the
   whole promotion: education level → headcount → tier (BASE/EXPERT/VIP) → venue →
   entertainment → afterparty. The engine does **per-graduate × headcount**, minimum-participant
   rules, and **threshold unlocks** (live band INCLUDED ≥150 grads, national artist INCLUDED
   ≥200). This is the headline flow with the biggest impact number.
2. **INDIVIDUAL — Graduate / Family**: personalize my toca, order my album, book a Mamaia
   **photo-shoot slot**, add banquet seats. The relatable 30-second second flow.

**Surfaces we are building toward.**

- **Concierge** (the chat + live generative order card) — both personas.
- **Shareable class plan + QR** (`/order/[id]`) — a co-approval artifact for the family/committee.
- **Company / Vendor Admin + CRM** — Star Global (and vendors) self-serve: upload offer PDFs →
  parsed into catalog, manage leads/classes/projects, edit the catalog.
- **Booking & availability** — real slots, double-booking prevention, open booking, manage.
- **Class-rep magic links** — pregenerated, no-login tokenized URLs that identify the rep.
- **Generative media** — venue **2D floor plan + 3D render**, **toca live preview**.
- **Landing** — the public story + an app-switcher navbar (App / Admin / Concierge / Plan).

**Why it wins (Track-2 rubric the demo is graded on).** Working demo on **real data 25%** ·
Problem & Impact 20% · Solution & Innovation 20% · Tech & Architecture 15% · Pitch 10% ·
Post-event feasibility 10%. Every workspace below names the criterion it moves.

**Business case for adoption.** Star Global already runs apps (QR venue access, real-time
check-in, their own photo app with per-album online pay). Apogee slots into a company that
already thinks in automation: "edit one catalog file (or upload one PDF) and deploy Monday."
The sponsor prize names a **first client** + up to €500 on adoption.

---

## Part B — Target architecture

**Current state (skeleton on `main`, floor mostly green).** pnpm + Turborepo monorepo,
Next.js 15 App Router, next-intl EN/RO, Drizzle + Neon + pgvector, AI SDK. Lanes already
exist; chat is a keyword stub; the engine has stubs + one golden test.

```
apps/
  web/         Next.js — (marketing) / (class)/concierge / (admin)/admin / order/[id] / api/chat
  scraper/     ingestion worker (ingest.ts, embed.ts) — off the demo critical path
packages/
  contracts/   FROZEN types + tool Zod schemas + EMBED_DIM        (imports nothing)
  core/        pure pricing/rules engine (bani)                   (imports contracts, catalog)
  catalog/     Star Global catalog seed                           (imports contracts)
  db/          Drizzle schema + Neon driver split + pgvector      (imports contracts)
  ai/          agent prompt + tools (call core) + RAG             (imports contracts, core, catalog)
  ui/          shared components + cn                             (imports contracts)
  config/      shared eslint + tailwind preset
brand/         Apogee brand kit (tokens, fonts, logo, media-kit)  — source of design truth
```

**Target state adds (new, additive — low conflict because they are new files/packages):**

- `packages/booking/` — availability + double-booking engine (pure, like `core`).
- `packages/media/` — image-gen adapters (Higgsfield / Gemini) for venue 2D/3D + toca preview.
- `packages/orchestrator/` — multi-agent fan-out for response generation.
- `apps/web/src/app/(rep)/` — class-rep magic-link landing (new route group).
- `apps/web/src/components/{nav,shell,chat,admin,toca}/` — namespaced component folders.
- `e2e/`, `evals/` — Playwright + promptfoo (testing workspace).
- Expanded `packages/contracts` + `packages/db/schema.ts` for personas, class-scale, artist
  roster, photo locations, vendors, bookings, projects, whitelabel tenants.

**The frozen contract is the keystone.** Every lane imports `@venue/contracts`. It is FROZEN:
no workspace edits it directly. Contract/schema growth happens in **W01 (Foundation)** which
lands first; after that, additions are **proposed** in `.context/contract-changes.md` and the
integrator applies them. This is the single most important rule for parallel safety.

---

## Part C — Workspace registry (21)

Waves indicate **merge/run order**, not a hard gate on starting. `★` = touches a shared seam,
so it must land before dependents (run these first). Money is always integer bani; the engine
is the only place prices compute.

| ID        | Workspace                                 | Wave | Owns (exclusive)                                                                                                  | Depends on    | Primary rubric   |
| --------- | ----------------------------------------- | ---- | ----------------------------------------------------------------------------------------------------------------- | ------------- | ---------------- |
| **W01** ★ | **Foundation: Contracts & Data Model**    | 0    | `packages/contracts/**`, `packages/db/src/schema.ts`, `packages/db/drizzle/**` (new migs), `.context/**`          | —             | Tech 15%         |
| **W02** ★ | **Design System, App Shell & Navbar**     | 0    | `packages/ui/**`, `packages/config/**`, `apps/web/src/app/layout.tsx`, `globals.css`, `components/{nav,shell}/**` | W01           | Pitch 10%        |
| **W03**   | **Pricing & Rules Engine**                | 1    | `packages/core/**`                                                                                                | W01           | Working demo 25% |
| **W04**   | **Real Catalog v2 Seed**                  | 1    | `packages/catalog/**`, `packages/db/src/seed.ts`                                                                  | W01           | Working demo 25% |
| **W05**   | **Concierge Agent & Tools**               | 1    | `packages/ai/**`, `apps/web/src/app/api/chat/route.ts`                                                            | W01, W03, W04 | Solution 20%     |
| **W06**   | **Chat UI & Generative Order Card**       | 1    | `components/chat/**`, `apps/web/src/app/(class)/**`                                                               | W01, W02      | Solution 20%     |
| **W07**   | **Shareable Class Plan + QR**             | 1    | `apps/web/src/app/order/**`                                                                                       | W01, W02      | Solution 20%     |
| **W08**   | **i18n EN/RO**                            | 1    | `apps/web/messages/**`, `apps/web/src/i18n/**`                                                                    | W01           | Pitch 10%        |
| **W09**   | **RAG Ingestion, Vendors & Knowledge**    | 2    | `apps/scraper/**`, `knowledge/**`, `packages/db/src/vector.ts`                                                    | W01           | Feasibility 10%  |
| **W10**   | **Company / Vendor Admin & CRM**          | 2    | `apps/web/src/app/(admin)/**`, `components/admin/**`                                                              | W01, W02      | Feasibility 10%  |
| **W11**   | **Booking & Availability System**         | 2    | `packages/booking/**`, `(admin)/admin/bookings/**`                                                                | W01           | Solution 20%     |
| **W12**   | **Class-Rep Magic Links**                 | 2    | `apps/web/src/app/(rep)/**`, `apps/web/src/lib/links/**`                                                          | W01           | Feasibility 10%  |
| **W13**   | **Whitelabel & Multi-Event Theming**      | 2    | `packages/config/themes/**`, `apps/web/src/lib/whitelabel/**`                                                     | W01, W02      | Solution 20%     |
| **W14**   | **Venue Image Studio (2D + 3D)**          | 3    | `packages/media/**`                                                                                               | W01           | Solution 20%     |
| **W15**   | **Toca Designer + Live Preview**          | 3    | `components/toca/**`, `(class)/toca/**`                                                                           | W01, W14      | Solution 20%     |
| **W16**   | **Multi-Agent Orchestration**             | 3    | `packages/orchestrator/**`                                                                                        | W01, W05      | Tech 15%         |
| **W17**   | **Landing / Marketing Page**              | 4    | `apps/web/src/app/(marketing)/**`                                                                                 | W02           | Pitch 10%        |
| **W18**   | **Testing & QA**                          | 4    | `e2e/**`, `evals/**`, `playwright.config.ts`, `promptfoo.*.yaml`                                                  | W01           | Working demo 25% |
| **W19**   | **Security Hardening**                    | 4    | `apps/web/src/middleware.ts`, `SECURITY.md`, security configs                                                     | W01           | Tech 15%         |
| **W20**   | **Performance, DB Indexes & Persistence** | 4    | `packages/db/drizzle/**` (perf migs), caching, indexes                                                            | W01           | Tech 15%         |
| **W21**   | **Observability & CI/CD Deploy**          | 4    | `.github/**`, `api/health/**`, Vercel config, logging                                                             | W01           | Feasibility 10%  |

**That's 21 (≥ the 16 requested).** Drop any you don't want; the dependency graph still holds.

---

## Part D — Ownership & conflict map (how 21 agents don't collide)

The golden rule from the 10x plan: **two agents never edit the same file.** Files that are
natural shared seams get exactly **one** owner. Everything else is additive (new files/packages).

**The five real seams and their single owners:**

1. **`packages/contracts/**`+`db/schema.ts`** → **W01 only.** Everyone else imports; additions
go through `.context/contract-changes.md` (append-only proposal queue) for the integrator to apply.
2. **`apps/web/src/app/layout.tsx` + navbar** → **W02 only.** All pages render _inside_ this shell;
   other lanes add pages/route-groups, never edit the layout.
3. **`apps/web/src/app/api/chat/route.ts`** → **W05 only** (the agent route seam).
4. **`apps/web/src/middleware.ts`** → **W19 only.** W12 (magic links) needs matcher entries →
   it **proposes** them in `.context/contract-changes.md`; W19 merges them.
5. **`packages/db/drizzle/**` migrations** → numbered by **migration-number allocation\*\* below so
   parallel migrations never collide on the same file name.

**Component-folder namespacing (prevents `components/**`collisions):**`components/nav`+`components/shell`→ W02 ·`components/chat`→ W06 ·`components/admin`→ W10 ·`components/toca`→ W15. No shared`components/utils.ts`; each lane namespaces helpers in its own dir.

**Migration-number allocation (each lane appends its own `NNNN_*.sql`, never edits another's):**
`0001-0009` W01 (core schema) · `0010-0014` W04 (catalog seed tables) · `0015-0019` W09 (vendors/RAG) ·
`0020-0024` W11 (bookings) · `0025-0029` W10 (CRM/projects) · `0030-0034` W12 (rep tokens) ·
`0035-0039` W13 (tenants/whitelabel) · `0040-0049` W20 (indexes/perf). Use the next free number
in your band; if W01 hasn't landed your base tables yet, code against the proposed schema in your brief.

**New packages (purely additive — `pnpm-workspace.yaml` globs `packages/*`, no shared edit):**
`packages/booking` (W11) · `packages/media` (W14) · `packages/orchestrator` (W16).

**Dependency graph (merge in this order each integration window):**

```
W01 ─┬─> W03 ─┐
     ├─> W04 ─┼─> W05 ─> W06 ─> W07
     ├─> W08  │           │
     ├─> W02 ─┴───────────┘ (shell)
     ├─> W09        ├─> W11 ─┐
     ├─> W10 <──────┘        │
     ├─> W12  W13  W14 ─> W15│
     ├─> W16 (needs W05)     │
     └─> W17 W18 W19 W20 W21 ┘
Foundation (W01,W02) FIRST → then everything fans out → integrate B-order:
catalog/engine → agent → UI → everything else.
```

---

## Part E — Run strategy (overnight, in Conductor)

**Step 1 — land Foundation first (tonight, ~1–2h, supervised).** Spawn **W01** and **W02**,
let them run, review the diffs, **merge to `main`.** This freezes the contract + schema + the
app shell/navbar that the other 19 build against. Doing this first is what makes the rest
collision-free. (If you'd rather not gate: kick everything off now — each non-foundation brief
tells the agent to code against the _proposed_ types in its brief and stub, then rebase after
W01/W02 land. More merge work, but fully parallel.)

**Step 2 — fan out the rest in parallel (overnight).** Spawn W03–W21 as separate Conductor
workspaces. Each opens its PR to `main` (or a staging `integration` branch). They run unattended.

**Step 3 — integrate by dependency order (morning).** Pull PRs in B-order
(catalog/engine → agent → UI → admin/booking/media → hardening), run `pnpm verify` (the golden
pricing tests are the gate that catches cross-lane price drift), promote green.

**Spawning a workspace in Conductor:** new workspace off `main` → paste that brief's **Initial
prompt** verbatim → let it run its **workflow**. `conductor.json` already boots each on its own
port (`runScriptMode: concurrent`), so dev servers never clash. `.env.local` is copied via
`.worktreeinclude` — confirm Neon + provider keys are present (`pnpm doctor`).

**Concurrency reality check.** The 10x plan caps _human-supervised_ lanes at 3–4 because you're
the integration bottleneck. Running 19 overnight is fine **if** they only open PRs (don't
auto-merge) and you integrate in the morning. Treat unreviewed agent PRs as proposals, not truth.

---

## Part F — Conventions every workspace follows

Each brief embeds these, but the canonical version is here.

**Hard rules (anti-merge-hell):**

- Read `CLAUDE.md`, `ARCHITECTURE.md`, `.context/ownership.md`, your brief, and this master plan first.
- **You own ONLY your listed dirs.** Do not edit another lane's files. Do not touch
  `packages/contracts` — if you need a type/schema change, append a proposal to
  `.context/contract-changes.md` and code against it as a local type until it lands.
- **The app already exists — do NOT scaffold** (`create-next-app`, `shadcn init`). Do not
  re-run `pnpm install` for new deps casually; add to your package's `package.json` and note it.
- **Money is integer bani. `packages/core` is the ONLY place prices compute.** Never do
  arithmetic on money in the model, the UI, the agent, or the DB — render from `BookingSummary`.
- Import only `@venue/contracts` + your lane's dir + declared deps.

**Workflow (the loop each agent runs):**

1. **Orient** — read the docs above; restate your scope + owned dirs in one paragraph.
2. **Plan** — write a focused implementation plan to `docs/superpowers/specs/<wnn>-plan.md`.
3. **Review the plan** — run `/autoplan docs/superpowers/specs/<wnn>-plan.md` (auto-decided
   CEO/Design/Eng/DX review). Apply the approved decisions.
4. **Build with TDD** — tests first where it's logic (engine, booking, tools); for UI, build
   against fixtures. Keep `pnpm verify` green.
5. **Verify** — `pnpm verify` (typecheck + lint + golden tests) + your lane's tests. For UI,
   `/qa` the surface. Show evidence, don't claim.
6. **Ship** — `/ship` to open a PR to `main` with a clear title, the rubric tie-in, and any
   `.context/contract-changes.md` proposals called out for the integrator.

**Definition of done (every lane):** `pnpm verify` green · scope delivered · only owned files
changed (or contract changes proposed, not applied) · PR open with demo notes.

---

## Appendix — the canonical numbers (so lanes don't re-derive them)

- VAT 21% embedded; EUR display rate 5.0; rounding = ROUND_HALF_UP via integer math (`roundBani`).
- Thresholds: **live band INCLUDED ≥150 grads**, **national artist INCLUDED ≥200**, afterparty +min 50 RON/grad.
- Artist economics: `artistCostPerGrad = roundBani(feeEUR × eurRon / classSize)` (+ logistics buffer).
  Worked: €7,500 ÷ 150 = 250 RON/grad ✓; INNA €22,000 ÷ 200 = 550 RON/grad.
- Golden class case **GC-R1**: liceu, EXPERT outdoor, 150 grads, 560 RON/person banquet, afterparty →
  **150,000 RON = 1,000 RON/grad**; + Antonia (€7,500) → **187,500 RON (1,250/grad)**.
- Brand: Apogee · Ink `#0B1020` · Violet `#5B4BE6` · Gold `#FFC15E` · Coral `#FF6B6B` ·
  Playfair Display / Inter / JetBrains Mono. Full kit in `brand/`.

```

```
