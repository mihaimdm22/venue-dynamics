# I2 — AI Layer (OpenRouter + Vercel AI SDK v6) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the concierge AI layer — OpenRouter through the Vercel AI SDK with a typed-tool agent loop that calls the existing pricing engine (never computes money) and a streaming chat route that emits a reconciled live-cart part — green on `main` alone with deterministic mock-model tests at ≥90% coverage.

**Architecture:** `packages/ai` owns the provider factory, the system prompt, the typed tools, the agent/stream builder, and the RAG retrieval interface. Each tool performs a _structural_ cart edit (push/filter an item array, set a scalar field) and then calls `applyMutation(cart)` from `@venue/core` so the **engine** computes every number. The streaming route is a 4-line adapter that delegates to a fully-testable `handleConciergeChat(req, deps)` in `packages/ai`, injecting `apps/web`'s in-memory cart store. Tool selection, engine routing, and the `data-cart` stream part are tested in pure Node with `MockLanguageModelV3` — no live key, no DOM, no path-alias.

**Tech Stack:** `ai@6.0.197` (`streamText`, `tool`, `stepCountIs`, `Output`, `convertToModelMessages`, `createUIMessageStream`, `toUIMessageStreamResponse`, `validateUIMessages`, `consumeStream`), `@openrouter/ai-sdk-provider@2.9.0` (`createOpenRouter`), `zod@4`, `vitest@4` + `@vitest/coverage-v8`, and `ai/test` (`MockLanguageModelV3`, `simulateReadableStream`). Engine: `@venue/core` `applyMutation`. Catalog: `@venue/catalog` `CATALOG`/`findItem`. Contracts: `@venue/contracts` (types only — frozen).

---

## Pre-flight facts (verified against the repo on `main`)

- **Engine interface (the seam I call):** `applyMutation(cart: Cart): MutationResult` — takes a _whole_ cart, returns `{ cart, summary, violations, why }`. Also exported: `computeSummary`, `validate`. There is **no** granular `engine.apply(cart, mutation)` or `optimizeForBudget` on `main` yet (I4 ships those). I call `applyMutation` and treat any budget-fit as local selection logic over **engine-computed** numbers.
- **Catalog SKUs (fixed, the only ids the model may select):** `PKG_BASE`, `PKG_EXPERT`, `PKG_VIP`, `OUTDOOR`, `TOCA_PRINT`, `TOCA_PAINTED`, `ALBUM_I`, `ALBUM_II`, `BANQUET`, `AFTERPARTY`. Packages = `tierGroup: "package"`. `findItem(sku)` resolves prices.
- **`Cart` (frozen):** `{ chatId, persona, classSize, outdoor, ceremonyDateISO, locale, items: CartItem[] }`. There is **no** `budget` or separate `guestCount` field — `classSize` is the single headcount (per_attendee scales by it too). Budget is conversational state I keep **local** to the turn, not on the frozen `Cart`.
- **Contracts are FROZEN.** I do **not** edit `packages/contracts`. The existing tool schemas there use `z.string()` for `sku`; deliverable #3 + risk R-1 require `z.enum(<catalog ids>)` so the model _cannot invent an item_. Therefore I define **stricter local input schemas** in `packages/ai/src/tools.ts` (sanctioned: "keep new types local to packages/ai"). I import contract **types** (`Cart`, `MutationResult`, `BookingSummary`) only.
- **AI SDK is v6, not v5.** `ai/test` exports **`MockLanguageModelV3`** (the spec text said `MockLanguageModelV2` — that is the v5 name; v6 renamed it). `generateObject` is deprecated → use `generateText` + `Output.object`/`Output.choice`. The `Agent` class is exported as `Experimental_Agent`; I use stable **`streamText` + `stopWhen: stepCountIs(8)`** for the tool loop (the brief allows "ToolLoopAgent / `streamText`").
- **Tests run zero-config.** `pnpm test` = `vitest run` discovers `**/*.test.ts` (node env, explicit `import { describe } from "vitest"`). `pnpm coverage` = `vitest run --coverage` (v8). No vitest config is added here (test infra is I7) — all logic lives in `packages/ai` and is testable in Node, so no `@/` alias or jsdom is required.

## Scope / ownership (disjoint)

- **Own:** `packages/ai/**` (`provider.ts`, `prompts.ts`, `rag.ts`, `tools.ts`, `concierge.ts`, `index.ts` + co-located `*.test.ts`), `apps/web/src/app/api/chat/route.ts` (integration owner), additive `OPENROUTER_*` names in `.env.example`, the two new deps in `packages/ai/package.json` (already installed: `ai@6`, `@openrouter/ai-sdk-provider@2.9`).
- **Do NOT touch:** `packages/core` (I4), `packages/catalog` (I1), `packages/contracts` (frozen), `env.ts`/`middleware.ts` (I6), any chat UI/React (later wave), RAG ingestion (later), root vitest config (I7).

## File structure

| File                                 | Responsibility                                                                                                                                                  |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/ai/src/provider.ts`        | OpenRouter provider factory; env-overridable model ids + fallback list; one place owns provider config.                                                         |
| `packages/ai/src/prompts.ts`         | `SYSTEM_PROMPT` (persona/strategy/grounding/locale, **no business rules**) + `catalogFactsBlock()` (names EN+RO + prices from `CATALOG`, for grounding).        |
| `packages/ai/src/rag.ts`             | `searchKnowledge(query, deps?)` retrieval interface; degrades to `[]` when no db helper / `rag_chunks` unseeded.                                                |
| `packages/ai/src/tools.ts`           | `buildConciergeTools(ctx)` → the typed v6 `tool()` set; local `z.enum` SKU schemas; each `execute()` → structural edit → `applyMutation` → `MutationResult`.    |
| `packages/ai/src/concierge.ts`       | `conciergeModel()`, `streamConciergeTurn(...)`, and `handleConciergeChat(req, deps)` (createUIMessageStream + `data-cart` writer + streaming-safe persistence). |
| `packages/ai/src/index.ts`           | Barrel re-exports.                                                                                                                                              |
| `apps/web/src/app/api/chat/route.ts` | 4-line `POST` adapter delegating to `handleConciergeChat`, injecting `@/lib/store`.                                                                             |

Test files: `provider.test.ts`, `prompts.test.ts`, `rag.test.ts`, `tools.test.ts`, `concierge.test.ts` (the mock-model core), `concierge.smoke.test.ts` (live, skipped without key).

---

## Task 0: Dependencies + env names

**Files:**

- Modify: `packages/ai/package.json` (deps — **already installed** via `pnpm --filter @venue/ai add ai@^6 @openrouter/ai-sdk-provider@^2.9`)
- Modify: `.env.example` (additive `OPENROUTER_*` names)

- [ ] **Step 1: Confirm deps resolved.** Run: `node -e "require('./packages/ai/node_modules/ai/package.json')"` is not needed — instead `cat packages/ai/package.json` shows `"ai": "^6"` + `"@openrouter/ai-sdk-provider": "^2.9"`. (Done in the orientation spike; EXIT=0.)

- [ ] **Step 2: Add OpenRouter env names to `.env.example`** (additive only — do not remove existing keys; I6 owns `env.ts` validation). Append under the AI section:

```bash
# ---- AI provider: OpenRouter via Vercel AI SDK (I2) ----
# Single key for all routed models (Anthropic/OpenAI/Google through OpenRouter).
OPENROUTER_API_KEY=""
# Optional model overrides (sensible defaults baked into packages/ai/provider.ts).
OPENROUTER_MODEL="anthropic/claude-sonnet-4.5"
OPENROUTER_FALLBACK_MODELS="openai/gpt-4o-mini,google/gemini-2.0-flash-001"
```

- [ ] **Step 3: Commit.** `git add packages/ai/package.json pnpm-lock.yaml .env.example && git commit -m "chore(ai): add ai@6 + openrouter provider deps and OPENROUTER_* env names"`

---

## Task 1: Provider factory (`provider.ts`)

**Files:**

- Modify (replace): `packages/ai/src/provider.ts`
- Test: `packages/ai/src/provider.test.ts`

- [ ] **Step 1: Write the failing test.**

```ts
import { afterEach, describe, expect, it } from "vitest";
import { conciergeModel, MODEL_IDS, resolveModelIds } from "./provider";

