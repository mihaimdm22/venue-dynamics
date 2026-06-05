import type { Cart } from "@venue/contracts";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PROVIDER_FALLBACK_NOTE, SYSTEM_PROMPT } from "./prompts";
import { getProviderConfig } from "./provider";
import { ragSearch } from "./rag";
import { conciergeTools } from "./tools";

/**
 * Cross-cutting agent test (I7 harness proof). The "LLM proposes, engine disposes" contract means
 * each tool only SELECTS, then returns the deterministic engine result — never invented numbers.
 * We assert tool selection + exact engine values, the I7 stand-in for the MockLanguageModelV2
 * pattern (the `ai` SDK isn't a dep on `main` yet — see TESTING.md §Agent).
 */
const baseCart = (over: Partial<Cart> = {}): Cart => ({
  chatId: "t",
  persona: "class_rep",
  classSize: 150,
  outdoor: false,
  ceremonyDateISO: null,
  locale: "en",
  items: [],
  ...over,
});

const tool = (name: string) => {
  const t = conciergeTools.find((x) => x.name === name);
  if (!t) throw new Error(`tool ${name} not registered`);
  return t;
};

describe("concierge tools — selection is deterministic, engine owns the math", () => {
  it("exposes exactly the expected toolset", () => {
    expect(conciergeTools.map((t) => t.name).sort()).toEqual([
      "addItem",
      "removeItem",
      "setBudget",
      "setClassSize",
      "setOutdoor",
    ]);
  });

  it("addItem selects a SKU and returns the engine's golden total (no hallucinated price)", () => {
    const r = tool("addItem").run(baseCart(), { sku: "PKG_EXPERT", qty: 1 });
    expect(r.cart.items).toEqual([{ sku: "PKG_EXPERT", qty: 1 }]);
    // 20000 bani/grad * 150 grads = 3,000,000 bani — straight from the engine.
    expect(r.summary.total.bani).toBe(3_000_000);
    expect(r.summary.perGraduate?.ron).toBe(200);
  });

  it("removeItem drops the SKU and recomputes to zero", () => {
    const cart = baseCart({ items: [{ sku: "PKG_EXPERT", qty: 1 }] });
    const r = tool("removeItem").run(cart, { sku: "PKG_EXPERT" });
    expect(r.cart.items).toEqual([]);
    expect(r.summary.total.bani).toBe(0);
  });

  it("setClassSize rescales per-graduate pricing", () => {
    const cart = baseCart({ classSize: 1, items: [{ sku: "PKG_BASE", qty: 1 }] });
    const r = tool("setClassSize").run(cart, { classSize: 100 });
    expect(r.cart.classSize).toBe(100);
    expect(r.summary.total.bani).toBe(1_000_000); // 10000 * 100
  });

  it("setOutdoor toggles the flag without inventing a charge", () => {
    const r = tool("setOutdoor").run(baseCart(), { outdoor: true });
    expect(r.cart.outdoor).toBe(true);
  });

  it("setBudget records intent without mutating items or totals", () => {
    const cart = baseCart({ items: [{ sku: "PKG_BASE", qty: 1 }] });
    const r = tool("setBudget").run(cart, { ceilingBaniPerGrad: 120_000 });
    expect(r.cart.items).toEqual([{ sku: "PKG_BASE", qty: 1 }]);
    expect(r.summary.total.bani).toBe(1_500_000); // unchanged: 10000 * 150
  });

  it("surfaces MIN_PARTICIPANTS violations from the engine, not the model", () => {
    const cart = baseCart({ classSize: 50 });
    const r = tool("addItem").run(cart, { sku: "BANQUET", qty: 1 });
    expect(r.violations).toEqual([
      expect.objectContaining({ rule: "MIN_PARTICIPANTS", sku: "BANQUET" }),
    ]);
  });
});

describe("system prompt encodes the inviolable rules", () => {
  it("forbids the model from computing prices and names both personas", () => {
    expect(SYSTEM_PROMPT).toMatch(/NEVER compute prices/);
    expect(SYSTEM_PROMPT).toContain("class_rep");
    expect(SYSTEM_PROMPT).toContain("individual");
  });

  it("documents the provider fallback", () => {
    expect(PROVIDER_FALLBACK_NOTE).toMatch(/Fallback/);
  });
});

describe("provider config resolves from env with safe fallbacks", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("falls back to OpenAI-compatible defaults when nothing is set", () => {
    vi.stubEnv("AI_PROVIDER", undefined);
    vi.stubEnv("OPENAI_API_KEY", undefined);
    vi.stubEnv("AI_GATEWAY_API_KEY", undefined);
    vi.stubEnv("OPENAI_BASE_URL", undefined);
    vi.stubEnv("AI_MODEL", undefined);
    const c = getProviderConfig();
    expect(c.kind).toBe("openai-compatible");
    expect(c.baseURL).toBe("https://api.llmok.app/v1");
    expect(c.model).toBe("gpt-4o-mini");
    expect(c.apiKey).toBe("");
  });

  it("reads overrides from env", () => {
    vi.stubEnv("AI_PROVIDER", "gateway");
    vi.stubEnv("OPENAI_API_KEY", "sk-test");
    vi.stubEnv("OPENAI_BASE_URL", "https://example.test/v1");
    vi.stubEnv("AI_MODEL", "gpt-4o");
    const c = getProviderConfig();
    expect(c.kind).toBe("gateway");
    expect(c.apiKey).toBe("sk-test");
    expect(c.baseURL).toBe("https://example.test/v1");
    expect(c.model).toBe("gpt-4o");
  });

  it("uses the gateway key when the OpenAI key is absent", () => {
    vi.stubEnv("OPENAI_API_KEY", undefined);
    vi.stubEnv("AI_GATEWAY_API_KEY", "gw-key");
    expect(getProviderConfig().apiKey).toBe("gw-key");
  });
});

describe("rag search stub", () => {
  it("returns no chunks until pgvector is wired (current contract)", async () => {
    await expect(ragSearch("graduation venues in Mamaia")).resolves.toEqual([]);
  });
});
