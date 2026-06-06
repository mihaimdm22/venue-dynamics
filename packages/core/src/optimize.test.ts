import { describe, expect, it } from "vitest";

import { FIXTURE_BUNDLES, FIXTURE_ITEMS } from "./catalog.fixtures";
import { optimizeForBudget } from "./engine";
import type { BookingCart, EngineOptions } from "./types";

const OPTS: EngineOptions = { items: FIXTURE_ITEMS, bundles: FIXTURE_BUNDLES };
const bcart = (items: BookingCart["items"]): BookingCart => ({
  chatId: "t",
  persona: "individual",
  classSize: 1,
  outdoor: false,
  ceremonyDateISO: null,
  locale: "en",
  items,
});
const skus = (cart: BookingCart): string[] => cart.items.map((i) => i.sku);

describe("optimizeForBudget — deterministic value-ranked swaps", () => {
  it("A: over budget → swaps down to under (VIDEO_FULL→HIGHLIGHT, PHOTO_PREMIUM→STANDARD)", () => {
    // 15000 + 12000 + 56000 + (60000 R6→52800) = 135800 ; ceiling 100000
    const r = optimizeForBudget(
      bcart([
        { sku: "CEREMONY_TICKET", qty: 1 },
        { sku: "GOWN_RENTAL", qty: 1 },
        { sku: "PHOTO_PREMIUM", qty: 1 },
        { sku: "VIDEO_FULL", qty: 1 },
      ]),
      100_000,
      OPTS,
    );
    expect(r.metBudget).toBe(true);
    expect(r.summary.total.bani).toBe(89_800);
    expect(r.swaps).toEqual([
      expect.objectContaining({ from: "VIDEO_FULL", to: "VIDEO_HIGHLIGHT", savedBani: 22_000 }),
      expect.objectContaining({ from: "PHOTO_PREMIUM", to: "PHOTO_STANDARD", savedBani: 24_000 }),
    ]);
    // protected items survive
    expect(skus(r.cart)).toContain("CEREMONY_TICKET");
    expect(skus(r.cart)).toContain("GOWN_RENTAL");
  });

  it("B: already under budget → no swaps", () => {
    // 15000 + 12000 + 18000 = 45000 ; ceiling 60000
    const r = optimizeForBudget(
      bcart([
        { sku: "CEREMONY_TICKET", qty: 1 },
        { sku: "GOWN_RENTAL", qty: 1 },
        { sku: "PHOTO_BASIC", qty: 1 },
      ]),
      60_000,
      OPTS,
    );
    expect(r.metBudget).toBe(true);
    expect(r.swaps).toHaveLength(0);
    expect(r.summary.total.bani).toBe(45_000);
  });

  it("C: impossible within the no-core-drop floor → best effort + explanation", () => {
    // 15000 + 12000 + (4 guests R5 28800) + 56000 + (60000 R6→52800) = 164600 ; ceiling 70000
    const r = optimizeForBudget(
      bcart([
        { sku: "CEREMONY_TICKET", qty: 1 },
        { sku: "GOWN_RENTAL", qty: 1 },
        { sku: "EXTRA_GUEST", qty: 4 },
        { sku: "PHOTO_PREMIUM", qty: 1 },
        { sku: "VIDEO_FULL", qty: 1 },
      ]),
      70_000,
      OPTS,
    );
    expect(r.metBudget).toBe(false);
    expect(r.summary.total.bani).toBe(73_800); // best effort, still above 70000
    expect(r.swaps).toHaveLength(4);
    expect(r.swaps.map((s) => s.savedBani)).toEqual([22_000, 24_000, 14_000, 30_800]);
    expect(r.explanation?.en).toBeDefined();
    expect(r.explanation?.ro).toBeDefined();
    // protected items intact
    expect(skus(r.cart)).toEqual(
      expect.arrayContaining(["CEREMONY_TICKET", "GOWN_RENTAL", "EXTRA_GUEST", "PHOTO_BASIC"]),
    );
  });

  it("skips inapplicable ladder steps (no video → goes straight to the photo downgrade)", () => {
    // 15000 + 12000 + 56000 = 83000 ; ceiling 60000 ; no video, so the video step is skipped
    const r = optimizeForBudget(
      bcart([
        { sku: "CEREMONY_TICKET", qty: 1 },
        { sku: "GOWN_RENTAL", qty: 1 },
        { sku: "PHOTO_PREMIUM", qty: 1 },
      ]),
      60_000,
      OPTS,
    );
    expect(r.metBudget).toBe(true);
    expect(r.summary.total.bani).toBe(59_000); // 15000 + 12000 + 32000
    expect(r.swaps).toEqual([
      expect.objectContaining({ from: "PHOTO_PREMIUM", to: "PHOTO_STANDARD", savedBani: 24_000 }),
    ]);
  });

  it("a non-individual cart gets a no-swap result (the ladder is individual-only)", () => {
    const classCart: BookingCart = {
      chatId: "c",
      persona: "class_rep",
      classSize: 150,
      outdoor: false,
      ceremonyDateISO: null,
      locale: "en",
      items: [{ sku: "PKG_EXPERT", qty: 1 }],
    };
    const r = optimizeForBudget(classCart, 5_000_000, OPTS);
    expect(r.swaps).toHaveLength(0); // ladder gated off for class_rep
    expect(r.summary.total.bani).toBe(150 * 20_000); // real class total from @venue/catalog
    expect(r.metBudget).toBe(true); // 3,000,000 <= 5,000,000
  });

  it("a NaN ceiling degrades to a no-swap result (no throw, nothing dropped)", () => {
    const r = optimizeForBudget(
      bcart([
        { sku: "CEREMONY_TICKET", qty: 1 },
        { sku: "GOWN_RENTAL", qty: 1 },
        { sku: "PHOTO_PREMIUM", qty: 1 },
        { sku: "VIDEO_FULL", qty: 1 },
      ]),
      Number.NaN,
      OPTS,
    );
    expect(r.swaps).toHaveLength(0);
    expect(r.metBudget).toBe(false);
    expect(skus(r.cart)).toContain("VIDEO_FULL"); // ladder never ran
  });
});
