import { describe, expect, it } from "vitest";

import { POST } from "./route";

/**
 * Cross-cutting test of the demo's concierge route handler (the live-demo critical path).
 * The keyword parser drives the SAME engine the real agent will, so we assert the engine-owned
 * numbers + the keyword tool-selection — exactly what the e2e + evals exercise end to end.
 * Each case uses a fresh chatId so the in-memory store can't leak state between tests.
 */
const post = (body: unknown, chatId: string) =>
  POST(
    new Request("http://localhost/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(typeof body === "string" ? { chatId, message: body } : body),
    }),
  );

describe("POST /api/chat", () => {
  it("GC-R1 demo path: 'expert outdoor, 150 graduates' returns the engine's 42,000 RON plan", async () => {
    const res = await post("Liceu, 150 graduates, expert outdoor", "r1");
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.summary.total.ron).toBe(42_000);
    expect(data.summary.total.bani).toBe(4_200_000);
    expect(data.summary.perGraduate.ron).toBe(280);
    expect(data.reply).toContain("42,000 RON");
    expect(data.reply).toContain("280 RON/graduate");
    const skus = data.summary.lines.map((l: { sku: string }) => l.sku).sort();
    expect(skus).toEqual(["OUTDOOR", "PKG_EXPERT"]);
  });

  it("upgrades the package tier when the user switches to VIP (one package at a time)", async () => {
    await post("base package, 100 students", "tier");
    const res = await post("actually make it vip", "tier");
    const data = await res.json();
    const pkgs = data.summary.lines
      .map((l: { sku: string }) => l.sku)
      .filter((s: string) => s.startsWith("PKG_"));
    expect(pkgs).toEqual(["PKG_VIP"]);
  });

  it("adds banquet + album by keyword and flags the min-participants violation under 100", async () => {
    const res = await post("VIP, 50 students, with banquet and album", "viol");
    const data = await res.json();
    expect(data.violations).toEqual([
      expect.objectContaining({ rule: "MIN_PARTICIPANTS", sku: "BANQUET" }),
    ]);
    const skus = data.summary.lines.map((l: { sku: string }) => l.sku);
    expect(skus).toContain("BANQUET");
    expect(skus).toContain("ALBUM_I");
  });

  it("prompts for more info when nothing is recognized", async () => {
    const res = await post("hello there", "empty");
    const data = await res.json();
    expect(data.summary.lines).toHaveLength(0);
    expect(data.reply).toMatch(/education level/i);
  });

  it("rejects a malformed JSON body with 400", async () => {
    const res = await POST(
      new Request("http://localhost/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "not json",
      }),
    );
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBeTruthy();
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { POST } from "./route";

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
