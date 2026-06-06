import "@testing-library/jest-dom/vitest";

import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { BookingSummary } from "@venue/contracts";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ConciergeClient } from "./concierge-client";

/**
 * Cross-cutting test of the demo's chat client. fetch is mocked at the network edge (same boundary
 * the Playwright e2e mocks), so this is deterministic + key-free. We assert the real user flow:
 * type -> send -> the assistant reply + the engine summary card both render.
 */
const summary: BookingSummary = {
  lines: [
    {
      sku: "PKG_EXPERT",
      label: "Ceremony — Expert",
      qty: 1,
      unit: "per_graduate",
      unitPrice: { bani: 20_000, ron: 200, eur: 40 },
      lineTotal: { bani: 4_200_000, ron: 42_000, eur: 8_400 },
      appliedRules: [],
    },
  ],
  subtotal: { bani: 4_200_000, ron: 42_000, eur: 8_400 },
  total: { bani: 4_200_000, ron: 42_000, eur: 8_400 },
  vat: { bani: 728_926, ron: 7_289.26, eur: 1_458 },
  perGraduate: { bani: 28_000, ron: 280, eur: 56 },
};

afterEach(() => vi.restoreAllMocks());

describe("ConciergeClient", () => {
  it("starts empty with the prompt + suggestion chips and no plan", () => {
    render(<ConciergeClient />);
    expect(screen.getByText(/Tell me about your graduation/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Book my whole promotion" })).toBeInTheDocument();
    expect(screen.getByText(/Your class plan will build here/i)).toBeInTheDocument();
  });

  it("sends a typed message and renders the reply + the engine summary card", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      json: async () => ({
        reply: "Here's your plan so far: 42,000 RON (280 RON/graduate).",
        summary,
      }),
    });
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();

    render(<ConciergeClient />);
    await user.type(
      screen.getByPlaceholderText(/Liceu, 180 graduates/i),
      "Liceu, 150 graduates, expert outdoor",
    );
    await user.click(screen.getByRole("button", { name: "Send" }));

    expect(await screen.findByText(/Here's your plan so far: 42,000 RON/)).toBeInTheDocument();
    // The shared ClassPlanSummary mounted with engine values.
    expect(await screen.findByText("Ceremony — Expert")).toBeInTheDocument();
    expect(screen.getByText("280 RON / graduate")).toBeInTheDocument();

    // It POSTed the typed message to the chat endpoint.
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/chat",
      expect.objectContaining({ method: "POST" }),
    );
    const firstCall = fetchMock.mock.calls[0];
    expect(firstCall).toBeDefined();
    const body = JSON.parse((firstCall![1] as RequestInit).body as string);
    expect(body.message).toBe("Liceu, 150 graduates, expert outdoor");
  });

  it("a suggestion chip sends its preset message", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue({ json: async () => ({ reply: "Personalizing…", summary }) });
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();

    render(<ConciergeClient />);
    await user.click(screen.getByRole("button", { name: "Personalize my cap" }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledOnce());
    const chipCall = fetchMock.mock.calls[0];
    expect(chipCall).toBeDefined();
    expect(JSON.parse((chipCall![1] as RequestInit).body as string).message).toBe(
      "Personalize my cap",
    );
  });

  it("shows a graceful error message when the request fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network")));
    const user = userEvent.setup();

    render(<ConciergeClient />);
    await user.type(screen.getByPlaceholderText(/Liceu, 180 graduates/i), "hi");
    await user.click(screen.getByRole("button", { name: "Send" }));

    expect(await screen.findByText(/Something went wrong — retry\?/)).toBeInTheDocument();
  });
});
