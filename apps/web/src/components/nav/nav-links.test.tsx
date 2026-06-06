import { render, screen } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";

// vi.hoisted so the mock fn exists when the hoisted vi.mock factory runs (avoids TDZ).
const usePathname = vi.hoisted(() => vi.fn(() => "/concierge"));
vi.mock("next/navigation", () => ({ usePathname }));

import { NavLinks } from "./nav-links";

beforeEach(() => usePathname.mockReturnValue("/concierge"));

test("renders all four app-switcher links", () => {
  render(<NavLinks />);
  for (const label of ["Concierge", "Admin", "Class Plan", "Landing"]) {
    expect(screen.getByRole("link", { name: label })).toBeInTheDocument();
  }
});

test("marks the active route with aria-current=page", () => {
  render(<NavLinks />);
  expect(screen.getByRole("link", { name: "Concierge" })).toHaveAttribute("aria-current", "page");
  expect(screen.getByRole("link", { name: "Admin" })).not.toHaveAttribute("aria-current");
});

test("Class Plan is active on any /order/* path", () => {
  usePathname.mockReturnValue("/order/demo");
  render(<NavLinks />);
  expect(screen.getByRole("link", { name: "Class Plan" })).toHaveAttribute("aria-current", "page");
});

test("does not mark Admin active on a different /admin-prefixed path", () => {
  usePathname.mockReturnValue("/admin-panel");
  render(<NavLinks />);
  expect(screen.getByRole("link", { name: "Admin" })).not.toHaveAttribute("aria-current");
});
