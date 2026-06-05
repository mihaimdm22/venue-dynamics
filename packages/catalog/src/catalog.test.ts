import { describe, expect, it } from "vitest";

import { CATALOG, findItem, THRESHOLDS } from "./index";

/**
 * Cross-cutting catalog-integrity test (I7 harness proof, not I1/I4's unit tests).
 * Asserts real values + invariants the engine + UI rely on — a price drift or a missing
 * locale string here would silently break every downstream lane, so we pin them.
 */
describe("catalog integrity", () => {
  it("pins the golden package prices used by the engine goldens (bani)", () => {
    expect(findItem("PKG_BASE")?.priceBani).toBe(10_000);
    expect(findItem("PKG_EXPERT")?.priceBani).toBe(20_000);
    expect(findItem("PKG_VIP")?.priceBani).toBe(26_000);
    expect(findItem("OUTDOOR")?.priceBani).toBe(8_000);
    expect(findItem("BANQUET")?.priceBani).toBe(56_000);
  });

  it("findItem returns undefined for an unknown SKU", () => {
    expect(findItem("NOT_A_REAL_SKU")).toBeUndefined();
  });

  it("every item has a positive integer price, EN+RO names, and a valid unit", () => {
    const units = new Set(["per_graduate", "per_class", "per_booking", "per_attendee"]);
    for (const item of CATALOG) {
      expect(Number.isInteger(item.priceBani), `${item.sku} price is integer bani`).toBe(true);
      expect(item.priceBani, `${item.sku} price > 0`).toBeGreaterThan(0);
      expect(item.name.en.length, `${item.sku} has EN name`).toBeGreaterThan(0);
      expect(item.name.ro.length, `${item.sku} has RO name`).toBeGreaterThan(0);
      expect(units.has(item.unit), `${item.sku} unit '${item.unit}' is valid`).toBe(true);
    }
  });

  it("SKUs are unique (findItem is unambiguous)", () => {
    const skus = CATALOG.map((i) => i.sku);
    expect(new Set(skus).size).toBe(skus.length);
  });

  it("banquet needs >=100 participants (the engine's MIN_PARTICIPANTS rule fires on it)", () => {
    expect(findItem("BANQUET")?.minParticipants).toBe(100);
  });

  it("threshold unlocks match the master-plan canonical numbers", () => {
    expect(THRESHOLDS.liveBandIncludedMinGraduates).toBe(150);
    expect(THRESHOLDS.nationalArtistIncludedMinGraduates).toBe(200);
  });
});
