import type { Database } from "./client";
import { txDb } from "./client";
import { ingestionRuns, ragChunks } from "./schema";

/** One embedded chunk ready to land in `rag_chunks`. */
export interface RagChunkInput {
  content: string;
  source?: string | null;
  metadata?: unknown;
  embedding: number[];
}

/**
 * Insert embedded chunks into `rag_chunks` (pgvector). Batched in a single statement. The
 * `vector` column type validates each embedding's dimension/finiteness before it reaches Postgres.
 * Accepts an injected handle (txDb in prod, a PGlite handle in tests). Returns the row count.
 */
export async function insertRagChunks(
  rows: RagChunkInput[],
  conn: Database = txDb(),
): Promise<number> {
  if (rows.length === 0) return 0;
  await conn.insert(ragChunks).values(
    rows.map((r) => ({
      content: r.content,
      source: r.source ?? null,
      metadata: r.metadata ?? null,
      embedding: r.embedding,
    })),
  );
  return rows.length;
}

/** Record a finished ingestion run for observability (`ingestion_runs`). */
export async function recordIngestion(
  source: string,
  chunks: number,
  opts: { status?: string; error?: string | null } = {},
  conn: Database = txDb(),
): Promise<void> {
  await conn.insert(ingestionRuns).values({
    source,
    chunks,
    status: opts.status ?? (opts.error ? "error" : "done"),
    error: opts.error ?? null,
    finishedAt: new Date(),
  });
}
