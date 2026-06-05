import type { Cart } from "@venue/contracts";
import { describe, expect, it } from "vitest";

import { computeSummary } from "./engine";

describe("pricing engine (GC-R1 golden)", () => {
  it("Expert + outdoor, 150 graduates = 42,000 RON", () => {
    const cart: Cart = {
      chatId: "t",
      persona: "class_rep",
      classSize: 150,
      outdoor: true,
      ceremonyDateISO: null,
      locale: "en",
      items: [
        { sku: "PKG_EXPERT", qty: 1 },
        { sku: "OUTDOOR", qty: 1 },
      ],
    };
    const s = computeSummary(cart);
    expect(s.total.bani).toBe(4_200_000); // (20000 + 8000) * 150
    expect(s.total.ron).toBe(42_000);
    expect(s.perGraduate?.ron).toBe(280);
    // VAT-inclusive: vat = total - round(total / 1.21)
    expect(s.vat.bani).toBe(4_200_000 - Math.floor(4_200_000 / 1.21 + 0.5));
  });
});
