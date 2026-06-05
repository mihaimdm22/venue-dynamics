# Venue Dynamics — Graduation Concierge

Conversational booking concierge for academic celebrations (Star Global Academic), for Hack A Ton 2026.
Monorepo: Next.js 15 + Neon/Drizzle + pgvector RAG + AI SDK, pnpm + Turborepo.

## Quickstart

```bash
pnpm install
cp .env.example .env.local   # add Neon URL + provider key when wiring DB/LLM
pnpm verify                  # typecheck + lint + golden pricing test
pnpm --filter @venue/web dev # http://localhost:3000  (/concierge, /admin)
pnpm doctor                  # env preflight
```

See `ARCHITECTURE.md`, `.context/ownership.md`, and `docs/superpowers/specs/` (product plan + skeleton plan + /autoplan review).