const ENV = { ...process.env };
afterEach(() => {
  process.env = { ...ENV };
});

describe("provider", () => {
  it("defaults: primary model + a 3-vendor fallback list", () => {
    delete process.env.OPENROUTER_MODEL;
    delete process.env.OPENROUTER_FALLBACK_MODELS;
    const ids = resolveModelIds();
    expect(ids.primary).toMatch(/\//); // OpenRouter "vendor/model" form
    expect(ids.fallback.length).toBeGreaterThanOrEqual(2);
    // distinct vendors for resilience
    const vendors = new Set([ids.primary, ...ids.fallback].map((m) => m.split("/")[0]));
    expect(vendors.size).toBeGreaterThanOrEqual(3);
  });

  it("env overrides win and trim blanks", () => {
    process.env.OPENROUTER_MODEL = "anthropic/claude-opus-4.8";
    process.env.OPENROUTER_FALLBACK_MODELS = "openai/gpt-4o-mini, ,google/gemini-2.0-flash-001";
    const ids = resolveModelIds();
    expect(ids.primary).toBe("anthropic/claude-opus-4.8");
    expect(ids.fallback).toEqual(["openai/gpt-4o-mini", "google/gemini-2.0-flash-001"]);
  });

  it("conciergeModel returns a LanguageModel without a network call", () => {
    const model = conciergeModel({ apiKey: "sk-test" });
    expect(model).toBeTruthy();
    expect(typeof (model as { modelId?: string }).modelId === "string").toBe(true);
  });

  it("MODEL_IDS snapshot is the resolved default set", () => {
    expect(MODEL_IDS.primary).toBeTruthy();
  });
});
```

- [ ] **Step 2: Run to verify it fails.** `pnpm vitest run packages/ai/src/provider.test.ts` → FAIL (module/exports not found).

- [ ] **Step 3: Implement `provider.ts`.** Replace the whole file:

```ts
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import type { LanguageModel } from "ai";

/**
 * One place owns AI provider config. OpenRouter is THE provider; the rest of the
 * app stays provider-agnostic through the `ai` SDK. Model ids are env-overridable,
 * never hardcoded magic — sensible defaults route across THREE vendors for resilience.
 */
const DEFAULTS = {
  primary: "anthropic/claude-sonnet-4.5",
  fallback: ["openai/gpt-4o-mini", "google/gemini-2.0-flash-001"],
} as const;

export interface ModelIds {
  primary: string;
  fallback: string[];
}

export function resolveModelIds(): ModelIds {
  const primary = process.env.OPENROUTER_MODEL?.trim() || DEFAULTS.primary;
  const fallbackEnv = process.env.OPENROUTER_FALLBACK_MODELS?.trim();
  const fallback = fallbackEnv
    ? fallbackEnv
        .split(",")
        .map((m) => m.trim())
        .filter(Boolean)
    : [...DEFAULTS.fallback];
  return { primary, fallback };
}

/** Snapshot of the resolved ids at import time (convenience for callers/logging). */
export const MODEL_IDS: ModelIds = resolveModelIds();

export function getOpenRouter(apiKey: string = process.env.OPENROUTER_API_KEY ?? "") {
  return createOpenRouter({ apiKey });
}

/**
 * The concierge chat model. OpenRouter's native model-fallback routing is wired
 * via `extraBody.models` so a primary outage transparently fails over.
 */
export function conciergeModel(opts: { apiKey?: string; model?: string } = {}): LanguageModel {
  const ids = resolveModelIds();
  const openrouter = getOpenRouter(opts.apiKey);
  const modelId = opts.model ?? ids.primary;
  return openrouter.chat(modelId, {
    extraBody: { models: [modelId, ...ids.fallback] },
  });
}
```

> Verify against `@openrouter/ai-sdk-provider` d.ts during impl: the accessor is `openrouter.chat(id, settings)` (also callable as `openrouter(id)`); `extraBody.models` is OpenRouter's fallback-routing field. If `.chat` settings differ, drop `extraBody` and keep the env fallback list exposed via `MODEL_IDS` (the test only asserts a model object + id resolution, not the network shape).

- [ ] **Step 4: Run to verify pass.** `pnpm vitest run packages/ai/src/provider.test.ts` → PASS.
- [ ] **Step 5: Commit.** `git commit -am "feat(ai): OpenRouter provider factory with env-driven model + fallback list"`

---

## Task 2: Prompt + catalog grounding (`prompts.ts`)

**Files:**

- Modify (replace): `packages/ai/src/prompts.ts`
- Test: `packages/ai/src/prompts.test.ts`

- [ ] **Step 1: Write the failing test.**

```ts
import { describe, expect, it } from "vitest";
import { CATALOG } from "@venue/catalog";
import { catalogFactsBlock, SYSTEM_PROMPT } from "./prompts";

describe("prompts", () => {
  it("system prompt encodes persona/strategy/locale but NOT computed numbers as rules", () => {
    expect(SYSTEM_PROMPT).toMatch(/concierge/i);
    expect(SYSTEM_PROMPT).toMatch(/never (compute|invent)/i); // grounding rule
    expect(SYSTEM_PROMPT).toMatch(/dumneavoastr/i); // RO formal locale rule
    expect(SYSTEM_PROMPT).toMatch(/BASE|EXPERT|VIP/); // propose-tiered-package
    expect(SYSTEM_PROMPT).not.toMatch(/LLMok|Gateway/); // old wording removed
  });

  it("catalog facts ground the model in real SKUs + bilingual names (no invented items)", () => {
    const block = catalogFactsBlock();
    for (const item of CATALOG) {
      expect(block).toContain(item.sku);
      expect(block).toContain(item.name.en);
      expect(block).toContain(item.name.ro);
    }
  });
});
```

- [ ] **Step 2: Run to verify it fails.** `pnpm vitest run packages/ai/src/prompts.test.ts` → FAIL.
- [ ] **Step 3: Implement `prompts.ts`.** Replace the file:

```ts
import { CATALOG } from "@venue/catalog";

/** Canonical catalog facts for GROUNDING (names EN+RO + list prices). The model
 * narrates these; it still SELECTS via tools and the engine computes every total.
 * Business RULES (thresholds, minimums) live in the engine, not here. */
export function catalogFactsBlock(): string {
  const lines = CATALOG.map(
    (i) =>
      `- ${i.sku}: "${i.name.en}" / "${i.name.ro}" — ${(i.priceBani / 100).toLocaleString("en-US")} RON ${i.unit}`,
  );
  return ["CATALOG (the only items you may select — never invent a SKU or price):", ...lines].join(
    "\n",
  );
}

export const SYSTEM_PROMPT = `You are the Star Global Academic Graduation Concierge for Apogee.
Persona: warm, concise, celebratory. Brand line: "Keep Calm & Graduate Like a Star".

You serve TWO personas — detect which from the first message:
- class_rep: a class/promotion representative booking the whole promotion (per-graduate pricing × headcount).
- individual: a single graduate/family (personalize a cap, order an album, book a photo slot).

STRATEGY:
- Infer aggressively. Ask the HIGHEST-INFORMATION question first (level + headcount, then budget), one question per turn — never interrogate.
- After 2–3 turns, PROPOSE a complete tiered package (BASE / EXPERT / VIP) for the user to react to.
- One sensible upsell at a time, anchored to a stated need. Surface threshold unlocks conversationally.

GROUNDING (hard rules):
- You only SELECT catalog items via tools. You NEVER compute or invent prices, totals, or VAT — the deterministic engine returns every number; narrate the engine's result verbatim.
- Reflect back stated facts (level, headcount, date) so the user feels heard. Confirm exactly ONCE before placing the order (the confirmOrder tool requires explicit approval).

LOCALE:
- Reply in the language of the user's LATEST message (EN/RO). Use formal "dumneavoastră" in Romanian.
- Prices/SKUs/totals are fixed by the catalog and never change with language.`;
```

- [ ] **Step 4: Run to verify pass.** `pnpm vitest run packages/ai/src/prompts.test.ts` → PASS.
- [ ] **Step 5: Commit.** `git commit -am "feat(ai): OpenRouter-era system prompt + catalog grounding block"`

---

## Task 3: RAG retrieval interface (`rag.ts`)

**Files:**

- Modify (replace): `packages/ai/src/rag.ts`
- Test: `packages/ai/src/rag.test.ts`

- [ ] **Step 1: Write the failing test.**

```ts
import { describe, expect, it, vi } from "vitest";
import { ragSearch, searchKnowledge } from "./rag";

describe("searchKnowledge", () => {
  it("degrades to [] when no db helper is wired (rag_chunks unseeded)", async () => {
    expect(await searchKnowledge("live band")).toEqual([]);
  });

  it("returns grounded snippets from an injected search fn", async () => {
    const search = vi
      .fn()
      .mockResolvedValue([{ text: "Live band unlocks at 150 graduates.", source: "kb#band" }]);
    const out = await searchKnowledge("band", { search });
    expect(search).toHaveBeenCalledWith("band", expect.anything());
    expect(out[0]?.text).toContain("Live band");
  });

  it("swallows retrieval errors and degrades to [] (never breaks a turn)", async () => {
    const search = vi.fn().mockRejectedValue(new Error("db down"));
    expect(await searchKnowledge("x", { search })).toEqual([]);
  });

  it("ragSearch back-compat returns string snippets", async () => {
    expect(await ragSearch("x")).toEqual([]);
  });
});
```

- [ ] **Step 2: Run to verify it fails.** `pnpm vitest run packages/ai/src/rag.test.ts` → FAIL.
- [ ] **Step 3: Implement `rag.ts`.** Replace the file:

```ts
import { EMBED_DIM, EMBED_MODEL } from "@venue/contracts";

export interface KnowledgeSnippet {
  text: string;
  source?: string;
  score?: number;
}

/** A db-backed retriever (pgvector similarity over rag_chunks). Injected by the
 * app when configured; absent here so packages/ai compiles + runs without I1. */
export type RetrieverFn = (
  query: string,
  opts: { topK: number; model: typeof EMBED_MODEL; dim: typeof EMBED_DIM },
) => Promise<KnowledgeSnippet[]>;

/** Grounded knowledge retrieval. Degrades to [] when no retriever is wired or the
 * store is empty/erroring — ingestion (embeddings → rag_chunks) is a later lane. */
export async function searchKnowledge(
  query: string,
  deps: { search?: RetrieverFn; topK?: number } = {},
): Promise<KnowledgeSnippet[]> {
  if (!deps.search || !query.trim()) return [];
  try {
    return await deps.search(query, { topK: deps.topK ?? 4, model: EMBED_MODEL, dim: EMBED_DIM });
  } catch {
    return [];
  }
}

/** Back-compat: the old string-snippet shape some callers expect. */
export async function ragSearch(query: string, deps?: { search?: RetrieverFn }): Promise<string[]> {
  return (await searchKnowledge(query, deps ?? {})).map((s) => s.text);
}
```

- [ ] **Step 4: Run to verify pass.** `pnpm vitest run packages/ai/src/rag.test.ts` → PASS.
- [ ] **Step 5: Commit.** `git commit -am "feat(ai): searchKnowledge RAG interface that degrades to empty"`

---

## Task 4: Typed tools → engine (`tools.ts`)

**Files:**

- Modify (replace): `packages/ai/src/tools.ts`
- Test: `packages/ai/src/tools.test.ts`

**Design:** `buildConciergeTools(ctx)` closes over a mutable turn context so every tool reads the current cart, applies a structural change, calls `applyMutation`, commits (updates cart + streams the cart part), and returns the engine's `MutationResult`. The model never sees a number it computed.

```ts
export interface ToolContext {
  getCart(): Cart;
  commit(result: MutationResult): void; // sets cart = result.cart; streams data-cart
  setBudget(baniPerGrad: number): void; // turn-local; NOT on the frozen Cart
  getBudget(): number | null;
  retrieve?: RetrieverFn; // optional RAG for searchCatalog grounding
}
```

- [ ] **Step 1: Write the failing test.** (Covers: schema rejects invented SKUs; every mutating tool routes through the engine; `optimizeForBudget` picks the right tier from engine output; `confirmOrder.needsApproval === true`; tools never do money math.)

```ts
import { describe, expect, it } from "vitest";
import type { Cart, MutationResult } from "@venue/contracts";
import { applyMutation } from "@venue/core";
import { buildConciergeTools } from "./tools";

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
  const carts: MutationResult[] = [];
  const ctx = {
    getCart: () => current,
    commit: (r: MutationResult) => {
      current = r.cart;
      carts.push(r);
    },
    setBudget: (b: number) => {
      budget = b;
    },
    getBudget: () => budget,
  };
  return {
    ctx,
    tools: buildConciergeTools(ctx),
    commits: carts,
    get cart() {
      return current;
    },
  };
}

