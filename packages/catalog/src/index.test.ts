import { describe, expect, it } from "vitest";

import { CATALOG, findItem, PACKAGES, THRESHOLDS } from "./index";
import { catalogItemSchema, packageSchema } from "./schema";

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
