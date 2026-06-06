import { EMBED_DIM, EMBED_MODEL } from "@venue/contracts";

const DEFAULT_BASE = "https://api.openai.com/v1";

function embedConfig() {
  const apiKey = process.env.EMBEDDING_API_KEY ?? "";
  const baseURL = (process.env.EMBEDDING_BASE_URL ?? DEFAULT_BASE).replace(/\/+$/, "");
  const model = process.env.EMBEDDING_MODEL ?? EMBED_MODEL;
  return { apiKey, baseURL, model };
}

/** True when an embeddings key is configured (RAG ingestion/retrieval is possible). */
export function hasEmbeddings(): boolean {
  return Boolean(process.env.EMBEDDING_API_KEY);
}

interface EmbeddingsResponse {
  data: { embedding: number[]; index: number }[];
}

/**
 * Embed texts via an OpenAI-compatible `/embeddings` endpoint (model `EMBED_MODEL`, `EMBED_DIM`
 * dims). Uses `fetch` (no SDK dep) so it works with OpenAI or any compatible provider configured
 * through `EMBEDDING_API_KEY` / `EMBEDDING_BASE_URL`. Returns one vector per input, in order.
 */
export async function embedTexts(texts: string[]): Promise<number[][]> {
  if (texts.length === 0) return [];
  const { apiKey, baseURL, model } = embedConfig();
  if (!apiKey) throw new Error("EMBEDDING_API_KEY is not set — required to embed knowledge.");

  const res = await fetch(`${baseURL}/embeddings`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({ model, input: texts }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Embeddings request failed (${res.status}): ${detail.slice(0, 200)}`);
  }

  const json = (await res.json()) as EmbeddingsResponse;
  const sorted = [...json.data].sort((a, b) => a.index - b.index).map((d) => d.embedding);
  for (const v of sorted) {
    if (v.length !== EMBED_DIM) {
      throw new Error(`Expected ${EMBED_DIM}-dim embeddings, got ${v.length} (model ${model}).`);
    }
  }
  return sorted;
}

/** Embed a single query string. */
export async function embedQuery(text: string): Promise<number[]> {
  const [vec] = await embedTexts([text]);
  if (!vec) throw new Error("Embedding returned no vector for the query.");
  return vec;
}
