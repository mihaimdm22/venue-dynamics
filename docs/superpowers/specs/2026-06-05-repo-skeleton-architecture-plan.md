<!-- /autoplan target plan — repo skeleton & architecture for the Graduation Concierge build -->

# Repo Skeleton & Architecture Plan — Venue Dynamics / Graduation Concierge

**Status:** rough plan in → /autoplan review → reviewed plan out.
**Parent:** product plan at `docs/superpowers/specs/2026-06-05-graduation-concierge-10x-plan.md` (real catalog v2 + Track-2 rubric).
**Goal of THIS plan:** stand up the repo skeleton (structure, linter, tooling, DB, RAG, deploy) for a 3-part product, mirroring the user's reference repos, ready for the 4 Conductor lanes to build in parallel.

---

## 1. What the user asked for

Three parts:

1. **Scraper** — ingest vendors, event locations, singers/artists, and catalog components.
2. **Star Global admin** — where Star Global manages offers and operates the concierge chatbot.
3. **Class manager** — where the representative of a specific school class builds their package.

Plus: set up the repo + linter + tooling to **industry-standard best practices**, **React**, "the same as the repos I'm providing," a **RAG system**, a **Neon** database, deployed on **Vercel**.

Reference repos: `basetool-ai/sussur` and `basetool-ai/basetool.ai`.

---

## 2. What we mirror from the reference repos (analyzed)

- **`basetool.ai`** (Next.js web pattern): **Next 15 App Router**, TypeScript, **next-intl** (i18n EN/RO), next-themes, Tailwind v4, MDX, Vercel analytics/speed-insights, ESLint flat config + `eslint-config-next`, Prettier (+ organize-imports + tailwind), **husky + lint-staged + commitlint**, **Vitest + Playwright**, `verify` script (typecheck+lint+test). pnpm.
- **`sussur`** (AI/quality gold standard): **AI SDK** (`ai` + `@ai-sdk/openai-compatible` + `@openrouter/ai-sdk-provider`), **Drizzle ORM** + drizzle-zod + drizzle-kit, **RAG** (sussur uses LanceDB locally → we use **Neon pgvector** for web), zod + react-hook-form + zustand, shadcn/ui + radix + tailwind, sonner, **promptfoo evals** (`eval:*` scripts + `promptfoo.*.yaml`), Storybook, Playwright + axe a11y, **heavy ESLint** (security, jsx-a11y, no-unsanitized, simple-import-sort, unused-imports, promise, regexp), pino logging, **`conductor.json`**, **CLAUDE.md / DESIGN.md / ARCHITECTURE.md / TODOS.md**, `knowledge/` (RAG sources) + `evals/`, versioned prompt registry, model health/backoff + provider fallback.

**Adaptation:** sussur is Electron + local SQLite + LanceDB (local-first). We are **web + Vercel + Neon Postgres + pgvector**. So we keep sussur's _AI/quality/eval/Drizzle_ patterns and basetool.ai's _Next.js/i18n_ patterns, swapping the persistence + vector layers for the serverless cloud equivalents.

---

## 3. Premises / decisions to confirm (the contentious calls)

> These are the architecture forks. Recommended answers in **bold**; the review + premise gate resolves them.

- **P1 — Monorepo (pnpm workspaces + Turborepo).** Recommend **YES** — the "3 parts" + shared types/engine map cleanly to packages, and packages = the 4 Conductor lane ownership boundaries. Alternative: single Next app + a scripts dir (simpler, less separation).
- **P2 — One web app (role-gated areas) vs two apps.** Recommend **ONE `apps/web`** with route groups `(admin)`, `(class)`, `(chat)`, `(marketing)` and role-based access — one Vercel deploy, shared session/session, far faster for 48h. The user described admin and class-manager as separate "components"; they remain separate _areas_, not separate deployments. Alternative: `apps/admin` + `apps/class` (true separation, 2 deploys, more setup).
- **P3 — Scraper scope.** Recommend **ingestion-first**: a one-shot + scheduled `apps/scraper` that seeds Neon + builds RAG embeddings from (a) the 5 provided Star Global PDFs and (b) a small set of curated vendor/venue/artist sources — with **live web scraping deferred** to post-hackathon (anti-bot + fragility = 48h trap). Alternative: build live scrapers now (high risk).
- **P4 — RAG store.** Recommend **Neon pgvector** (one database, Vercel-native, `drizzle-orm` + `pgvector`), embeddings via AI SDK. Alternative: separate vector DB (LanceDB/Pinecone/Upstash) = extra infra.
- **P5 — Auth.** Recommend **minimal for the demo**: Clerk (Vercel Marketplace, free tier) OR a lightweight env-gated/password login, with `(admin)` vs `(class)` role separation. Alternative: full NextAuth + org/role model (more time).
- **P6 — DB.** **Neon Postgres + Drizzle** (confirmed by user). Money stored as integer **bani** (from the product plan).

