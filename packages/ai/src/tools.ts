import { CATALOG, findItem } from "@venue/catalog";
import type { Cart, CartItem, MutationResult } from "@venue/contracts";
import { applyMutation } from "@venue/core";
import { tool } from "ai";
import { z } from "zod";

import { type RetrieverFn, searchKnowledge } from "./rag";

const SKUS = CATALOG.map((i) => i.sku) as [string, ...string[]];
const PKG_SKUS = CATALOG.filter((i) => i.tierGroup === "package").map((i) => i.sku) as [
  string,
  ...string[],
];

/** z.enum over the catalog ids so the model can never invent an item or a tier. */
export const SKU = z.enum(SKUS);
export const PKG = z.enum(PKG_SKUS);

/** The package-tier SKUs, derived from the catalog — single source of truth for callers. */
export const PACKAGE_SKUS: readonly string[] = PKG_SKUS;

/** Exported so tests (and any caller) can validate against the exact tool contracts. */
export const toolInput = {
  searchKnowledge: z.object({ query: z.string().min(1) }),
  searchCatalog: z.object({ query: z.string().min(1) }),
  addItem: z.object({ sku: SKU, qty: z.number().int().positive().default(1) }),
  removeItem: z.object({ sku: SKU }),
  setQuantity: z.object({ sku: SKU, qty: z.number().int().positive() }),
  setGuestCount: z.object({ count: z.number().int().positive() }),
  selectBundle: z.object({ bundle: PKG }),
  setCeremonyDate: z.object({ dateISO: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }),
  setBudget: z.object({ budgetBaniPerGrad: z.number().int().positive() }),
  optimizeForBudget: z.object({ budgetBaniPerGrad: z.number().int().positive() }),
  getOrderSummary: z.object({}),
  confirmOrder: z.object({ accepted: z.boolean() }),
} as const;

export interface ToolContext {
  getCart(): Cart;
  /** Sets cart = result.cart and streams the reconciled data-cart part. */
  commit(result: MutationResult): void;
  /** Turn-local budget (the frozen Cart has no budget field). */
  setBudget(baniPerGrad: number): void;
  getBudget(): number | null;
  /** Optional RAG retriever (pgvector over uploaded knowledge). Absent => searchKnowledge returns []. */
  retrieve?: RetrieverFn;
}

const isPkg = (sku: string): boolean => (PKG_SKUS as readonly string[]).includes(sku);

const upsert = (items: CartItem[], sku: string, qty: number): CartItem[] =>
  items.some((i) => i.sku === sku)
    ? items.map((i) => (i.sku === sku ? { ...i, qty } : i))
    : [...items, { sku, qty }];

/** Structural cart edit -> engine recompute -> commit. The ONLY way money appears. */
function mutate(ctx: ToolContext, edit: (cart: Cart) => Cart): MutationResult {
  const result = applyMutation(edit(ctx.getCart()));
  ctx.commit(result);
  return result;
}

const withPackage = (cart: Cart, bundle: string): Cart => ({
  ...cart,
  items: [...cart.items.filter((i) => !isPkg(i.sku)), { sku: bundle, qty: 1 }],
});

