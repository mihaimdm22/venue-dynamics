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
import type { Cart, MutationResult } from "@venue/contracts";
import { applyMutation } from "@venue/core";
import { describe, expect, it } from "vitest";

import { buildConciergeTools, type ToolContext, toolInput } from "./tools";

const baseCart = (over: Partial<Cart> = {}): Cart => ({
  chatId: "t",
  persona: "class_rep",
  classSize: 1,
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
function harness(cart: Cart) {
  let current = cart;
  let budget: number | null = null;
  const commits: MutationResult[] = [];
  const ctx: ToolContext = {
    getCart: () => current,
    commit: (r) => {
      current = r.cart;
      commits.push(r);
    },
    setBudget: (b) => {
      budget = b;
    },
    getBudget: () => budget,
  };
  return {
    ctx,
    tools: buildConciergeTools(ctx),
    commits,
    get cart() {
      return current;
    },
    get budget() {
      return budget;
    },
  };
}

/** Call a tool's execute() the way the SDK would, without depending on the exact options type. */
const call = (tool: { execute?: unknown }, input: unknown): Promise<unknown> =>
  (tool.execute as (i: unknown, o: { toolCallId: string; messages: never[] }) => Promise<unknown>)(
    input,
    { toolCallId: "c1", messages: [] },
  );

describe("concierge tools route every mutation through the engine", () => {
  it("addItem: total equals applyMutation, not tool-side math", async () => {
    const h = harness(baseCart({ classSize: 150 }));
    const res = (await call(h.tools.addItem, { sku: "PKG_EXPERT", qty: 1 })) as MutationResult;
    const expected = applyMutation(
      baseCart({ classSize: 150, items: [{ sku: "PKG_EXPERT", qty: 1 }] }),
    );
    expect(res.summary.total.bani).toBe(expected.summary.total.bani); // 20000*150 = 3,000,000
    expect(res.summary.total.bani).toBe(3_000_000);
    expect(h.cart.items).toContainEqual({ sku: "PKG_EXPERT", qty: 1 });
    expect(h.commits).toHaveLength(1);
  });

  it("inputSchema is a z.enum of catalog ids — invented SKUs are rejected", () => {
    expect(toolInput.addItem.safeParse({ sku: "PKG_GOLD", qty: 1 }).success).toBe(false);
    expect(toolInput.addItem.safeParse({ sku: "PKG_VIP", qty: 1 }).success).toBe(true);
    expect(toolInput.selectBundle.safeParse({ bundle: "OUTDOOR" }).success).toBe(false); // not a package
    expect(toolInput.selectBundle.safeParse({ bundle: "PKG_BASE" }).success).toBe(true);
  });

  it("addItem qty defaults to 1 when omitted", () => {
    const parsed = toolInput.addItem.parse({ sku: "PKG_BASE" });
    expect(parsed.qty).toBe(1);
  });

  it("removeItem drops the item and recomputes", async () => {
    const h = harness(
      baseCart({
        classSize: 10,
        items: [
          { sku: "PKG_BASE", qty: 1 },
          { sku: "OUTDOOR", qty: 1 },
        ],
      }),
    );
    await call(h.tools.removeItem, { sku: "OUTDOOR" });
    expect(h.cart.items.map((i) => i.sku)).toEqual(["PKG_BASE"]);
  });

  it("setQuantity upserts the quantity", async () => {
    const h = harness(baseCart({ classSize: 10, items: [{ sku: "ALBUM_I", qty: 1 }] }));
    await call(h.tools.setQuantity, { sku: "ALBUM_I", qty: 3 });
    expect(h.cart.items).toContainEqual({ sku: "ALBUM_I", qty: 3 });
  });

  it("setGuestCount sets classSize; per_attendee scales via the engine", async () => {
    const h = harness(baseCart({ items: [{ sku: "BANQUET", qty: 1 }] }));
    const res = (await call(h.tools.setGuestCount, { count: 100 })) as MutationResult;
    expect(h.cart.classSize).toBe(100);
    expect(res.summary.total.bani).toBe(5_600_000); // 56000 * 100, engine-computed
  });

  it("selectBundle swaps the package tier (only one package at a time)", async () => {
    const h = harness(
      baseCart({
        classSize: 100,
        items: [
          { sku: "PKG_BASE", qty: 1 },
          { sku: "OUTDOOR", qty: 1 },
        ],
      }),
    );
    await call(h.tools.selectBundle, { bundle: "PKG_VIP" });
    expect(h.cart.items.filter((i) => i.sku.startsWith("PKG_"))).toEqual([
      { sku: "PKG_VIP", qty: 1 },
    ]);
    expect(h.cart.items.some((i) => i.sku === "OUTDOOR")).toBe(true); // non-package kept
  });

  it("setCeremonyDate records an ISO date", async () => {
    const h = harness(baseCart());
    await call(h.tools.setCeremonyDate, { dateISO: "2026-06-20" });
    expect(h.cart.ceremonyDateISO).toBe("2026-06-20");
    expect(toolInput.setCeremonyDate.safeParse({ dateISO: "June 20" }).success).toBe(false);
  });

  it("setBudget records the ceiling and echoes current engine state without mutating", async () => {
    const h = harness(baseCart({ classSize: 10, items: [{ sku: "PKG_BASE", qty: 1 }] }));
    const res = (await call(h.tools.setBudget, { budgetBaniPerGrad: 15_000 })) as MutationResult;
    expect(h.budget).toBe(15_000);
    expect(res.summary.total.bani).toBe(applyMutation(h.cart).summary.total.bani);
    expect(h.cart.items).toHaveLength(1); // unchanged
  });

  it("optimizeForBudget picks the richest tier whose engine per-graduate <= budget", async () => {
    const h = harness(baseCart({ classSize: 100, items: [{ sku: "PKG_VIP", qty: 1 }] }));
    const res = (await call(h.tools.optimizeForBudget, {
      budgetBaniPerGrad: 20_000,
    })) as MutationResult;
    expect(h.cart.items.find((i) => i.sku.startsWith("PKG_"))?.sku).toBe("PKG_EXPERT"); // VIP 26000 > 20000
    expect(res.summary.perGraduate?.bani).toBeLessThanOrEqual(20_000);
    expect(h.budget).toBe(20_000);
  });

  it("optimizeForBudget falls back to the cheapest tier when nothing fits", async () => {
    const h = harness(baseCart({ classSize: 100, items: [{ sku: "PKG_VIP", qty: 1 }] }));
    await call(h.tools.optimizeForBudget, { budgetBaniPerGrad: 5_000 }); // below BASE (10000)
    expect(h.cart.items.find((i) => i.sku.startsWith("PKG_"))?.sku).toBe("PKG_BASE");
  });

  it("optimizeForBudget with no headcount yet (perGraduate null) still installs the cheapest tier", async () => {
    const h = harness(baseCart({ classSize: 0, items: [{ sku: "PKG_VIP", qty: 1 }] }));
    await call(h.tools.optimizeForBudget, { budgetBaniPerGrad: 30_000 });
    expect(h.cart.items.find((i) => i.sku.startsWith("PKG_"))?.sku).toBe("PKG_BASE");
  });

  it("getOrderSummary is read-only and returns engine state", async () => {
    const h = harness(baseCart({ classSize: 10, items: [{ sku: "PKG_BASE", qty: 1 }] }));
    const res = (await call(h.tools.getOrderSummary, {})) as MutationResult;
    expect(res.summary.total.bani).toBe(applyMutation(h.cart).summary.total.bani);
    expect(h.cart.items).toHaveLength(1);
    expect(h.commits).toHaveLength(0); // no mutation committed
  });

  it("confirmOrder gates on explicit approval and returns the final summary", async () => {
    const h = harness(baseCart({ classSize: 10, items: [{ sku: "PKG_VIP", qty: 1 }] }));
    expect(h.tools.confirmOrder.needsApproval).toBe(true);
    const res = (await call(h.tools.confirmOrder, { accepted: true })) as MutationResult & {
      confirmed: boolean;
    };
    expect(res.confirmed).toBe(true);
    expect(res.summary.total.bani).toBe(applyMutation(h.cart).summary.total.bani);
  });

  it("searchCatalog finds real items by EN/RO keyword", async () => {
    const h = harness(baseCart());
    const out = (await call(h.tools.searchCatalog, { query: "album" })) as {
      items: { sku: string }[];
    };
    expect(out.items.some((i) => i.sku === "ALBUM_I")).toBe(true);
    const ro = (await call(h.tools.searchCatalog, { query: "festivitate" })) as {
      items: { sku: string }[];
    };
    expect(ro.items.some((i) => i.sku.startsWith("PKG_"))).toBe(true);
  });
});
