# CLAUDE.md — Venue Dynamics / Graduation Concierge

Monorepo (pnpm + Turborepo). See `ARCHITECTURE.md` and `.context/ownership.md`.

## Commands

- `pnpm install` · `pnpm dev` (web) · `pnpm verify` (typecheck+lint+test) · `pnpm doctor`
- DB: `pnpm db:generate` · `pnpm db:migrate` · `pnpm db:studio` · `pnpm db:seed`

## Rules

- Money is integer **bani**. The engine (`packages/core`) is the ONLY place prices are computed.
- `packages/contracts` is FROZEN — propose changes in `.context/contract-changes.md`.
- Import only `@venue/contracts` + your lane's dir + declared deps (see ownership.md).
- Plans: `docs/superpowers/specs/2026-06-05-graduation-concierge-10x-plan.md` (product) and `...-repo-skeleton-architecture-plan.md` (this skeleton + /autoplan review).

## Skill routing

When a request matches a gstack skill, invoke it. Bugs → /investigate · QA → /qa · review → /review · ship → /ship.