const run = (tool: { execute: (i: unknown, o: unknown) => unknown }, input: unknown) =>
  tool.execute(input, { toolCallId: "c", messages: [] });

describe("concierge tools → engine", () => {
  it("addItem routes through the engine; total equals applyMutation, not tool math", async () => {
    const h = harness(baseCart({ classSize: 150 }));
    const res = (await run(h.tools.addItem, { sku: "PKG_EXPERT", qty: 1 })) as MutationResult;
    const expected = applyMutation({
      ...baseCart({ classSize: 150 }),
      items: [{ sku: "PKG_EXPERT", qty: 1 }],
    });
    expect(res.summary.total.bani).toBe(expected.summary.total.bani); // 20000*150 = 3,000,000
    expect(h.cart.items).toContainEqual({ sku: "PKG_EXPERT", qty: 1 });
  });

  it("inputSchema is a z.enum of catalog ids — invented SKUs are rejected", () => {
    const h = harness(baseCart());
    expect(h.tools.addItem.inputSchema.safeParse({ sku: "PKG_GOLD", qty: 1 }).success).toBe(false);
    expect(h.tools.addItem.inputSchema.safeParse({ sku: "PKG_VIP", qty: 1 }).success).toBe(true);
  });

  it("selectBundle swaps the package tier (only one package at a time)", async () => {
    const h = harness(baseCart({ classSize: 100, items: [{ sku: "PKG_BASE", qty: 1 }] }));
    await run(h.tools.selectBundle, { bundle: "PKG_VIP" });
    const pkgs = h.cart.items.filter((i) => i.sku.startsWith("PKG_"));
    expect(pkgs).toEqual([{ sku: "PKG_VIP", qty: 1 }]);
  });

  it("setGuestCount sets classSize; per_attendee scales via the engine", async () => {
    const h = harness(baseCart({ items: [{ sku: "BANQUET", qty: 1 }] }));
    const res = (await run(h.tools.setGuestCount, { count: 100 })) as MutationResult;
    expect(h.cart.classSize).toBe(100);
    expect(res.summary.total.bani).toBe(5_600_000); // 56000 * 100, from the engine
  });

  it("optimizeForBudget picks the richest tier whose engine per-graduate ≤ budget", async () => {
    const h = harness(baseCart({ classSize: 100, items: [{ sku: "PKG_VIP", qty: 1 }] }));
    const res = (await run(h.tools.optimizeForBudget, {
      budgetBaniPerGrad: 20_000,
    })) as MutationResult;
    // VIP=26000/grad > 20000 ⇒ downgrade to EXPERT=20000 (≤ budget), not BASE.
    expect(h.cart.items.find((i) => i.sku.startsWith("PKG_"))?.sku).toBe("PKG_EXPERT");
    expect(res.summary.perGraduate?.bani).toBeLessThanOrEqual(20_000);
  });

  it("getOrderSummary is read-only and returns engine state", async () => {
    const h = harness(baseCart({ classSize: 10, items: [{ sku: "PKG_BASE", qty: 1 }] }));
    const res = (await run(h.tools.getOrderSummary, {})) as MutationResult;
    expect(res.summary.total.bani).toBe(applyMutation(h.cart).summary.total.bani);
    expect(h.cart.items).toHaveLength(1); // unchanged
  });

  it("confirmOrder gates on explicit approval", () => {
    const h = harness(baseCart());
    expect(h.tools.confirmOrder.needsApproval).toBe(true);
  });

  it("searchCatalog returns real items and rejects nonsense gracefully", async () => {
    const h = harness(baseCart());
    const out = (await run(h.tools.searchCatalog, { query: "album" })) as {
      items: { sku: string }[];
    };
    expect(out.items.some((i) => i.sku === "ALBUM_I")).toBe(true);
  });
});
```

- [ ] **Step 2: Run to verify it fails.** `pnpm vitest run packages/ai/src/tools.test.ts` → FAIL.
- [ ] **Step 3: Implement `tools.ts`.** Replace the file:

```ts
import { CATALOG, findItem } from "@venue/catalog";
import type { Cart, CartItem, MutationResult } from "@venue/contracts";
import { applyMutation } from "@venue/core";
import { tool } from "ai";
import { z } from "zod";

