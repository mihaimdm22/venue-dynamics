import { describe, expect, it, vi } from "vitest";

import { ragSearch, searchKnowledge } from "./rag";

describe("searchKnowledge", () => {
  it("degrades to [] when no retriever is wired (rag_chunks unseeded)", async () => {
    expect(await searchKnowledge("live band")).toEqual([]);
  });

  it("degrades to [] for a blank query even with a retriever", async () => {
    const search = vi.fn();
    expect(await searchKnowledge("   ", { search })).toEqual([]);
    expect(search).not.toHaveBeenCalled();
  });

  it("returns grounded snippets from an injected retriever", async () => {
    const search = vi
      .fn()
      .mockResolvedValue([{ text: "Live band unlocks at 150 graduates.", source: "kb#band" }]);
    const out = await searchKnowledge("band", { search });
    expect(search).toHaveBeenCalledWith("band", expect.objectContaining({ topK: 4 }));
    expect(out[0]?.text).toContain("Live band");
  });

  it("swallows retriever errors and degrades to [] (never breaks a turn)", async () => {
    const search = vi.fn().mockRejectedValue(new Error("db down"));
    expect(await searchKnowledge("x", { search })).toEqual([]);
  });

  it("ragSearch back-compat maps to string snippets", async () => {
    const search = vi.fn().mockResolvedValue([{ text: "snippet A" }, { text: "snippet B" }]);
    expect(await ragSearch("x", { search })).toEqual(["snippet A", "snippet B"]);
    expect(await ragSearch("x")).toEqual([]);
  });
});
