/**
 * Build RAG embeddings into rag_chunks (pgvector).
 *
 * Reads every .pdf/.txt/.md file in the knowledge/ folder, extracts text, chunks it, embeds the
 * chunks (text-embedding-3-small), and stores them so the concierge can answer from them.
 *
 *   pnpm embed                              # ingest ./knowledge
 *   pnpm --filter @venue/scraper embed -- ../some/dir
 *
 * Needs EMBEDDING_API_KEY + DATABASE_URL (loaded from the repo-root .env.local when present).
 */
import { readdir, readFile } from "node:fs/promises";
import { extname, join, resolve } from "node:path";

import { chunkText, embedTexts, extractText, hasEmbeddings } from "@venue/ai";
import { closeDb, insertRagChunks, recordIngestion } from "@venue/db";

// Load repo-root env when running outside Next (the CLI gets no automatic .env.local).
try {
  process.loadEnvFile(resolve(process.cwd(), "../../.env.local"));
} catch {
  // No .env.local — fall back to whatever the shell exports.
}

const KNOWLEDGE_DIR = resolve(process.cwd(), process.argv[2] ?? "../../knowledge");
const SUPPORTED = new Set([".pdf", ".txt", ".md"]);

async function main() {
  if (!hasEmbeddings()) {
    throw new Error("EMBEDDING_API_KEY is not set — add it to .env.local before embedding.");
  }
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not set — add your Neon/pgvector URL to .env.local.");
  }

  const files = (await readdir(KNOWLEDGE_DIR)).filter((f) =>
    SUPPORTED.has(extname(f).toLowerCase()),
  );
  if (files.length === 0) {
    console.log(`[embed] no .pdf/.txt/.md files in ${KNOWLEDGE_DIR} — nothing to do.`);
    return;
  }

  let total = 0;
  for (const file of files) {
    try {
      const bytes = await readFile(join(KNOWLEDGE_DIR, file));
      const text = await extractText(new Uint8Array(bytes), file);
      const chunks = chunkText(text);
      if (chunks.length === 0) {
        console.log(`[embed] ${file}: no text, skipped`);
        continue;
      }
      const embeddings = await embedTexts(chunks);
      const rows = chunks.map((content, i) => ({
        content,
        source: file,
        embedding: embeddings[i]!,
      }));
      const n = await insertRagChunks(rows);
      await recordIngestion(file, n);
      total += n;
      console.log(`[embed] ${file}: ${n} chunks embedded`);
    } catch (err) {
      console.error(`[embed] ${file}: FAILED —`, err instanceof Error ? err.message : err);
      await recordIngestion(file, 0, { error: String(err) }).catch(() => {});
    }
  }
  console.log(`[embed] done — ${total} chunks across ${files.length} file(s).`);
}

main()
  .catch((e) => {
    console.error("[embed] fatal:", e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => closeDb());
