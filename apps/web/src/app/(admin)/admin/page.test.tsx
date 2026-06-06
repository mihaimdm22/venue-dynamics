import "@testing-library/jest-dom/vitest";

import { render, screen } from "@testing-library/react";
import { CATALOG } from "@venue/catalog";
import { describe, expect, it } from "vitest";

import AdminPage from "./page";

describe("admin catalog page", () => {
  it("renders every catalog SKU as an editable-offer row (the adoption story)", () => {
    render(<AdminPage />);
    for (const item of CATALOG) {
      expect(screen.getByText(item.sku)).toBeInTheDocument();
    }
    expect(screen.getByText("Ceremony — Base")).toBeInTheDocument();
  });

  it("shows prices in RON derived from bani, never invented", () => {
    render(<AdminPage />);
    // PKG_VIP is 26000 bani -> 260 RON.
    expect(screen.getByText("260")).toBeInTheDocument();
  });
});
