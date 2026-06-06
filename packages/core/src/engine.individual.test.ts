import type { SummaryLine } from "@venue/contracts";
import { describe, expect, it } from "vitest";

import { FIXTURE_BUNDLES, FIXTURE_ITEMS } from "./catalog.fixtures";
import { applyMutation, computeSummary, validate } from "./engine";
import type { BookingCart, EngineOptions } from "./types";

// ---- shared helpers ----
const NOW = new Date("2026-06-06T00:00:00Z");
const OPTS: EngineOptions = { items: FIXTURE_ITEMS, bundles: FIXTURE_BUNDLES, now: NOW };
const daysFromNow = (n: number): string => new Date(NOW.getTime() + n * 86_400_000).toISOString();

const bcart = (over: Partial<BookingCart> = {}): BookingCart => ({
  chatId: "t",
  persona: "individual",
  classSize: 1,
  outdoor: false,
  ceremonyDateISO: null,
  locale: "en",
  items: [],
  ...over,
});

const lineOf = (lines: SummaryLine[], sku: string): SummaryLine | undefined =>
  lines.find((l) => l.sku === sku);

const priceOf = (sku: string): number => {
  const item = FIXTURE_ITEMS.find((i) => i.sku === sku);
  if (!item) throw new Error(`fixture missing: ${sku}`);
  return item.priceBani;
};

// =====================================================================
describe("fixtures — bundle math is reconstructible to the bani", () => {
  it.each([
    ["BUNDLE_ESSENTIALS", 45_000, 39_900, 5_100],
    ["BUNDLE_CLASSIC", 110_000, 94_900, 15_100],
    ["BUNDLE_PREMIUM", 213_000, 174_900, 38_100],
  ])("%s: list = sum of component list prices; saving exact", (id, listValue, price, saving) => {
    const b = FIXTURE_BUNDLES[id];
    expect(b).toBeDefined();
    if (!b) return;
    const reconstructed = b.includes.reduce((sum, c) => sum + priceOf(c.sku) * c.qty, 0);
    expect(reconstructed).toBe(listValue); // judge-verifiable: straight sum of parts
    expect(b.listValueBani).toBe(listValue);
    expect(b.priceBani).toBe(price);
    expect(b.listValueBani - b.priceBani).toBe(saving);
  });

  it("exposes the individual-flow SKUs at exact bani prices", () => {
    expect(priceOf("CEREMONY_TICKET")).toBe(15_000);
    expect(priceOf("EXTRA_GUEST")).toBe(8_000);
    expect(priceOf("GOWN_RENTAL")).toBe(12_000);
    expect(priceOf("GOWN_HOOD")).toBe(4_000);
    expect(priceOf("PHOTO_STANDARD")).toBe(32_000);
    expect(priceOf("VIDEO_FULL")).toBe(60_000);
    expect(priceOf("AFTER_PARTY")).toBe(16_000);
  });
});

// =====================================================================
describe("computeSummary (individual) — bundles price as the bundle, not the parts", () => {
  it.each([
    ["BUNDLE_ESSENTIALS", 39_900],
    ["BUNDLE_CLASSIC", 94_900],
    ["BUNDLE_PREMIUM", 174_900],
  ])("%s alone → total %i bani (no à-la-carte, no early-bird)", (sku, total) => {
    const s = computeSummary(bcart({ items: [{ sku, qty: 1 }] }), OPTS);
    expect(s.total.bani).toBe(total);
    expect(s.subtotal.bani).toBe(total); // no R9 → subtotal === total
  });

  it("degrades on unknown SKU (individual path skips it, never throws)", () => {
    const s = computeSummary(bcart({ items: [{ sku: "NOPE", qty: 1 }] }), OPTS);
    expect(s.lines).toHaveLength(0);
    expect(s.total.bani).toBe(0);
  });
});

