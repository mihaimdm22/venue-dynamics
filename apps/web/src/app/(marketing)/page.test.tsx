import "@testing-library/jest-dom/vitest";

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import Landing from "./page";

describe("landing page", () => {
  it("renders the brand line and the two entry CTAs that the navbar/e2e rely on", () => {
    render(<Landing />);
    expect(
      screen.getByRole("heading", { name: /Keep Calm & Graduate Like a Star/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Start planning" })).toHaveAttribute(
      "href",
      "/concierge",
    );
    expect(screen.getByRole("link", { name: "Star Global admin" })).toHaveAttribute(
      "href",
      "/admin",
    );
  });
});
