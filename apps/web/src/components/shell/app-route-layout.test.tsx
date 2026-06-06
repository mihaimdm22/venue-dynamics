import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

// AppRouteLayout is an async RSC: it resolves the locale server-side, then wraps children in the
// app shell. Mock the next-intl + navigation server boundaries so we can render it deterministically.
vi.mock("next-intl/server", () => ({ getLocale: () => Promise.resolve("en") }));
vi.mock("next/navigation", () => ({
  usePathname: () => "/concierge",
  useRouter: () => ({ refresh: vi.fn() }),
}));

import { AppRouteLayout } from "./app-route-layout";

test("wraps children in the app shell (skip link + app nav)", async () => {
  // Async RSC: await the element tree, then render it.
  const ui = await AppRouteLayout({ children: <p>order body</p> });
  render(ui);
  expect(screen.getByRole("link", { name: /skip to content/i })).toHaveAttribute(
    "href",
    "#main-content",
  );
  expect(screen.getByText("order body")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /Apogee/i })).toBeInTheDocument();
});
