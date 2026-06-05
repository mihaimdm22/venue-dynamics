import { EMBED_MODEL } from "@venue/contracts";

/** RAG retrieval stub. Lane B wires pgvector similarity against rag_chunks. */
export async function ragSearch(_query: string): Promise<string[]> {
  void EMBED_MODEL;
  return [];
}
