import "@testing-library/jest-dom/vitest";

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import ConciergePage from "./page";

describe("concierge page", () => {
  it("renders the concierge heading and mounts the chat client", () => {
    render(<ConciergePage />);
    expect(screen.getByRole("heading", { name: "Graduation Concierge" })).toBeInTheDocument();
    // The empty-state of the mounted ConciergeClient.
    expect(screen.getByText(/Tell me about your graduation/i)).toBeInTheDocument();
  });
});