---

## 4. Recommended monorepo layout

```
venue-dynamics/
├── apps/
│   ├── web/                      # Next.js 15 App Router (Vercel) — the product
│   │   ├── app/
│   │   │   ├── (marketing)/      # optional landing
│   │   │   ├── (admin)/          # Star Global: catalog/offer mgmt, bookings, chatbot config  [Lane C/Star Global]
│   │   │   ├── (class)/          # class manager: build the promotion package via concierge
│   │   │   ├── (chat)/           # concierge chat UI
│   │   │   ├── order/[id]/       # shareable class plan (read-only, ?lang=ro|en)
│   │   │   └── api/chat/route.ts # streaming agent endpoint                                  [Lane B owns]
│   │   ├── components/           # app-specific UI
│   │   └── messages/             # next-intl en.json / ro.json
│   └── scraper/                  # ingestion worker (tsx) — vendors/venues/artists + PDF→RAG  [Lane D]
├── packages/
│   ├── contracts/                # FROZEN shared types + tool Zod schemas (Sku, Money, Cart, BookingSummary)
│   ├── core/                     # deterministic pricing/rules engine (pure, unit-tested)     [Lane A]
│   ├── catalog/                  # canonical real catalog v2 (seed data) + Zod                [Lane A]
│   ├── db/                       # Drizzle schema + Neon client + migrations (incl. pgvector) [Lane A]
│   ├── ai/                       # AI SDK agent, tools (call core), RAG retrieval, prompts     [Lane B]
│   ├── ui/                       # shared shadcn/ui components + theme
│   └── config/                   # shared eslint / tsconfig / tailwind / prettier
├── evals/                        # promptfoo configs (tool-selection, conversation, pricing)
├── knowledge/                    # RAG source docs (the 5 Star Global PDFs, extracted text)
├── docs/                         # ARCHITECTURE.md + the product plan + this plan
├── e2e/                          # Playwright specs
├── conductor.json  CLAUDE.md  DESIGN.md  TODOS.md  ARCHITECTURE.md
├── turbo.json  pnpm-workspace.yaml  .env.example  .nvmrc  .npmrc
├── eslint.config.mjs  .prettierrc.json  commitlint.config.mjs  .husky/
└── vitest.config.ts  playwright.config.ts  drizzle.config.ts
```

**Lane mapping (from the product plan):** Lane A = `core` + `catalog` + `db`; Lane B = `ai` + `app/api/chat`; Lane C = `app/(admin|class|chat)` UI + `ui` + `order/[id]`; Lane D = i18n (`messages`) + `apps/scraper` + `knowledge` + docs/demo. `packages/contracts` is the frozen interface every lane imports.

---

## 5. Stack (versions are illustrative — pin latest stable at scaffold time)

| Layer         | Choice                                                                                                                                                                                  |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Runtime / PM  | Node 22+, **pnpm 10**, **Turborepo**                                                                                                                                                    |
| Web framework | **Next.js 15 App Router**, React 19, TypeScript 6                                                                                                                                       |
| Styling / UI  | **Tailwind v4**, **shadcn/ui** + radix-ui, lucide/phosphor, sonner                                                                                                                      |
| Forms / state | **zod**, react-hook-form (+ @hookform/resolvers), **zustand**                                                                                                                           |
| i18n          | **next-intl** (EN/RO; matches product plan multilingual)                                                                                                                                |
| DB / ORM      | **Neon Postgres** + **Drizzle ORM** (`drizzle-orm/neon-http`, `@neondatabase/serverless`) + drizzle-kit + drizzle-zod                                                                   |
| RAG           | **pgvector** on Neon; embeddings + retrieval via **AI SDK**                                                                                                                             |
| AI            | **AI SDK (`ai`)** + provider factory (AI Gateway / LLMok openai-compatible / openrouter), tool calling, streaming, `Output.object`                                                      |
| Pricing       | **`packages/core`** pure TS, integer bani, R1–R13 + per-grad/threshold rules                                                                                                            |
| Tooling       | ESLint flat (next + security + jsx-a11y + no-unsanitized + simple-import-sort + unused-imports + promise), Prettier (+tailwind +organize-imports), **husky + lint-staged + commitlint** |
| Tests         | **Vitest** (unit, incl. golden pricing snapshots), **Playwright** (e2e + axe a11y), **promptfoo** (LLM evals)                                                                           |
| Observability | pino logging; Vercel analytics/speed-insights                                                                                                                                           |
| Deploy        | **Vercel** (apps/web); scraper as Vercel Cron or a `pnpm` script/CI job                                                                                                                 |

