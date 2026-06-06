# Deploy: Vercel + Neon (Graduation Concierge)

How `apps/web` deploys to Vercel and how the Neon Postgres branch-per-preview
integration wires up. This lane (I8) owns the **platform + integration**; lane I1
owns the DB code (schema/migrations/seeders), I6 owns `env.ts` validation, I2 owns
the AI provider. Env values are **never** committed here — only variable **names**.

## 1. First deploy (~10 minutes)

1. **Import the repo** into Vercel (New Project → import `venue-dynamics`). Vercel
   auto-detects Next.js; `vercel.json` pins the install/build commands and the
   `fra1` region (EU-central, co-located with Neon `eu-central-1`).
2. **Add the Neon integration** (Vercel → Integrations → Neon → Connect). It
   provisions the database and injects `DATABASE_URL` + `DATABASE_URL_UNPOOLED`
   into each Vercel environment, and creates a **Neon branch per preview deploy**
   (see §3).
3. **Set the remaining env vars** (§2) in Project → Settings → Environment Variables
   for Production, Preview, and Development.
4. **Deploy.** Push to a branch → Vercel opens a **Preview**. Merge to `main` →
   **Production**. No CI secrets needed — Vercel's Git integration drives both.

CI (`.github/workflows/deploy.yml`) is a **fallback** only: it stays inert unless
`VERCEL_TOKEN` + `VERCEL_PROJECT_ID` repo secrets exist. If you enable the CLI path,
**turn off Vercel's automatic Git deploys** in the dashboard first — otherwise both
the Git integration and the workflow deploy the same PR/commit (two previews per PR).

## 2. Environment variables (names only)

The source of truth is `apps/web/src/env.ts` (lane I6). It fails the build fast
with `Invalid environment variables` if a **boot-gating** var is malformed.

### Boot-gating — validated by `env.ts`

A present-but-empty required secret (`KEY=""`) fails the build; everything is `.optional()` so the
demo boots without external services.

| Name                         | Required?             | Purpose                                                                                                                                                |
| ---------------------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `DATABASE_URL`               | optional\*            | Pooled Neon connection (serverless reads). Injected by the Neon integration.                                                                           |
| `DATABASE_URL_UNPOOLED`      | optional\*            | Direct Neon connection for the migrate step — `tsx src/migrate.ts` (§4).                                                                               |
| `OPENROUTER_API_KEY`         | optional              | AI provider key (OpenRouter via the Vercel AI SDK). No key → deterministic offline concierge.                                                          |
| `OPENROUTER_BASE_URL`        | optional              | AI provider base URL override.                                                                                                                         |
| `EMBEDDING_API_KEY`          | optional              | Embeddings (RAG); frozen `EMBED_DIM`/`EMBED_MODEL`.                                                                                                    |
| `APP_PASSWORD`               | optional              | Minimal demo auth for the `(admin)` area.                                                                                                              |
| `UPSTASH_REDIS_REST_URL`     | optional              | Rate-limit backend (in-memory limiter used when absent).                                                                                               |
| `UPSTASH_REDIS_REST_TOKEN`   | optional              | Rate-limit backend token.                                                                                                                              |
| `NEXT_PUBLIC_DEFAULT_LOCALE` | default `en`          | `en` \| `ro`. Inlined at build time.                                                                                                                   |
| `NEXT_PUBLIC_SITE_URL`       | optional              | Absolute origin for OG/social/canonical URLs; consumed via `lib/site-url.ts` (`metadataBase`), validated as a URL here. Falls back to the prod domain. |
| `NODE_ENV`                   | default `development` | `development` \| `test` \| `production`.                                                                                                               |

\* Optional in the validator (the demo can run on the in-memory store), but
**required for a DB-backed deploy**. With no `DATABASE_URL`, `/api/health` reports
`db: "skipped"` and the app uses `apps/web/src/lib/store.ts`.

### Consumed by code, NOT validated by `env.ts`

