import "@testing-library/jest-dom/vitest";

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import Landing from "./page";

describe("landing page", () => {
  it("renders the hero headline and the two entry CTAs that the navbar/e2e rely on", () => {
    render(<Landing />);

    // Hero <h1> = `${hero.title} ${hero.titleAccent}` -> "Every event has a peak."
    expect(screen.getByRole("heading", { name: /Every event has a peak/i })).toBeInTheDocument();

    // The two entry CTAs appear in more than one responsive slot (sticky header, hero, mobile nav),
    // so assert every instance routes where the navbar/e2e expect.
    const startLinks = screen.getAllByRole("link", { name: "Start planning" });
    expect(startLinks.length).toBeGreaterThanOrEqual(1);
    for (const link of startLinks) {
      expect(link).toHaveAttribute("href", "/concierge");
    }

    const adminLinks = screen.getAllByRole("link", { name: "Star Global admin" });
    expect(adminLinks.length).toBeGreaterThanOrEqual(1);
    for (const link of adminLinks) {
      expect(link).toHaveAttribute("href", "/admin");
    }
  });
});