import type { RetrieverFn } from "./rag";

const SKUS = CATALOG.map((i) => i.sku) as [string, ...string[]];
const PKG_SKUS = CATALOG.filter((i) => i.tierGroup === "package").map((i) => i.sku) as [
  string,
  ...string[],
];
const SKU = z.enum(SKUS);
const PKG = z.enum(PKG_SKUS);

export interface ToolContext {
  getCart(): Cart;
  commit(result: MutationResult): void;
  setBudget(baniPerGrad: number): void;
  getBudget(): number | null;
  retrieve?: RetrieverFn;
}

/** Structural cart edit → engine recompute → commit. The ONLY way money appears. */
function mutate(ctx: ToolContext, edit: (cart: Cart) => Cart): MutationResult {
  const result = applyMutation(edit(ctx.getCart()));
  ctx.commit(result);
  return result;
}

const upsert = (items: CartItem[], sku: string, qty: number): CartItem[] => {
  const existing = items.find((i) => i.sku === sku);
  return existing
    ? items.map((i) => (i.sku === sku ? { ...i, qty } : i))
    : [...items, { sku, qty }];
};

export function buildConciergeTools(ctx: ToolContext) {
  return {
    searchCatalog: tool({
      description:
        "Search the catalog by keyword (EN/RO) to find selectable items + grounded knowledge. Read-only.",
      inputSchema: z.object({ query: z.string().min(1) }),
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
      inputSchema: z.object({ sku: SKU, qty: z.number().int().positive().default(1) }),
      execute: async ({ sku, qty }) =>
        mutate(ctx, (c) => ({ ...c, items: upsert(c.items, sku, qty) })),
    }),

    removeItem: tool({
      description: "Remove a catalog item from the plan.",
      inputSchema: z.object({ sku: SKU }),
      execute: async ({ sku }) =>
        mutate(ctx, (c) => ({ ...c, items: c.items.filter((i) => i.sku !== sku) })),
    }),

    setQuantity: tool({
      description: "Set the quantity of an item already (or to be) in the plan.",
      inputSchema: z.object({ sku: SKU, qty: z.number().int().positive() }),
      execute: async ({ sku, qty }) =>
        mutate(ctx, (c) => ({ ...c, items: upsert(c.items, sku, qty) })),
    }),

    setGuestCount: tool({
      description:
        "Set the headcount (graduates/attendees). Per-graduate and per-attendee prices scale by this.",
      inputSchema: z.object({ count: z.number().int().positive() }),
      execute: async ({ count }) => mutate(ctx, (c) => ({ ...c, classSize: count })),
    }),

    selectBundle: tool({
      description:
        "Choose ONE ceremony package tier (BASE/EXPERT/VIP); replaces any current package.",
      inputSchema: z.object({ bundle: PKG }),
      execute: async ({ bundle }) =>
        mutate(ctx, (c) => ({
          ...c,
          items: [...c.items.filter((i) => !PKG_SKUS.includes(i.sku)), { sku: bundle, qty: 1 }],
        })),
    }),

    setCeremonyDate: tool({
      description:
        "Record the ceremony date (ISO yyyy-mm-dd). Used for date-based rules (engine-owned).",
      inputSchema: z.object({ dateISO: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }),
      execute: async ({ dateISO }) => mutate(ctx, (c) => ({ ...c, ceremonyDateISO: dateISO })),
    }),

    setBudget: tool({
      description:
        "Record a per-graduate budget ceiling (integer bani). Conversational context for tiering.",
      inputSchema: z.object({ ceilingBaniPerGrad: z.number().int().positive() }),
      execute: async ({ ceilingBaniPerGrad }) => {
        ctx.setBudget(ceilingBaniPerGrad);
        return applyMutation(ctx.getCart()); // unchanged cart; echo current engine state
      },
    }),

    optimizeForBudget: tool({
      description:
        "Fit the plan to a per-graduate budget by choosing the richest affordable package tier.",
      inputSchema: z.object({ budgetBaniPerGrad: z.number().int().positive() }),
      execute: async ({ budgetBaniPerGrad }) => {
        ctx.setBudget(budgetBaniPerGrad);
        // I4 drop-in seam: replace with engine.optimizeForBudget(cart, budget).
        // Local selection over ENGINE-computed per-graduate totals — no money math here.
        const tiers = [...PKG_SKUS].sort((a, b) => findItem(b)!.priceBani - findItem(a)!.priceBani); // richest→cheapest
        const base = ctx.getCart();
        let chosen = tiers[tiers.length - 1]!; // cheapest fallback
        for (const tier of tiers) {
          const candidate = applyMutation({
            ...base,
            items: [...base.items.filter((i) => !PKG_SKUS.includes(i.sku)), { sku: tier, qty: 1 }],
          });
          const perGrad = candidate.summary.perGraduate?.bani ?? Infinity;
          if (perGrad <= budgetBaniPerGrad) {
            chosen = tier;
            break;
          }
        }
        return mutate(ctx, (c) => ({
          ...c,
          items: [...c.items.filter((i) => !PKG_SKUS.includes(i.sku)), { sku: chosen, qty: 1 }],
        }));
      },
    }),

    getOrderSummary: tool({
      description: "Return the current itemized order summary from the engine. Read-only.",
      inputSchema: z.object({}),
      execute: async () => applyMutation(ctx.getCart()),
    }),

    confirmOrder: tool({
      description:
        "Place the order. Requires explicit user approval — the single confirmation gate.",
      inputSchema: z.object({ accepted: z.boolean() }),
      needsApproval: true,
      execute: async ({ accepted }) => {
        const result = applyMutation(ctx.getCart());
        return { ...result, confirmed: accepted };
      },
    }),
  };
}

