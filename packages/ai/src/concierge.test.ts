import type { BookingSummary, Cart } from "@venue/contracts";
import { simulateReadableStream } from "ai";
import { MockLanguageModelV3 } from "ai/test";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { handleConciergeChat, offlineConciergeTurn } from "./concierge";

const ENV = { ...process.env };
beforeEach(() => {
  // Deterministic offline path: no provider key unless a test injects a model.
  delete process.env.OPENROUTER_API_KEY;
  delete process.env.LLMOK_API_KEY;
  delete process.env.AI_PROVIDER;
});
afterEach(() => {
  process.env = { ...ENV };
});

const userMsg = (text: string) => ({
  id: "m1",
  role: "user" as const,
  parts: [{ type: "text" as const, text }],
});

function makeStore() {
  const carts = new Map<string, Cart>();
  const seed = (id: string): Cart => ({
    chatId: id,
    persona: "class_rep",
    classSize: 1,
    outdoor: false,
    ceremonyDateISO: null,
    locale: "en",
    items: [],
  });
  return {
    loadCart: (id: string): Cart => carts.get(id) ?? seed(id),
    saveCart: (c: Cart) => {
      carts.set(c.chatId, c);
    },
    peek: (id: string) => carts.get(id),
  };
}

const USAGE = {
  inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
  outputTokens: { total: 1, text: 1, reasoning: 0 },
};

/** A mock that emits ONE tool call on step 1, then a short narration on step 2. */
function scriptedModel(toolName: string, input: unknown) {
  let step = 0;
  return new MockLanguageModelV3({
    doStream: async () => {
      step += 1;
      const chunks =
        step === 1
          ? [
              { type: "tool-call", toolCallId: "c1", toolName, input: JSON.stringify(input) },
              {
                type: "finish",
                finishReason: { unified: "tool-calls", raw: "tool-calls" },
                usage: USAGE,
              },
            ]
          : [
              { type: "text-start", id: "t1" },
              { type: "text-delta", id: "t1", delta: "Done — here is your plan." },
              { type: "text-end", id: "t1" },
              { type: "finish", finishReason: { unified: "stop", raw: "stop" }, usage: USAGE },
            ];
      return { stream: simulateReadableStream({ chunks: chunks as never[] }) };
    },
  });
}

interface UiPart {
  type: string;
  data?: BookingSummary;
}
async function readParts(res: Response): Promise<UiPart[]> {
  const text = await res.text();
  const parts: UiPart[] = [];
  for (const line of text.split("\n")) {
    const trimmed = line.startsWith("data:") ? line.slice(5).trim() : line.trim();
    if (!trimmed || trimmed === "[DONE]") continue;
    try {
      const obj = JSON.parse(trimmed) as UiPart;
      if (obj && typeof obj.type === "string") parts.push(obj);
    } catch {
      /* non-JSON keep-alive line */
    }
  }
  return parts;
}
const carts = (parts: UiPart[]): BookingSummary[] =>
  parts.filter((p) => p.type === "data-cart" && p.data).map((p) => p.data as BookingSummary);

const post = (body: unknown) =>
  new Request("http://test/api/chat", {
    method: "POST",
    body: JSON.stringify(body),
    headers: { "content-type": "application/json" },
  });

