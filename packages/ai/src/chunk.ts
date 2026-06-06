/** Options for {@link chunkText}. */
export interface ChunkOptions {
  /** Target characters per chunk (default 900 ≈ a few hundred tokens). */
  size?: number;
  /** Characters of overlap carried into the next chunk so context isn't cut mid-thought (default 150). */
  overlap?: number;
}

/**
 * Split text into overlapping chunks for embedding. Pure + deterministic (easy to unit-test).
 * Prefers to cut on a paragraph/sentence/space boundary near the target size so chunks stay coherent.
 */
export function chunkText(text: string, opts: ChunkOptions = {}): string[] {
  const size = Math.max(1, opts.size ?? 900);
  const overlap = Math.max(0, Math.min(opts.overlap ?? 150, size - 1));
  const clean = text
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  if (!clean) return [];
  if (clean.length <= size) return [clean];

  const chunks: string[] = [];
  let start = 0;
  while (start < clean.length) {
    let end = Math.min(start + size, clean.length);
    if (end < clean.length) {
      // Break on the latest natural boundary in the second half of the window.
      const slice = clean.slice(start, end);
      const brk = Math.max(
        slice.lastIndexOf("\n\n"),
        slice.lastIndexOf("\n"),
        slice.lastIndexOf(". "),
        slice.lastIndexOf(" "),
      );
      if (brk > size * 0.5) end = start + brk + 1;
    }
    const chunk = clean.slice(start, end).trim();
    if (chunk) chunks.push(chunk);
    if (end >= clean.length) break;
    start = Math.max(end - overlap, start + 1);
  }
  return chunks;
}