export function buildConciergeTools(ctx: ToolContext) {
  return {
    searchKnowledge: tool({
      description:
        "Search the uploaded knowledge base (venue sheets, vendor offers, artist riders, photo locations, banquet logistics, policies) for facts to answer the user's question. Read-only. Returns text snippets you must quote — never invent details, and never use these for catalog pricing.",
      inputSchema: toolInput.searchKnowledge,
      execute: async ({ query }) => {
        const snippets = await searchKnowledge(query, { search: ctx.retrieve, topK: 4 });
        return { snippets: snippets.map((s) => ({ text: s.text, source: s.source ?? null })) };
      },
    }),

    searchCatalog: tool({
      description: "Search the catalog by keyword (EN/RO) to find selectable items. Read-only.",
      inputSchema: toolInput.searchCatalog,
      execute: async ({ query }) => {
        const q = query.toLowerCase();
        const items = CATALOG.filter(
          (i) =>
            i.sku.toLowerCase().includes(q) ||
            i.name.en.toLowerCase().includes(q) ||
            i.name.ro.toLowerCase().includes(q),
        ).map((i) => ({ sku: i.sku, name: i.name, priceBani: i.priceBani, unit: i.unit }));
        return { items };
      },
    }),

    addItem: tool({
      description: "Add a catalog item (by SKU) to the plan. The engine recomputes every total.",
      inputSchema: toolInput.addItem,
      execute: async ({ sku, qty }) =>
        mutate(ctx, (c) => ({ ...c, items: upsert(c.items, sku, qty) })),
    }),

    removeItem: tool({
      description: "Remove a catalog item from the plan.",
      inputSchema: toolInput.removeItem,
      execute: async ({ sku }) =>
        mutate(ctx, (c) => ({ ...c, items: c.items.filter((i) => i.sku !== sku) })),
    }),

    setQuantity: tool({
      description: "Set the quantity of an item in the plan.",
      inputSchema: toolInput.setQuantity,
      execute: async ({ sku, qty }) =>
        mutate(ctx, (c) => ({ ...c, items: upsert(c.items, sku, qty) })),
    }),

    setGuestCount: tool({
      description:
        "Set the headcount (number of graduates/attendees). Per-graduate and per-attendee prices scale by this.",
      inputSchema: toolInput.setGuestCount,
      execute: async ({ count }) => mutate(ctx, (c) => ({ ...c, classSize: count })),
    }),

    selectBundle: tool({
      description:
        "Choose ONE ceremony package tier (BASE/EXPERT/VIP); replaces any current package.",
      inputSchema: toolInput.selectBundle,
      execute: async ({ bundle }) => mutate(ctx, (c) => withPackage(c, bundle)),
    }),

    setCeremonyDate: tool({
      description:
        "Record the ceremony date (ISO yyyy-mm-dd). Used for date-based rules (engine-owned).",
      inputSchema: toolInput.setCeremonyDate,
      execute: async ({ dateISO }) => mutate(ctx, (c) => ({ ...c, ceremonyDateISO: dateISO })),
    }),

    setBudget: tool({
      description:
        "Record a per-graduate budget ceiling (integer bani). Conversational context for tiering.",
      inputSchema: toolInput.setBudget,
      execute: async ({ budgetBaniPerGrad }) => {
        ctx.setBudget(budgetBaniPerGrad);
        return applyMutation(ctx.getCart()); // unchanged cart; echo current engine state
      },
    }),

    optimizeForBudget: tool({
      description:
        "Fit the plan to a per-graduate budget by choosing the richest affordable package tier.",
      inputSchema: toolInput.optimizeForBudget,
      execute: async ({ budgetBaniPerGrad }) => {
        ctx.setBudget(budgetBaniPerGrad);
        // I4 drop-in seam: replace with engine.optimizeForBudget(cart, budget).
        // Local selection over ENGINE-computed per-graduate totals — no money math here.
        const tiers = [...PKG_SKUS].sort((a, b) => findItem(b)!.priceBani - findItem(a)!.priceBani);
        const base = ctx.getCart();
        let chosen = tiers[tiers.length - 1]!; // cheapest fallback when nothing fits
        for (const tier of tiers) {
          const perGrad =
            applyMutation(withPackage(base, tier)).summary.perGraduate?.bani ?? Infinity;
          if (perGrad <= budgetBaniPerGrad) {
            chosen = tier;
            break;
          }
        }
        return mutate(ctx, (c) => withPackage(c, chosen));
      },
    }),

    getOrderSummary: tool({
      description: "Return the current itemized order summary from the engine. Read-only.",
      inputSchema: toolInput.getOrderSummary,
      execute: async () => applyMutation(ctx.getCart()),
    }),

    confirmOrder: tool({
      description:
        "Place the order. Requires explicit user approval — the single confirmation gate.",
      inputSchema: toolInput.confirmOrder,
      needsApproval: true,
      execute: async ({ accepted }) => ({ ...applyMutation(ctx.getCart()), confirmed: accepted }),
    }),
  };
}

export type ConciergeTools = ReturnType<typeof buildConciergeTools>;