// =====================================================================
describe("computeSummary (individual) — R5 group-guest tiers (à-la-carte EXTRA_GUEST only, per-line half-up)", () => {
  it.each([
    [3, 24_000], // 1-3 → 0%
    [4, 28_800], // 4-6 → 10% (32000 - 3200)
    [5, 36_000], // 4-6 → 10% (40000 - 4000)
    [7, 47_600], // 7+  → 15% (56000 - 8400)
    [8, 54_400], // 7+  → 15% (64000 - 9600)
  ])("%i à-la-carte guests → extra-guest line %i bani", (guests, lineBani) => {
    const s = computeSummary(
      bcart({
        items: [
          { sku: "CEREMONY_TICKET", qty: 1 },
          { sku: "EXTRA_GUEST", qty: guests },
        ],
      }),
      OPTS,
    );
    expect(lineOf(s.lines, "EXTRA_GUEST")?.lineTotal.bani).toBe(lineBani);
  });
});

// =====================================================================
describe("computeSummary (individual) — R6 photo+video combo", () => {
  it("−12% on the VIDEO line only when photo+video are à-la-carte", () => {
    const s = computeSummary(
      bcart({
        items: [
          { sku: "CEREMONY_TICKET", qty: 1 },
          { sku: "PHOTO_STANDARD", qty: 1 },
          { sku: "VIDEO_FULL", qty: 1 },
        ],
      }),
      OPTS,
    );
    expect(lineOf(s.lines, "VIDEO_FULL")?.lineTotal.bani).toBe(52_800); // 60000 - 7200
    expect(lineOf(s.lines, "PHOTO_STANDARD")?.lineTotal.bani).toBe(32_000); // photo untouched
    expect(s.total.bani).toBe(15_000 + 32_000 + 52_800);
  });

  it("does NOT apply when the video is inside a bundle (bundle owns it)", () => {
    // BUNDLE_CLASSIC already includes PHOTO_STANDARD + VIDEO_HIGHLIGHT → no combo discount, total stays 94900
    const s = computeSummary(bcart({ items: [{ sku: "BUNDLE_CLASSIC", qty: 1 }] }), OPTS);
    expect(s.total.bani).toBe(94_900);
  });
});

// =====================================================================
describe("computeSummary (individual) — R9 early-bird boundary (30 inclusive, 29 not)", () => {
  const items = [
    { sku: "CEREMONY_TICKET", qty: 1 },
    { sku: "PHOTO_BASIC", qty: 1 },
  ]; // subtotal 15000 + 18000 = 33000

  it("30 days out → −5% on the whole subtotal", () => {
    const s = computeSummary(bcart({ items, ceremonyDateISO: daysFromNow(30) }), OPTS);
    expect(s.subtotal.bani).toBe(33_000); // pre-R9
    expect(s.total.bani).toBe(31_350); // 33000 - round(1650)
  });

  it("29 days out → no early-bird", () => {
    const s = computeSummary(bcart({ items, ceremonyDateISO: daysFromNow(29) }), OPTS);
    expect(s.subtotal.bani).toBe(33_000);
    expect(s.total.bani).toBe(33_000);
  });
});

// =====================================================================
describe("computeSummary (individual) — canonical worked example", () => {
  it("canonical-worked-example", () => {
    // Classic bundle + 4 à-la-carte EXTRA_GUEST (R5 10%) + AFTER_PARTY ×3, ceremony 35 days out (R9 5%)
    const s = computeSummary(
      bcart({
        ceremonyDateISO: daysFromNow(35),
        guestAge: 18,
        confirmed: true,
        items: [
          { sku: "BUNDLE_CLASSIC", qty: 1 },
          { sku: "EXTRA_GUEST", qty: 4 },
          { sku: "AFTER_PARTY", qty: 3 },
        ],
      }),
      OPTS,
    );
    expect(s.subtotal.bani).toBe(171_700); // 94900 + 28800 + 48000
    expect(s.total.bani).toBe(163_115); // 171700 × 0.95
    expect(s.total.ron).toBe(1_631.15);
    expect(s.vat.bani).toBe(28_309); // 163115 - round(163115/1.21)
    expect(s.total.eur).toBe(326); // round(163115/100/5)
  });

  it("canonical-worked-example passes validation cleanly (no violations)", () => {
    const cart = bcart({
      ceremonyDateISO: daysFromNow(35),
      guestAge: 18,
      confirmed: true,
      items: [
        { sku: "BUNDLE_CLASSIC", qty: 1 },
        { sku: "EXTRA_GUEST", qty: 4 },
        { sku: "AFTER_PARTY", qty: 3 },
      ],
    });
    expect(validate(cart, OPTS)).toEqual([]);
  });
});

