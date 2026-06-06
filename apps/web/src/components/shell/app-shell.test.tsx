import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ refresh: vi.fn() }),
}));

import { AppShell } from "./app-shell";

test("renders a skip link, the nav, and the children region", () => {
  render(
    <AppShell locale="en">
      <p>page body</p>
    </AppShell>,
  );
  expect(screen.getByRole("link", { name: /skip to content/i })).toHaveAttribute(
    "href",
    "#main-content",
  );
  expect(screen.getByText("page body")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /Apogee/i })).toBeInTheDocument();
});
