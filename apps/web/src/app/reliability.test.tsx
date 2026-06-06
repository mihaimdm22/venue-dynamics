import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(cleanup);

// next/link pulls Next runtime internals; stub it to a plain anchor so the
// not-found page renders deterministically in jsdom.
vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

import Error from "./error";
import GlobalError from "./global-error";
import Loading from "./loading";
import NotFound from "./not-found";

describe("reliability pages", () => {
  it("error.tsx renders the message and a reset control", () => {
    render(<Error error={new globalThis.Error("boom")} reset={vi.fn()} />);
    expect(screen.getByText("Something went wrong")).toBeDefined();
    expect(screen.getByRole("button", { name: "Try again" })).toBeDefined();
  });

  it("error.tsx reset button invokes the reset callback", async () => {
    const reset = vi.fn();
    render(<Error error={new globalThis.Error("boom")} reset={reset} />);
    screen.getByRole("button", { name: "Try again" }).click();
    expect(reset).toHaveBeenCalledTimes(1);
  });

  it("global-error.tsx renders its own shell and a reload control", () => {
    // global-error renders <html><body>; render into a detached document element
    // to avoid invalid <html>-in-<div> nesting warnings.
    const container = document.createElement("html");
    render(<GlobalError error={new globalThis.Error("fatal")} reset={vi.fn()} />, { container });
    expect(screen.getByText(/temporarily down/i)).toBeDefined();
    expect(screen.getByRole("button", { name: "Reload" })).toBeDefined();
  });

  it("not-found.tsx renders the 404 copy and a link home", () => {
    render(<NotFound />);
    expect(screen.getByText("404")).toBeDefined();
    expect(screen.getByText("Page not found")).toBeDefined();
    const link = screen.getByRole("link", { name: "Back home" });
    expect(link.getAttribute("href")).toBe("/");
  });

  it("loading.tsx renders an accessible loading indicator", () => {
    render(<Loading />);
    const status = screen.getByRole("status");
    expect(status).toBeDefined();
    expect(status.textContent).toContain("Loading your plan");
  });
});
