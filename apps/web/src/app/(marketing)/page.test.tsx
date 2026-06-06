import "@testing-library/jest-dom/vitest";

import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import Landing from "./page";

beforeEach(() => {
  try {
    localStorage.clear();
  } catch {
    /* localStorage unavailable */
  }
});
afterEach(cleanup);

describe("landing page", () => {
  it("renders the Romanian hero headline by default", () => {
    render(<Landing />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      /planificată într-o singură conversație/i,
    );
  });

  it("wires every 'Start a plan' CTA to the concierge", () => {
    render(<Landing />);
    const ctas = screen.getAllByRole("link", { name: "Începe un plan" });
    expect(ctas.length).toBeGreaterThan(0);
    for (const cta of ctas) {
      expect(cta).toHaveAttribute("href", "/concierge");
    }
  });

  it("toggles the visible copy to English", async () => {
    const user = userEvent.setup();
    render(<Landing />);
    await user.click(screen.getByRole("button", { name: "EN" }));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      /Graduation,\s*planned in one conversation/i,
    );
  });
});
