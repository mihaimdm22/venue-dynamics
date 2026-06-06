-- The HNSW index already exists from migration 0000 (hand-authored). This migration only records
-- it in the Drizzle snapshot so `generate`/`push` stay aware of it; IF NOT EXISTS keeps it a no-op
-- on any DB that already ran 0000.
CREATE INDEX IF NOT EXISTS "rag_chunks_embedding_idx" ON "rag_chunks" USING hnsw ("embedding" vector_cosine_ops);