// =====================================================================
const hasRule = (vs: { rule: string }[], rule: string): boolean => vs.some((v) => v.rule === rule);

describe("validate (individual) — structured violations, never thrown", () => {
  it("R2: gown without a ceremony ticket is flagged; with the ticket it clears", () => {
    expect(
      hasRule(
        validate(bcart({ items: [{ sku: "GOWN_RENTAL", qty: 1 }] }), OPTS),
        "GOWN_REQUIRES_TICKET",
      ),
    ).toBe(true);
    const ok = validate(
      bcart({
        items: [
          { sku: "CEREMONY_TICKET", qty: 1 },
          { sku: "GOWN_RENTAL", qty: 1 },
        ],
      }),
      OPTS,
    );
    expect(hasRule(ok, "GOWN_REQUIRES_TICKET")).toBe(false);
  });

  it("R3: hood without a gown is flagged; with the gown it clears", () => {
    const bad = validate(
      bcart({
        items: [
          { sku: "CEREMONY_TICKET", qty: 1 },
          { sku: "GOWN_HOOD", qty: 1 },
        ],
      }),
      OPTS,
    );
    expect(hasRule(bad, "HOOD_REQUIRES_GOWN")).toBe(true);
    const ok = validate(
      bcart({
        items: [
          { sku: "CEREMONY_TICKET", qty: 1 },
          { sku: "GOWN_RENTAL", qty: 1 },
          { sku: "GOWN_HOOD", qty: 1 },
        ],
      }),
      OPTS,
    );
    expect(hasRule(ok, "HOOD_REQUIRES_GOWN")).toBe(false);
  });

  it("R4: after-party requires a ceremony ticket", () => {
    const v = validate(bcart({ items: [{ sku: "AFTER_PARTY", qty: 1 }], guestAge: 18 }), OPTS);
    expect(hasRule(v, "AFTER_PARTY_REQUIRES_TICKET")).toBe(true);
  });

  it("R4: after-party is 18+ (age 17 flagged, age 18 clears)", () => {
    const items = [
      { sku: "CEREMONY_TICKET", qty: 1 },
      { sku: "AFTER_PARTY", qty: 1 },
    ];
    expect(hasRule(validate(bcart({ items, guestAge: 17 }), OPTS), "AFTER_PARTY_18_PLUS")).toBe(
      true,
    );
    expect(hasRule(validate(bcart({ items, guestAge: 18 }), OPTS), "AFTER_PARTY_18_PLUS")).toBe(
      false,
    );
  });

  it("R4: after-party qty cannot exceed 1 + guest count", () => {
    const base = [
      { sku: "CEREMONY_TICKET", qty: 1 },
      { sku: "EXTRA_GUEST", qty: 2 },
    ];
    // 1 graduate + 2 guests → cap is 3
    expect(
      hasRule(
        validate(bcart({ items: [...base, { sku: "AFTER_PARTY", qty: 3 }], guestAge: 18 }), OPTS),
        "AFTER_PARTY_QTY",
      ),
    ).toBe(false);
    expect(
      hasRule(
        validate(bcart({ items: [...base, { sku: "AFTER_PARTY", qty: 4 }], guestAge: 18 }), OPTS),
        "AFTER_PARTY_QTY",
      ),
    ).toBe(true);
  });

  it("R7: photo book requires a photography package", () => {
    const bad = validate(
      bcart({
        items: [
          { sku: "CEREMONY_TICKET", qty: 1 },
          { sku: "PHOTO_BOOK", qty: 1 },
        ],
      }),
      OPTS,
    );
    expect(hasRule(bad, "PHOTO_BOOK_REQUIRES_PHOTO")).toBe(true);
    const ok = validate(
      bcart({
        items: [
          { sku: "CEREMONY_TICKET", qty: 1 },
          { sku: "PHOTO_BASIC", qty: 1 },
          { sku: "PHOTO_BOOK", qty: 1 },
        ],
      }),
      OPTS,
    );
    expect(hasRule(ok, "PHOTO_BOOK_REQUIRES_PHOTO")).toBe(false);
  });

  it("R8: guest cap is 10 — 10 OK, 11 flagged GUEST_CAP", () => {
    const ten = validate(
      bcart({
        items: [
          { sku: "CEREMONY_TICKET", qty: 1 },
          { sku: "EXTRA_GUEST", qty: 10 },
        ],
      }),
      OPTS,
    );
    expect(hasRule(ten, "GUEST_CAP")).toBe(false);
    const eleven = validate(
      bcart({
        items: [
          { sku: "CEREMONY_TICKET", qty: 1 },
          { sku: "EXTRA_GUEST", qty: 11 },
        ],
      }),
      OPTS,
    );
    expect(hasRule(eleven, "GUEST_CAP")).toBe(true);
  });

  it("R8 + D7: bundle-included guests count toward the cap (Classic=2 + 8 à-la-carte = 10 OK; +9 = 11 over)", () => {
    const ten = validate(
      bcart({
        items: [
          { sku: "BUNDLE_CLASSIC", qty: 1 },
          { sku: "EXTRA_GUEST", qty: 8 },
        ],
      }),
      OPTS,
    );
    expect(hasRule(ten, "GUEST_CAP")).toBe(false);
    const eleven = validate(
      bcart({
        items: [
          { sku: "BUNDLE_CLASSIC", qty: 1 },
          { sku: "EXTRA_GUEST", qty: 9 },
        ],
      }),
      OPTS,
    );
    expect(hasRule(eleven, "GUEST_CAP")).toBe(true);
  });
});

