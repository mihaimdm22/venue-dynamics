/**
 * PDF text extraction (Node server only — used by the `pnpm embed` CLI and the /api/knowledge
 * upload route). `pdf-parse` (and its pdfjs backend) is lazy-imported so it never loads unless a
 * PDF is actually parsed, keeping it out of bundles that only need the lighter RAG helpers.
 */
export async function extractPdfText(data: Uint8Array): Promise<string> {
  const { PDFParse } = await import("pdf-parse");
  const parser = new PDFParse({ data });
  try {
    const result = await parser.getText();
    return (result.text ?? "").trim();
  } finally {
    await parser.destroy();
  }
}

/** True when the bytes start with the `%PDF` magic header. */
export function looksLikePdf(data: Uint8Array): boolean {
  return (
    data.length >= 4 && data[0] === 0x25 && data[1] === 0x50 && data[2] === 0x44 && data[3] === 0x46
  );
}

/**
 * Extract plain text from a file's bytes: parse PDFs, decode everything else as UTF-8 text.
 * `name` is used only to disambiguate by extension when the magic header is inconclusive.
 */
export async function extractText(data: Uint8Array, name = ""): Promise<string> {
  if (looksLikePdf(data) || name.toLowerCase().endsWith(".pdf")) {
    return extractPdfText(data);
  }
  return new TextDecoder("utf-8").decode(data).trim();
}
