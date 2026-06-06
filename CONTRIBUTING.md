# Contributing — Venue Dynamics / Graduation Concierge

A pnpm + Turborepo monorepo built by 8 parallel lanes. This guide covers setup, the
lane-ownership boundaries that keep parallel work merge-safe, and the checks every PR
must pass. See also `README.md` (configuration + commit conventions), `CLAUDE.md`,
and `ARCHITECTURE.md`.

## Setup

```bash
corepack enable          # use the pinned pnpm (see packageManager)
pnpm install             # Node >= 22 (CI runs Node 24; see .nvmrc)
cp .env.example .env.local   # fill in values (never commit them)
pnpm dev                 # run apps/web
pnpm verify              # typecheck + lint + test (run before every PR)
```

Database commands: `pnpm db:generate` · `pnpm db:migrate` · `pnpm db:seed` · `pnpm db:studio`.
Deploy + Neon integration: see `docs/deploy/neon-vercel.md`.

## Lane ownership

Each lane owns a directory and imports only `@venue/contracts`, its own dir, and its
declared deps. The authoritative map lives in `.context/ownership.md`; the high-level
boundaries (from `ARCHITECTURE.md`):

| Area                                                                         | Owner                                                      |
| ---------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `packages/contracts` (FROZEN types + Zod schemas)                            | shared — propose changes in `.context/contract-changes.md` |
| `packages/core` (pure pricing/rules engine, integer **bani**)                | engine lane                                                |
| `packages/db` (Drizzle schema + Neon driver + migrations)                    | database lane                                              |
| `packages/ai` (agent prompt + tools + RAG)                                   | AI lane                                                    |
| `packages/catalog` (Star Global catalog seed)                                | catalog lane                                               |
| `apps/web/src/env.ts`, `apps/web/src/middleware.ts`                          | FROZEN — single owner                                      |
| `.github/**`, `vercel.json`, reliability pages, `/api/health`, observability | platform/ops (I8)                                          |

**Rules that protect parallel lanes:**

- Money is integer **bani**. Prices are computed only in `packages/core` — nothing numeric elsewhere.
- `packages/contracts` is **FROZEN**. Don't edit it; propose changes in `.context/contract-changes.md`.
- Env changes are **additive names** only (update `.env.example`); never commit secrets/values.

## Merge protocol

- Branch per lane; rebase on `main` before opening a PR so previews build against current main.
- Fill in the PR template (lane + checklist). `pnpm verify` must be green.
- Changes to frozen/shared files (`packages/contracts`, `env.ts`, `middleware.ts`,
  `turbo.json`, lockfile, `.github/`) require the code owner's review (see `.github/CODEOWNERS`).

## Quality gates

- `pnpm verify` = `typecheck` + `lint` + `test`. Tests must carry real assertions.
- CI runs `verify` + `turbo run build` + secret scan on every PR and push to `main`.
- Coverage gate (`pnpm coverage`, ≥90%) and e2e (`pnpm test:e2e`) are enabled by the
  testing lane (placeholders are staged in `.github/workflows/ci.yml`).

## Commit conventions

Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`, …); enforced by commitlint +
husky. `lint-staged` runs `eslint --fix` + `prettier --write` on staged files.
