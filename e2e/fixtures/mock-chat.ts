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

/**
 * The CANONICAL GC-R1 plan (master plan Part C) — the number the deck pitches and the full-loop
 * e2e asserts: 150 grads, EXPERT + outdoor + banquet + afterparty = **890 RON/grad → 133,500 RON**,
 * with the **live band INCLUDED at ≥150** (the threshold-coach beat, line total +0). Distinct from
 * `GC_R1_SUMMARY` above, which is the smaller 42,000-RON demand-half demo cart (kept as-is so
 * `demo.spec.ts` is unaffected). Money is integer bani; RON = bani/100; EUR at rate 5.0; VAT 21%
 * embedded (vat = total × 21/121).
 */
export const GC_R1_FULL_SUMMARY = {
  lines: [
    {
      sku: "PKG_EXPERT",
      label: "Ceremony — Expert",
      qty: 150,
      unit: "per_graduate",
      unitPrice: { bani: 20_000, ron: 200, eur: 40 },
      lineTotal: { bani: 3_000_000, ron: 30_000, eur: 6_000 },
      appliedRules: [],
    },
    {
      sku: "OUTDOOR",
      label: "Outdoor add-on",
      qty: 150,
      unit: "per_graduate",
      unitPrice: { bani: 8_000, ron: 80, eur: 16 },
      lineTotal: { bani: 1_200_000, ron: 12_000, eur: 2_400 },
      appliedRules: [],
    },
    {
      sku: "BANQUET",
      label: "Banquet",
      qty: 150,
      unit: "per_attendee",
      unitPrice: { bani: 56_000, ron: 560, eur: 112 },
      lineTotal: { bani: 8_400_000, ron: 84_000, eur: 16_800 },
      appliedRules: [],
    },
    {
      sku: "AFTERPARTY",
      label: "Afterparty",
      qty: 150,
      unit: "per_graduate",
      unitPrice: { bani: 5_000, ron: 50, eur: 10 },
      lineTotal: { bani: 750_000, ron: 7_500, eur: 1_500 },
      appliedRules: [],
    },
    {
      sku: "BAND_LIVE",
      label: "Live band — INCLUDED (≥150)",
      qty: 1,
      unit: "flat",
      unitPrice: { bani: 0, ron: 0, eur: 0 },
      lineTotal: { bani: 0, ron: 0, eur: 0 },
      appliedRules: ["THRESHOLD_BAND_INCLUDED"],
    },
  ],
  subtotal: { bani: 13_350_000, ron: 133_500, eur: 26_700 },
  total: { bani: 13_350_000, ron: 133_500, eur: 26_700 },
  vat: { bani: 2_316_942, ron: 23_169.42, eur: 4_633.88 },
  perGraduate: { bani: 89_000, ron: 890, eur: 178 },
};

/**
 * Mock the concierge model at the network edge. `opts.summary` overwrites the streamed `data-cart`
 * card and `opts.reply` the streamed text — defaults reproduce the existing 42,000-RON demo turn so
 * `demo.spec.ts` keeps passing unchanged. The full-loop spec passes `GC_R1_FULL_SUMMARY` + the
 * canonical reply so the director side is deterministic and key-free.
 */
export async function mockChat(
  page: Page,
  opts?: { summary?: typeof GC_R1_SUMMARY | typeof GC_R1_FULL_SUMMARY; reply?: string },
): Promise<void> {
  const summary = opts?.summary ?? GC_R1_SUMMARY;
  const reply = opts?.reply ?? "Here's your plan so far: 42,000 RON (280 RON/graduate).";
  await page.route("**/api/chat", async (route) => {
    // The AI SDK v6 UI-message-stream wire format: one `data: <json>` SSE frame per part. We
    // mirror the route's offline turn — overwrite the stable `data-cart` card, then stream text.
    const frames = [
      { type: "start" },
      { type: "data-cart", id: "cart", data: summary },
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
