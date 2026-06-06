import type { BookingSummary } from "@venue/contracts";

/** Minimal structural shape of a useChat UIMessage (kept React-free so it's node-testable). */
type StreamPart = { type: string; text?: string; data?: unknown };
export type StreamMessage = { parts?: StreamPart[] };

/** The latest reconciled cart summary streamed as a stable `data-cart` part, or null. */
export function latestCartSummary(messages: StreamMessage[]): BookingSummary | null {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const parts = messages[i]?.parts ?? [];
    for (let j = parts.length - 1; j >= 0; j -= 1) {
      const p = parts[j];
      if (p?.type === "data-cart" && p.data) return p.data as BookingSummary;
    }
  }
  return null;
}

/** Concatenated text of a streamed message's text parts. */
export function messageText(message: StreamMessage): string {
  return (message.parts ?? [])
    .filter(
      (p): p is StreamPart & { text: string } => p.type === "text" && typeof p.text === "string",
    )
    .map((p) => p.text)
    .join("");
}
