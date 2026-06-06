import { describe, expect, it } from "vitest";

import {
  ARTISTS,
  BANQUET_VENUES,
  CATALOG,
  findArtist,
  findItem,
  findPhotoLocation,
  findVenue,
  PACKAGES,
  PHOTO_LOCATIONS,
  THRESHOLDS,
} from "./index";
import {
  artistSchema,
  banquetVenueSchema,
  catalogItemSchema,
  packageSchema,
  photoLocationSchema,
} from "./schema";

describe("catalog items (engine-facing API)", () => {
  it("preserves the SKUs + prices the engine (I4) + golden test depend on", () => {
    expect(findItem("PKG_EXPERT")?.priceBani).toBe(20000);
    expect(findItem("OUTDOOR")?.priceBani).toBe(8000);
    expect(findItem("PKG_BASE")?.priceBani).toBe(10000);
    expect(findItem("PKG_VIP")?.priceBani).toBe(26000);
    expect(findItem("BANQUET")?.priceBani).toBe(56000);
    expect(findItem("AFTERPARTY")?.priceBani).toBe(5000);
    expect(THRESHOLDS.liveBandIncludedMinGraduates).toBe(150);
    expect(THRESHOLDS.nationalArtistIncludedMinGraduates).toBe(200);
  });

  it("adds the real §0.5 C2 extras + album cover extras", () => {
    const added: Record<string, number> = {
      CAP_CUSTOM_GRAPHIC: 10000,
      TEACHER_FLOWERS: 10000,
      CANDY_BAR: 5000,
      GOWN_PRODUCTION: 7000,
      LED_SCREEN: 3000,
      FIREWORKS_CONFETTI: 3000,
      PROSECCO_COFFEE: 4000,
      CHIAVARI_CHAIR: 1500,
      ALBUM_COVER_PLUSH: 6000,
      ALBUM_COVER_LEATHER: 10000,
      ALBUM_CANVAS_PRINT: 7000,
    };
    for (const [sku, bani] of Object.entries(added)) {
      expect(findItem(sku), sku).toBeDefined();
      expect(findItem(sku)?.priceBani, sku).toBe(bani);
    }
  });

  it("every CATALOG row Zod-validates and SKUs are unique", () => {
    const seen = new Set<string>();
    for (const item of CATALOG) {
      expect(() => catalogItemSchema.parse(item), item.sku).not.toThrow();
      expect(seen.has(item.sku), `duplicate ${item.sku}`).toBe(false);
      seen.add(item.sku);
    }
  });

  it("findItem returns undefined for unknown SKUs", () => {
    expect(findItem("NOPE")).toBeUndefined();
  });

  it("exposes BASE/EXPERT/VIP packages that Zod-validate", () => {
    expect(PACKAGES).toHaveLength(3);
    expect(PACKAGES.map((p) => p.tier).sort()).toEqual(["BASE", "EXPERT", "VIP"]);
    for (const p of PACKAGES) expect(() => packageSchema.parse(p)).not.toThrow();
    expect(PACKAGES.find((p) => p.tier === "EXPERT")?.priceBani).toBe(20000);
    expect(PACKAGES.every((p) => p.outdoorAddOnBani === 8000)).toBe(true);
  });
});

describe("catalog datasets (venues / photo-locations / artists)", () => {
  it("banquet venues Zod-validate; bands are real, anchor is uniform per tier", () => {
    expect(BANQUET_VENUES.length).toBeGreaterThanOrEqual(14);
    for (const v of BANQUET_VENUES) {
      expect(() => banquetVenueSchema.parse(v), v.slug).not.toThrow();
      expect(v.bandMinRon).toBeLessThanOrEqual(v.bandMaxRon);
    }
    // T-C: representative venues all carry the GC-R1 560 anchor (no fabricated per-venue spread)
    expect(findVenue("porto-del-sole")?.pricePerPersonBani).toBe(56000);
    expect(findVenue("le-diplomatic")?.tier).toBe("premium");
    expect(findVenue("le-diplomatic")?.pricePerPersonBani).toBe(70000);
  });

  it("has all 26 photo locations, validated, 9 public, real conditions", () => {
    expect(PHOTO_LOCATIONS).toHaveLength(26);
    const slugs = new Set<string>();
    for (const p of PHOTO_LOCATIONS) {
      expect(() => photoLocationSchema.parse(p), p.slug).not.toThrow();
      expect(slugs.has(p.slug), `dup ${p.slug}`).toBe(false);
      slugs.add(p.slug);
    }
    expect(PHOTO_LOCATIONS.filter((p) => p.isPublic)).toHaveLength(9);
    expect(findPhotoLocation("crama-rasova")?.minSpendBani).toBe(7500);
    expect(findPhotoLocation("delfinariu")?.ticketBani).toBe(200);
    expect(findPhotoLocation("neversea-beach")?.availableFrom).toBe("06-01");
  });

  it("artist roster Zod-validates; the artist-economics fees reproduce Star Global's rule", () => {
    expect(ARTISTS.length).toBeGreaterThanOrEqual(20);
    const slugs = new Set<string>();
    for (const a of ARTISTS) {
      expect(() => artistSchema.parse(a), a.slug).not.toThrow();
      expect(slugs.has(a.slug), `dup ${a.slug}`).toBe(false);
      slugs.add(a.slug);
    }
    // fees are stored as euro-cents; the engine (I4) owns the rounding — these are sanity checks only.
    expect(findArtist("inna")?.feeEurCents).toBe(2_200_000); // €22,000
    expect(findArtist("antonia")?.feeEurCents).toBe(750_000); // €7,500 → 250 RON/grad at 150
  });
});
