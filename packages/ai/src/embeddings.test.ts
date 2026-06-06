import { EMBED_DIM } from "@venue/contracts";
import { afterEach, describe, expect, it, vi } from "vitest";

import { embedQuery, embedTexts, hasEmbeddings } from "./embeddings";

const vec = (fill: number) => Array.from({ length: EMBED_DIM }, () => fill);

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("embeddings client", () => {
  it("hasEmbeddings reflects EMBEDDING_API_KEY", () => {
    vi.stubEnv("EMBEDDING_API_KEY", "");
    expect(hasEmbeddings()).toBe(false);
    vi.stubEnv("EMBEDDING_API_KEY", "sk-test");
    expect(hasEmbeddings()).toBe(true);
  });

  it("returns [] for no inputs without calling the API", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect(await embedTexts([])).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("throws a clear error when no key is set", async () => {
    vi.stubEnv("EMBEDDING_API_KEY", "");
    await expect(embedTexts(["hi"])).rejects.toThrow(/EMBEDDING_API_KEY/);
  });

  it("POSTs to the embeddings endpoint and returns vectors ordered by index", async () => {
    vi.stubEnv("EMBEDDING_API_KEY", "sk-test");
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        data: [
          { index: 1, embedding: vec(0.2) },
          { index: 0, embedding: vec(0.1) },
        ],
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const out = await embedTexts(["a", "b"]);
    expect(out).toHaveLength(2);
    expect(out[0]![0]).toBe(0.1); // reordered to index 0 first
    expect(out[1]![0]).toBe(0.2);

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toMatch(/\/embeddings$/);
    expect((init as RequestInit).method).toBe("POST");
    expect((init as { headers: Record<string, string> }).headers.authorization).toBe(
      "Bearer sk-test",
    );
  });

  it("rejects when the API returns a non-2xx status", async () => {
    vi.stubEnv("EMBEDDING_API_KEY", "sk-test");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: false, status: 429, text: async () => "rate limited" }),
    );
    await expect(embedTexts(["x"])).rejects.toThrow(/429/);
  });

  it("rejects when the embedding dimension is wrong", async () => {
    vi.stubEnv("EMBEDDING_API_KEY", "sk-test");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ data: [{ index: 0, embedding: [1, 2, 3] }] }),
      }),
    );
    await expect(embedQuery("x")).rejects.toThrow(new RegExp(`${EMBED_DIM}`));
  });
});
