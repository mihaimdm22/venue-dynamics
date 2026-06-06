import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { POST } from "./route";

/**
 * Integration test of the concierge route handler (the live-demo critical path), exercised on the
 * hermetic offline path — no provider key, so the deterministic engine drives the reply. Asserts the
 * streaming UIMessage contract AND the legacy `{ chatId, message }` JSON contract the skeleton client
 * still uses, plus input validation.
 */
const ENV = { ...process.env };
beforeEach(() => {
  // Hermetic offline path: no provider key unless a test sets one.
  delete process.env.OPENROUTER_API_KEY;
  delete process.env.LLMOK_API_KEY;
  delete process.env.AI_PROVIDER;
});
afterEach(() => {
  process.env = { ...ENV };
});

const post = (body: unknown) =>
  new Request("http://test/api/chat", {
    method: "POST",
    body: typeof body === "string" ? body : JSON.stringify(body),
    headers: { "content-type": "application/json" },
  });

describe("chat route (integration, offline)", () => {
  it("delegates to the concierge and streams a data-cart part without a key", async () => {
    delete process.env.OPENROUTER_API_KEY;
    const res = await POST(
      post({
        chatId: "route-1",
        messages: [
          {
            id: "m1",
            role: "user",
            parts: [{ type: "text", text: "VIP package for 100 graduates" }],
          },
        ],
      }),
    );
    expect(res.status).toBe(200);
    const text = await res.text();
    expect(text).toContain("data-cart");
    expect(text).toContain("PKG_VIP");
  });

  it("rejects an invalid body with 400", async () => {
    const res = await POST(post("{}"));
    expect(res.status).toBe(400);
  });

  it("serves the legacy { chatId, message } skeleton-client contract as JSON", async () => {
    delete process.env.OPENROUTER_API_KEY;
    const res = await POST(post({ chatId: "demo", message: "VIP package for 100 graduates" }));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("application/json");
    const data = (await res.json()) as { reply: string; summary: { total: { bani: number } } };
    expect(typeof data.reply).toBe("string");
    expect(data.summary.total.bani).toBe(2_600_000);
  });
});
