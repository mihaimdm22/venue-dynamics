import { EMBED_DIM } from "@venue/contracts";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { ragChunks } from "./schema";
import { makeTestDb, type TestDb } from "./testing";
import { searchKnowledge, toVectorLiteral } from "./vector";

const e = (fill: (i: number) => number) => Array.from({ length: EMBED_DIM }, (_, i) => fill(i));

let tdb: TestDb;
beforeAll(async () => {
  tdb = await makeTestDb();
  await tdb.insert(ragChunks).values([
    { content: "near", embedding: e((i) => (i === 0 ? 1 : 0)) },
    { content: "far", embedding: e((i) => (i === 1 ? 1 : 0)) },
    { content: "close", embedding: e((i) => (i === 0 ? 0.9 : i === 1 ? 0.1 : 0)) },
  ]);
});
afterAll(async () => {
  await tdb.$client.close();
});

describe("searchKnowledge", () => {
  it("returns k hits ordered by cosine distance to the query embedding", async () => {
    const hits = await searchKnowledge(
      e((i) => (i === 0 ? 1 : 0)),
      2,
      tdb,
    );
    expect(hits.map((h) => h.content)).toEqual(["near", "close"]);
    expect(hits[0]!.distance).toBeLessThanOrEqual(hits[1]!.distance);
    expect(hits[0]!.distance).toBeCloseTo(0, 5);
  });

  it("respects k (the LIMIT)", async () => {
    const hits = await searchKnowledge(
      e((i) => (i === 0 ? 1 : 0)),
      1,
      tdb,
    );
    expect(hits).toHaveLength(1);
    expect(hits[0]!.content).toBe("near");
  });

  it("round-trips an embedding through the typed vector column (fromDriver)", async () => {
    const rows = await tdb.select({ embedding: ragChunks.embedding }).from(ragChunks).limit(1);
    expect(rows[0]?.embedding).toHaveLength(EMBED_DIM);
    expect(typeof rows[0]?.embedding?.[0]).toBe("number");
  });

  it("excludes rows with a null embedding (the `is not null` filter)", async () => {
    await tdb.insert(ragChunks).values({ content: "no-embed", embedding: null });
    const hits = await searchKnowledge(
      e((i) => (i === 0 ? 1 : 0)),
      10,
      tdb,
    );
    expect(hits.map((h) => h.content)).not.toContain("no-embed");
  });

  it("rejects a wrong-dimension query embedding before it hits Postgres", async () => {
    await expect(searchKnowledge([1, 2, 3], 5, tdb)).rejects.toThrow(/expects 1536 numbers, got 3/);
  });
});

describe("toVectorLiteral (shared validation)", () => {
  it("rejects a wrong-dimension embedding with the actual length", () => {
    expect(() => toVectorLiteral([1, 2, 3], EMBED_DIM)).toThrow(/expects 1536 numbers, got 3/);
  });
  it("rejects non-finite values", () => {
    const bad = e((i) => (i === 0 ? Number.NaN : 0));
    expect(() => toVectorLiteral(bad, EMBED_DIM)).toThrow(/finite/);
  });
  it("formats a valid embedding as a pgvector literal", () => {
    expect(toVectorLiteral([1, 2, 3], 3)).toBe("[1,2,3]");
  });
});
