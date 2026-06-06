import { describe, expect, it, vi } from "vitest";

import { makeRetriever } from "./retriever";

describe("makeRetriever", () => {
  it("embeds the query, searches, and maps hits to snippets with score = 1 - distance", async () => {
    const embed = vi.fn().mockResolvedValue([0.1, 0.2, 0.3]);
    const search = vi.fn().mockResolvedValue([
      { content: "Crama Rasova seats 180", source: "venues.pdf", distance: 0.1 },
      { content: "INNA fee on request", source: null, distance: 0.4 },
    ]);

    const retrieve = makeRetriever(search, embed);
    const out = await retrieve("where can we host the banquet?", {
      topK: 5,
      model: "text-embedding-3-small",
      dim: 1536,
    });

    expect(embed).toHaveBeenCalledWith("where can we host the banquet?");
    expect(search).toHaveBeenCalledWith([0.1, 0.2, 0.3], 5);
    expect(out).toEqual([
      { text: "Crama Rasova seats 180", source: "venues.pdf", score: 0.9 },
      { text: "INNA fee on request", source: undefined, score: expect.closeTo(0.6, 5) },
    ]);
  });
});
