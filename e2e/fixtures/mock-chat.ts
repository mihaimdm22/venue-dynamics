import type { Page } from "@playwright/test";

/**
 * Mock the concierge model at the NETWORK EDGE so e2e is deterministic + key-free.
 * Returns an engine-shaped payload (the same shape POST /api/chat returns), so the UI renders
 * exactly as in production — this stays valid when I2 swaps the keyword route for a real LLM.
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
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        reply: "Here's your plan so far: 42,000 RON (280 RON/graduate).",
        summary: GC_R1_SUMMARY,
        violations: [],
      }),
    });
  });
}
