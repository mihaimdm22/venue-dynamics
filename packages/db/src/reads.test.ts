import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { getArtists, getItems, getPhotoLocations, getVenues } from "./reads";
import { artists, items, photoLocations, venues } from "./schema";
import { makeTestDb, type TestDb } from "./testing";

let tdb: TestDb;
beforeAll(async () => {
  tdb = await makeTestDb();
  await tdb.insert(items).values({
    sku: "PKG_EXPERT",
    nameEn: "Ceremony — Expert",
    nameRo: "Festivitate — Expert",
    priceBani: 20000,
    unit: "per_graduate",
    tierGroup: "package",
    minParticipants: 20,
  });
  await tdb.insert(venues).values({
    slug: "porto-del-sole",
    name: "Porto del Sole",
    tier: "representative",
    pricePerPersonBani: 56000,
    bandMinRon: 540,
    bandMaxRon: 580,
  });
  await tdb
    .insert(artists)
    .values({ slug: "inna", name: "INNA", feeEurCents: 2_200_000, category: "national" });
  await tdb
    .insert(photoLocations)
    .values({ slug: "crama-rasova", name: "Crama Rasova", isPublic: false, minSpendBani: 7500 });
});
afterAll(async () => {
  await tdb.$client.close();
});

describe("read helpers (real DB read surface for the demo)", () => {
  it("round-trip seeded catalog rows through db()-shaped helpers", async () => {
    expect((await getItems(tdb)).find((i) => i.sku === "PKG_EXPERT")?.priceBani).toBe(20000);
    expect((await getVenues(tdb))[0]?.pricePerPersonBani).toBe(56000);
    expect((await getArtists(tdb))[0]?.feeEurCents).toBe(2_200_000);
    expect((await getPhotoLocations(tdb))[0]?.minSpendBani).toBe(7500);
  });
});
