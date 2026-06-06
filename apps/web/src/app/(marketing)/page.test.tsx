import "@testing-library/jest-dom/vitest";

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import Landing from "./page";

describe("landing page", () => {
  it("renders the brand line and the two entry CTAs that the navbar/e2e rely on", () => {
    render(<Landing />);
    expect(screen.getByRole("heading", { name: /Every event has a peak/i })).toBeInTheDocument();
    // The page repeats the entry CTAs (header + hero); every instance must point to its route.
    const planLinks = screen.getAllByRole("link", { name: "Start planning" });
    expect(planLinks.length).toBeGreaterThan(0);
    planLinks.forEach((link) => expect(link).toHaveAttribute("href", "/concierge"));
    const adminLinks = screen.getAllByRole("link", { name: "Star Global admin" });
    expect(adminLinks.length).toBeGreaterThan(0);
    adminLinks.forEach((link) => expect(link).toHaveAttribute("href", "/admin"));
  });
});