// =====================================================================
const qtyOf = (cart: BookingCart, sku: string): number =>
  cart.items.filter((i) => i.sku === sku).reduce((s, i) => s + i.qty, 0);

describe("applyMutation (individual) — mutation algebra with rule enforcement", () => {
  it("R1: selecting any graduate item auto-adds exactly one CEREMONY_TICKET", () => {
    const r = applyMutation(bcart({}), { type: "add", sku: "GOWN_RENTAL" }, OPTS);
    expect(qtyOf(r.cart, "CEREMONY_TICKET")).toBe(1);
    expect(r.cart.items.some((i) => i.sku === "GOWN_RENTAL")).toBe(true);
  });

  it("R1: adding a bundle sets ceremony to 1, not 2 (drops the standalone ticket)", () => {
    const r = applyMutation(
      bcart({ items: [{ sku: "CEREMONY_TICKET", qty: 1 }] }),
      { type: "setBundle", bundleId: "BUNDLE_CLASSIC" },
      OPTS,
    );
    expect(r.cart.items.some((i) => i.sku === "BUNDLE_CLASSIC")).toBe(true);
    expect(qtyOf(r.cart, "CEREMONY_TICKET")).toBe(0); // bundle provides the ceremony seat
  });

  it("R2/R3: removing the gown cascades the hood; why explains it", () => {
    const r = applyMutation(
      bcart({
        items: [
          { sku: "CEREMONY_TICKET", qty: 1 },
          { sku: "GOWN_RENTAL", qty: 1 },
          { sku: "GOWN_HOOD", qty: 1 },
        ],
      }),
      { type: "remove", sku: "GOWN_RENTAL" },
      OPTS,
    );
    expect(r.cart.items.some((i) => i.sku === "GOWN_RENTAL")).toBe(false);
    expect(r.cart.items.some((i) => i.sku === "GOWN_HOOD")).toBe(false); // cascaded
    expect(r.why.join(" ")).toMatch(/hood/i);
  });

  it("R2: removing the ceremony ticket cascades gown + hood", () => {
    const r = applyMutation(
      bcart({
        items: [
          { sku: "CEREMONY_TICKET", qty: 1 },
          { sku: "GOWN_RENTAL", qty: 1 },
          { sku: "GOWN_HOOD", qty: 1 },
        ],
      }),
      { type: "remove", sku: "CEREMONY_TICKET" },
      OPTS,
    );
    expect(r.cart.items.some((i) => i.sku === "GOWN_RENTAL" || i.sku === "GOWN_HOOD")).toBe(false);
  });

  it("R11: selecting a second photo tier replaces the first (no duplicate)", () => {
    const r = applyMutation(
      bcart({
        items: [
          { sku: "CEREMONY_TICKET", qty: 1 },
          { sku: "PHOTO_STANDARD", qty: 1 },
        ],
      }),
      { type: "add", sku: "PHOTO_PREMIUM" },
      OPTS,
    );
    const photos = r.cart.items
      .filter((i) => ["PHOTO_BASIC", "PHOTO_STANDARD", "PHOTO_PREMIUM"].includes(i.sku))
      .map((i) => i.sku);
    expect(photos).toEqual(["PHOTO_PREMIUM"]);
  });

  it("R8: adding an 11th guest is hard-blocked (GUEST_CAP) and the cart is unchanged", () => {
    const before = bcart({
      items: [
        { sku: "CEREMONY_TICKET", qty: 1 },
        { sku: "EXTRA_GUEST", qty: 10 },
      ],
    });
    const r = applyMutation(before, { type: "add", sku: "EXTRA_GUEST", qty: 1 }, OPTS);
    expect(hasRule(r.violations, "GUEST_CAP")).toBe(true);
    expect(qtyOf(r.cart, "EXTRA_GUEST")).toBe(10); // not silently dropped, not mutated
  });

  it("R8 + D7: bundle-included guests count — Classic(2) + 8 à-la-carte, adding a 9th is blocked", () => {
    const before = bcart({
      items: [
        { sku: "BUNDLE_CLASSIC", qty: 1 },
        { sku: "EXTRA_GUEST", qty: 8 },
      ],
    });
    const r = applyMutation(before, { type: "add", sku: "EXTRA_GUEST", qty: 1 }, OPTS);
    expect(hasRule(r.violations, "GUEST_CAP")).toBe(true);
    expect(qtyOf(r.cart, "EXTRA_GUEST")).toBe(8);
  });

  it("R13: confirm sets confirmed + issues a bookingRef; unconfirmed has none", () => {
    const cart = bcart({ items: [{ sku: "CEREMONY_TICKET", qty: 1 }] });
    expect(computeSummary(cart, OPTS).bookingRef).toBeUndefined();
    const r = applyMutation(cart, { type: "confirm", accepted: true }, OPTS);
    // MutationResult.cart is the frozen `Cart`; `confirmed` lives on BookingCart (contract gap, see contract-changes.md)
    expect((r.cart as BookingCart).confirmed).toBe(true);
    expect(r.summary.bookingRef).toBeDefined();
  });

  it("back-compat: applyMutation(cart) with no mutation recomputes the class-scale path", () => {
    const r = applyMutation({
      chatId: "c",
      persona: "class_rep",
      classSize: 150,
      outdoor: false,
      ceremonyDateISO: null,
      locale: "en",
      items: [{ sku: "PKG_EXPERT", qty: 1 }],
    });
    expect(r.summary.total.bani).toBe(150 * 20_000); // real @venue/catalog, unchanged behaviour
  });
});

