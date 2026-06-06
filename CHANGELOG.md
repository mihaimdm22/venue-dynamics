# Changelog

All notable changes to this project are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com); versioning is [SemVer](https://semver.org).

## [0.2.0] - 2026-06-06

AI concierge layer (Initial-8 lane **I2**): **OpenRouter** through the **Vercel AI SDK v6** with a typed-tool agent loop wired to the existing pricing engine and a streaming chat route.

### Added

- `packages/ai`: OpenRouter provider factory (`conciergeModel`, env-driven model id + 3-vendor fallback list), a `streamText` tool-loop agent (`stopWhen: stepCountIs(8)`) whose system prompt holds persona/strategy/grounding/locale (no business rules), **11 typed `tool()`s** whose `inputSchema` is a `z.enum` of catalog SKUs and whose `execute()` routes every cart mutation through the engine (`applyMutation`) so the model never computes money, and a `searchKnowledge` RAG interface that degrades to `[]` until `rag_chunks` is seeded.
- `apps/web/.../api/chat/route.ts`: streaming concierge route returning a UI message stream with a stable `data-cart` part overwritten after each mutation; disconnect-safe persistence (`result.consumeStream()` + `onFinish`); `validateUIMessages` at the trust boundary; a no-key **offline fallback** so the live demo never white-screens.
- **Live chat UI:** `apps/web/src/components/concierge-client.tsx` now uses `useChat` + `DefaultChatTransport` against the streaming route — streamed reply bubbles plus the reconciled `data-cart` cart card (`ClassPlanSummary`). Verified end-to-end on the no-key offline path ("150 graduates, expert outdoor" -> 42,000 RON / 280 per graduate). Adds `@ai-sdk/react` + `ai` to `apps/web`; the `data-cart`-from-stream parsing lives in a node-tested `lib/cart-stream.ts` helper.
- Deterministic `MockLanguageModelV3` tests (tool selection, budget pivot, locale invariance, route + offline) at **≥90% real coverage** on `packages/ai`; a live OpenRouter smoke that skips without a key.
- `.env.example`: `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`, `OPENROUTER_FALLBACK_MODELS` (consumed by lanes I6/I8).

### Changed

- `packages/ai` now depends on `ai@6` + `@openrouter/ai-sdk-provider@2.9` + `@ai-sdk/openai-compatible@2` (lockfile updated). The legacy `OPENAI_*`/`AI_GATEWAY_API_KEY` names stay in `.env.example` for `scripts/doctor.ts`/`env.ts` but are unused by `@venue/ai`.
- **LLMok provider option** (https://llmok.app): an OpenAI-compatible alternative to OpenRouter, selected via `AI_PROVIDER=llmok` (default model `gpt-5.4-mini`; LLMok serves Claude ids via the Anthropic API, so the OpenAI-compatible client uses the GPT family). `selectConciergeModel` resolves the provider from env and falls back to whichever key is present. Live-smoke verified against the real endpoint; provider errors (e.g. an upstream budget message) are masked from the client and logged server-side. Adds `LLMOK_API_KEY`/`LLMOK_BASE_URL`/`LLMOK_MODEL` env names.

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
