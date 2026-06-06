import { ARTISTS, BANQUET_VENUES, CATALOG, PHOTO_LOCATIONS } from "@venue/catalog";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import type { Database } from "./client";
import { artists, items, packages, photoLocations, thresholds, venues } from "./schema";
import { seedDatabase } from "./seeder";
import { makeTestDb, type TestDb } from "./testing";

let tdb: TestDb;
beforeAll(async () => {
  tdb = await makeTestDb();
});
afterAll(async () => {
  await tdb.$client.close();
});

const asConn = (d: TestDb) => d as unknown as Database;

describe("seedDatabase", () => {
  it("loads the real catalog v2 and round-trips values", async () => {
    await seedDatabase(asConn(tdb));
    expect(await tdb.select().from(items)).toHaveLength(CATALOG.length);
    expect(await tdb.select().from(packages)).toHaveLength(3);
    expect(await tdb.select().from(venues)).toHaveLength(BANQUET_VENUES.length);
    expect(await tdb.select().from(photoLocations)).toHaveLength(PHOTO_LOCATIONS.length);
    expect(await tdb.select().from(artists)).toHaveLength(ARTISTS.length);

    const exp = (await tdb.select().from(items)).find((i) => i.sku === "PKG_EXPERT");
    expect(exp?.priceBani).toBe(20000);
    expect(exp?.nameRo).toBe("Festivitate — Expert");
    const t = await tdb.select().from(thresholds);
    expect(t.find((r) => r.key === "live_band_min_graduates")?.value).toBe(150);
  });

  it("is idempotent: a second run keeps the same row counts", async () => {
    const before = (await tdb.select().from(items)).length;
    await seedDatabase(asConn(tdb)); // re-run
    expect((await tdb.select().from(items)).length).toBe(before);
    expect((await tdb.select().from(venues)).length).toBe(BANQUET_VENUES.length);
    expect((await tdb.select().from(artists)).length).toBe(ARTISTS.length);
  });
});