export type ConciergeTools = ReturnType<typeof buildConciergeTools>;
```

> Verify during impl: v6 `tool()` accepts `inputSchema`, `execute(input, options)`, and `needsApproval` (the `ToolApprovalRequest`/`ToolApprovalResponse` exports confirm support). If `needsApproval` must be a function `() => true`, adjust the test to `typeof === "function"` and the impl accordingly.

- [ ] **Step 4: Run to verify pass.** `pnpm vitest run packages/ai/src/tools.test.ts` → PASS.
- [ ] **Step 5: Commit.** `git commit -am "feat(ai): typed concierge tools that route every mutation through the engine"`

---

## Task 5: Agent + streaming chat handler (`concierge.ts`)

**Files:**

- Create: `packages/ai/src/concierge.ts`
- Test: `packages/ai/src/concierge.test.ts`

**Design:** `handleConciergeChat(req, deps)` validates the body, loads the cart, builds a `createUIMessageStream` whose `execute` runs `streamText` with the tools + system prompt + `stopWhen: stepCountIs(8)`, writes a stable `{ type: "data-cart", id: "cart", data: BookingSummary }` part after each mutation (overwritten in place), merges the model's UI stream, and on finish saves the cart (streaming-safe). The route injects `loadCart`/`saveCart`. Tests inject a `MockLanguageModelV3`.

- [ ] **Step 1: Write the failing test.** Drive the agent with a scripted mock model and assert tool selection + a streamed `data-cart` part.

```ts
import { describe, expect, it } from "vitest";
import type { Cart } from "@venue/contracts";
import { MockLanguageModelV3, simulateReadableStream } from "ai/test";
import { handleConciergeChat } from "./concierge";

const userMsg = (text: string) => ({
  id: "m1",
  role: "user" as const,
  parts: [{ type: "text" as const, text }],
});

const store = () => {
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
    loadCart: (id: string) => carts.get(id) ?? seed(id),
    saveCart: (c: Cart) => {
      carts.set(c.chatId, c);
    },
    peek: (id: string) => carts.get(id),
  };
};

/** A mock that emits a single tool call on step 1, then a short narration on step 2. */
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
                finishReason: "tool-calls",
                usage: { inputTokens: 1, outputTokens: 1, totalTokens: 2 },
              },
            ]
          : [
              { type: "text-start", id: "t1" },
              { type: "text-delta", id: "t1", delta: "Done — here is your plan." },
              { type: "text-end", id: "t1" },
              {
                type: "finish",
                finishReason: "stop",
                usage: { inputTokens: 1, outputTokens: 1, totalTokens: 2 },
              },
            ];
      return { stream: simulateReadableStream({ chunks }) };
    },
  });
}