// =====================================================================
describe("applyMutation (individual) — remaining mutation types & edges", () => {
  it("setQty raises a guest line within cap (R5 re-applies)", () => {
    const r = applyMutation(
      bcart({
        items: [
          { sku: "CEREMONY_TICKET", qty: 1 },
          { sku: "EXTRA_GUEST", qty: 3 },
        ],
      }),
      { type: "setQty", sku: "EXTRA_GUEST", qty: 5 },
      OPTS,
    );
    expect(qtyOf(r.cart, "EXTRA_GUEST")).toBe(5);
    expect(lineOf(r.summary.lines, "EXTRA_GUEST")?.lineTotal.bani).toBe(36_000); // 40000 -10%
  });

  it("setQty to 0 removes the line (and cascades if it is a parent)", () => {
    const r = applyMutation(
      bcart({
        items: [
          { sku: "CEREMONY_TICKET", qty: 1 },
          { sku: "GOWN_RENTAL", qty: 1 },
          { sku: "GOWN_HOOD", qty: 1 },
        ],
      }),
      { type: "setQty", sku: "GOWN_RENTAL", qty: 0 },
      OPTS,
    );
    expect(qtyOf(r.cart, "GOWN_RENTAL")).toBe(0);
    expect(qtyOf(r.cart, "GOWN_HOOD")).toBe(0); // cascaded
  });

  it("setQty over the cap is hard-blocked (GUEST_CAP, cart unchanged)", () => {
    const before = bcart({
      items: [
        { sku: "CEREMONY_TICKET", qty: 1 },
        { sku: "EXTRA_GUEST", qty: 3 },
      ],
    });
    const r = applyMutation(before, { type: "setQty", sku: "EXTRA_GUEST", qty: 11 }, OPTS);
    expect(hasRule(r.violations, "GUEST_CAP")).toBe(true);
    expect(qtyOf(r.cart, "EXTRA_GUEST")).toBe(3);
  });

  it("setBundle(null) clears the bundle", () => {
    const r = applyMutation(
      bcart({ items: [{ sku: "BUNDLE_CLASSIC", qty: 1 }] }),
      { type: "setBundle", bundleId: null },
      OPTS,
    );
    expect(r.cart.items).toHaveLength(0);
  });

  it("setCeremonyDate ≥30 days enables the early-bird", () => {
    const items = [
      { sku: "CEREMONY_TICKET", qty: 1 },
      { sku: "PHOTO_BASIC", qty: 1 },
    ]; // 33000
    const r = applyMutation(
      bcart({ items }),
      { type: "setCeremonyDate", iso: daysFromNow(35) },
      OPTS,
    );
    expect(r.summary.total.bani).toBe(31_350); // 33000 - 5%
  });

  it("setGuestAge clears the 18+ after-party violation", () => {
    const cart = bcart({
      items: [
        { sku: "CEREMONY_TICKET", qty: 1 },
        { sku: "AFTER_PARTY", qty: 1 },
      ],
    });
    expect(hasRule(validate(cart, OPTS), "AFTER_PARTY_18_PLUS")).toBe(true);
    const r = applyMutation(cart, { type: "setGuestAge", age: 18 }, OPTS);
    expect(hasRule(r.violations, "AFTER_PARTY_18_PLUS")).toBe(false);
  });

  it("add of an unknown SKU is a no-op", () => {
    const r = applyMutation(
      bcart({ items: [{ sku: "CEREMONY_TICKET", qty: 1 }] }),
      { type: "add", sku: "NOPE" },
      OPTS,
    );
    expect(r.cart.items).toHaveLength(1);
    expect(qtyOf(r.cart, "NOPE")).toBe(0);
  });

  it("add of a guest within cap increments the existing line (R1 already satisfied)", () => {
    const r = applyMutation(
      bcart({
        items: [
          { sku: "CEREMONY_TICKET", qty: 1 },
          { sku: "EXTRA_GUEST", qty: 2 },
        ],
      }),
      { type: "add", sku: "EXTRA_GUEST", qty: 1 },
      OPTS,
    );
    expect(qtyOf(r.cart, "EXTRA_GUEST")).toBe(3);
  });

  it("recompute (default mutation) re-prices an individual cart", () => {
    const r = applyMutation(
      bcart({
        items: [
          { sku: "CEREMONY_TICKET", qty: 1 },
          { sku: "EXTRA_GUEST", qty: 4 },
        ],
      }),
      { type: "recompute" },
      OPTS,
    );
    expect(r.summary.total.bani).toBe(15_000 + 28_800); // ceremony + 4 guests -10%
  });

  it("classSize 0 yields a null perGraduate (no divide-by-zero) on the individual path", () => {
    const s = computeSummary(
      bcart({ classSize: 0, items: [{ sku: "CEREMONY_TICKET", qty: 1 }] }),
      OPTS,
    );
    expect(s.perGraduate).toBeNull();
    expect(s.total.bani).toBe(15_000);
  });
});