describe("handleConciergeChat (mock model)", () => {
  it("happy path: selectBundle routes through the engine and streams a data-cart part", async () => {
    const s = makeStore();
    const res = await handleConciergeChat(
      post({ chatId: "h1", messages: [userMsg("Expert package please")] }),
      { ...s, model: scriptedModel("selectBundle", { bundle: "PKG_EXPERT" }) },
    );
    const summaries = carts(await readParts(res));
    expect(summaries.length).toBeGreaterThan(0); // a data-cart part was streamed
    expect(summaries.at(-1)?.lines.some((l) => l.sku === "PKG_EXPERT")).toBe(true);
    expect(s.peek("h1")?.items.some((i) => i.sku === "PKG_EXPERT")).toBe(true); // persisted
  });

  it("budget pivot: optimizeForBudget downgrades VIP -> EXPERT via the engine", async () => {
    const s = makeStore();
    s.saveCart({
      chatId: "b1",
      persona: "class_rep",
      classSize: 100,
      outdoor: false,
      ceremonyDateISO: null,
      locale: "en",
      items: [{ sku: "PKG_VIP", qty: 1 }],
    });
    const res = await handleConciergeChat(
      post({ chatId: "b1", messages: [userMsg("Keep it under 200 RON per grad")] }),
      { ...s, model: scriptedModel("optimizeForBudget", { budgetBaniPerGrad: 20_000 }) },
    );
    await readParts(res);
    expect(s.peek("b1")?.items.find((i) => i.sku.startsWith("PKG_"))?.sku).toBe("PKG_EXPERT");
  });

  it("locale invariance: EN and RO turns yield byte-identical engine totals (numbers fixed by catalog)", async () => {
    const run = async (text: string, chatId: string) => {
      const s = makeStore();
      const res = await handleConciergeChat(post({ chatId, messages: [userMsg(text)] }), {
        ...s,
        model: scriptedModel("selectBundle", { bundle: "PKG_VIP" }),
      });
      return carts(await readParts(res)).at(-1);
    };
    const en = await run("VIP package, please", "loc-en");
    const ro = await run("Pachetul VIP, va rog", "loc-ro");
    expect(en?.total.bani).toBe(ro?.total.bani);
    expect(en?.total.bani).toBe(26_000); // PKG_VIP at the seed headcount of 1
  });

  it("rejects an invalid body with 400 (no messages)", async () => {
    const res = await handleConciergeChat(post({ nope: true }), {
      ...makeStore(),
      model: scriptedModel("addItem", { sku: "PKG_BASE", qty: 1 }),
    });
    expect(res.status).toBe(400);
  });

  it("offline fallback: with no key and no model, still streams a data-cart and never white-screens", async () => {
    delete process.env.OPENROUTER_API_KEY;
    const s = makeStore();
    const res = await handleConciergeChat(
      post({ chatId: "off1", messages: [userMsg("VIP package for 100 graduates")] }),
      { ...s }, // no model injected
    );
    expect(res.status).toBe(200);
    const summaries = carts(await readParts(res));
    expect(summaries.at(-1)?.lines.some((l) => l.sku === "PKG_VIP")).toBe(true);
    expect(summaries.at(-1)?.total.bani).toBe(2_600_000); // 26000 * 100, engine-computed offline
    expect(s.peek("off1")?.classSize).toBe(100);
  });

  it("defaults chatId to 'demo' when omitted", async () => {
    delete process.env.OPENROUTER_API_KEY;
    const s = makeStore();
    const res = await handleConciergeChat(
      post({ messages: [userMsg("base plan for 30 students")] }),
      {
        ...s,
      },
    );
    expect(res.status).toBe(200);
    await readParts(res);
    expect(s.peek("demo")?.items.some((i) => i.sku === "PKG_BASE")).toBe(true);
  });

  it("legacy contract: a single { message } returns JSON (back-compat for the skeleton client)", async () => {
    const s = makeStore();
    const res = await handleConciergeChat(
      post({ chatId: "leg1", message: "VIP package for 100 graduates" }),
      {
        ...s,
      },
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("application/json");
    const data = (await res.json()) as { reply: string; summary: BookingSummary };
    expect(typeof data.reply).toBe("string");
    expect(data.summary.total.bani).toBe(2_600_000);
    expect(data.summary.lines.some((l) => l.sku === "PKG_VIP")).toBe(true);
    expect(s.peek("leg1")?.classSize).toBe(100); // persisted
  });

  it("rejects an oversized messages array (DoS guard) with 400", async () => {
    const many = Array.from({ length: 51 }, () => userMsg("hi"));
    const res = await handleConciergeChat(post({ chatId: "big", messages: many }), {
      ...makeStore(),
      model: scriptedModel("addItem", { sku: "PKG_BASE", qty: 1 }),
    });
    expect(res.status).toBe(400);
  });

  it("a saveCart failure is caught and reported, not swallowed (the turn still completes)", async () => {
    const onError = vi.fn();
    const s = makeStore();
    const res = await handleConciergeChat(
      post({ chatId: "err1", message: "base for 30 students" }),
      {
        loadCart: s.loadCart,
        saveCart: () => {
          throw new Error("db down");
        },
        onError,
      },
    );
    expect(res.status).toBe(200); // turn still completes for the user
    expect(onError).toHaveBeenCalledTimes(1);
  });
});

const seedCart = (over: Partial<Cart> = {}): Cart => ({
  chatId: "o",
  persona: "class_rep",
  classSize: 1,
  outdoor: false,
  ceremonyDateISO: null,
  locale: "en",
  items: [],
  ...over,
});

describe("offlineConciergeTurn (no-key demo engine)", () => {
  it("selects EXPERT + outdoor + album and parses the headcount", () => {
    const r = offlineConciergeTurn(seedCart(), "expert outdoor album for 80 absolventi");
    expect(r.cart.items.find((i) => i.sku.startsWith("PKG_"))?.sku).toBe("PKG_EXPERT");
    expect(r.cart.items.some((i) => i.sku === "OUTDOOR")).toBe(true);
    expect(r.cart.items.some((i) => i.sku === "ALBUM_I")).toBe(true);
    expect(r.cart.classSize).toBe(80);
    expect(r.reply).toContain("RON");
    expect(r.reply).toContain("/graduate"); // perGraduate branch
  });

  it("'basic' maps to BASE and VIP replaces a prior package", () => {
    expect(
      offlineConciergeTurn(seedCart(), "the basic option").cart.items.some(
        (i) => i.sku === "PKG_BASE",
      ),
    ).toBe(true);
    const swapped = offlineConciergeTurn(
      seedCart({ items: [{ sku: "PKG_BASE", qty: 1 }] }),
      "go vip",
    );
    expect(swapped.cart.items.filter((i) => i.sku.startsWith("PKG_"))).toEqual([
      { sku: "PKG_VIP", qty: 1 },
    ]);
  });

  it("no keywords -> empty plan with a guiding offline reply", () => {
    const r = offlineConciergeTurn(seedCart(), "hello there");
    expect(r.summary.lines).toHaveLength(0);
    expect(r.reply).toMatch(/Offline demo mode/);
  });
});