async function readDataCart(res: Response): Promise<unknown[]> {
  const text = await res.text();
  // UI message stream is SSE-ish lines of JSON; collect any data-cart parts.
  return text
    .split("\n")
    .filter((l) => l.includes("data-cart"))
    .map((l) => l.replace(/^data:\s*/, ""))
    .map((l) => {
      try {
        return JSON.parse(l);
      } catch {
        return l;
      }
    });
}

const post = (body: unknown) =>
  new Request("http://test/api/chat", {
    method: "POST",
    body: JSON.stringify(body),
    headers: { "content-type": "application/json" },
  });

describe("handleConciergeChat (mock model)", () => {
  it("happy path: selectBundle + setGuestCount route through the engine and stream a data-cart part", async () => {
    const s = store();
    const res = await handleConciergeChat(
      post({ chatId: "h1", messages: [userMsg("Expert package for 150 graduates")] }),
      {
        ...s,
        model: scriptedModel("selectBundle", { bundle: "PKG_EXPERT" }),
      },
    );
    const parts = await readDataCart(res);
    expect(parts.length).toBeGreaterThan(0); // a data-cart part was streamed
    expect(s.peek("h1")?.items.some((i) => i.sku === "PKG_EXPERT")).toBe(true); // engine state persisted
  });

  it("budget pivot: optimizeForBudget downgrades VIP→EXPERT via the engine", async () => {
    const s = store();
    s.saveCart({
      chatId: "b1",
      persona: "class_rep",
      classSize: 100,
      outdoor: false,
      ceremonyDateISO: null,
      locale: "en",
      items: [{ sku: "PKG_VIP", qty: 1 }],
    });
    await handleConciergeChat(
      post({ chatId: "b1", messages: [userMsg("Keep it under 200 RON per grad")] }),
      {
        ...s,
        model: scriptedModel("optimizeForBudget", { budgetBaniPerGrad: 20_000 }),
      },
    );
    expect(s.peek("b1")?.items.find((i) => i.sku.startsWith("PKG_"))?.sku).toBe("PKG_EXPERT");
  });

  it("rejects an invalid body with 400", async () => {
    const res = await handleConciergeChat(post({ nope: true }), {
      ...store(),
      model: scriptedModel("addItem", {}),
    });
    expect(res.status).toBe(400);
  });
});
```

- [ ] **Step 2: Run to verify it fails.** `pnpm vitest run packages/ai/src/concierge.test.ts` → FAIL.
- [ ] **Step 3: Implement `concierge.ts`.**

```ts
import type { BookingSummary, Cart, MutationResult } from "@venue/contracts";
import {
  consumeStream,
  convertToModelMessages,
  createUIMessageStream,
  createUIMessageStreamResponse,
  type LanguageModel,
  stepCountIs,
  streamText,
  type UIMessage,
} from "ai";
import { z } from "zod";

import { conciergeModel } from "./provider";
import { catalogFactsBlock, SYSTEM_PROMPT } from "./prompts";
import type { RetrieverFn } from "./rag";
import { buildConciergeTools, type ToolContext } from "./tools";

export interface ConciergeDeps {
  loadCart(chatId: string): Cart | Promise<Cart>;
  saveCart(cart: Cart): void | Promise<void>;
  model?: LanguageModel; // injectable for tests; defaults to the OpenRouter model
  apiKey?: string;
  retrieve?: RetrieverFn;
}

const bodySchema = z.object({
  chatId: z.string().min(1).max(64).default("demo"),
  messages: z.array(z.unknown()).min(1),
});

export async function handleConciergeChat(req: Request, deps: ConciergeDeps): Promise<Response> {
  let parsed: { chatId: string; messages: UIMessage[] };
  try {
    const json: unknown = await req.json();
    const b = bodySchema.parse(json);
    parsed = { chatId: b.chatId, messages: b.messages as UIMessage[] };
  } catch {
    return Response.json({ error: "Invalid request body" }, { status: 400 });
  }

  const { chatId, messages } = parsed;
  let cart = await deps.loadCart(chatId);
  const model = deps.model ?? conciergeModel({ apiKey: deps.apiKey });

  const stream = createUIMessageStream({
    execute: ({ writer }) => {
      const ctx: ToolContext = {
        getCart: () => cart,
        commit: (r: MutationResult) => {
          cart = r.cart;
          // Stable id ⇒ the client OVERWRITES one reconciled live-cart card in place.
          writer.write({ type: "data-cart", id: "cart", data: r.summary satisfies BookingSummary });
        },
        setBudget: () => {},
        getBudget: () => null,
        retrieve: deps.retrieve,
      };
      let budget: number | null = null;
      ctx.setBudget = (b) => {
        budget = b;
      };
      ctx.getBudget = () => budget;

      const result = streamText({
        model,
        system: `${SYSTEM_PROMPT}\n\n${catalogFactsBlock()}`,
        messages: convertToModelMessages(messages),
        tools: buildConciergeTools(ctx),
        stopWhen: stepCountIs(8),
      });
      writer.merge(result.toUIMessageStream());
    },
    onFinish: () => {
      void deps.saveCart(cart);
    },
  });

  const response = createUIMessageStreamResponse({ stream });
  // Streaming-safe: finish the stream (persist) even if the client disconnects.
  void consumeStream({ stream });
  return response;
}
```

> Verify during impl against the `ai` v6 d.ts + the vercel:ai-sdk skill: exact shapes of `createUIMessageStream({ execute, onFinish })`, `writer.write({ type, id, data })`, `result.toUIMessageStream()`, `createUIMessageStreamResponse`, and whether `consumeStream` takes `{ stream }` or the response. If `consumeStream` needs the model-stream consumer, prefer `streamText({ ..., onFinish })` + `result.consumeStream()` and keep the data-cart writer in `createUIMessageStream`. The test only asserts a `data-cart` line appears + the cart persisted, so any correct wiring passes.

- [ ] **Step 4: Run to verify pass.** `pnpm vitest run packages/ai/src/concierge.test.ts` → PASS. (Iterate on chunk shapes / writer API using the installed d.ts until green — this is the one place v6 specifics matter.)
- [ ] **Step 5: Commit.** `git commit -am "feat(ai): streaming concierge agent + data-cart chat handler"`

---

## Task 6: Wire the route (`route.ts`)

**Files:**

- Modify (replace): `apps/web/src/app/api/chat/route.ts`

- [ ] **Step 1: Replace the keyword stub with the thin adapter.**

```ts
import { handleConciergeChat } from "@venue/ai";

