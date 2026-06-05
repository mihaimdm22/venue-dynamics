/** Build RAG embeddings into rag_chunks (pgvector). Stub. */
import { EMBED_DIM, EMBED_MODEL } from "@venue/contracts";

async function main() {
  console.log(`[embed] model=${EMBED_MODEL} dim=${EMBED_DIM} — chunk + embed knowledge/ (stub).`);
  // TODO(Lane D): chunk knowledge docs -> embeddings -> rag_chunks.
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
