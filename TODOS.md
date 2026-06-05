# TODOS (deferred / fast-follow)

## Lane B (agent) — make the chat real

- Replace `apps/web/src/app/api/chat/route.ts` keyword stub with AI SDK `streamText` + tools (adapt `@venue/ai` conciergeTools), provider factory + Gateway fallback, streaming UIMessage parts.
- Wire RAG: `ragSearch` -> pgvector similarity on `rag_chunks`.

## Lane A (engine) — full rules

- Per-grad thresholds (live band >=150, national artist >=200), artist-economics (fee/classSize), budget pivot (optimizeForBudget), discounts. Golden tests per case.
- Persist bookings to Neon (txDb) + render /order/[id] from snapshot.

## Lane D — ingestion + i18n

- Parse `knowledge/*.txt` -> vendors/venues/artists/photo-locations; embeddings.
- Full EN/RO message coverage + language toggle.

## Deferred tooling (post-floor)

- Storybook, Playwright + axe e2e, promptfoo evals, multi-job CI, heavy security/a11y ESLint plugins.

## Decisions to confirm

- Neon branch-per-Conductor-workspace vs shared dev DB.
- Auth: minimal password (current) vs Clerk.
