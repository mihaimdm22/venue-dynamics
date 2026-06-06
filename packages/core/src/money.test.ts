import { describe, expect, it } from "vitest";

import { formatMoney, money, roundBani } from "./money";

describe("money core", () => {
  it("roundBani is ROUND_HALF_UP, not banker's", () => {
    expect(roundBani(0.5)).toBe(1); // half-up
    expect(roundBani(1.5)).toBe(2);
    expect(roundBani(2.5)).toBe(3); // banker's rounding would give 2 here
    expect(roundBani(0.49)).toBe(0);
  });

  it("derives the canonical embedded VAT to the bani", () => {
    // 163115 - round(163115 / 1.21) = 163115 - 134806 = 28309
    expect(163115 - roundBani(163115 / 1.21)).toBe(28309);
  });

  it("money() derives RON + EUR (half-up) from bani", () => {
    expect(money(12345)).toEqual({ bani: 12345, ron: 123.45, eur: 25 });
  });

  it("formatMoney renders ro-style strings (grouping '.', decimal ',')", () => {
    expect(formatMoney(163115, "RON", "ro")).toBe("1.631,15 RON");
    expect(formatMoney(39900, "RON", "ro")).toBe("399,00 RON");
    expect(formatMoney(0, "RON", "ro")).toBe("0,00 RON");
  });

  it("formatMoney EUR is cent-precise display, distinct from the whole-euro Money.eur field", () => {
    // formatMoney shows 326,23 (precise); money().eur is 326 (whole-euro contract field).
    // Both are intentional — assert together so the divergence is locked, not 'aligned' away.
    expect(formatMoney(163115, "EUR", "ro")).toBe("326,23 EUR");
    expect(money(163115).eur).toBe(326);
  });

  it("formatMoney honors locale grouping (en uses ',' / '.')", () => {
    expect(formatMoney(163115, "RON", "en")).toBe("1,631.15 RON");
  });

  it("formatMoney renders a leading minus for negative amounts", () => {
    expect(formatMoney(-12345, "RON", "ro")).toBe("-123,45 RON");
  });
});
