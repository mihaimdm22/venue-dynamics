import "@testing-library/jest-dom/vitest";

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import OrderPage from "./page";

describe("order share page", () => {
  it("renders the persisted total and booking ref for a known id", async () => {
    const ui = await OrderPage({ params: Promise.resolve({ id: "GC-2026-001" }) });
    render(ui);

    // Booking ref surfaces in the Confirmed header (heading + reference line).
    expect(screen.getByRole("heading", { name: /Class plan GC-2026-001/ })).toBeInTheDocument();
    // Total comes straight from the stored snapshot — rendered, never recomputed.
    expect(screen.getByText(/42,000 RON/)).toBeInTheDocument();
    // The QR encodes this page's own URL for the on-stage hand-off.
    expect(screen.getByAltText("Scan to open this class plan")).toBeInTheDocument();
  });

  it("calls notFound() for an unknown id", async () => {
    await expect(
      OrderPage({ params: Promise.resolve({ id: "no-such-booking" }) }),
    ).rejects.toThrow();
  });
});
