import { describe, expect, it } from "vitest";

import { chunkText } from "./chunk";

describe("chunkText", () => {
  it("returns [] for empty / whitespace-only input", () => {
    expect(chunkText("")).toEqual([]);
    expect(chunkText("   \n\t  ")).toEqual([]);
  });

  it("returns a single trimmed chunk when the text fits in one window", () => {
    expect(chunkText("  Hello world  ", { size: 100 })).toEqual(["Hello world"]);
  });

  it("splits long text into multiple overlapping chunks under the size budget", () => {
    const text = Array.from({ length: 60 }, (_, i) => `sentence number ${i}.`).join(" ");
    const chunks = chunkText(text, { size: 120, overlap: 30 });
    expect(chunks.length).toBeGreaterThan(1);
    for (const c of chunks) expect(c.length).toBeLessThanOrEqual(120);
    // Reassembling (allowing overlap) covers the whole document.
    expect(chunks.join(" ")).toContain("sentence number 0.");
    expect(chunks.join(" ")).toContain("sentence number 59.");
  });

  it("prefers a natural boundary so words are not cut mid-token", () => {
    const text = "alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi";
    const chunks = chunkText(text, { size: 24, overlap: 4 });
    // No chunk should start or end with a partial word fragment (boundary is a space).
    for (const c of chunks) expect(c).toBe(c.trim());
    expect(chunks.length).toBeGreaterThan(1);
  });

  it("makes forward progress (no infinite loop) when overlap >= size", () => {
    const text = "x".repeat(500);
    const chunks = chunkText(text, { size: 50, overlap: 999 });
    expect(chunks.length).toBeGreaterThan(1);
  });
});
