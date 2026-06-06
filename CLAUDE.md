# CLAUDE.md — Venue Dynamics / Graduation Concierge

Monorepo (pnpm + Turborepo). See `ARCHITECTURE.md` and `.context/ownership.md`.

## Commands

- `pnpm install` · `pnpm dev` (web) · `pnpm verify` (typecheck+lint+test) · `pnpm doctor`
- DB: `pnpm db:generate` · `pnpm db:migrate` · `pnpm db:studio` · `pnpm db:seed`

## Testing

CI runs every check on every PR, but as **parallel** jobs (lint / typecheck / test / build) plus `e2e` and CodeQL — keep them green, but they no longer run serially.

- **Iterate:** `pnpm test:affected` runs only the tests related to files changed vs `origin/main`. Use this while coding.
- **Gate once:** run full `pnpm verify` (typecheck + lint + enforced 90% coverage) **before** opening a PR / shipping, not after every edit. Agents: `test:affected` during the loop, `verify` once at the end — do not re-run the whole suite on every change.
- **Slow lane (CI-only):** `pnpm e2e` (Playwright) and CodeQL run per PR on CI; don't run them locally per change.

## Rules

- Money is integer **bani**. The engine (`packages/core`) is the ONLY place prices are computed.
- `packages/contracts` is FROZEN — propose changes in `.context/contract-changes.md`.
- Import only `@venue/contracts` + your lane's dir + declared deps (see ownership.md).
- Plans: `docs/superpowers/specs/2026-06-05-graduation-concierge-10x-plan.md` (product) and `...-repo-skeleton-architecture-plan.md` (this skeleton + /autoplan review).

## Skill routing

When a request matches a gstack skill, invoke it. Bugs → /investigate · QA → /qa · review → /review · ship → /ship.
