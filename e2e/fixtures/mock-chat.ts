import type { Page } from "@playwright/test";

/**
 * Mock the concierge model at the NETWORK EDGE so e2e is deterministic + key-free.
 * The client is `useChat` (AI SDK), so the route returns a UI-message STREAM (SSE), not JSON —
 * we emit the exact frames the real route writes on its offline turn (a stable `data-cart` part
 * + the streamed reply text), so the UI reconciles exactly as in production.
 */
export const GC_R1_SUMMARY = {
  lines: [
    {
      sku: "PKG_EXPERT",
      label: "Ceremony — Expert",
      qty: 1,
      unit: "per_graduate",
      unitPrice: { bani: 20_000, ron: 200, eur: 40 },
      lineTotal: { bani: 3_000_000, ron: 30_000, eur: 6_000 },
      appliedRules: [],
    },
    {
      sku: "OUTDOOR",
      label: "Outdoor add-on",
      qty: 1,
      unit: "per_graduate",
      unitPrice: { bani: 8_000, ron: 80, eur: 16 },
      lineTotal: { bani: 1_200_000, ron: 12_000, eur: 2_400 },
      appliedRules: [],
    },
  ],
  subtotal: { bani: 4_200_000, ron: 42_000, eur: 8_400 },
  total: { bani: 4_200_000, ron: 42_000, eur: 8_400 },
  vat: { bani: 728_926, ron: 7_289.26, eur: 1_458 },
  perGraduate: { bani: 28_000, ron: 280, eur: 56 },
};

export async function mockChat(page: Page): Promise<void> {
  await page.route("**/api/chat", async (route) => {
    const reply = "Here's your plan so far: 42,000 RON (280 RON/graduate).";
    // The AI SDK v6 UI-message-stream wire format: one `data: <json>` SSE frame per part. We
    // mirror the route's offline turn — overwrite the stable `data-cart` card, then stream text.
    const frames = [
      { type: "start" },
      { type: "data-cart", id: "cart", data: GC_R1_SUMMARY },
      { type: "text-start", id: "t0" },
      { type: "text-delta", id: "t0", delta: reply },
      { type: "text-end", id: "t0" },
      { type: "finish" },
    ];
    const body = frames.map((f) => `data: ${JSON.stringify(f)}\n\n`).join("") + "data: [DONE]\n\n";
    await route.fulfill({
      status: 200,
      headers: {
        "content-type": "text/event-stream; charset=utf-8",
        "x-vercel-ai-ui-message-stream": "v1",
        "cache-control": "no-cache",
      },
      body,
    });
  });
}