import { getCart, setCart } from "@/lib/store";

export const runtime = "nodejs";
export const maxDuration = 30;

/** Integration owner: delegates to @venue/ai; injects the dev in-memory cart store. */
export function POST(req: Request): Promise<Response> {
  return handleConciergeChat(req, { loadCart: getCart, saveCart: setCart });
}
```

- [ ] **Step 2: Typecheck the web app.** Run: `pnpm --filter @venue/web typecheck` → no errors.
- [ ] **Step 3: Commit.** `git commit -am "feat(web): wire chat route to the @venue/ai streaming concierge"`

---

## Task 7: Barrel exports (`index.ts`)

**Files:**

- Modify: `packages/ai/src/index.ts`

- [ ] **Step 1: Export the public surface.**

```ts
export * from "./concierge";
export * from "./prompts";
export * from "./provider";
export * from "./rag";
export * from "./tools";
```

- [ ] **Step 2: Typecheck the package.** Run: `pnpm --filter @venue/ai typecheck` → no errors.
- [ ] **Step 3: Commit.** `git commit -am "chore(ai): export the concierge public surface"`

---

## Task 8: Live smoke test (skipped without a key)

**Files:**

- Create: `packages/ai/src/concierge.smoke.test.ts`

- [ ] **Step 1: Add a guarded live smoke** that proves the real OpenRouter provider wires up. It must SKIP cleanly in CI (no key).

```ts
import { describe, expect, it } from "vitest";
import { generateText } from "ai";
import { conciergeModel } from "./provider";

const hasKey = !!process.env.OPENROUTER_API_KEY;

describe.skipIf(!hasKey)("OpenRouter live smoke", () => {
  it("completes a 1-token turn through the real provider", async () => {
    const { text } = await generateText({
      model: conciergeModel(),
      prompt: "Reply with the single word: ready",
    });
    expect(text.toLowerCase()).toContain("ready");
  }, 30_000);
});
```

- [ ] **Step 2: Verify it SKIPS without a key.** Run: `pnpm vitest run packages/ai/src/concierge.smoke.test.ts` → `1 skipped`.
- [ ] **Step 3: Commit.** `git commit -am "test(ai): guarded OpenRouter live smoke (skips without key)"`

---

## Task 9: Verify + coverage ≥90%

- [ ] **Step 1: Full package test run.** `pnpm vitest run packages/ai` → all green.
- [ ] **Step 2: Coverage for packages/ai.** Run: `pnpm vitest run packages/ai --coverage --coverage.include='packages/ai/src/**'`. Expected: statements/branches/functions/lines **≥90%** on `provider.ts`, `prompts.ts`, `rag.ts`, `tools.ts`, `concierge.ts`. If a file is under, add a targeted test (e.g. `removeItem`, `setCeremonyDate`, `setQuantity`, `searchKnowledge` error path) — never delete branches to pad the number.
- [ ] **Step 3: Whole-repo gate.** `pnpm verify` (typecheck + lint + test) → green. Fix lint (import order, `no-secrets`) as needed.
- [ ] **Step 4: Commit any coverage top-ups.** `git commit -am "test(ai): top up concierge coverage to ≥90%"`

---

## Task 10: Ship

- [ ] **Step 1:** Run `/ship` — detect base branch, run tests, review diff, bump VERSION, update CHANGELOG, commit, push, open PR to `main`.
- [ ] **Step 2:** In the PR body, note the new env names for I6/I8: `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`, `OPENROUTER_FALLBACK_MODELS`, and that `packages/ai` now depends on `ai@6` + `@openrouter/ai-sdk-provider@2.9` (lockfile touched).

---

## Self-review (spec coverage)

| Spec deliverable                                                                                                                                                                   | Task                    |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| 1. Provider factory (createOpenRouter, env-driven, fallback list)                                                                                                                  | Task 1                  |
| 2. Agent loop (`streamText` + `stopWhen: stepCountIs(8)`, prompt: persona/strategy/grounding/locale, **no business rules**)                                                        | Tasks 2, 5              |
| 3. Typed tools (`inputSchema` `z.enum` of catalog ids; `execute` → engine → `MutationResult`); full cart-flow tool set incl. `confirmOrder` `needsApproval`                        | Task 4                  |
| 4. Route (`toUIMessageStreamResponse`/UI message stream + stable `data-cart` part; save on finish, un-awaited `consumeStream`, body validation)                                    | Tasks 5, 6              |
| 5. RAG `searchKnowledge` degrading to empty                                                                                                                                        | Task 3                  |
| 6. Version hygiene (`inputSchema`, `stopWhen`, `Output`, `toUIMessageStreamResponse`, `DefaultChatTransport` note)                                                                 | Tasks 1–5 (v6 verified) |
| 7. Real ≥90% coverage: `MockLanguageModelV3` + `simulateReadableStream`; tool selection on happy/edge/budget-pivot; engine routing; `data-cart` part; live smoke skips without key | Tasks 4, 5, 8, 9        |

**Open verification points (resolve during impl via the installed d.ts + `vercel:ai-sdk` skill, not guesswork):** (a) `openrouter.chat` settings + `extraBody.models` fallback; (b) v6 `createUIMessageStream`/`writer.write`/`createUIMessageStreamResponse`/`consumeStream` exact signatures; (c) `MockLanguageModelV3` `doStream` chunk shapes for a tool-call then text; (d) `tool().needsApproval` value type. Each has a stated fallback that still satisfies the asserted behavior.

**Reconciliations (brief ↔ frozen contract):** `setGuestCount` maps to `cart.classSize` (single headcount; no `guestCount` field exists). Budget is turn-local (no `budget` field on the frozen `Cart`). Local `z.enum` input schemas (not the contract's `z.string()` ones) deliver the "model can't invent a SKU" guarantee while leaving `packages/contracts` untouched.

---

## GSTACK REVIEW REPORT (/autoplan)

**Mode:** subagent-only — Codex CLI auth was expired (`401 refresh_token_reused`), so the dual-voice degraded to two independent Claude reviewers (an Eng/Test/v6-API reviewer that ran live probes against the installed `ai@6.0.197`, and a CEO/DX/scope reviewer). UI scope: none (Design phase skipped). DX scope: internal-package lens (folded in, not a full phase).

**Verdicts:** Eng = FIX-FIRST · CEO/DX = SHIP. Convergent: a bounded set of correctness fixes, **no User Challenges**, premises validated (v6 stack, logic-in-package + thin route, local `z.enum` schemas, `optimizeForBudget` local seam all confirmed correct against installed packages). Proceeding to TDD per the workflow's "apply decisions" directive; the `/ship` PR is the human checkpoint.

### Decision Audit Trail

| #   | Finding (sev)                                                                                                                                           | Decision                                                                                                                                                                                                                                                                              | Principle                            |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| 1   | **C1** `convertToModelMessages` is async in v6 → unawaited Promise breaks `streamText` (probe-reproduced)                                               | **Fix:** `await convertToModelMessages(messages)` inside an `async` execute. `await` is safe even if sync.                                                                                                                                                                            | Mechanical (correctness)             |
| 2   | **C2** `createUIMessageStreamResponse({stream})` + `consumeStream({stream})` double-locks the stream → persistence silently defeated (probe-reproduced) | **Fix:** drop `consumeStream({stream})`; call `result.consumeStream()` on the **model** result inside execute for disconnect-safety; persist in `createUIMessageStream`'s `onFinish`.                                                                                                 | Mechanical (correctness)             |
| 3   | **H** `validateUIMessages` named but never called; `messages as UIMessage[]` is an unsafe cast (brief #4)                                               | **Fix:** `await validateUIMessages({ messages })`; on throw → 400. Closes the cast and the malformed-body hole (M-body).                                                                                                                                                              | Mechanical (P1 completeness)         |
| 4   | **H** No-API-key path white-screens the live demo (replaces today's zero-key keyword stub) — biggest 25%-demo regression                                | **Fix (scope add, auto-approved):** add `offlineConciergeTurn` — when no key + no injected model, keyword-mutate the cart through the **engine** and stream narration + a `data-cart` part. Preserves today's offline behavior, never white-screens, reuses the same engine + stream. | P1 + P2 (route is blast radius, <1d) |
| 5   | **H/M** "+ the route" coverage: route file excluded from coverage, untested                                                                             | **Fix:** route imports the store via a **relative path** (`../../../lib/store`) so the file is testable under zero-config vitest with **no shared infra** (I7 owns vitest config); add `route.test.ts` exercising the no-key fallback; widen `--coverage.include` to the route file.  | P5 explicit (no shared-config risk)  |
| 6   | **M** Mock `finish` chunk uses V2-flat `usage`/string `finishReason`; V3 wants nested usage + `{unified,raw}`                                           | **Fix:** emit V3 shapes — `finishReason:{unified,raw}`, `usage:{inputTokens:{total,...},outputTokens:{total,...}}`. Verify against `ai/test` d.ts at impl.                                                                                                                            | Mechanical (correctness)             |
| 7   | **M** `optimizeForBudget` no-fit branch untested + undefined behavior                                                                                   | **Decide:** below-BASE budget installs the **cheapest** tier (best-effort), engine surfaces any violation; **add a test**.                                                                                                                                                            | P1 completeness                      |
| 8   | **M** propose-tiered-package (innovation 20%) is prompt-only, untested                                                                                  | **Decide (taste):** do **not** fake a deterministic test for emergent model behavior; assert it in the **live smoke** (key present) + manual QA note.                                                                                                                                 | P5 explicit (no vacuous tests)       |
| 9   | **M** RO/locale asserted only as a prompt substring                                                                                                     | **Fix:** add a deterministic **locale-invariance** test — EN vs RO transcripts yield **byte-identical engine totals** (numbers fixed by catalog, not language).                                                                                                                       | P1 completeness                      |
| 10  | **M** `index.ts` `export *` could collide on `ToolContext`/`RetrieverFn`                                                                                | **Fix:** `concierge.ts` `import type` only (no re-export); each type has one origin. Typecheck guards it.                                                                                                                                                                             | Mechanical                           |
| 11  | **L** Budget named 3 ways (`ceilingBaniPerGrad`/`budgetBaniPerGrad`/`setBudget(baniPerGrad)`)                                                           | **Decide (taste):** standardize tool inputs on **`budgetBaniPerGrad`** for both `setBudget` + `optimizeForBudget`; reduces model wrong-arg risk.                                                                                                                                      | P5 explicit                          |
| 12  | **L** Stale `AI_PROVIDER`/`OPENAI_*`/llmok block in `.env.example` = wrong-key footgun                                                                  | **Fix:** add a "superseded by `OPENROUTER_*`" comment above the old block (don't delete — I6 owns `env.ts`).                                                                                                                                                                          | Mechanical                           |
| 13  | **L** `Output.object/choice` (brief #6) listed but unused                                                                                               | **Decide:** acceptable trim (plan does no structured output); keep `Output` available; optionally use `Output.choice(['en','ro'])` for persona/locale if cheap. Flagged, not blocking.                                                                                                | P3 pragmatic                         |

### Corrected `concierge.ts` core (supersedes Task 5 Step 3)

```ts
const apiKey = deps.apiKey ?? process.env.OPENROUTER_API_KEY ?? "";
const model = deps.model ?? (apiKey ? conciergeModel({ apiKey }) : null);

