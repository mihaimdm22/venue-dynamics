import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";

// vi.hoisted so `refresh` exists when the hoisted vi.mock factory runs (avoids TDZ).
const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

import { LocaleToggle } from "./locale-toggle";

afterEach(() => {
  refresh.mockClear();
  document.cookie = "locale=; path=/; max-age=0";
});

test("renders EN and RO options with EN pressed", () => {
  render(<LocaleToggle currentLocale="en" />);
  expect(screen.getByRole("button", { name: "EN" })).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByRole("button", { name: "RO" })).toHaveAttribute("aria-pressed", "false");
});

test("clicking RO writes the locale cookie and refreshes", async () => {
  render(<LocaleToggle currentLocale="en" />);
  await userEvent.click(screen.getByRole("button", { name: "RO" }));
  expect(document.cookie).toContain("locale=ro");
  expect(refresh).toHaveBeenCalledTimes(1);
});

test("clicking the already-active locale does nothing", async () => {
  render(<LocaleToggle currentLocale="en" />);
  await userEvent.click(screen.getByRole("button", { name: "EN" }));
  expect(refresh).not.toHaveBeenCalled();
});
