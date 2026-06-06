import { render, screen } from "@testing-library/react";
import type { BookingSummary } from "@venue/contracts";
import { expect, test } from "vitest";

import { ClassPlanSummary } from "./class-plan-summary";

const money = (bani: number) => ({ bani, ron: bani / 100, eur: Math.round(bani / 100 / 5) });

const summary: BookingSummary = {
  lines: [
    {
      sku: "PKG-EXPERT",
      label: "Expert package",
      qty: 150,
      unit: "per_graduate",
      unitPrice: money(100000),
      lineTotal: money(15000000),
      appliedRules: [],
    },
  ],
  subtotal: money(15000000),
  total: money(15000000),
  vat: money(2603305),
  perGraduate: money(100000),
};

test("renders each line label, qty, and RON total (en-US grouping)", () => {
  render(<ClassPlanSummary summary={summary} locale="en" />);
  expect(screen.getByText("Expert package")).toBeInTheDocument();
  expect(screen.getByText("×150")).toBeInTheDocument();
  // "150,000 RON" appears for both the line total and the grand total.
  expect(screen.getAllByText(/150,000 RON/).length).toBeGreaterThanOrEqual(2);
  expect(screen.getByText(/Total \(VAT incl\.\)/)).toBeInTheDocument();
});

test("renders RO label + per-graduate line with ro-RO number formatting", () => {
  render(<ClassPlanSummary summary={summary} locale="ro" />);
  expect(screen.getByText(/Total \(TVA inclus\)/)).toBeInTheDocument();
  // 150 grads at 150,000 RON total = 1,000 RON/grad; ro-RO groups with a period: 1.000
  expect(screen.getByText(/1\.000 RON \/ absolvent/)).toBeInTheDocument();
});

test("omits the per-graduate line when perGraduate is null (individual persona)", () => {
  render(<ClassPlanSummary summary={{ ...summary, perGraduate: null }} locale="en" />);
  expect(screen.queryByText(/\/ graduate/)).not.toBeInTheDocument();
});
