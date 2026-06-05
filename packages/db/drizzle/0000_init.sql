-- pgvector must exist before any vector column. drizzle-kit will not emit this.
CREATE EXTENSION IF NOT EXISTS vector;

-- (Run `pnpm db:generate` to emit table DDL from src/schema.ts, then this
-- index migration applies on top. Embedding dim is frozen at 1536 = EMBED_DIM.)
-- HNSW index for cosine similarity retrieval:
-- CREATE INDEX IF NOT EXISTS rag_chunks_embedding_idx
--   ON rag_chunks USING hnsw (embedding vector_cosine_ops);
