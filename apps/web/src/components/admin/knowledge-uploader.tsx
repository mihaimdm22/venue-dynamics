"use client";

import { useState } from "react";

type Result = { ok: true; source: string; chunks: number } | { ok: false; error: string };

/**
 * Admin uploader: POST a PDF (or .txt) to /api/knowledge/upload, which parses → chunks →
 * embeds → stores it in pgvector so the concierge can answer from it. Runtime additions to the
 * RAG knowledge base (the CLI `pnpm embed` seeds knowledge/ at build time).
 */
export function KnowledgeUploader() {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const input = form.elements.namedItem("file") as HTMLInputElement | null;
    const file = input?.files?.[0];
    if (!file || busy) return;

    setBusy(true);
    setResult(null);
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/knowledge/upload", { method: "POST", body });
      const data = (await res.json()) as { source?: string; chunks?: number; error?: string };
      if (!res.ok) {
        setResult({ ok: false, error: data.error ?? `Upload failed (${res.status})` });
      } else {
        setResult({ ok: true, source: data.source ?? file.name, chunks: data.chunks ?? 0 });
        form.reset();
      }
    } catch {
      setResult({ ok: false, error: "Network error — could not reach the server." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-[var(--apg-radius-lg)] border border-[var(--apg-slate-200)] bg-white p-6 shadow-[var(--apg-shadow-md)]">
      <h2 className="apg-display text-2xl text-[var(--apg-ink)]">Knowledge base</h2>
      <p className="mt-1 text-sm text-[var(--apg-slate-500)]">
        Upload a PDF (offers, venue sheets, riders). It is chunked, embedded and stored so the
        concierge can answer from it.
      </p>
      <form onSubmit={onSubmit} className="mt-4 flex flex-wrap items-center gap-3">
        <input
          type="file"
          name="file"
          accept="application/pdf,.pdf,.txt,text/plain"
          className="text-sm text-[var(--apg-slate-700)] file:mr-3 file:rounded-[var(--apg-radius-full)] file:border-0 file:bg-[var(--apg-slate-100)] file:px-4 file:py-2 file:text-sm file:font-medium file:text-[var(--apg-violet)]"
        />
        <button
          type="submit"
          disabled={busy}
          className="rounded-[var(--apg-radius-full)] bg-[var(--apg-violet)] px-5 py-2 text-sm font-semibold text-white shadow-[var(--apg-shadow-md)] transition hover:bg-[var(--apg-violet-strong)] disabled:opacity-60"
        >
          {busy ? "Embedding…" : "Upload & embed"}
        </button>
      </form>
      {result ? (
        <p
          className={`mt-3 text-sm ${result.ok ? "text-[var(--apg-violet)]" : "text-[var(--apg-coral)]"}`}
          aria-live="polite"
        >
          {result.ok
            ? `Embedded "${result.source}" → ${result.chunks} chunk${result.chunks === 1 ? "" : "s"} added.`
            : result.error}
        </p>
      ) : null}
    </section>
  );
}
