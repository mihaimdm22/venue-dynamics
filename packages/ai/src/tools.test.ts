import type { Cart, MutationResult } from "@venue/contracts";
import { applyMutation } from "@venue/core";
import { describe, expect, it, vi } from "vitest";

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

  it("searchKnowledge grounds answers via the injected retriever; [] when none is wired", async () => {
    const h = harness(baseCart());
    // No retriever -> graceful empty (searchKnowledge helper returns []).
    const empty = (await call(h.tools.searchKnowledge, { query: "banquet venue" })) as {
      snippets: unknown[];
    };
    expect(empty.snippets).toEqual([]);

    // Inject a retriever -> snippets flow back with their source.
    h.ctx.retrieve = vi
      .fn()
      .mockResolvedValue([{ text: "Crama Rasova seats 180", source: "venues.pdf", score: 0.9 }]);
    const grounded = (await call(h.tools.searchKnowledge, { query: "banquet venue" })) as {
      snippets: { text: string; source: string | null }[];
    };
    expect(grounded.snippets).toEqual([{ text: "Crama Rasova seats 180", source: "venues.pdf" }]);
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
