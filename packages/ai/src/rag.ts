import { EMBED_DIM, EMBED_MODEL } from "@venue/contracts";

export interface KnowledgeSnippet {
  text: string;
  source?: string;
  score?: number;
}

/**
 * A db-backed retriever (pgvector similarity over rag_chunks). Injected by the
 * app when configured; absent here so packages/ai compiles + runs without I1.
 */
export type RetrieverFn = (
  query: string,
  opts: { topK: number; model: typeof EMBED_MODEL; dim: typeof EMBED_DIM },
) => Promise<KnowledgeSnippet[]>;

/**
 * Grounded knowledge retrieval. Degrades to [] when no retriever is wired or the
 * store is empty/erroring — ingestion (embeddings -> rag_chunks) is a later lane.
 */
export async function searchKnowledge(
  query: string,
  deps: { search?: RetrieverFn; topK?: number } = {},
): Promise<KnowledgeSnippet[]> {
  if (!deps.search || !query.trim()) return [];
  try {
    return await deps.search(query, { topK: deps.topK ?? 4, model: EMBED_MODEL, dim: EMBED_DIM });
  } catch {
    return [];
  }
}

/** Back-compat: the older string-snippet shape some callers expect. */
export async function ragSearch(
  query: string,
  deps: { search?: RetrieverFn; topK?: number } = {},
): Promise<string[]> {
  return (await searchKnowledge(query, deps)).map((s) => s.text);
}