// =====================================================================
// Regressions + discriminators from the pre-landing review.
describe("engine — pre-landing review hardening", () => {
  it("R6 is disabled under a bundle even with à-la-carte photo+video on top (tests the !bundle guard)", () => {
    const s = computeSummary(
      bcart({
        items: [
          { sku: "BUNDLE_CLASSIC", qty: 1 },
          { sku: "PHOTO_STANDARD", qty: 1 },
          { sku: "VIDEO_FULL", qty: 1 },
        ],
      }),
      OPTS,
    );
    // à-la-carte VIDEO_FULL keeps its full price — the bundle present means no combo (would be 52800 if R6 fired)
    expect(lineOf(s.lines, "VIDEO_FULL")?.lineTotal.bani).toBe(60_000);
    expect(s.total.bani).toBe(94_900 + 32_000 + 60_000);
  });

  it("R1: a standalone-only add (FLOWERS) does NOT auto-add a ceremony seat", () => {
    const r = applyMutation(bcart({}), { type: "add", sku: "FLOWERS" }, OPTS);
    expect(qtyOf(r.cart, "CEREMONY_TICKET")).toBe(0); // no overcharge
    expect(qtyOf(r.cart, "FLOWERS")).toBe(1);
    expect(r.summary.total.bani).toBe(7_000);
  });

  it("R8 reject returns a FRESH cart object (no aliasing of the caller's input) plus any other violations", () => {
    const before = bcart({
      items: [
        { sku: "CEREMONY_TICKET", qty: 1 },
        { sku: "EXTRA_GUEST", qty: 10 },
        { sku: "AFTER_PARTY", qty: 1 }, // no guestAge → AFTER_PARTY_18_PLUS too
      ],
    });
    const r = applyMutation(before, { type: "add", sku: "EXTRA_GUEST", qty: 1 }, OPTS);
    expect(r.cart).not.toBe(before); // fresh clone, not the input object
    expect(r.cart.items).not.toBe(before.items);
    expect(qtyOf(r.cart, "EXTRA_GUEST")).toBe(10);
    expect(hasRule(r.violations, "GUEST_CAP")).toBe(true);
    expect(hasRule(r.violations, "AFTER_PARTY_18_PLUS")).toBe(true); // co-violations preserved
  });

  it("setQty on an unknown SKU is a no-op (no phantom line)", () => {
    const r = applyMutation(
      bcart({ items: [{ sku: "CEREMONY_TICKET", qty: 1 }] }),
      { type: "setQty", sku: "NOPE", qty: 3 },
      OPTS,
    );
    expect(r.cart.items).toHaveLength(1);
    expect(qtyOf(r.cart, "NOPE")).toBe(0);
  });

  it("add of a bundle id routes through setBundle (ceremony provided by the bundle, not duplicated)", () => {
    const r = applyMutation(bcart({}), { type: "add", sku: "BUNDLE_CLASSIC" }, OPTS);
    expect(r.cart.items.some((i) => i.sku === "BUNDLE_CLASSIC")).toBe(true);
    expect(qtyOf(r.cart, "CEREMONY_TICKET")).toBe(0);
    expect(r.summary.total.bani).toBe(94_900);
  });

  it("R11: a second video tier replaces the first (VIDEO_HIGHLIGHT → VIDEO_FULL, no duplicate)", () => {
    const r = applyMutation(
      bcart({
        items: [
          { sku: "CEREMONY_TICKET", qty: 1 },
          { sku: "VIDEO_HIGHLIGHT", qty: 1 },
        ],
      }),
      { type: "add", sku: "VIDEO_FULL" },
      OPTS,
    );
    const videos = r.cart.items
      .filter((i) => ["VIDEO_HIGHLIGHT", "VIDEO_FULL"].includes(i.sku))
      .map((i) => i.sku);
    expect(videos).toEqual(["VIDEO_FULL"]);
  });
});

