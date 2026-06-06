import { embedQuery } from "./embeddings";
import type { RetrieverFn } from "./rag";

/**
 * A pgvector cosine search over `rag_chunks`: an embedding + top-k → hits. Injected by the app,
 * which owns `@venue/db` (this keeps `@venue/ai` free of a DB dependency). Mirrors the shape of
 * `@venue/db`'s `searchKnowledge`.
 */
export type VectorSearchFn = (
  embedding: number[],
  topK: number,
) => Promise<{ content: string; source: string | null; distance: number }[]>;

/**
 * Compose query embedding + a vector search into a {@link RetrieverFn} the concierge can call.
 * `score` is `1 - cosineDistance`, so higher is more similar.
 */
export function makeRetriever(
  search: VectorSearchFn,
  embed: (q: string) => Promise<number[]> = embedQuery,
): RetrieverFn {
  return async (query, { topK }) => {
    const vec = await embed(query);
    const hits = await search(vec, topK);
    return hits.map((h) => ({
      text: h.content,
      source: h.source ?? undefined,
      score: 1 - h.distance,
    }));
  };
}
