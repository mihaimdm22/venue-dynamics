import { EMBED_DIM } from "@venue/contracts";
import { sql } from "drizzle-orm";
import { customType } from "drizzle-orm/pg-core";

import { db } from "./client";

/**
 * Shared embedding → pgvector literal. One source of truth for the dimension +
 * finiteness checks, reused by the `vector` column type and `searchKnowledge`,
 * so a bad embedding (wrong length, NaN/Infinity) fails with an actionable error
 * instead of a cryptic Postgres parse error.
 */
export function toVectorLiteral(values: number[], dim: number): string {
  if (values.length !== dim) {
    throw new Error(`vector(${dim}) expects ${dim} numbers, got ${values.length}`);
  }
  if (!values.every(Number.isFinite)) {
    throw new Error(`vector(${dim}) expects finite numbers (got NaN/Infinity)`);
  }
  return `[${values.join(",")}]`;
}

/** pgvector column. Dimension is frozen by @venue/contracts EMBED_DIM. */
export const vector = (name: string, dim: number) =>
  customType<{ data: number[]; driverData: string }>({
    dataType() {
      return `vector(${dim})`;
    },
    toDriver(value: number[]) {
      return toVectorLiteral(value, dim);
    },
    fromDriver(value: string) {
      return value.slice(1, -1).split(",").map(Number);
    },
  })(name);

export interface KnowledgeHit {
  id: number;
  content: string;
  source: string | null;
  distance: number;
}

/** Anything that can run a raw SQL query — neon-http db() (default) or a PGlite handle in tests. */
type Executable = { execute: (query: ReturnType<typeof sql>) => Promise<unknown> };

/**
 * Top-k RAG chunks ordered by cosine distance to a query EMBEDDING (lower = closer).
 * Generating the embedding from text is the AI lane's (I2) job — this stays a pure DB
 * helper so the lane is self-contained and hermetically testable. `conn` defaults to
 * the serverless read client; tests inject a PGlite handle.
 */
export async function searchKnowledge(
  queryEmbedding: number[],
  k = 5,
  conn: Executable = db(),
): Promise<KnowledgeHit[]> {
  const lit = toVectorLiteral(queryEmbedding, EMBED_DIM);
  const limit = Math.min(Math.max(1, Math.trunc(k)), 100); // clamp top-k before it hits a request boundary
  const q = sql`select id, content, source, (embedding <=> ${lit}::vector) as distance
                from rag_chunks
                where embedding is not null
                order by distance asc
                limit ${limit}`;
  const res = await conn.execute(q);
  const rows = (Array.isArray(res) ? res : ((res as { rows?: unknown[] }).rows ?? [])) as Array<{
    id: number;
    content: string;
    source: string | null;
    distance: number | string;
  }>;
  return rows.map((r) => ({
    id: Number(r.id),
    content: r.content,
    source: r.source,
    distance: Number(r.distance),
  }));
}
