import "@testing-library/jest-dom/vitest";

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { BookingSummary } from "@venue/contracts";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Component test of the demo chat client. The AI SDK `useChat` transport + the cart-stream parsers
 * are mocked so every render branch (empty, conversation, plan card, busy, error) and the send wiring
 * are deterministic and key-free. The real streamed round-trip is covered by the Playwright e2e.
 */
const sendMessage = vi.fn();
const useChatReturn = vi.fn();
vi.mock("@ai-sdk/react", () => ({ useChat: () => useChatReturn() }));

const latestCartSummary = vi.fn();
const messageText = vi.fn();
vi.mock("@/lib/cart-stream", () => ({
  latestCartSummary: (...args: unknown[]) => latestCartSummary(...args),
  messageText: (...args: unknown[]) => messageText(...args),
}));

import { ConciergeClient } from "./concierge-client";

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

const msg = (id: string, role: "user" | "assistant", text: string) => ({
  id,
  role,
  parts: [{ type: "text", text }],
});

beforeEach(() => {
  sendMessage.mockReset();
  useChatReturn.mockReturnValue({ messages: [], sendMessage, status: "ready" });
  latestCartSummary.mockReturnValue(null);
  messageText.mockImplementation((m: { parts?: { text?: string }[] }) => m.parts?.[0]?.text ?? "");
});

afterEach(() => vi.restoreAllMocks());

describe("ConciergeClient", () => {
  it("starts empty with the prompt + suggestion chips and no plan", () => {
    render(<ConciergeClient />);
    expect(screen.getByText(/Tell me about your graduation/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Book my whole promotion" })).toBeInTheDocument();
    expect(screen.getByText(/Your class plan will build here/i)).toBeInTheDocument();
  });

  it("renders the conversation and the engine summary card once messages arrive", () => {
    useChatReturn.mockReturnValue({
      messages: [msg("u1", "user", "VIP for 100"), msg("a1", "assistant", "Here's your VIP plan")],
      sendMessage,
      status: "ready",
    });
    latestCartSummary.mockReturnValue(summary);

    render(<ConciergeClient />);
    expect(screen.getByText("VIP for 100")).toBeInTheDocument();
    expect(screen.getByText("Here's your VIP plan")).toBeInTheDocument();
    // The shared ClassPlanSummary mounted with the engine values.
    expect(screen.getByText("Ceremony — Expert")).toBeInTheDocument();
    expect(screen.getByText("280 RON / graduate")).toBeInTheDocument();
  });

  it("sends a typed message through the chat transport and clears the input", async () => {
    const user = userEvent.setup();
    render(<ConciergeClient />);
    const box = screen.getByPlaceholderText(/Liceu, 180 graduates/i);
    await user.type(box, "Liceu, 150 graduates, expert outdoor");
    await user.click(screen.getByRole("button", { name: "Send" }));

    expect(sendMessage).toHaveBeenCalledWith({ text: "Liceu, 150 graduates, expert outdoor" });
    expect((box as HTMLInputElement).value).toBe("");
  });

  it("a suggestion chip sends its preset message", async () => {
    const user = userEvent.setup();
    render(<ConciergeClient />);
    await user.click(screen.getByRole("button", { name: "Personalize my cap" }));
    expect(sendMessage).toHaveBeenCalledWith({ text: "Personalize my cap" });
  });

  it("the 'book my whole promotion' chip sends the full-promotion preset", async () => {
    const user = userEvent.setup();
    render(<ConciergeClient />);
    await user.click(screen.getByRole("button", { name: "Book my whole promotion" }));
    expect(sendMessage).toHaveBeenCalledWith({ text: "Liceu, 150 graduates, expert outdoor" });
  });

  it("shows a thinking indicator while the response streams", () => {
    useChatReturn.mockReturnValue({ messages: [], sendMessage, status: "streaming" });
    render(<ConciergeClient />);
    expect(screen.getByText(/thinking…/i)).toBeInTheDocument();
  });

  it("shows a graceful error message when the request fails", () => {
    useChatReturn.mockReturnValue({ messages: [], sendMessage, status: "error" });
    render(<ConciergeClient />);
    expect(screen.getByText(/Something went wrong — try again\./)).toBeInTheDocument();
  });
});
