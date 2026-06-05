import {
  addItemSchema,
  type Cart,
  type MutationResult,
  removeItemSchema,
  setBudgetSchema,
  setClassSizeSchema,
  setOutdoorSchema,
} from "@venue/contracts";
import { applyMutation } from "@venue/core";
import { z } from "zod";

/**
 * Lightweight, AI-SDK-version-agnostic tool definitions. apps/web adapts these
 * to `tool()` for whatever AI SDK version is installed. Each `run` mutates the
 * cart and returns the engine's recomputed result (the model never does math).
 */
export interface ConciergeTool<S extends z.ZodType = z.ZodType> {
  name: string;
  description: string;
  schema: S;
  run(cart: Cart, input: z.infer<S>): MutationResult;
}

/** Capture each tool's concrete schema so `input` is inferred (zod 4 infers the base type as unknown). */
function defineTool<S extends z.ZodType>(t: ConciergeTool<S>): ConciergeTool<S> {
  return t;
}

export const conciergeTools: ConciergeTool[] = [
  defineTool({
    name: "addItem",
    description: "Add a catalog item (by SKU) to the class plan.",
    schema: addItemSchema,
    run: (cart, input) =>
      applyMutation({ ...cart, items: [...cart.items, { sku: input.sku, qty: input.qty }] }),
  }),
  defineTool({
    name: "removeItem",
    description: "Remove a catalog item from the plan.",
    schema: removeItemSchema,
    run: (cart, input) =>
      applyMutation({ ...cart, items: cart.items.filter((i) => i.sku !== input.sku) }),
  }),
  defineTool({
    name: "setClassSize",
    description: "Set the number of graduating students.",
    schema: setClassSizeSchema,
    run: (cart, input) => applyMutation({ ...cart, classSize: input.classSize }),
  }),
  defineTool({
    name: "setOutdoor",
    description: "Toggle the outdoor ceremony add-on.",
    schema: setOutdoorSchema,
    run: (cart, input) => applyMutation({ ...cart, outdoor: input.outdoor }),
  }),
  defineTool({
    name: "setBudget",
    description: "Record a per-graduate budget ceiling (bani).",
    schema: setBudgetSchema,
    run: (cart) => applyMutation(cart),
  }),
] as ConciergeTool[];
