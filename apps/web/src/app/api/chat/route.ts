import { handleConciergeChat, makeRetriever } from "@venue/ai";
import { searchKnowledge as dbSearchKnowledge } from "@venue/db";

// Relative (not the "@/" alias) so the route is unit-testable under zero-config
// vitest without shared test infra (the vitest config belongs to lane I7).
import { getCart, setCart } from "../../../lib/store";

export const runtime = "nodejs";
export const maxDuration = 30;

// Wire RAG grounding only when both a DB and an embeddings key are configured; otherwise the
// concierge runs ungrounded (searchKnowledge returns []). Composes the AI-layer query embedder
// with the DB-layer pgvector cosine search (kept here because the route owns @venue/db).
const retrieve =
  process.env.DATABASE_URL && process.env.EMBEDDING_API_KEY
    ? makeRetriever((embedding, topK) => dbSearchKnowledge(embedding, topK))
    : undefined;

/** Integration owner: delegates to @venue/ai; injects the dev in-memory cart store + RAG retriever. */
export function POST(req: Request): Promise<Response> {
  return handleConciergeChat(req, { loadCart: getCart, saveCart: setCart, retrieve });
}
