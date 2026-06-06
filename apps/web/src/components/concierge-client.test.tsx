import "@testing-library/jest-dom/vitest";

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { BookingSummary } from "@venue/contracts";
import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * Unit test of the demo's chat client. The streaming transport (useChat <-> /api/chat) is the
 * AI SDK's framework glue and is exercised for real by the Playwright demo e2e; here we drive the
 * hook with controlled state so the assertions are deterministic + key-free. We test what the
 * component OWNS: rendering streamed messages, the engine summary card (real cart-stream +
 * ClassPlanSummary), the chips/Send wiring into sendMessage, and the busy/error states.
 */
const chat = vi.hoisted(() => ({
  sendMessage: vi.fn(),
  state: { messages: [] as unknown[], status: "ready" as string },
}));

vi.mock("@ai-sdk/react", () => ({
  useChat: () => ({
    messages: chat.state.messages,
    status: chat.state.status,
    sendMessage: chat.sendMessage,
  }),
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

afterEach(() => {
  chat.sendMessage.mockReset();
  chat.state = { messages: [], status: "ready" };
});

describe("ConciergeClient", () => {
  it("starts empty with the prompt + suggestion chips and no plan", () => {
    render(<ConciergeClient />);
    expect(screen.getByText(/Tell me about your graduation/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Book my whole promotion" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Personalize my cap" })).toBeInTheDocument();
    expect(screen.getByText(/Your class plan will build here/i)).toBeInTheDocument();
  });

  it("renders the streamed reply and the engine summary card", () => {
    chat.state = {
      status: "ready",
      messages: [
        {
          id: "u1",
          role: "user",
          parts: [{ type: "text", text: "Liceu, 150 graduates, expert outdoor" }],
        },
        {
          id: "a1",
          role: "assistant",
          parts: [
            { type: "text", text: "Here's your plan so far: 42,000 RON (280 RON/graduate)." },
            { type: "data-cart", data: summary },
          ],
        },
        // A cart-only update (no text) — the component skips its bubble but still reconciles the card.
        { id: "a2", role: "assistant", parts: [{ type: "data-cart", data: summary }] },
      ],
    };
    render(<ConciergeClient />);
    expect(screen.getByText(/Here's your plan so far: 42,000 RON/)).toBeInTheDocument();
    // The shared ClassPlanSummary mounted with the real engine values from the data-cart part.
    expect(screen.getByText("Ceremony — Expert")).toBeInTheDocument();
    expect(screen.getByText("280 RON / graduate")).toBeInTheDocument();
  });

  it("the primary chip books the whole promotion", async () => {
    const user = userEvent.setup();
    render(<ConciergeClient />);
    await user.click(screen.getByRole("button", { name: "Book my whole promotion" }));
    expect(chat.sendMessage).toHaveBeenCalledWith({
      text: "Liceu, 150 graduates, expert outdoor",
    });
  });

  it("the secondary chip sends its preset message", async () => {
    const user = userEvent.setup();
    render(<ConciergeClient />);
    await user.click(screen.getByRole("button", { name: "Personalize my cap" }));
    expect(chat.sendMessage).toHaveBeenCalledWith({ text: "Personalize my cap" });
  });

  it("sends the typed message on submit", async () => {
    const user = userEvent.setup();
    render(<ConciergeClient />);
    await user.type(
      screen.getByPlaceholderText(/Liceu, 180 graduates/i),
      "Liceu, 150 graduates, expert outdoor",
    );
    await user.click(screen.getByRole("button", { name: "Send" }));
    expect(chat.sendMessage).toHaveBeenCalledWith({ text: "Liceu, 150 graduates, expert outdoor" });
  });

  it("disables input + shows a thinking indicator while streaming", () => {
    chat.state = { messages: [], status: "streaming" };
    render(<ConciergeClient />);
    expect(screen.getByText(/thinking/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Liceu, 180 graduates/i)).toBeDisabled();
  });

  it("shows a graceful error message when the chat errors", () => {
    chat.state = { messages: [], status: "error" };
    render(<ConciergeClient />);
    expect(screen.getByText(/Something went wrong/i)).toBeInTheDocument();
  });
});