---

## 6. Data model (Neon / Drizzle) — first cut

`packages/db/schema.ts` (Postgres):

- **catalog**: `items`, `bundles`, `packages` (BASE/EXPERT/VIP), `extras`, `venues`, `artists` (fee_eur, rider), `photo_locations` (conditions/min spend), `discount_rules`, `thresholds` — money in integer **bani**, EN/RO labels.
- **vendors** (scraped sources), `ingestion_runs`.
- **schools** / **classes** (promotion): level, headcount, ceremony date, locale.
- **bookings** (= a class plan): `booking_lines`, `status`, `booking_ref`, `total_bani`, `locale`, persisted **engine state** so `/order/[id]` renders from truth.
- **rag_chunks**: `content`, `embedding vector(N)`, `source`, `metadata` (pgvector index).
- **users** / roles (admin vs class-manager) — minimal.

`packages/core` consumes `catalog` + a `Cart` and returns a `BookingSummary` (the deterministic engine). The DB never computes prices; it stores engine output.

---

## 7. RAG pipeline

1. **Ingest** (`apps/scraper`): parse the 5 Star Global PDFs (already extracted) + curated vendor/venue/artist data → normalize → write to `catalog`/`vendors` tables AND chunk → embed → `rag_chunks` (pgvector).
2. **Retrieve** (`packages/ai`): the concierge tool `searchKnowledge(query)` does a pgvector similarity query, grounding answers about offers/venues/artists/locations in real data (no hallucination).
3. The **pricing/rules** stay deterministic in `core` (RAG informs _conversation/grounding_, never prices).

---

## 8. Tooling & CI (industry standard)

