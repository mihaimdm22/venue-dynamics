# Changelog

All notable changes to this project are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com); versioning is [SemVer](https://semver.org).

## [1.3.2] - 2026-06-06

Insures the live two-sided demo and writes its narration. The marketing landing now passes the accessibility contrast gate on its own (no allowlisted exceptions), the demo has a written 90-second script with the exact pitch numbers, and the end-to-end test of the full upload→publish→quote→book→share loop is in place (staged off until the supply-side admin surfaces land).

### Added

- **`docs/DEMO-SCRIPT.md` — the 90-second pitch.** Beat-by-beat narration of the two-sided arc (upload PDF → live catalog → publish → director quoted → 150-grad plan → book → `/order` + QR) with the canonical GC-R1 numbers pinned to the engine: 150 grads EXPERT+outdoor+banquet+afterparty = **890 RON/grad → 133,500 RON**, **live band INCLUDED at ≥150** (the threshold-coach beat), **+Antonia €7,500 → 250 RON/grad → 1,140 RON/grad → 171,000 RON**, and the 200-grad bump to a national artist. Includes the pre-seed fallback note: the PGlite catalog is seeded from `knowledge/`, so a live PDF wobble on stage never blocks the director demo.
- **`e2e/full-loop.spec.ts` — full two-sided loop e2e.** Drives admin extract → publish → director quote (the GC-R1 150-grad plan with the INCLUDED-band rule) → book → `/order` + QR, offline on the seeded PGlite with the chat model mocked at the edge (key-free). Guarded with `test.fixme` until the supply-side surfaces (F1/A1/A2/B1/B2/M1–M4) land — it compiles, ships, and documents the exact contract and the lane that unblocks each step.
- **`GC_R1_FULL_SUMMARY` fixture** in `e2e/fixtures/mock-chat.ts` — the canonical 150-grad plan (133,500 RON, band INCLUDED) the deck pitches, distinct from the existing 42,000-RON demand-half demo cart.

### Fixed

- **Marketing landing passes the axe color-contrast gate.** Bumped the Apogee landing `--text-mute` token `#7d749b → #8a82a8` (token-only change), lifting it from 4.15:1 on `--surface` / 4.43:1 on `--bg-2` to ≈5.0:1 / ≈5.6:1. Clears all 9 previously-flagged nodes (small form labels, footer copy) at WCAG AA.

### Changed

- **`e2e/a11y.spec.ts` baseline is now empty.** Removed both `color-contrast` allowlist entries (`/` and `/concierge`) — the landing token fix above clears `/`, and the concierge empty-state hint already passes since it moved to `text-muted-foreground` (≈5.8:1). The gate still fails on any new serious/critical violation.
- **`mockChat` is parameterized** (`opts.summary` / `opts.reply`) with defaults that reproduce the existing demo turn, so `demo.spec.ts` is unaffected while the full-loop spec can drive the canonical GC-R1 plan.

## [1.3.1] - 2026-06-06

Points the live site at its production domain. The app is deployed at **https://www.sussur.online**, and the absolute links the outside world sees — social-preview (Open Graph / Twitter) images and canonical URLs — now resolve there. Brand collateral no longer shows the old `apogee.events` placeholder. The product name is unchanged (**Apogee by Venew Dynamics**); only the displayed domain moved.

### Changed

- **Canonical origin → `https://www.sussur.online`.** The root layout's `metadataBase` resolves against the real domain, read from `NEXT_PUBLIC_SITE_URL` (set in Vercel) with the production domain as a fallback, centralized in `apps/web/src/lib/site-url.ts` (uses `||`, not `??`, so a present-but-empty `NEXT_PUBLIC_SITE_URL` falls back to the domain instead of crashing render with `new URL("")`). The marketing landing inherits this base.
- **Brand collateral shows the live domain.** Regenerated the Open Graph (`apogee-og.png`) and cover (`apogee-cover.png`) images from their SVG sources, and updated the brand guide, email signature, and media-kit fact sheet — all now read `sussur.online` instead of `apogee.events`.
- `apps/web/src/env.ts` validates `NEXT_PUBLIC_SITE_URL` as a URL when set; `.env.example` and `docs/deploy/neon-vercel.md` document it (moved into the env-validated table).
- `playwright.config.ts` passes `NEXT_PUBLIC_SITE_URL` = the local server URL during e2e, so the built app's metadata stays local in tests.

### Fixed

- **Mobile nav Sheet now positions correctly.** Added a Tailwind `@source "../../../../packages/ui/src"` to `apps/web/src/app/globals.css`. The build runs from `apps/web`, so Tailwind v4 was not scanning the `@venue/ui` package (consumed as source) and never generated the Sheet's `inset-y-0 w-3/4 max-w-sm slide-in-from-right` classes — the sheet rendered unpositioned and its close button fell below the viewport (the `nav.spec` e2e timed out). All `@venue/ui` utility classes are now generated.
- **Landing hero stats pass the a11y gate.** The hero stat block used `<dl>` with no `<dt>`/`<dd>` pairs, tripping axe's serious `definition-list` rule on `/`. Switched to a plain `<div>` (same `.hero__meta` styling, no visual change).

## [1.3.0] - 2026-06-06

The Apogee Neon React landing lands on `main`, and the navbar now stays fixed while scrolling.

### Added

- **Apogee Neon landing (React/Next) reaches `main`** — the full port from the `landing-react` line (detailed under [1.1.2] / [1.1.1] below): RO default with an EN toggle, all sections, mobile nav, and the packages scroll-freeze.

### Fixed

- **Navbar no longer unpins on scroll.** The conditional `className` template literals lost their leading space to `prettier-plugin-tailwindcss` (`` `nav${scrolled ? "is-scrolled" : ""}` `` formatted to `navis-scrolled`), so past 24px the header dropped `position: fixed`, fell back to static and scrolled away; the mobile burger menu never opened (`nav__linksis-open`) and the packages pin broke (`pkg__stageis-pinned`). Fix moves the separator space into the static template segment (`` `nav ${…}` ``) so the formatter preserves it. Also moved the ambient neon glow to a fixed `::before` layer (no main-thread repaint jitter on scroll) and held the nav at a constant height so only the background/blur fade in.

## [1.2.2] - 2026-06-06

Hardening + CI speed-up. The deploy fix from 1.2.1 (#16) gets a regression test that locks in the Vercel `db:migrate` build command; the CI pipeline is parallelized so every PR stays fully gated but finishes faster. No product code changes.

### Added

- `test/deploy-config.test.ts` — regression guard asserting `vercel.json`'s `buildCommand` runs the `@venue/db` migrate step in a CWD-independent way. The Vercel **Root Directory is `apps/web`**, so a bare root-script `pnpm db:migrate` is unresolvable there and fails the deploy (`ERR_PNPM_RECURSIVE_EXEC_FIRST_FAIL`, exit 254). The test rejects both that broken form and the wrong `migrate:kit` script, and checks migrate runs before the build. Wired into the `node` Vitest project via a `test/**` include.

### Changed

- `docs/deploy/neon-vercel.md`: §4 now explains _why_ migrations run via `pnpm --filter @venue/db migrate` (Root Directory = `apps/web`), and §2 corrects the `DATABASE_URL_UNPOOLED` note to name the actual migrator (`tsx src/migrate.ts`, not `drizzle-kit migrate`).
- CI (`.github/workflows/ci.yml`): the single sequential `verify + build` job is split into **parallel** `lint` / `typecheck` / `test` / `build` jobs. Every check still runs on every PR — concurrently instead of serially, so wall-clock is the slowest job, not the sum.
- CI (`codeql.yml`, `e2e.yml`): PRs/pushes run CodeQL's **default** query suite (fast); the weekly schedule keeps the exhaustive `security-extended` suite. e2e now caches the Playwright browser binaries.
- `package.json` / `CLAUDE.md`: added `pnpm test:affected` (`vitest run --changed origin/main`) and a testing policy — iterate with affected tests, gate once with `pnpm verify` instead of re-running the whole suite every change.

## [1.2.1] - 2026-06-06

Planning release: the **two-sided MVP** plan (admin PDF-ingestion + authoring chat; class-director concierge) plus a full audit of the shipped app. Documentation only — no product code changes.

### Added

- `docs/superpowers/specs/2026-06-06-two-sided-admin-concierge-design.md` — the two-sided design spec: DB-backed catalog on PGlite (offline), multimodal PDF→catalog extraction, an admin authoring chat, and the director concierge reading the same catalog.
- Nine dispatchable lane briefs in `docs/workspaces/`: `F1` DB-backed catalog, `A1` PDF extraction, `A2` admin authoring chat, `M1`–`M4` (engine hero math, director agent on the DB catalog, confirm + session cart, shareable plan + QR), `C1` landing, `C2` QA + demo script.

### Changed

- Rewrote `docs/workspaces/00-MASTER-PLAN.md` + `README.md` from the stale 21-workspace skeleton plan into the two-sided demo-MVP dispatch index: reality audit (I1–I8 shipped, app green/offline), two-computer run order, and the updated `W01–W21` disposition.
- Audited and status-banner-stamped all `W01–W21` briefs (DONE / MVP-ACTIVE / CUT / STRETCH) against the real code; revived W09→A1 and W10→A2.

## [1.2.0] - 2026-06-06

Release version bump to **1.2.0**. No functional changes since 1.1.0 — this marks the 1.2.0 release line for the integrated Apogee build (lanes I1–I8).

### Changed

- Bumped the project version `1.1.0` → `1.2.0` (`VERSION` and root `package.json`, in lockstep).

## [1.1.2] - 2026-06-06

Reimplement the Apogee Neon landing as a real Next.js page (replacing the static-HTML rewrite). Marketing surface only; same design, no product logic changed.

### Changed

- **Landing is now a React/Next page** (`apps/web/src/app/(marketing)/page.tsx` →
  `components/apogee-landing.tsx` + scoped `apogee-landing.css`) instead of a static HTML file
  served via rewrite. Faithful port of `brand/apogee-neon-rebrand.html`: RO default with an EN
  navbar toggle, all sections, mobile nav. The packages section freezes centered in the viewport
  ("Ceremony, handled") while the add-on rail translates inside a same-height framed window,
  clipped top and bottom (pure-measure JS; degrades to a stacked column under 1080px or
  reduced-motion). Marketing display face switched to **Sora** (`(marketing)/fonts.ts`) to match
  the Midnight Neon brand.
- **`/` now gets the full nonce CSP** like every other route. The `next.config.ts` `beforeFiles`
  rewrite and the `middleware.ts` CSP exemption for the static landing are removed — the React
  page needs no inline-script carve-out.

### Removed

- `apps/web/public/apogee-neon-rebrand.html` and `apps/web/public/themes/theme-a-midnight-neon.css`
  (the static landing + theme, now superseded by the React implementation).

## [1.1.1] - 2026-06-06

Apogee Neon rebrand landing + the simplified hackathon MVP plan. Marketing surface only; no product logic changed.

### Added

- **Apogee Neon rebrand landing** served at `/` — the self-contained rebrand HTML
  (`apps/web/public/apogee-neon-rebrand.html`) + Midnight Neon theme
  (`apps/web/public/themes/theme-a-midnight-neon.css`), with a `beforeFiles` rewrite in
  `next.config.ts` so it replaces the React `(marketing)` page. The packages section pins
  ("Ceremony, handled" centered) while the clipped add-on rail scrolls with the page, no scrollbar.
- **Simplified MVP plan + parallel lane prompts** (`docs/SIMPLIFIED-MVP-PLAN.md`,
  `docs/LANE-PROMPTS.md`) — scopes the demo loop to 4 parallel workspaces.

### Changed

- **Middleware CSP** (`apps/web/src/middleware.ts`) — the static landing (`/`, the rebrand html,
  `/themes/*`) is exempted from the nonce CSP so its inline script + Google-fonts `@import` run;
  every functional route keeps the full CSP. Covered by a new middleware test.

## [1.1.0] - 2026-06-06

Platform + ops layer (lane I8) on top of the 1.0.0 build: Vercel deploy config, Next.js reliability surfaces, and observability. Merged onto the integrated `main`; no product logic changed.

### Added

- **`/api/health`** route: `{ status, db, version, region, ts }` — driver-level `select 1` DB ping (2.5s timeout + fetch abort, reads `process.env` directly so a malformed `DATABASE_URL` reports `db:"down"` instead of crashing); healthy stub (`db:"skipped"`) when unset; `503` on `down`. Ungated (middleware excludes `/api`).
- **Next.js reliability surfaces** so the demo never white-screens: `error.tsx`, `global-error.tsx`, `not-found.tsx`, `loading.tsx`.
- **Observability**: `lib/request-log.ts` (`logRequest` + `withRequestLog`, which logs on the error path too) over the existing pino logger; `@vercel/analytics` + `@vercel/speed-insights` mounted in `layout.tsx`.
- **Vercel deploy config**: `vercel.json` (nextjs, pnpm+turbo build, `fra1` region) + a secret-gated `deploy.yml` CLI fallback (inert unless `VERCEL_TOKEN`/`VERCEL_PROJECT_ID` are set; docs warn to disable Git auto-deploy if enabled, to avoid double deploys).
- **Neon–Vercel deploy guide** (`docs/deploy/neon-vercel.md`): one-time setup, branch-per-preview DB, env var **names** anchored to `env.ts` (OpenRouter + Upstash), migrations-on-deploy, the scraper-cron contract, and an ops-surfaces table.
- **Team hygiene**: `CONTRIBUTING.md`, `.vscode/{extensions,settings}.json`; extended `.gitattributes` + `CODEOWNERS` (frozen single-file fences).
- Real tests for the health route, reliability pages, and the request-log util (node + jsdom), covered via the `src/**` coverage glob.

### Changed

- `turbo.json`: declared `VERCEL_*` in `globalEnv` for cache correctness.

## [1.0.0] - 2026-06-06

**The complete Apogee build.** All eight Initial-8 lanes — I1 database, I2 AI concierge, I3 UI/design system, I4 pricing engine, I5 marketing landing, I6 security, I7 test harness — integrated on one branch, hardened, and green end to end: `pnpm verify` (typecheck 8/8, lint clean, **290 tests**), the **enforced** ≥90% real-coverage gate (98% stmts / 93% branch, measured across `src/**` including the db/PGlite suite), the production `next build`, and the full Playwright + axe e2e suite (15/15 chromium).

### Added

- **I3 — UI & design system** (folded into 1.0.0: its parallel `0.5.0` collided with I5's, so the lane lands here): the **Apogee** design system — **11 shadcn/ui primitives** themed with Apogee tokens (`button`/`card`/`dialog`/`input`/`label`/`select`/`sheet`/`skeleton`/`tabs`/`badge`/`sonner`), the `cn()` class-merge helper, and the `ClassPlanSummary` cart card; a branded app shell (`AppShell` + app-switcher `AppNav` + locale toggle + global `Toaster`) on the app surfaces; Apogee tokens wired into Tailwind v4 `@theme inline` + `next/font` (Playfair Display / Inter / JetBrains Mono); eslint import boundaries enforced as errors (`ui↛db`, `ai↛apps`, `core↛*`, relative-path bypasses blocked).

### Changed

- **Integrated I5 + I6 + I7 onto the I3 branch.** Repaired corruption that earlier "accept both" merges had landed on `main`: two test files concatenated in `packages/ai/src/tools.test.ts` and `apps/web/src/app/api/chat/route.test.ts`, and a triple-stacked `vitest.config.ts` — rebuilt into one coherent Vitest 4 workspace + the I7 coverage gate. Reconciled parallel-lane drift (the real `useChat` streaming concierge vs a stale fetch/JSON test; the real hero heading vs a stale motto assertion).
- **Scoped the app-switcher shell to the app routes** so the public landing (`/`) no longer renders two stacked navigation bars: `AppShell` moved into the `(class)`/`(admin)`/`order` route-group layouts; the marketing landing keeps only its own `SiteHeader`. Verified single banner on `/` by Playwright.
- **Adopted the `@venue/ui` shadcn primitives across the product + marketing UI:** the concierge chat (`Input` / `Button` / `Card`, retiring the legacy `.chip` global), the marketing CTAs (`Button asChild`, so the links stay `<a>` for the navbar + e2e), the persona/engine/feature/team/market surfaces (`Card`), the persona/horizon labels (`Badge`), the locale toggle + mobile hamburger (`Button`), and the shared `ClassPlanSummary` (`Card`) — routed through the design system and its tokens instead of raw elements + hardcoded `zinc-*`.
- **Made the coverage gate honest _and enforced_.** `verify` (and CI + the pre-push hook) now run `pnpm coverage`, so the ≥90% gate actually gates — previously it only computed under `pnpm coverage`, which nothing invoked. `coverage.include` is now `src/**` per package (not a hand-list that omitted ~28 already-tested files), and the `packages/db` PGlite suite runs in the one command. **48 files / 290 tests, 98% stmts / 93% branch, every per-area threshold met.**
- **Workflows & tooling to industry standard:** CI now gates `coverage` + `format:check` + `typecheck:e2e`; CodeQL runs on PRs; the e2e job is chromium-only; turbo declares `globalEnv` (cache correctness); Node is pinned via `.nvmrc` in every workflow. Added `.gitattributes`, `CODEOWNERS`, a PR template, and a broadened `.prettierignore`.

### Notes

- **Production resilience:** the app boots with **zero external services** — no AI key → deterministic offline concierge (never white-screens), no `DATABASE_URL` → guarded `assertDb()`, no Upstash → in-memory rate limiter. Confirmed by the production build + the offline demo path in e2e (EN + RO: "150 graduates, expert outdoor" → 42,000 RON / 280 per graduate).
- **Tracked follow-ups (non-blocking):** Next 16's `middleware`→`proxy` file-convention rename (deprecation warning only, build is green); a dedicated color-contrast pass on the marketing landing + the `/concierge` empty-state hint (both baselined + logged in the axe gate, not silently ignored); two UI elements deliberately left non-primitive — the marketing mobile drawer stays an accessible inline disclosure (vs the `Sheet` modal) and the About pull-quote keeps its semantic `<figure>`/`<blockquote>`.

## [0.7.0] - 2026-06-06

Testing & QA harness + the enforced ≥90% **real**-coverage gate (lane I7). Dev-tooling only — no
product runtime changes. Other lanes add their source to `coverage.include` + write real tests to
clear the gate.

### Added

- **Vitest workspace** (`vitest.config.ts`, Vitest 4 `test.projects`): a `node` project for pure
  logic (`packages/core`, `catalog`, `ai`, `apps/web` route handlers/lib) and a `jsdom` project for
  React components/pages (`packages/ui`, `apps/web`) via `@testing-library/react` + `jest-dom`
  (`test/setup-dom.ts`). One command runs both.
- **Coverage gate** (`@vitest/coverage-v8`): thresholds lines/functions/statements 90, branches 85,
  enforced globally **and per area** so a weak lane can't hide behind a strong one. `coverage.include`
  is an explicit list of really-tested files; exclusions documented. `pnpm coverage` fails CI below
  threshold (proven: exit 1 when coverage drops).
- **Cross-cutting real tests** proving the harness on current `main`: catalog integrity, agent
  tool-selection determinism (`packages/ai`), the chat route handler, the in-memory store,
  `ClassPlanSummary` + `cn` (`packages/ui`), the concierge client (mocked fetch), and the
  marketing/admin/concierge/order pages. 50 tests, ~98% coverage on the measured set.
- **Playwright e2e** (`playwright.config.ts`, `e2e/**`): demo path (`/concierge` → send → engine
  summary builds) in EN + RO, a landing/nav smoke, and `@axe-core/playwright` a11y on `/`,
  `/concierge`, `/admin`, `/order/[id]` (no serious/critical; one pre-existing contrast issue
  allowlisted + logged for the design lane). Model mocked at the network edge — key-free.
- **promptfoo evals** (`evals/**`): concierge tool-selection suites (happy path, RO, EN↔RO
  code-switch, over-cap, budget pivot, no-op) via a deterministic key-free provider; key-gated for a
  real LLM later.
- **`TESTING.md`**: the canonical definition of what a "real" test is (banning `toBeDefined`/snapshot-
  only/self-mocking/`expect(true)` filler), the coverage policy + documented exclusions, the
  ephemeral-Postgres db pattern, and how to run every layer.
- Scripts for I8's CI: `pnpm test:e2e`, `pnpm test:e2e:install`, `pnpm eval`, `pnpm eval:view`
  (`pnpm test` / `pnpm coverage` already existed; `coverage` now enforces the gate).

## [0.6.0] - 2026-06-06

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

## [0.5.0] - 2026-06-06

Lane I5 — the brand-accurate, self-contained public landing for Apogee by Venew Dynamics.

### Added

- `apps/web/src/app/(marketing)/`: a real public landing replacing the placeholder — `SiteHeader` (with a responsive mobile-nav toggle), a cosmos-gradient **Hero** ("Every event has a peak") with CTAs into `/concierge`, `/admin`, and the sample plan `/order/SGA-7F3K`, and five named sections: **About** (the "LLM proposes, deterministic engine disposes" principle), **Story** (Star Global Academic — 15 years / 55,000+ graduates / 350,000 clients / 1,500+ events), **Market** (proof-of-demand + multi-event horizon), **Everything** (two personas, the pricing engine, wow features, whitelabel vision), **The Team** (Venew Dynamics cards with photo-placeholder slots), plus a footer.
- Self-contained styling: brand tokens + fonts scoped to a local `marketing.css` + `next/font` under a `.apg-marketing` wrapper in an additive `(marketing)/layout.tsx` — no `packages/ui` import, no root `layout.tsx`/`globals.css` edit. EN/RO-ready copy lives in a single `content.ts` data module. OG/Twitter metadata via route-group `opengraph-image`/`twitter-image`; one optimized `next/image` in Story.
- Test infrastructure: a Vitest `projects` config (node engine tests + jsdom component tests), Testing Library setup, and **100% coverage** on the marketing module (28 tests: every section's content + stats, all CTA hrefs, the mobile-nav toggle, and EN/RO parity).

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

### Fixed

- Pre-landing review: admin gate no longer redirects to a nonexistent `/admin/login` (returns 401).
- `txDb()` wires `neonConfig.webSocketConstructor` (was guaranteed to throw on Node).
- `db:migrate` now creates a real schema (journaled migration + extension ordering).
- ESLint import boundary scoped to `packages/core`/`catalog` (no longer warns app imports).
- `/api/chat` validates input; `env.ts` fails with a clear message; `vector.ts` validates dimension.

[1.2.0]: https://github.com/mihaimdm22/venue-dynamics/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/mihaimdm22/venue-dynamics/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/mihaimdm22/venue-dynamics/compare/v0.7.0...v1.0.0
[0.7.0]: https://github.com/mihaimdm22/venue-dynamics/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/mihaimdm22/venue-dynamics/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/mihaimdm22/venue-dynamics/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/mihaimdm22/venue-dynamics/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/mihaimdm22/venue-dynamics/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/mihaimdm22/venue-dynamics/compare/v0.1.1...v0.2.0
[0.1.1]: https://github.com/mihaimdm22/venue-dynamics/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/mihaimdm22/venue-dynamics/releases/tag/v0.1.0
