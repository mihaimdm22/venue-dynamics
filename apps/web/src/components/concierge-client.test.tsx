import "@testing-library/jest-dom/vitest";

import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { BookingSummary } from "@venue/contracts";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ConciergeClient } from "./concierge-client";

/**
 * Component test of the demo's chat client. The client was migrated to the AI SDK's streaming
 * `useChat` hook (W06), so we mock at the HOOK boundary — driving `messages`/`status` directly and
 * asserting the rendering + that the user's text reaches `sendMessage`. The wire-level streaming
 * (transport, `data-cart` SSE parts) is covered by the route integration test + the Playwright e2e.
 */
type ScriptMessage = {
  id: string;
  role: "user" | "assistant";
  parts: { type: string; text?: string; data?: unknown }[];
};

const h = vi.hoisted(() => ({
  sendSpy: vi.fn(),
  ctl: { assistant: null as ScriptMessage | null, fail: false },
}));

vi.mock("@ai-sdk/react", async () => {
  const { useState } = await vi.importActual<typeof import("react")>("react");
  return {
    useChat: () => {
      const [messages, setMessages] = useState<ScriptMessage[]>([]);
      const [status, setStatus] = useState<string>("ready");
      return {
        messages,
        status,
        sendMessage: (msg: { text: string }) => {
          h.sendSpy(msg);
          if (h.ctl.fail) {
            setStatus("error");
            return;
          }
          setMessages((prev) => [
            ...prev,
            { id: `u${prev.length}`, role: "user", parts: [{ type: "text", text: msg.text }] },
            ...(h.ctl.assistant ? [h.ctl.assistant] : []),
          ]);
        },
      };
    },
  };
});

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

beforeEach(() => {
  h.sendSpy.mockClear();
  h.ctl.assistant = null;
  h.ctl.fail = false;
});

describe("ConciergeClient", () => {
  it("starts empty with the prompt + suggestion chips and no plan", () => {
    render(<ConciergeClient />);
    expect(screen.getByText(/Tell me about your graduation/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Book my whole promotion" })).toBeInTheDocument();
    expect(screen.getByText(/Your class plan will build here/i)).toBeInTheDocument();
  });

  it("sends a typed message and renders the streamed reply + the engine summary card", async () => {
    h.ctl.assistant = {
      id: "a1",
      role: "assistant",
      parts: [
        { type: "text", text: "Here's your plan so far: 42,000 RON (280 RON/graduate)." },
        { type: "data-cart", data: summary },
      ],
    };
    const user = userEvent.setup();

    render(<ConciergeClient />);
    await user.type(
      screen.getByPlaceholderText(/Liceu, 180 graduates/i),
      "Liceu, 150 graduates, expert outdoor",
    );
    await user.click(screen.getByRole("button", { name: "Send" }));

    expect(await screen.findByText(/Here's your plan so far: 42,000 RON/)).toBeInTheDocument();
    // The shared ClassPlanSummary mounted with the streamed engine values.
    expect(await screen.findByText("Ceremony — Expert")).toBeInTheDocument();
    expect(screen.getByText("280 RON / graduate")).toBeInTheDocument();

    // The typed message was handed to the streaming hook verbatim.
    expect(h.sendSpy).toHaveBeenCalledWith({ text: "Liceu, 150 graduates, expert outdoor" });
  });

  it("a suggestion chip sends its preset message", async () => {
    const user = userEvent.setup();

    render(<ConciergeClient />);
    await user.click(screen.getByRole("button", { name: "Personalize my cap" }));

    await waitFor(() => expect(h.sendSpy).toHaveBeenCalledOnce());
    expect(h.sendSpy).toHaveBeenCalledWith({ text: "Personalize my cap" });
  });

  it("shows a graceful error message when the request fails", async () => {
    h.ctl.fail = true;
    const user = userEvent.setup();

    render(<ConciergeClient />);
    await user.type(screen.getByPlaceholderText(/Liceu, 180 graduates/i), "hi");
    await user.click(screen.getByRole("button", { name: "Send" }));

    expect(await screen.findByText(/Something went wrong — try again\./)).toBeInTheDocument();
  });
});