| Name                                               | Owner | Note                                                                       |
| -------------------------------------------------- | ----- | -------------------------------------------------------------------------- |
| `AI_PROVIDER`                                      | I2    | `openrouter` (default) \| `llmok` — provider selector read by `@venue/ai`. |
| `OPENROUTER_MODEL` / `OPENROUTER_FALLBACK_MODELS`  | I2    | Model id + fallbacks (see `.env.example`).                                 |
| `LLMOK_API_KEY` / `LLMOK_BASE_URL` / `LLMOK_MODEL` | I2    | Alternative OpenAI-compatible provider (when `AI_PROVIDER=llmok`).         |
| `LOG_LEVEL`                                        | I8    | pino level (`info` default); read from `process.env` in `lib/logger.ts`.   |

> `env.ts` (lane I6) is the source of truth — re-sync this table when its schema changes.

## 3. Branch-per-preview database

The Neon–Vercel integration creates an isolated **Neon branch** for every Vercel
Preview deploy and injects that branch's `DATABASE_URL`/`DATABASE_URL_UNPOOLED`
into the preview's environment. Each PR gets a throwaway DB seeded from the parent
branch — no shared-state contamination between previews. The branch is removed when
the preview is deleted.

## 4. Migrations on deploy (automated)

`vercel.json`'s `buildCommand` runs migrations **before** the Next build, guarded so
the keyless/DB-less demo still builds:

```sh
if [ -n "$DATABASE_URL_UNPOOLED" ] || [ -n "$DATABASE_URL" ]; then pnpm --filter @venue/db migrate; fi \
  && pnpm turbo run build --filter=@venue/web
```

- DB env present (Production/Preview with Neon connected) → `pnpm --filter @venue/db migrate`
  applies the journaled migrations over the **unpooled** connection (`runMigrations()`
  reads `DATABASE_URL_UNPOOLED ?? DATABASE_URL` — `neon-http` is unreliable for migrations).
  The package filter is **required**: this Vercel project sets **Root Directory = `apps/web`**,
  so the build's CWD is `apps/web`. A bare `pnpm db:migrate` resolves a _root_ package.json
  script and is unresolvable from `apps/web` — pnpm falls through to `pnpm exec` and dies with
  `ERR_PNPM_RECURSIVE_EXEC_FIRST_FAIL` (Command "db:migrate" not found, exit 254).
  `--filter @venue/db migrate` (what the root `db:migrate` alias expands to) resolves the
  package by name from any CWD. A migration **error fails the build** (fail fast — no
  half-migrated deploy).
- No DB env (offline demo) → the migrate step is skipped and the app builds + boots on
  the in-memory store.

Run `pnpm db:seed` once manually (or from the Neon SQL console) if you want demo data;
seeding is **not** part of the build.

## 5. Scraper cron (contract — not yet wired)

`vercel.json` intentionally ships **without** a `crons` entry. A Vercel cron fires
on schedule in production; pointing it at a route that doesn't exist yet produces a
recurring 404. When the ingestion lane lands `apps/web/src/app/api/cron/ingest`
(guarded by a `CRON_SECRET` check), add:

```jsonc
// vercel.json
"crons": [{ "path": "/api/cron/ingest", "schedule": "0 4 * * *" }]
```

## 6. Conductor / dev-DB decision (open)

From `TODOS.md`: each Conductor workspace can either use its **own Neon branch**
(full isolation, mirrors the preview model) or a **shared dev DB** (simpler, risk of
cross-workspace writes). Undecided. For the live demo the app can also run on a
single long-lived `next dev` + the in-memory store — no DB required.

## 7. Ops & reliability surfaces (owned by I8)

| Surface              | Path / file                                                    | Behavior                                                                                                                              |
| -------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Health probe         | `GET /api/health`                                              | `{ status, db, version, region, ts }`. `200` healthy (`db: up`/`skipped`), `503` on `db: down`. Ungated (middleware excludes `/api`). |
| Route error boundary | `app/error.tsx`                                                | Recoverable error + retry.                                                                                                            |
| Root error boundary  | `app/global-error.tsx`                                         | Catches root-layout errors (production builds only).                                                                                  |
| 404                  | `app/not-found.tsx`                                            | Friendly not-found page.                                                                                                              |
| Loading              | `app/loading.tsx`                                              | Route-level suspense fallback.                                                                                                        |
| Request logging      | `app/lib/request-log.ts`                                       | `withRequestLog` over pino (Node runtime only).                                                                                       |
| Analytics            | `@vercel/analytics` + `@vercel/speed-insights` in `layout.tsx` | No-op locally; live on Vercel.                                                                                                        |