// =====================================================================
// Adversarial review: malformed / hostile cart hardening (money-path safety).
describe("engine — malformed-input hardening", () => {
  it("a negative qty never mints negative money — the bad line is dropped", () => {
    const s = computeSummary(
      bcart({
        items: [
          { sku: "CEREMONY_TICKET", qty: 1 },
          { sku: "EXTRA_GUEST", qty: -5 },
        ],
      }),
      OPTS,
    );
    expect(lineOf(s.lines, "EXTRA_GUEST")).toBeUndefined();
    expect(s.total.bani).toBe(15_000); // ceremony only, never negative
  });

  it("a NaN qty add is ignored (no NaN-poisoned total)", () => {
    const r = applyMutation(
      bcart({ items: [{ sku: "CEREMONY_TICKET", qty: 1 }] }),
      { type: "add", sku: "EXTRA_GUEST", qty: Number.NaN },
      OPTS,
    );
    expect(qtyOf(r.cart, "EXTRA_GUEST")).toBe(0);
    expect(Number.isFinite(r.summary.total.bani)).toBe(true);
  });

  it("duplicate à-la-carte lines are coalesced so the R8 cap precheck stays correct", () => {
    const r = applyMutation(
      bcart({
        items: [
          { sku: "CEREMONY_TICKET", qty: 1 },
          { sku: "EXTRA_GUEST", qty: 6 },
          { sku: "EXTRA_GUEST", qty: 6 }, // raw duplicate line
        ],
      }),
      { type: "setQty", sku: "EXTRA_GUEST", qty: 5 },
      OPTS,
    );
    expect(r.cart.items.filter((i) => i.sku === "EXTRA_GUEST")).toHaveLength(1); // single line
    expect(qtyOf(r.cart, "EXTRA_GUEST")).toBe(5);
    expect(hasRule(r.violations, "GUEST_CAP")).toBe(false);
  });

  it("duplicate ceremony lines collapse to exactly one (no over-charge)", () => {
    const r = applyMutation(
      bcart({
        items: [
          { sku: "CEREMONY_TICKET", qty: 3 },
          { sku: "CEREMONY_TICKET", qty: 3 },
        ],
      }),
      { type: "recompute" },
      OPTS,
    );
    expect(r.cart.items.filter((i) => i.sku === "CEREMONY_TICKET")).toHaveLength(1);
    expect(qtyOf(r.cart, "CEREMONY_TICKET")).toBe(1);
    expect(r.summary.total.bani).toBe(15_000);
  });

  it("an invalid ceremony date degrades (no early-bird, no throw)", () => {
    const s = computeSummary(
      bcart({
        ceremonyDateISO: "not-a-date",
        items: [
          { sku: "CEREMONY_TICKET", qty: 1 },
          { sku: "PHOTO_BASIC", qty: 1 },
        ],
      }),
      OPTS,
    );
    expect(s.total.bani).toBe(33_000); // subtotal, no R9 applied
  });

  it("bookingRef is deterministic and disambiguates chatId/sku boundaries (no delimiter collision)", () => {
    const ref = (over: Partial<BookingCart>): string | undefined =>
      computeSummary(bcart({ confirmed: true, ...over }), OPTS).bookingRef;
    // Same cart → same ref
    const a = ref({ items: [{ sku: "CEREMONY_TICKET", qty: 1 }] });
    const b = ref({ items: [{ sku: "CEREMONY_TICKET", qty: 1 }] });
    expect(a).toBeDefined();
    expect(a).toBe(b);
    // The classic delimiter-collision pair must NOT collide
    const x = ref({ chatId: "a:X", items: [{ sku: "Y", qty: 1 }] });
    const y = ref({ chatId: "a", items: [{ sku: "X:Y", qty: 1 }] });
    expect(x).not.toBe(y);
  });
});

