import type { BookingSummary, Cart, SummaryLine } from "@venue/contracts";
import { describe, expect, it } from "vitest";

import { computeSummary, validate } from "./engine";
import { money } from "./money";

const cart = (over: Partial<Cart>): Cart => ({
  chatId: "t",
  persona: "class_rep",
  classSize: 1,
  outdoor: false,
  ceremonyDateISO: null,
  locale: "en",
  items: [],
  ...over,
});

/** The four SKUs of the canonical GC-R1 cart (MASTER-PLAN Part C). */
const GC_R1_ITEMS = [
  { sku: "PKG_EXPERT", qty: 1 }, // 200 RON/grad
  { sku: "OUTDOOR", qty: 1 }, //    80 RON/grad
  { sku: "BANQUET", qty: 1 }, //   560 RON/attendee
  { sku: "AFTERPARTY", qty: 1 }, // 50 RON/grad
];
const ruleLine = (s: BookingSummary, rule: string): SummaryLine | undefined =>
  s.lines.find((l) => l.appliedRules.includes(rule));

describe("pricing engine", () => {
  it("EXPERT + outdoor only (NOT GC-R1) = 42,000 RON @ 150 grads", () => {
    // Renamed from the mis-labelled "GC-R1 = 42,000" golden: this is a DIFFERENT cart
    // (no banquet / afterparty). Kept as a regression for the bare per-graduate path.
    const s = computeSummary(
      cart({
        classSize: 150,
        items: [
          { sku: "PKG_EXPERT", qty: 1 },
          { sku: "OUTDOOR", qty: 1 },
        ],
      }),
    );
    expect(s.total.bani).toBe(4_200_000); // (20000 + 8000) * 150
    expect(s.total.ron).toBe(42_000);
    expect(s.perGraduate?.ron).toBe(280);
    expect(s.vat.bani).toBe(728_926); // literal, not re-derived from the formula
    // At 150 grads the live band is INCLUDED — present as a 0-marginal coach line.
    const band = ruleLine(s, "THRESHOLD_LIVE_BAND_INCLUDED");
    expect(band?.lineTotal.bani).toBe(0);
  });

  it("GC-R1 golden: liceu EXPERT+outdoor+banquet+afterparty, 150 grads = 133,500 RON", () => {
    const s = computeSummary(cart({ classSize: 150, items: GC_R1_ITEMS }));
    expect(s.total.bani).toBe(13_350_000); // 890 RON/grad * 150
    expect(s.total.ron).toBe(133_500);
    expect(s.perGraduate?.ron).toBe(890);
    expect(s.vat.bani).toBe(2_316_942); // literal embedded VAT
    // The coach moment: live band INCLUDED at 150, +0 marginal bani (total unchanged).
    const band = ruleLine(s, "THRESHOLD_LIVE_BAND_INCLUDED");
    expect(band).toBeDefined();
    expect(band?.lineTotal.bani).toBe(0);
    expect(band?.why).toContain("INCLUDED");
    // No national-artist unlock below 200, and no artist line without artistSlug.
    expect(ruleLine(s, "THRESHOLD_NATIONAL_ARTIST_INCLUDED")).toBeUndefined();
    expect(ruleLine(s, "ARTIST_ECONOMICS")).toBeUndefined();
  });

  it("GC-R1 + Antonia (€7,500) @ 150 grads = 171,000 RON / 1,140 per-grad", () => {
    const s = computeSummary(cart({ classSize: 150, items: GC_R1_ITEMS, artistSlug: "antonia" }));
    expect(s.total.bani).toBe(17_100_000);
    expect(s.total.ron).toBe(171_000);
    expect(s.perGraduate?.ron).toBe(1_140);
    expect(s.vat.bani).toBe(2_967_769);
    // Antonia is a PAID national headliner: 7500 * 5.0 / 150 = 250 RON/grad.
    const antonia = ruleLine(s, "ARTIST_ECONOMICS");
    expect(antonia?.sku).toBe("antonia");
    expect(antonia?.unitPrice.ron).toBe(250);
    expect(antonia?.lineTotal.ron).toBe(37_500);
    // Live band still INCLUDED; national tier still locked at 150.
    expect(ruleLine(s, "THRESHOLD_LIVE_BAND_INCLUDED")?.lineTotal.bani).toBe(0);
    expect(ruleLine(s, "THRESHOLD_NATIONAL_ARTIST_INCLUDED")).toBeUndefined();
  });

  it("200 grads: national artist INCLUDED (≥200) + INNA paid headliner = 550 RON/grad", () => {
    const s = computeSummary(cart({ classSize: 200, items: GC_R1_ITEMS, artistSlug: "inna" }));
    // National-artist unlock fires at 200 as a 0-marginal coach line.
    const national = ruleLine(s, "THRESHOLD_NATIONAL_ARTIST_INCLUDED");
    expect(national).toBeDefined();
    expect(national?.lineTotal.bani).toBe(0);
    expect(national?.why).toContain("INCLUDED");
    // Live band stays INCLUDED above 150 too.
    expect(ruleLine(s, "THRESHOLD_LIVE_BAND_INCLUDED")?.lineTotal.bani).toBe(0);
    // INNA is still a PAID headliner: 22000 * 5.0 / 200 = 550 RON/grad.
    const inna = ruleLine(s, "ARTIST_ECONOMICS");
    expect(inna?.sku).toBe("inna");
    expect(inna?.unitPrice.ron).toBe(550);
    expect(inna?.lineTotal.ron).toBe(110_000); // 550 * 200
  });

  it("artistSlug null / unknown → no artist line, never throws", () => {
    const none = computeSummary(cart({ classSize: 150, items: GC_R1_ITEMS, artistSlug: null }));
    expect(ruleLine(none, "ARTIST_ECONOMICS")).toBeUndefined();
    expect(none.total.bani).toBe(13_350_000);
    const bogus = computeSummary(
      cart({ classSize: 150, items: GC_R1_ITEMS, artistSlug: "no-such-artist" }),
    );
    expect(ruleLine(bogus, "ARTIST_ECONOMICS")).toBeUndefined();
    expect(bogus.total.bani).toBe(13_350_000);
  });

  it("empty / unknown-sku cart totals zero; perGraduate is money(0) when classSize>0", () => {
    const s = computeSummary(cart({ classSize: 1, items: [{ sku: "NOPE", qty: 1 }] }));
    expect(s.lines).toHaveLength(0);
    expect(s.total.bani).toBe(0);
    expect(s.vat.bani).toBe(0);
    expect(s.perGraduate?.bani).toBe(0);
  });

  it("classSize 0 yields perGraduate null (no divide-by-zero)", () => {
    const s = computeSummary(cart({ classSize: 0, items: [{ sku: "PKG_BASE", qty: 1 }] }));
    expect(s.perGraduate).toBeNull();
    expect(s.total.bani).toBe(0);
  });

  it("per_attendee items scale by classSize", () => {
    const s = computeSummary(cart({ classSize: 100, items: [{ sku: "BANQUET", qty: 1 }] }));
    expect(s.total.bani).toBe(5_600_000); // 56000 * 100
  });

  it("validate flags minParticipants below threshold, clears at the boundary", () => {
    expect(validate(cart({ classSize: 50, items: [{ sku: "BANQUET", qty: 1 }] }))).toEqual([
      expect.objectContaining({ rule: "MIN_PARTICIPANTS", sku: "BANQUET" }),
    ]);
    expect(validate(cart({ classSize: 100, items: [{ sku: "BANQUET", qty: 1 }] }))).toHaveLength(0);
  });

  it("money() derives RON + EUR (half-up) from bani", () => {
    expect(money(12_345)).toEqual({ bani: 12_345, ron: 123.45, eur: 25 });
  });
});
