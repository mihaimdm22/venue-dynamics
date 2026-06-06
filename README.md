<div align="center">

# Apogee — Graduation Concierge

**Conversational booking for academic celebrations.**
A chat-first concierge that turns "we're 180 students graduating in June, budget ~250 RON each" into a priced, confirmable class plan — with every number computed by a deterministic engine, never the model.

Built for **Hack A Ton 2026** by **Venew Dynamics**, on real **Star Global Academic** catalog data.

[![CI](https://github.com/mihaimdm22/venue-dynamics/actions/workflows/ci.yml/badge.svg)](https://github.com/mihaimdm22/venue-dynamics/actions/workflows/ci.yml)
[![CodeQL](https://github.com/mihaimdm22/venue-dynamics/actions/workflows/codeql.yml/badge.svg)](https://github.com/mihaimdm22/venue-dynamics/actions/workflows/codeql.yml)
![Node](https://img.shields.io/badge/node-%3E%3D22-3c873a)
![pnpm](https://img.shields.io/badge/pnpm-%3E%3D10-f69220)
![Next.js](https://img.shields.io/badge/Next.js-16-000000)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)
![Status](https://img.shields.io/badge/status-skeleton%20v0.1.0-orange)

</div>

---

## Table of contents

- [What this is](#what-this-is)
- [The core idea: LLM proposes, the engine disposes](#the-core-idea-llm-proposes-the-engine-disposes)
- [Features](#features)
- [Screens](#screens)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Getting started](#getting-started)
- [Configuration](#configuration)
- [Project structure](#project-structure)
- [Scripts](#scripts)
- [Domain model](#domain-model)
- [Database](#database)
- [Testing](#testing)
- [Code quality & conventions](#code-quality--conventions)
- [CI/CD & security](#cicd--security)
- [Internationalization](#internationalization)
- [Project status & roadmap](#project-status--roadmap)
- [Contributing](#contributing)
- [License](#license)
- [Credits](#credits)

---

## What this is

Booking a graduation is a mess of PDFs, WhatsApp threads, and "which package was that again?" **Apogee's Graduation Concierge** replaces the back-and-forth with one conversation. A class representative describes their cohort and budget; the concierge proposes packages, photo and album options, an optional banquet, and personalized caps — adjusting live as they swap things in and out — and ends with a shareable, confirmed plan and a QR code.

The hard constraint that shapes the whole codebase: **money is never hallucinated.** The language model decides _what_ to put in the cart by selecting catalog SKUs through typed tools. A pure TypeScript engine in [`packages/core`](packages/core) decides _what it costs_. Every price, total, VAT split, and per-graduate figure comes from that engine and nowhere else.

> This repository is the **monorepo skeleton (v0.1.0)**. The pricing engine, contracts, database schema, i18n, brand system, and tooling are real and tested. The concierge endpoint currently ships a deterministic keyword parser as a stand-in for the live AI agent — see [Project status & roadmap](#project-status--roadmap).

---

## The core idea: LLM proposes, the engine disposes

```mermaid
flowchart LR
    U([Class rep]) -->|"180 students,<br/>~250 RON each"| API[/api/chat/]
    API -->|cart + message| AGENT[AI agent<br/>packages/ai]
    AGENT -->|"addItem / setClassSize /<br/>setBudget (typed tools)"| ENGINE[Pricing engine<br/>packages/core]
    CAT[(Catalog<br/>packages/catalog)] --> ENGINE
    ENGINE -->|"BookingSummary<br/>totals · VAT · per-graduate"| API
    API -->|reply + live cart| UI[Concierge UI<br/>+ live plan card]
    UI -->|confirm| ORDER[/order/:id<br/>shareable + QR/]
```

The model can only ever **select** from the catalog (`addItem({ sku, qty })`, `setClassSize`, `setOutdoor`, `setBudget`, `removeItem`). It cannot invent a SKU or a number. The engine resolves prices from the catalog, applies rules (minimum participants, VAT-inclusive totals, threshold unlocks), and returns a typed `BookingSummary`. The same engine output renders the in-chat cart, the confirmed plan, and the share page — one source of truth.

---

## Features

- **Conversational planning** — describe the cohort and budget in natural language (EN/RO); the cart updates as you talk.
- **Deterministic pricing** — integer-`bani` math, VAT-inclusive totals, per-graduate breakdown, golden-tested in [`packages/core`](packages/core/src/engine.test.ts). Zero floating-point money.
- **Rule enforcement & coaching** — minimum-participant rules block invalid selections with a localized explanation instead of a silent failure.
- **Real catalog** — 2025 Star Global Academic packages, add-ons, albums, banquet, and personalized caps, with threshold auto-unlocks (live band at 150 graduates, national artist at 200).
- **Shareable confirmed plan** — `/order/[id]` renders the booking from a stored engine snapshot, ready to share with a QR code.
- **Bilingual** — EN/RO via `next-intl`, with Romanian number formatting (`Intl.NumberFormat('ro-RO')`).
- **RAG-ready** — Neon + `pgvector` schema and ingestion app wired for retrieval over the real offer documents in [`knowledge/`](knowledge).
- **Production-grade scaffolding** — strict TypeScript, security/a11y linting, secret scanning, CodeQL, Dependabot, env validation, and a one-command preflight (`pnpm doctor`).
- **Complete brand system** — logos, color/type tokens, favicons, and a press/media kit under [`brand/`](brand).

---

## Screens

| Route         | Group         | What it does                                                                                          |
| ------------- | ------------- | ----------------------------------------------------------------------------------------------------- |
| `/`           | `(marketing)` | Landing entry point.                                                                                  |
| `/concierge`  | `(class)`     | The chat + live class-plan cart. The product's center of gravity.                                     |
| `/order/[id]` | —             | Confirmed, shareable plan with QR. Renders from the stored engine summary.                            |
| `/admin`      | `(admin)`     | Minimal bookings table, gated by `APP_PASSWORD` (returns `401` when unset/incorrect).                 |
| `/api/chat`   | —             | The concierge endpoint: validates input, drives the engine, returns `{ reply, summary, violations }`. |

> No screenshots yet — the UI is at skeleton stage. Run the app locally to see the live concierge (see [Getting started](#getting-started)).

---

## Tech stack

| Layer     | Choice                                                                   |
| --------- | ------------------------------------------------------------------------ |
| Framework | **Next.js 16** (App Router) · **React 19**                               |
| Language  | **TypeScript** (strict), **Zod 4** for all I/O validation                |
| Styling   | **Tailwind CSS v4** + shared preset, Apogee design tokens                |
| AI        | **AI SDK** (provider-agnostic), OpenAI-compatible endpoint (LLMok)       |
| Data      | **Neon Postgres** + **Drizzle ORM** + **pgvector** (RAG)                 |
| i18n      | **next-intl** (EN/RO)                                                    |
| Logging   | **pino**                                                                 |
| Monorepo  | **pnpm** workspaces + **Turborepo**                                      |
| Tooling   | ESLint (flat) · Prettier · Vitest · Husky · commitlint · knip · syncpack |
| Runtime   | **Node ≥ 22**, **pnpm ≥ 10** (`pnpm@10.33.0`)                            |

---

## Architecture

**Principle:** _LLM proposes, deterministic code disposes._ The model selects catalog SKUs through typed tools; [`packages/core`](packages/core) owns every price (integer `bani`). Nothing numeric is hallucinated.

```
apps/
  web      ── Next.js: (marketing) / (class)/concierge / (admin)/admin / order/[id] / api/chat
  scraper  ── ingestion → Neon + rag_chunks (off the demo critical path)

packages/
  contracts ── FROZEN types + tool Zod schemas + EMBED_DIM      (imports nothing)
  core      ── pure pricing/rules engine                        (imports contracts, catalog)
  catalog   ── real Star Global catalog v2 (seed)               (imports contracts)
  db        ── Drizzle schema + Neon driver split + pgvector    (imports contracts)
  ai        ── agent prompt + tools (call core) + RAG           (imports contracts, core, catalog)
  ui        ── shared ClassPlanSummary + cn                      (imports contracts)
  config    ── shared ESLint + Tailwind preset
```

**Import boundaries are enforced.** Each package imports only `@venue/contracts`, its own directory, and its declared dependencies (above). `packages/contracts` imports nothing and is the single shared vocabulary.

**Driver split:** `db()` uses `neon-http` for fast serverless reads; `txDb()` uses a `neon-serverless` Pool for transactional writes; migrations run against `DATABASE_URL_UNPOOLED`. The demo can also run entirely on a single long-lived `next dev` using the in-memory store in [`apps/web/src/lib/store.ts`](apps/web/src/lib/store.ts), no database required.

See [`ARCHITECTURE.md`](ARCHITECTURE.md) for the full rationale and [`DESIGN.md`](DESIGN.md) for the UI state machine.

---

## Getting started

### Prerequisites

- **Node ≥ 22** (CI runs on Node 24) — an `.nvmrc` is provided.
- **pnpm ≥ 10** — this repo is pnpm-only (`only-allow` blocks npm/yarn).
- _(Optional)_ A **Neon** Postgres database and an **AI provider** key — only needed once you wire the database/LLM. The concierge runs against the in-memory store without them.

### Install & run

```bash
pnpm install
cp .env.example .env.local        # fill in when wiring DB/LLM (see Configuration)
pnpm verify                       # typecheck + lint + golden pricing test
pnpm doctor                       # environment preflight
pnpm --filter @venue/web dev      # http://localhost:3000  → /concierge, /admin
```

`pnpm dev` runs every app's dev task through Turborepo; use the `--filter` form above to run just the web app.

### Database (optional, for persistence + RAG)

```bash
pnpm db:generate                  # generate Drizzle migration from schema
pnpm db:migrate                   # apply migrations (uses DATABASE_URL_UNPOOLED)
pnpm db:seed                      # seed catalog/sample data
pnpm db:studio                    # open Drizzle Studio
```

---

## Configuration

Copy [`.env.example`](.env.example) to `.env.local` and fill in what you need. The app validates env at startup ([`apps/web/src/env.ts`](apps/web/src/env.ts)) and fails fast with a clear message if something required is missing.

| Variable                     | Required        | Purpose                                                                                                                                            |
| ---------------------------- | --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`               | For persistence | Pooled Neon connection (app reads + transactional writes).                                                                                         |
| `DATABASE_URL_UNPOOLED`      | For migrations  | Direct Neon connection used by `drizzle-kit`.                                                                                                      |
| `AI_PROVIDER`                | For live agent  | Provider id (e.g. `openai-compatible`).                                                                                                            |
| `OPENAI_API_KEY`             | For live agent  | API key for the OpenAI-compatible provider.                                                                                                        |
| `OPENAI_BASE_URL`            | For live agent  | Provider base URL (default: LLMok, `https://api.llmok.app/v1`).                                                                                    |
| `AI_GATEWAY_API_KEY`         | Optional        | AI Gateway key, if routing through a gateway.                                                                                                      |
| `EMBEDDING_API_KEY`          | For RAG         | Embeddings key. Model/dim are **frozen** in `contracts` (`text-embedding-3-small`, 1536).                                                          |
| `APP_PASSWORD`               | For admin       | Minimal demo auth for `/admin`.                                                                                                                    |
| `NEXT_PUBLIC_DEFAULT_LOCALE` | Optional        | Default UI locale (`en` or `ro`).                                                                                                                  |
| `NEXT_PUBLIC_SITE_URL`       | For deploys     | Canonical public origin for absolute OG/social/canonical URLs (`metadataBase`). Falls back to the production domain (`https://www.sussur.online`). |

> **Never commit secrets.** `.env.local` is gitignored, `gitleaks` runs in CI, and `eslint-plugin-no-secrets` lints the source.

---

## Project structure

```
.
├── apps/
│   ├── web/                  # Next.js app (concierge, admin, order, api/chat)
│   └── scraper/              # knowledge ingestion + embedding
├── packages/
│   ├── contracts/            # FROZEN shared types + tool schemas
│   ├── core/                 # pricing/rules engine (+ golden tests)
│   ├── catalog/              # Star Global Academic catalog (source of truth)
│   ├── db/                   # Drizzle schema, Neon client, pgvector, seed
│   ├── ai/                   # prompts, tools, RAG, provider
│   ├── ui/                   # shared components (ClassPlanSummary, cn)
│   └── config/               # shared ESLint + Tailwind preset
├── brand/                    # Apogee brand system + media kit
├── knowledge/                # real offer documents (RAG source)
├── docs/superpowers/specs/   # product plan + skeleton/architecture plan
├── scripts/doctor.ts         # environment preflight
├── ARCHITECTURE.md · DESIGN.md · CHANGELOG.md · CLAUDE.md
└── turbo.json · pnpm-workspace.yaml
```

---

## Scripts

Run from the repo root. Package-scoped scripts use `pnpm --filter`.

| Command                                                         | What it does                                                      |
| --------------------------------------------------------------- | ----------------------------------------------------------------- |
| `pnpm dev`                                                      | Run all dev tasks (Turborepo).                                    |
| `pnpm build`                                                    | Build all packages/apps.                                          |
| `pnpm verify`                                                   | `typecheck` + `lint` + `test` — the pre-push / CI gate.           |
| `pnpm doctor`                                                   | Environment preflight ([`scripts/doctor.ts`](scripts/doctor.ts)). |
| `pnpm test` / `pnpm test:watch`                                 | Run Vitest (once / watch).                                        |
| `pnpm coverage`                                                 | Vitest with V8 coverage.                                          |
| `pnpm typecheck`                                                | `tsc --noEmit` across the graph.                                  |
| `pnpm lint` / `pnpm lint:fix`                                   | ESLint (flat config).                                             |
| `pnpm format` / `pnpm format:check`                             | Prettier write / check.                                           |
| `pnpm knip`                                                     | Find unused files, deps, and exports.                             |
| `pnpm syncpack`                                                 | Lint dependency-version consistency across the workspace.         |
| `pnpm audit`                                                    | Production dependency audit (non-blocking).                       |
| `pnpm db:generate · db:migrate · db:push · db:seed · db:studio` | Drizzle/Neon database tasks.                                      |
| `pnpm ingest` / `pnpm embed-knowledge`                          | Scraper: ingest documents / embed into `rag_chunks`.              |

---

## Domain model

### Money is integer `bani`

`1 RON = 100 bani`. All money is stored and computed as integers — **no floats touch a price**. EUR is display-only at a fixed rate; Romanian VAT (21%) is embedded in VAT-inclusive prices.

```ts
// packages/contracts
export const EUR_DISPLAY_RATE = 5.0; // 1 EUR = 5.00 RON (display only)
export const VAT_RATE = 21; // prices are VAT-inclusive

export interface Money {
  bani: number;
  ron: number;
  eur: number;
}
```

The engine is the **only** place prices are computed:

```ts
// packages/core
const summary = computeSummary(cart); // pure: (cart) -> BookingSummary
const violations = validate(cart); // e.g. MIN_PARTICIPANTS, localized
```

### Catalog (source of truth)

The real Star Global Academic 2025 catalog lives in [`packages/catalog`](packages/catalog/src/index.ts). Adopt the product for a different venue by editing that one file.

| SKU            | Item                            | Unit         | Price (RON) | Min. graduates |
| -------------- | ------------------------------- | ------------ | ----------: | -------------: |
| `PKG_BASE`     | Ceremony — Base                 | per graduate |         100 |             25 |
| `PKG_EXPERT`   | Ceremony — Expert               | per graduate |         200 |             20 |
| `PKG_VIP`      | Ceremony — VIP                  | per graduate |         260 |             20 |
| `OUTDOOR`      | Outdoor add-on                  | per graduate |          80 |              — |
| `TOCA_PRINT`   | Personalized cap (print)        | per graduate |          90 |              — |
| `TOCA_PAINTED` | Personalized cap (hand-painted) | per graduate |         200 |              — |
| `ALBUM_I`      | Album — Offer I (20×20)         | per graduate |         110 |             20 |
| `ALBUM_II`     | Album — Offer II (20×30)        | per graduate |         140 |             20 |
| `BANQUET`      | Banquet                         | per attendee |         560 |            100 |
| `AFTERPARTY`   | Afterparty at sunrise           | per graduate |          50 |              — |

**Threshold unlocks:** live band included at **150** graduates, national artist at **200**.

### Frozen contracts

[`packages/contracts`](packages/contracts/src/index.ts) is **FROZEN** — it's the shared vocabulary every lane imports, so changes ripple everywhere. The embedding model/dimension are frozen too (changing them invalidates stored vectors). Propose contract changes in `.context/contract-changes.md`; the founder applies them on `main`.

---

## Database

Neon Postgres via Drizzle ORM, with `pgvector` for RAG. Schema in [`packages/db/src/schema.ts`](packages/db/src/schema.ts):

- **`classes`** — school, level (`gimnaziu` / `liceu` / `facultate`), class size, ceremony date, locale.
- **`bookings`** — booking ref (e.g. `SGA-7F3K`), status, total `bani`, and a JSONB snapshot of the full engine `BookingSummary` (the share page renders from this truth).
- **`booking_lines`** — per-SKU line items.
- **`vendors`** — venues, artists, photo locations.
- **`rag_chunks`** — content + `vector(1536)` embeddings, indexed with HNSW.

Migrations are journaled (`packages/db/drizzle/`) and order the `pgvector` extension before the tables that depend on it. Run them with `pnpm db:migrate` (uses `DATABASE_URL_UNPOOLED`).

---

## Testing

Tests run on **Vitest**. The pricing engine is **golden-tested** — the highest-value tests in the repo, since money correctness is the product's core promise.

```bash
pnpm test          # run once
pnpm test:watch    # watch mode
pnpm coverage      # V8 coverage report
pnpm verify        # typecheck + lint + test (the full gate)
```

See [`packages/core/src/engine.test.ts`](packages/core/src/engine.test.ts).

---

## Code quality & conventions

- **TypeScript strict** everywhere; **Zod 4** validates every external input (API bodies, tool I/O, env).
- **ESLint flat config** with security, a11y, Next.js, `no-secrets`, `no-unsanitized`, import-sorting, and unused-import rules. Import boundaries between packages are enforced.
- **Prettier** (+ Tailwind class sorting) for formatting.
- **Conventional Commits**, enforced by **commitlint**.
- **Git hooks** via Husky:
  - `pre-commit` → `lint-staged` (ESLint + Prettier on staged files)
  - `commit-msg` → commitlint
  - `pre-push` → `pnpm verify`
- **knip** (dead code/deps) and **syncpack** (dependency-version consistency) keep the workspace clean.
- **pnpm-only** — `only-allow` blocks `npm`/`yarn` at preinstall.

---

## CI/CD & security

GitHub Actions ([`.github/workflows/`](.github/workflows)):

- **CI** (`ci.yml`) — on push/PR to `main`: `pnpm verify`, build the web app, and a non-blocking prod `audit`, with Turbo + Next caching and `cancel-in-progress` concurrency.
- **Secret scanning** — `gitleaks` on every push/PR.
- **CodeQL** (`codeql.yml`) — on `main` plus a weekly scheduled scan.
- **Dependabot** ([`dependabot.yml`](.github/dependabot.yml)) — automated dependency updates.

The web app sets **security headers** in `next.config.ts`. Secrets are kept out of the repo by `.gitignore`, `gitleaks`, and `eslint-plugin-no-secrets`.

---

## Internationalization

EN/RO via `next-intl`, strings in [`apps/web/messages/`](apps/web/messages). The cart is language-agnostic; the locale toggle persists. Romanian copy runs ~30% longer than English, so layouts reserve width, and amounts format with `Intl.NumberFormat('ro-RO')`. Catalog item names carry both locales (`name: { en, ro }`).

---

## Project status & roadmap

**Current: skeleton `v0.1.0`.** What's real and tested: the pricing/rules engine, frozen contracts, the catalog, the Drizzle/Neon/pgvector schema and migration, i18n, the full tooling/CI/security setup, and the Apogee brand system.

The concierge endpoint ([`apps/web/src/app/api/chat/route.ts`](apps/web/src/app/api/chat/route.ts)) currently ships a **deterministic keyword parser** that drives the _same_ engine and tool contract the live agent will use. Swapping in the AI agent is a body change, not an architecture change.

**Next:**

- **Lane B — live agent:** replace the keyword parser with an AI SDK `streamText` + tools loop ([`packages/ai`](packages/ai)). Engine and tool contract stay identical.
- **RAG:** wire `ragSearch` ([`packages/ai/src/rag.ts`](packages/ai/src/rag.ts)) to `pgvector` similarity over `rag_chunks`, ingested from [`knowledge/`](knowledge).
- **Persistence:** move bookings from the in-memory store to Neon; render `/order/[id]` from the stored summary.
- **Concierge UI states:** the full chat/cart state machine in [`DESIGN.md`](DESIGN.md) (empty → streaming → optimistic mutation → budget-swap → rule-block coaching → confirm gate → confirmed + QR).

See [`docs/superpowers/specs/`](docs/superpowers/specs) for the product (10x) and skeleton/architecture plans, and [`TODOS.md`](TODOS.md) for tracked follow-ups.

---

## Contributing

1. Branch from `main`.
2. Make changes; keep within your package's [import boundaries](#architecture). Treat [`packages/contracts`](packages/contracts) as frozen — propose changes in `.context/contract-changes.md`.
3. Run `pnpm verify` (the hooks run it on push anyway).
4. Use **Conventional Commits** (`feat:`, `fix:`, `chore:`, …).
5. Open a PR to `main`; CI must be green.

Remember the prime directive: **prices are computed only in [`packages/core`](packages/core).** If you find yourself doing money math anywhere else, stop and move it into the engine.

---

## License

Private — all rights reserved. This is an internal Hack A Ton 2026 project (`"private": true`, no published license). Contact the maintainers before any external use or distribution.

---

## Credits

- **Apogee** by **Venew Dynamics** — _Every event has a peak._ Brand & media kit under [`brand/`](brand).
- Catalog and offer data: **Star Global Academic** (2025) — _"Keep Calm & Graduate Like a Star."_
- Built for **Hack A Ton 2026**.
  </content>
  </invoke>
