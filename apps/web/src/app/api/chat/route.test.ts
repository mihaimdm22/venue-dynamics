import { afterEach, describe, expect, it } from "vitest";

import { POST } from "./route";

const ENV = { ...process.env };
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
});