// =====================================================================
// Money stays an integer bani regardless of qty (fractional / overflow / absurd).
describe("engine — qty integrity (integer bani)", () => {
  it("a fractional qty is dropped — money never goes fractional", () => {
    const s = computeSummary(
      bcart({
        items: [
          { sku: "CEREMONY_TICKET", qty: 1 },
          { sku: "EXTRA_GUEST", qty: 2.5 },
        ],
      }),
      OPTS,
    );
    expect(lineOf(s.lines, "EXTRA_GUEST")).toBeUndefined();
    expect(s.total.bani).toBe(15_000);
    expect(Number.isInteger(s.total.bani)).toBe(true);
  });

  it("a finite-but-huge qty is dropped — total never overflows to null/NaN", () => {
    const s = computeSummary(bcart({ items: [{ sku: "CEREMONY_TICKET", qty: 1e308 }] }), OPTS);
    expect(s.total.bani).toBe(0);
    expect(Number.isFinite(s.total.bani)).toBe(true);
    expect(Number.isFinite(s.vat.bani)).toBe(true);
  });

  it("add/setQty reject fractional and overflow qty (no-op)", () => {
    const base = bcart({
      items: [
        { sku: "CEREMONY_TICKET", qty: 1 },
        { sku: "EXTRA_GUEST", qty: 3 },
      ],
    });
    const after = (m: Parameters<typeof applyMutation>[1]): number =>
      qtyOf(applyMutation(base, m, OPTS).cart, "EXTRA_GUEST");
    expect(after({ type: "add", sku: "EXTRA_GUEST", qty: 2.5 })).toBe(3); // fractional
    expect(after({ type: "add", sku: "EXTRA_GUEST", qty: 100_000 })).toBe(3); // over MAX_QTY
    expect(after({ type: "setQty", sku: "EXTRA_GUEST", qty: 4.5 })).toBe(3); // fractional
  });
});
