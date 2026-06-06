import "@testing-library/jest-dom/vitest";

import { render, screen } from "@testing-library/react";
import type { BookingSummary } from "@venue/contracts";
import { describe, expect, it } from "vitest";

import { ClassPlanSummary } from "./class-plan-summary";

/**
 * Cross-cutting render test of the shared summary used by BOTH the in-chat card AND the read-only
 * /order/[id] share page. Asserts user-visible VALUES + locale-aware formatting — not a snapshot.
 */
const summary: BookingSummary = {
  lines: [
    {
      sku: "PKG_EXPERT",
      label: "Ceremony — Expert",
      qty: 1,
      unit: "per_graduate",
      unitPrice: { bani: 20_000, ron: 200, eur: 40 },
      lineTotal: { bani: 3_000_000, ron: 30_000, eur: 6_000 },
      appliedRules: [],
    },
    {
      sku: "OUTDOOR",
      label: "Outdoor add-on",
      qty: 1,
      unit: "per_graduate",
      unitPrice: { bani: 8_000, ron: 80, eur: 16 },
      lineTotal: { bani: 1_200_000, ron: 12_000, eur: 2_400 },
      appliedRules: [],
    },
  ],
  subtotal: { bani: 4_200_000, ron: 42_000, eur: 8_400 },
  total: { bani: 4_200_000, ron: 42_000, eur: 8_400 },
  vat: { bani: 728_926, ron: 7_289.26, eur: 1_458 },
  perGraduate: { bani: 28_000, ron: 280, eur: 56 },
};

describe("ClassPlanSummary", () => {
  it("renders every line item with its label, qty and total", () => {
    render(<ClassPlanSummary summary={summary} locale="en" />);
    expect(screen.getByText("Ceremony — Expert")).toBeInTheDocument();
    expect(screen.getByText("Outdoor add-on")).toBeInTheDocument();
    expect(screen.getAllByText("×1")).toHaveLength(2);
    expect(screen.getByText("30,000 RON")).toBeInTheDocument();
    expect(screen.getByText("12,000 RON")).toBeInTheDocument();
  });

  it("shows the VAT-inclusive total + EUR + per-graduate (EN formatting + label)", () => {
    render(<ClassPlanSummary summary={summary} locale="en" />);
    expect(screen.getByText("Total (VAT incl.)")).toBeInTheDocument();
    expect(screen.getByText(/42,000 RON · ≈8400 €/)).toBeInTheDocument();
    expect(screen.getByText("280 RON / graduate")).toBeInTheDocument();
  });

  it("localizes labels + number grouping for RO", () => {
    render(<ClassPlanSummary summary={summary} locale="ro" />);
    expect(screen.getByText("Total (TVA inclus)")).toBeInTheDocument();
    // ro-RO groups thousands with a period.
    expect(screen.getByText(/42\.000 RON · ≈8400 €/)).toBeInTheDocument();
    expect(screen.getByText("280 RON / absolvent")).toBeInTheDocument();
  });

  it("omits the per-graduate line when perGraduate is null (individual persona)", () => {
    render(<ClassPlanSummary summary={{ ...summary, perGraduate: null }} locale="en" />);
    expect(screen.queryByText(/graduate$/)).not.toBeInTheDocument();
  });
});
