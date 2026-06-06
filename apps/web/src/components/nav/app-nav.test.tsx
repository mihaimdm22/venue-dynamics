import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ refresh: vi.fn() }),
}));

import { AppNav } from "./app-nav";

test("renders the brand mark and the four app-switcher links (desktop)", () => {
  render(<AppNav locale="en" />);
  expect(screen.getByRole("link", { name: /Apogee/i })).toBeInTheDocument();
  for (const label of ["Concierge", "Admin", "Class Plan", "Landing"]) {
    expect(screen.getAllByRole("link", { name: label }).length).toBeGreaterThanOrEqual(1);
  }
});

test("renders the EN/RO locale toggle", () => {
  render(<AppNav locale="en" />);
  expect(screen.getByRole("button", { name: "EN" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "RO" })).toBeInTheDocument();
});

test("hamburger opens the mobile Sheet and the close button dismisses it", async () => {
  const user = userEvent.setup();
  render(<AppNav locale="en" />);
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Open menu" }));
  const dialog = await screen.findByRole("dialog");
  expect(dialog).toBeInTheDocument();
  expect(within(dialog).getByRole("link", { name: "Concierge" })).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Close menu" }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});
