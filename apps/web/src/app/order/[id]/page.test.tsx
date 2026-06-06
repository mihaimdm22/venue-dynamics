import "@testing-library/jest-dom/vitest";

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import OrderPage from "./page";

describe("order share page", () => {
  it("awaits the route params and renders the booking id in the heading", async () => {
    const ui = await OrderPage({ params: Promise.resolve({ id: "GC-2026-001" }) });
    render(ui);
    expect(screen.getByRole("heading", { name: /Class plan GC-2026-001/ })).toBeInTheDocument();
  });
});