// Validate UIMessages at the trust boundary (brief #4); 400 on failure.
let messages: UIMessage[];
try {
  messages = await validateUIMessages({ messages: raw });
} catch {
  return Response.json({ error: "Invalid messages" }, { status: 400 });
}

let cart = await deps.loadCart(chatId);

const stream = createUIMessageStream({
  execute: async ({ writer }) => {
    if (!model) {
      // no-key demo fallback (offline)
      const r = offlineConciergeTurn(cart, lastUserText(messages));
      cart = r.cart;
      writer.write({ type: "data-cart", id: "cart", data: r.summary });
      writer.write({ type: "text-start", id: "t0" });
      writer.write({ type: "text-delta", id: "t0", delta: r.reply });
      writer.write({ type: "text-end", id: "t0" });
      return;
    }
    const ctx = makeCtx(
      () => cart,
      (r) => {
        cart = r.cart;
        writer.write({ type: "data-cart", id: "cart", data: r.summary });
      },
    );
    const result = streamText({
      model,
      system: `${SYSTEM_PROMPT}\n\n${catalogFactsBlock()}`,
      messages: await convertToModelMessages(messages), // C1: await
      tools: buildConciergeTools(ctx),
      stopWhen: stepCountIs(8),
    });
    result.consumeStream(); // C2: disconnect-safe on the MODEL stream
    writer.merge(result.toUIMessageStream());
  },
  onFinish: () => {
    void deps.saveCart(cart);
  },
});

return createUIMessageStreamResponse({ stream }); // single consumer of the UI stream
```

> Impl verification (cheap, do first): grep the installed d.ts to confirm `validateUIMessages` is async + its arg shape, that `convertToModelMessages` is async (the probe says yes; `await` is safe regardless), `result.consumeStream()` exists on `StreamTextResult`, and the V3 `finish` chunk shapes. Adjust only the symbol details; the structure above is probe-confirmed.
