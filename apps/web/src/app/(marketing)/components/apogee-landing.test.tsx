import "@testing-library/jest-dom/vitest";

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApogeeLanding } from "./apogee-landing";

beforeEach(() => {
  try {
    localStorage.clear();
  } catch {
    /* localStorage unavailable */
  }
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("ApogeeLanding interactions", () => {
  it("starts in English when localStorage prefers it", () => {
    localStorage.setItem("apg-lang", "en");
    render(<ApogeeLanding />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      /planned in one conversation/i,
    );
  });

  it("toggles RO <-> EN and persists the choice", async () => {
    const user = userEvent.setup();
    render(<ApogeeLanding />);
    await user.click(screen.getByRole("button", { name: "EN" }));
    expect(localStorage.getItem("apg-lang")).toBe("en");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/planned in one/i);
    await user.click(screen.getByRole("button", { name: "RO" }));
    expect(localStorage.getItem("apg-lang")).toBe("ro");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      /planificată într-o singură/i,
    );
  });

  it("opens the mobile menu and closes it when a link is chosen", async () => {
    const user = userEvent.setup();
    render(<ApogeeLanding />);
    const burger = screen.getByRole("button", { name: "Meniu" });
    expect(burger).toHaveAttribute("aria-expanded", "false");
    await user.click(burger);
    expect(burger).toHaveAttribute("aria-expanded", "true");
    await user.click(screen.getAllByRole("link", { name: "Pachete" })[0]!);
    expect(burger).toHaveAttribute("aria-expanded", "false");
  });

  it("tells the supply half of the loop: PDF -> live catalog -> deploy", () => {
    localStorage.setItem("apg-lang", "en");
    render(<ApogeeLanding />);
    expect(
      screen.getByRole("heading", { name: /from one pdf to a live catalog/i }),
    ).toBeInTheDocument();
    // Names the real mechanic: a multimodal extraction into the shapes the engine prices.
    expect(screen.getByRole("heading", { name: /multimodal extraction/i })).toBeInTheDocument();
    expect(screen.getByText(/packages, items and artists/i)).toBeInTheDocument();
    // An admin refines it in chat, then publishes/deploys.
    expect(screen.getByText(/in plain chat/i)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /publish & deploy/i })).toBeInTheDocument();
  });

  it("points the primary CTAs at BOTH sides plus the sample plan", () => {
    localStorage.setItem("apg-lang", "en");
    render(<ApogeeLanding />);
    // Author (supply) -> /admin, framed in the hero and in the supply section.
    expect(screen.getByRole("link", { name: "Author a catalog" })).toHaveAttribute(
      "href",
      "/admin",
    );
    expect(screen.getByRole("link", { name: "Open Star Global admin" })).toHaveAttribute(
      "href",
      "/admin",
    );
    // Book (demand) -> /concierge (unchanged, still wired everywhere).
    expect(screen.getAllByRole("link", { name: "Start a plan" })[0]).toHaveAttribute(
      "href",
      "/concierge",
    );
    // Sample class plan -> /order/SGA-7F3K.
    expect(screen.getByRole("link", { name: /sample class plan/i })).toHaveAttribute(
      "href",
      "/order/SGA-7F3K",
    );
  });

  it("surfaces the real Star Global proof stats (engine-priced, never invented)", () => {
    localStorage.setItem("apg-lang", "en");
    render(<ApogeeLanding />);
    expect(screen.getByText("15")).toBeInTheDocument();
    expect(screen.getByText("55,000+")).toBeInTheDocument();
    expect(screen.getByText("350,000")).toBeInTheDocument();
    expect(screen.getByText("1,500+")).toBeInTheDocument();
  });

  it("keeps the supply copy in Romanian too (parity for C2's i18n cut)", () => {
    render(<ApogeeLanding />); // RO is the default surface
    expect(screen.getByRole("heading", { name: /catalog viu/i })).toBeInTheDocument();
    // RO number grouping on the proof stats (comma -> dot).
    expect(screen.getByText("55.000+")).toBeInTheDocument();
  });

  it("pins the packages window on a wide viewport (scroll-freeze path)", () => {
    // The freeze only engages when matchMedia + ResizeObserver exist and the rail is taller
    // than the feature card. jsdom lacks both APIs and reports 0 heights, so stub them.
    vi.stubGlobal(
      "matchMedia",
      vi.fn().mockImplementation((q: string) => ({
        matches: q.includes("min-width"), // wide enough; not reduced-motion
        media: q,
        addEventListener: () => {},
        removeEventListener: () => {},
      })),
    );
    class FakeResizeObserver {
      observe() {}
      disconnect() {}
      unobserve() {}
    }
    vi.stubGlobal("ResizeObserver", FakeResizeObserver as unknown as typeof ResizeObserver);
    // feature card 400px, rail 1200px → travel 800 → pinned.
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(400);
    vi.spyOn(Element.prototype, "scrollHeight", "get").mockReturnValue(1200);

    render(<ApogeeLanding />);
    fireEvent.scroll(window);

    // The stage must carry `is-pinned` as a SEPARATE class token — the CSS freeze rules
    // (`.pkg__stage.is-pinned …`) depend on it. A missing space ("pkg__stageis-pinned")
    // silently disables the sticky pin + overflow clipping, so assert the real token.
    const stage = document.querySelector(".pkg__stage") as HTMLElement;
    expect(stage).toBeTruthy();
    expect(stage.classList.contains("is-pinned")).toBe(true);

    const frame = document.querySelector(".pkg__window") as HTMLElement;
    expect(frame).toBeTruthy();
    // The pinned frame gets an explicit inline height, proving the measure path ran.
    expect(frame.style.height).not.toBe("");
    // And the rail is translated by the scroll handler.
    const rail = document.querySelector(".cards__rail") as HTMLElement;
    expect(rail.style.transform).toContain("translateY");
  });
});
