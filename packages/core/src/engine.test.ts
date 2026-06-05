import type { Cart } from "@venue/contracts";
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

describe("pricing engine", () => {
  it("GC-R1 golden: Expert + outdoor, 150 graduates = 42,000 RON", () => {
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