- **`pnpm verify`** = `turbo typecheck lint test` (mirrors basetool's `verify`).
- **husky**: pre-commit → lint-staged (eslint --fix + prettier on staged); commit-msg → commitlint (conventional commits).
- **Turborepo** pipeline: `build`, `dev`, `lint`, `typecheck`, `test`, `test:e2e`, `db:generate`, `db:migrate`, `db:push`, `db:studio`, `db:seed`, `eval`, `embed-knowledge`.
- **GitHub Actions**: install → `verify` → build; Vercel preview deploy per PR.
- **`packages/config`**: one ESLint flat config + base tsconfig + tailwind preset shared across apps/packages (single source of lint truth).
- **Golden tests**: `packages/core` ships the GC-1 / GC-R1 pricing snapshots from the product plan as the rubric-#4 / "Working demo correctness" guarantee.

---

## 9. Conductor + lanes

- `conductor.json`: `{ scripts: { setup: "pnpm install && pnpm db:migrate", run: "pnpm dev" } }` so each workspace boots its own dev server. (Neon: each Conductor workspace uses a **Neon branch** for DB isolation, or a shared dev DB — decision.)
- `.context/` carries `ownership.md`, `contract.md`, `integration-log.md`, `decisions.md`.
- **Contract-first**: land `packages/contracts` + `packages/db` schema + scaffold on `main` BEFORE fanning out the 4 lanes.

---

## 10. Scope ladder for the skeleton (what "done" means)

- **Floor (this autoplan's deliverable):** monorepo boots; `pnpm install && pnpm verify` green; `apps/web` renders a shell with `(admin)`/`(class)`/`(chat)` routes + a stub `/api/chat`; `packages/{contracts,core,catalog,db}` compile with stubs + one passing pricing golden test; Drizzle connects to Neon + a migration with `rag_chunks` pgvector; ESLint/Prettier/husky/commitlint/Vitest/Playwright wired; `conductor.json` + docs; Vercel-ready.
- **Target:** seed real catalog v2; concierge chat end-to-end (LLM proposes → core disposes → live cart); scraper ingests the PDFs → RAG; EN/RO.
- **Ceiling:** live vendor scraping, artist-economics UI, shareable class plan + QR, admin offer editor.

---

## 11. Open questions for the gate

1. P2: one role-gated `apps/web` vs separate `apps/admin` + `apps/class`?
2. P3: scraper = ingestion/seed now + live scraping later, or live scraping now?
3. P5: auth = Clerk vs minimal env/password vs NextAuth?
4. Neon isolation per Conductor workspace: Neon branch-per-workspace vs shared dev DB?
5. Storybook + size-limit: include now or defer (time)?
6. Do we scaffold the skeleton in THIS repo (`venue-dynamics`) on a fresh branch, converting the current single-folder into the monorepo layout?

---

## /autoplan Review Report

**Voices:** CEO, Eng/architecture, Design/UX, DX — independent Claude subagents (parallel). **Codex: `[unavailable — auth expired]`** (`codex login` to re-enable). Mode: `[subagent-only]`.

### Consensus table

| Dimension                            | CEO            | Eng                       | Design             | DX                           | Consensus                                                                 |
| ------------------------------------ | -------------- | ------------------------- | ------------------ | ---------------------------- | ------------------------------------------------------------------------- |
| 3-part scope right for a 42h demo?   | NO (cut)       | partial                   | n/a                | NO                           | **DISAGREE w/ plan — depends on demo-vs-product intent (User Challenge)** |
| One web app (role-gated) vs two      | YES one        | YES one                   | YES one            | —                            | **CONFIRMED: one app**                                                    |
| Monorepo + Turborepo (P1)            | NO (folders)   | conditional (≤5 pkgs)     | —                  | REJECT for floor             | **DISAGREE: trim hard or use folders**                                    |
| Scraper live vs ingestion (P3)       | drop, use seed | ingestion, off-path       | no UI              | ingestion, off-path          | **CONFIRMED: ingestion-only, off critical path**                          |
| pgvector RAG (P4)                    | cut            | yes w/ caveats            | —                  | off-path                     | **DISAGREE: not needed for floor; if kept, freeze embed dim/model**       |
| Neon + Drizzle for the demo (P6)     | NO (in-memory) | YES (serverless needs it) | —                  | opt-in, not in setup         | **DISAGREE (the CEO↔Eng conflict) → see decision**                        |
| Contract-first + enforced boundaries | yes (headline) | yes (import rules)        | shared summary cmp | yes (write ownership.md now) | **CONFIRMED: highest-leverage idea**                                      |

### Top cross-cutting findings

- **[CRITICAL] The skeleton contradicts the parent product plan** (D6 single-app/`src/lib` folders, D8 in-memory store, "no agent runs install," zero-setup port-isolated parallelism). All four reviewers flagged that it re-expands scope the product plan deliberately locked, toward infra that scores ~0 on the 25% "working demo" line.
- **[CRITICAL] Neon driver is not a detail** (Eng): `neon-http` has **no transactions** and is flaky for `drizzle-kit migrate`. Booking writes (booking + N lines) want a transaction. Split: `neon-http` for serverless reads; **`postgres-js`/`neon-serverless` (WebSocket) for transactional writes + migrations**. `packages/db` must expose `transaction()` from day one or three dependent lanes build against the wrong API.
- **[CRITICAL] Serverless statelessness vs multi-turn cart + shareable `/order/[id]`** (Eng): on Vercel each `/api/chat` call is an isolated lambda — there is **no shared in-memory cart**. Either run the demo on a single long-lived `next dev` (parent plan D8) OR persist cart/booking state in Neon from turn 1. In-memory + serverless is silently broken.
- **[CRITICAL] Chat/cart state machine must be first-class skeleton** (Design): empty/streaming/tool-thinking/optimistic-mutation/budget-swap/rule-block/confirm/confirmed — stub the _data_, never the _states_, or the demo looks broken at the exact moment judges watch.
- **[HIGH] Don't copy sussur's tooling wholesale** (Eng/DX): it's Electron/Vite/native (`electron-rebuild`, `tsconfig.{node,web,storybook}`, `eslint-config-electron-toolkit` base, `react-refresh`) — several break `pnpm install` on a Next/Vercel repo. Take the _rule list_, rebuild on `eslint-config-next` flat (basetool.ai's base).
- **[HIGH] pgvector embedding dimension is a frozen contract** (Eng): `vector(N)` must match the embedding model; a provider-agnostic factory that swaps embedding models invalidates every stored vector. Freeze `EMBED_MODEL`/`EMBED_DIM` in `packages/contracts`; hand-write `CREATE EXTENSION vector` + HNSW index in migration 0001.
- **[HIGH] `middleware.ts` is the single most contended file** (Eng): auth + i18n + route-group gating all want it → merge hell across parallel agents. Pick auth now, write middleware once, freeze it.
- **[HIGH] pgvector RAG / scraper / admin CRUD are off the winning-demo path** (CEO/DX): the differentiator is "assembles the RIGHT package through conversation" delivered by the deterministic engine + `z.enum` tools (the model can't invent an item, so RAG grounds little). Keep them behind a green chat turn.
- **[HIGH] Missing DX essentials both plans lack** (DX): env validation (`src/env.ts` zod, fail-fast), a `pnpm doctor` preflight, enforced import boundaries (`import/no-restricted-paths`), and `.context/ownership.md` **written in the floor commit** (not a TODO).
- **[MEDIUM] Defer the heavy toolchain** (Eng/DX): Storybook, commitlint (blocks agent commits), Playwright+axe, promptfoo (11 yaml in sussur = months of accretion), multi-job CI. **Floor keeps:** ESLint+Prettier, **Vitest golden pricing snapshots (the rubric-#4 gate)**, typecheck, `verify`.
- **[MEDIUM] Shared `<ClassPlanSummary>` component** (Design): the in-chat confirmed state and `/order/[id]` share page must render from one component/snapshot or the QR wow reveals an inconsistent artifact.

### The de-risked recommended architecture (synthesis)

Keep what the user explicitly asked for (Neon, the conceptual 3 parts, a monorepo, mirror the reference repos) **but** apply every de-risk: **one** Next app (role-gated `(admin)/(class)/(chat)` + `order/[id]`); a **lean monorepo (~5 packages: contracts/core/catalog/db/ai + ui + config)** with the **scraper folded into `scripts/ingest`** and **off the floor critical path**; **Neon + Drizzle with the correct driver split** and `transaction()` exposed; **pgvector behind a frozen `EMBED_DIM` contract, off-floor**; **catalog seeded as typed data** (not a DB ingestion job) for the floor; **minimal auth, single frozen middleware**; **floor toolchain = ESLint/Prettier/Vitest(golden)/typecheck/verify + env validation + doctor + enforced import boundaries + ownership.md**; defer Storybook/commitlint/Playwright+axe/promptfoo/heavy-CI. State lives in Neon from turn 1 (fixes serverless statelessness + makes `/order/[id]` durable) **or** the demo runs on a single long-lived `next dev` — decide below.

### Decision audit trail

| #   | Decision                                                                       | Class              | Verdict                                                                     |
| --- | ------------------------------------------------------------------------------ | ------------------ | --------------------------------------------------------------------------- |
| 1   | One web app, role-gated (P2)                                                   | Mechanical         | **Confirmed (4/4)** — one Vercel deploy, shared session + summary component |
| 2   | Scraper = ingestion-only, off critical path (P3)                               | Mechanical         | **Confirmed** — live scraping deferred to post-event                        |
| 3   | Floor toolchain trimmed; defer Storybook/commitlint/promptfoo/Playwright       | Mechanical         | **Auto: defer** (P5 explicit, P3 pragmatic)                                 |
| 4   | Add env validation + `doctor` + import boundaries + write `ownership.md`       | Mechanical         | **Auto: include** (both plans missed it)                                    |
| 5   | Neon driver split (http reads / ws writes+migrations), expose `transaction()`  | Mechanical         | **Auto: include** (correctness, blocks 3 lanes otherwise)                   |
| 6   | Freeze `EMBED_MODEL`/`EMBED_DIM` in contracts; hand-write pgvector migration   | Mechanical         | **Auto: include** if RAG kept                                               |
| 7   | Monorepo depth (7-pkg+2-app vs lean ~5-pkg vs folders) (P1)                    | **Taste**          | Surfaced at gate — recommend lean ~5-pkg                                    |
| 8   | Persistence for the demo: Neon-from-turn-1 vs in-memory+long-lived dev (P6/D8) | **Taste**          | Surfaced at gate — recommend Neon (user wants it; fixes statelessness)      |
| 9   | **Demo-lean vs real-product vs hybrid scope**                                  | **USER CHALLENGE** | Surfaced at gate — recommend hybrid (de-risked)                             |

**User Challenge:** the reviewers (optimizing for the Sunday demo) say cut scraper/RAG/admin/Turborepo; **you explicitly asked for them** and said "we are also willing to do [more]," and the reference repos are real products. If you're building the **real product** (to win the adoption + "first client" prize and actually ship to Star Global), the fuller architecture is right. If you're optimizing purely for the **48h demo score**, lean wins. Your context (which goal) decides — surfaced below, not auto-decided.
