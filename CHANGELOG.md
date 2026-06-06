# Changelog

All notable changes to this project are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com); versioning is [SemVer](https://semver.org).

## [0.5.0] - 2026-06-06

UI & design-system layer (Initial-8 lane **I3**): the **Apogee** design system + branded Next.js app shell, themed **shadcn/ui** primitives, enforced cross-lane import boundaries, and a Playwright + axe e2e harness — merged onto the I1/I2/I4 backend so all four lanes (database, pricing engine, AI concierge, UI) now live on one branch.

### Added

- `@venue/ui`: **11 shadcn/ui primitives** (`button`, `card`, `dialog`, `input`, `label`, `select`, `sheet`, `skeleton`, `tabs`, `badge`, and the `sonner` Toaster) themed with Apogee tokens, plus the `cn()` class-merge helper and the `ClassPlanSummary` cart card — all with real jsdom + Testing-Library tests. `components.json` wires the shadcn CLI for follow-on primitives.
- **Branded app shell:** `apps/web` `layout.tsx` mounts an `AppShell` + an app-switcher `AppNav` (brand mark, nav links, locale toggle) and the global `Toaster`, with a favicon/icon set — giving every route a consistent branded frame.
- **Apogee tokens in Tailwind v4:** `globals.css` maps the brand CSS variables (violet/gold/coral/ink/brand scales + display/sans/mono families) into Tailwind's `@theme inline`; `next/font` loads Playfair Display (display), Inter (sans), and JetBrains Mono (mono).
- **Import-boundary enforcement:** `eslint.config.mjs` / `packages/config/eslint.base.mjs` fail the build on cross-lane imports (e.g. `ui↛db`, `ai↛apps`, `core↛*`), including relative-path bypasses, so the parallel lanes can't cross wires.
- **e2e harness:** Playwright + `@axe-core/playwright` smokes (`e2e/shell.spec.ts`, `e2e/nav.spec.ts`, `e2e/a11y.spec.ts`) with a dedicated `.github/workflows/e2e.yml`; a jsdom Vitest projects harness adds component/route coverage (≥96% branch on the UI lane).

### Changed

- Merged `origin/main` — the I1 (database), I4 (pricing engine), and I2 (AI concierge) lanes — into the I3 branch. `apps/web/package.json` dependencies are the union of both sides (`ai` + `@ai-sdk/react` from I2; `lucide-react` + `tw-animate-css` + `next-intl` from I3); `pnpm-lock.yaml` was regenerated under pnpm 10.33.0 (frozen-lockfile clean). Full `pnpm verify` stays green: typecheck 8/8, lint clean, 211 tests passed / 2 skipped.

## [0.4.0] - 2026-06-06

AI concierge layer (Initial-8 lane **I2**): **OpenRouter** (and **LLMok**) through the **Vercel AI SDK v6** with a typed-tool agent loop wired to the existing pricing engine, a streaming chat route, and the live `useChat` order-builder UI.

### Added

- `packages/ai`: OpenRouter provider factory (`conciergeModel`, env-driven model id + 3-vendor fallback list), a `streamText` tool-loop agent (`stopWhen: stepCountIs(8)`) whose system prompt holds persona/strategy/grounding/locale (no business rules), **11 typed `tool()`s** whose `inputSchema` is a `z.enum` of catalog SKUs and whose `execute()` routes every cart mutation through the engine (`applyMutation`) so the model never computes money, and a `searchKnowledge` RAG interface that degrades to `[]` until `rag_chunks` is seeded.
- `apps/web/.../api/chat/route.ts`: streaming concierge route returning a UI message stream with a stable `data-cart` part overwritten after each mutation; disconnect-safe persistence (`result.consumeStream()` + `onFinish`); `validateUIMessages` at the trust boundary; a no-key **offline fallback** so the live demo never white-screens; legacy `{ message }` JSON back-compat.
- **Live chat UI:** `apps/web/src/components/concierge-client.tsx` now uses `useChat` + `DefaultChatTransport` against the streaming route — streamed reply bubbles plus the reconciled `data-cart` cart card (`ClassPlanSummary`). Verified end-to-end on the no-key offline path ("150 graduates, expert outdoor" -> 42,000 RON / 280 per graduate). Adds `@ai-sdk/react` + `ai` to `apps/web`; the `data-cart`-from-stream parsing lives in a node-tested `lib/cart-stream.ts` helper.
- Deterministic `MockLanguageModelV3` tests (tool selection, budget pivot, locale invariance, route + offline) at **≥90% real coverage** on `packages/ai`; live OpenRouter + LLMok smokes that skip without a key.
- `.env.example`: `AI_PROVIDER` selector + `OPENROUTER_*` and `LLMOK_*` names (consumed by lanes I6/I8).

### Changed

- `packages/ai` now depends on `ai@6` + `@openrouter/ai-sdk-provider@2.9` + `@ai-sdk/openai-compatible@2` (lockfile updated). The legacy `OPENAI_*`/`AI_GATEWAY_API_KEY` names stay in `.env.example` for `scripts/doctor.ts`/`env.ts` but are unused by `@venue/ai`.
- **LLMok provider option** (https://llmok.app): an OpenAI-compatible alternative to OpenRouter, selected via `AI_PROVIDER=llmok` (default model `gpt-5.4-mini`; LLMok serves Claude ids via the Anthropic API, so the OpenAI-compatible client uses the GPT family). `selectConciergeModel` resolves the provider from env and falls back to whichever key is present. Live-smoke verified against the real endpoint; provider errors (e.g. an upstream budget message) are masked from the client and logged server-side. Adds `LLMOK_API_KEY`/`LLMOK_BASE_URL`/`LLMOK_MODEL` env names.

## [0.3.0] - 2026-06-06

Pricing & rules engine (I4): the pure individual-graduate booking engine, correct to the bani.

### Added

- `packages/core` (individual booking flow): rules R1–R13 and the canonical R10 discount order — bundle pricing (Essentials/Classic/Grand), R5 group-guest tiers, R6 photo+video combo, R9 early-bird, embedded 21% VAT — plus `optimizeForBudget` value-ranked swaps and the `formatMoney` display helper (`"1.631,15 RON"` / `"326,23 EUR"`). 80 golden/rule/boundary + malformed-input tests including the canonical **163,115-bani** worked example; ≥92% branch coverage on `packages/core`.
- `applyMutation` mutation algebra (`add`/`remove`/`setQty`/`setBundle`/`setCeremonyDate`/`setGuestAge`/`confirm`) with R1 auto-add, R2/R3 cascade, R8 hard-block, R11 tier exclusivity, R13 confirm gate. New args are optional, so existing `applyMutation(cart)` callers are unchanged.

### Notes

- The individual-flow SKUs/bundles (CEREMONY_TICKET, GOWN_RENTAL, Essentials/Classic/Grand, …) ship as **inline fixtures local to `packages/core`**; I1's catalog v2 is the class-scale catalog, so promoting the individual SKUs into `@venue/catalog` stays a follow-up (tracked in `.context/contract-changes.md` + TODOS). The class-scale per-graduate path is untouched.

## [0.2.0] - 2026-06-06

**I1 — Database lane.** Production-grade data layer on Neon Postgres + pgvector + Drizzle, seeded with the real Star Global Academic catalog v2. Self-contained: compiles and tests green with zero dependency on the other lanes.

### Added

- `packages/catalog`: the real catalog v2 (typed `as const` + Zod) — ceremony tiers (BASE/EXPERT/VIP), per-graduate extras + album covers, **14 banquet venues** (real price bands + a sourced anchor), all **26 photo-session locations** with real conditions, and the **48-artist Forward Music roster** (`feeEurCents`). Adds `validateCatalog()`, `Sku`/`VenueSlug`/`ArtistSlug`/`PhotoLocationSlug` union types, and an adoption README. 100% test coverage.
- `packages/db`: full schema (catalog, vendors + ingestion runs, classes, bookings + lines with a persisted engine snapshot, minimal users, `rag_chunks`) shipped as an **additive `0001` migration**; `transaction()` for atomic multi-statement writes; `searchKnowledge()` pgvector cosine similarity; `getItems/getVenues/getArtists/getPhotoLocations` read helpers; idempotent `seedDatabase()`. ~97% statement coverage on real Postgres.
- DB ergonomics: programmatic `db:migrate` (CI/deploy-safe), **guarded `db:reset`** (requires `DB_RESET_ALLOW=1`, refuses production targets, no pooled-URL fallback), and `db:reset:local` (seeds a local PGlite DB with zero cloud access).
- Ephemeral test substrate: in-process **PGlite + pgvector** runs the real journaled migrations + seed, so DB tests use genuine Postgres semantics — no mocking, no network.

### Changed

- `packages/catalog` is split into per-entity data files (`items`/`venues`/`photo-locations`/`artists`/`config`); the existing `CATALOG`/`findItem`/`THRESHOLDS` exports are preserved unchanged, so the pricing engine and apps are unaffected (full-repo typecheck + engine golden test stay green).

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
