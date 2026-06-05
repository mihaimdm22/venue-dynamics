# Architecture

**Product:** Graduation Concierge — conversational booking for academic celebrations (Star Global Academic).
**Principle:** _LLM proposes, deterministic engine disposes._ The model selects catalog SKUs via typed tools; `packages/core` owns every price (integer bani). Nothing numeric is hallucinated.

**Stack:** Next.js 15 (App Router) · React 19 · Tailwind v4 · next-intl (EN/RO) · Drizzle ORM + Neon Postgres + pgvector (RAG) · AI SDK · pnpm + Turborepo.

```
apps/web   ── Next.js: (marketing) / (class)/concierge / (admin)/admin / order/[id] / api/chat
apps/scraper ─ ingestion -> Neon + rag_chunks (off the demo critical path)
packages/
  contracts ── FROZEN types + tool Zod schemas + EMBED_DIM   (imports nothing)
  core      ── pure pricing/rules engine                     (imports contracts, catalog)
  catalog   ── real Star Global catalog v2 (seed)            (imports contracts)
  db        ── Drizzle schema + Neon driver split + pgvector (imports contracts)
  ai        ── agent prompt + tools (call core) + RAG        (imports contracts, core, catalog)
  ui        ── shared ClassPlanSummary + cn                  (imports contracts)
  config    ── shared eslint + tailwind preset
```

Driver split: `db()` neon-http for serverless reads; `txDb()` neon-serverless Pool for transactional writes; migrations via DATABASE_URL_UNPOOLED. Demo can also run on a single long-lived `next dev` with the in-memory store in `apps/web/src/lib/store.ts`.
