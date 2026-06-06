import "@testing-library/jest-dom/vitest";

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import Landing from "./page";

describe("landing page", () => {
  it("renders the brand line and the two entry CTAs that the navbar/e2e rely on", () => {
    render(<Landing />);
    expect(screen.getByRole("heading", { name: /Every event has a peak/i })).toBeInTheDocument();
    // The CTA appears in both the header and the hero, so assert at least one of each
    // entry link points at the route the navbar/e2e rely on.
    const planLinks = screen.getAllByRole("link", { name: "Start planning" });
    expect(planLinks.some((l) => l.getAttribute("href") === "/concierge")).toBe(true);
    const adminLinks = screen.getAllByRole("link", { name: "Star Global admin" });
    expect(adminLinks.some((l) => l.getAttribute("href") === "/admin")).toBe(true);
  });
});
