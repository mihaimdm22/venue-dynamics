import { chunkText, embedTexts, extractText, hasEmbeddings } from "@venue/ai";
import { insertRagChunks, recordIngestion } from "@venue/db";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

// PDF parsing + DB writes need the Node runtime (not edge).
export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

const json = (data: Record<string, unknown>, status = 200) => NextResponse.json(data, { status });

/**
 * Demo gate: mirror the middleware `(admin)` check (app_auth cookie === APP_PASSWORD). The
 * matcher excludes `/api/*` (except /api/chat), so this route guards itself. Open when no
 * password is configured (local dev).
 */
async function authorized(): Promise<boolean> {
  const pass = process.env.APP_PASSWORD;
  if (!pass) return true;
  const jar = await cookies();
  return jar.get("app_auth")?.value === pass;
}

/**
 * Ingest an uploaded PDF/text file into the RAG knowledge base: parse → chunk → embed → store in
 * pgvector (`rag_chunks`). Returns the source name + number of chunks added. Runtime companion to
 * the `pnpm embed` CLI, which seeds the knowledge/ folder at build time.
 */
export async function POST(req: Request): Promise<Response> {
  if (!(await authorized())) return json({ error: "Unauthorized (admin gate)." }, 401);
  if (!hasEmbeddings()) return json({ error: "EMBEDDING_API_KEY is not configured." }, 503);
  if (!process.env.DATABASE_URL) return json({ error: "DATABASE_URL is not configured." }, 503);

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return json({ error: "Expected multipart/form-data with a 'file' field." }, 400);
  }

  const file = form.get("file");
  if (!(file instanceof File)) return json({ error: "No file uploaded (field 'file')." }, 400);
  if (file.size > MAX_BYTES) return json({ error: "File too large (max 10 MB)." }, 413);

  const bytes = new Uint8Array(await file.arrayBuffer());
  let text: string;
  try {
    text = await extractText(bytes, file.name);
  } catch {
    return json({ error: "Could not read the file (corrupt or unsupported PDF?)." }, 422);
  }

  const chunks = chunkText(text);
  if (chunks.length === 0) return json({ error: "No extractable text in the file." }, 422);

  try {
    const embeddings = await embedTexts(chunks);
    const rows = chunks.map((content, i) => ({
      content,
      source: file.name,
      embedding: embeddings[i]!,
    }));
    const n = await insertRagChunks(rows);
    await recordIngestion(file.name, n);
    return json({ source: file.name, chunks: n });
  } catch (err) {
    await recordIngestion(file.name, 0, { error: String(err) }).catch(() => {});
    return json({ error: "Embedding or storage failed — check server logs." }, 502);
  }
}
