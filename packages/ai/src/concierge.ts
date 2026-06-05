import type { BookingSummary, Cart, CartItem, MutationResult } from "@venue/contracts";
import { applyMutation } from "@venue/core";
import {
  convertToModelMessages,
  createUIMessageStream,
  createUIMessageStreamResponse,
  type LanguageModel,
  stepCountIs,
  streamText,
  type UIMessage,
  type UIMessageStreamWriter,
  validateUIMessages,
} from "ai";
import { z } from "zod";

import { catalogFactsBlock, SYSTEM_PROMPT } from "./prompts";
import { conciergeModel } from "./provider";
import { buildConciergeTools, type ToolContext } from "./tools";

export interface ConciergeDeps {
  loadCart(chatId: string): Cart | Promise<Cart>;
  saveCart(cart: Cart): void | Promise<void>;
  /** Injectable for tests; defaults to the OpenRouter model when a key is present. */
  model?: LanguageModel;
  apiKey?: string;
}

const bodySchema = z.object({
  chatId: z.string().min(1).max(64).default("demo"),
  messages: z.array(z.unknown()).min(1),
});

/** Extract the plain text of the latest user message (for the offline fallback). */
function lastUserText(messages: UIMessage[]): string {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const m = messages[i];
    if (m?.role === "user") {
      return (m.parts ?? [])
        .filter((p): p is { type: "text"; text: string } => p.type === "text")
        .map((p) => p.text)
        .join(" ");
    }
  }
  return "";
}

const PKG_SKUS = ["PKG_BASE", "PKG_EXPERT", "PKG_VIP"];

/**
 * Deterministic offline concierge turn — used when no OpenRouter key is present so
 * the live demo never white-screens. Keyword-selects catalog items and routes them
 * through the SAME engine (the model never computes money even offline). The real
 * agent supersedes this whenever a key is configured.
 */
export function offlineConciergeTurn(
  cart: Cart,
  message: string,
): { cart: Cart; summary: BookingSummary; reply: string } {
  const text = message.toLowerCase();
  let items: CartItem[] = [...cart.items];
  const setPkg = (sku: string) => {
    items = items.filter((i) => !PKG_SKUS.includes(i.sku));
    items.push({ sku, qty: 1 });
  };
  if (text.includes("vip")) setPkg("PKG_VIP");
  else if (text.includes("expert")) setPkg("PKG_EXPERT");
  else if (text.includes("base") || text.includes("basic")) setPkg("PKG_BASE");

  const sizeMatch = text.match(/(\d{1,4})\s*(?:grad|stud|absolv|elev|persoan)/);
  const classSize = sizeMatch?.[1] ? Number(sizeMatch[1]) : cart.classSize;
  const outdoor = text.includes("outdoor") ? true : cart.outdoor;
  if (outdoor && !items.some((i) => i.sku === "OUTDOOR")) items.push({ sku: "OUTDOOR", qty: 1 });
  if (text.includes("album") && !items.some((i) => i.sku === "ALBUM_I")) {
    items.push({ sku: "ALBUM_I", qty: 1 });
  }

  const result = applyMutation({ ...cart, classSize, outdoor, items });
  const reply =
    result.summary.lines.length === 0
      ? "Tell me your level, headcount, and a budget and I'll propose a tiered package. (Offline demo mode — set OPENROUTER_API_KEY for the full concierge.)"
      : `Here's your plan so far: ${result.summary.total.ron.toLocaleString("en-US")} RON` +
        (result.summary.perGraduate ? ` (${result.summary.perGraduate.ron} RON/graduate).` : ".");
  return { cart: result.cart, summary: result.summary, reply };
}

function writeText(writer: UIMessageStreamWriter, text: string): void {
  writer.write({ type: "text-start", id: "t0" });
  writer.write({ type: "text-delta", id: "t0", delta: text });
  writer.write({ type: "text-end", id: "t0" });
}

/**
 * The streaming concierge route handler. Validates UIMessages at the boundary,
 * runs the tool-loop agent (or the offline fallback), overwrites a stable
 * `data-cart` part after every engine mutation, and persists the cart on finish
 * in a disconnect-safe way.
 */
export async function handleConciergeChat(req: Request, deps: ConciergeDeps): Promise<Response> {
  let chatId: string;
  let rawMessages: unknown[];
  try {
    const body = bodySchema.parse(await req.json());
    chatId = body.chatId;
    rawMessages = body.messages;
  } catch {
    return Response.json({ error: "Invalid request body" }, { status: 400 });
  }

  let messages: UIMessage[];
  try {
    messages = await validateUIMessages({ messages: rawMessages });
  } catch {
    return Response.json({ error: "Invalid messages" }, { status: 400 });
  }

  const apiKey = deps.apiKey ?? process.env.OPENROUTER_API_KEY ?? "";
  const model = deps.model ?? (apiKey ? conciergeModel({ apiKey }) : null);

  let cart = await deps.loadCart(chatId);

  const stream = createUIMessageStream({
    execute: async ({ writer }) => {
      if (!model) {
        const turn = offlineConciergeTurn(cart, lastUserText(messages));
        cart = turn.cart;
        writer.write({ type: "data-cart", id: "cart", data: turn.summary });
        writeText(writer, turn.reply);
        return;
      }

      let budget: number | null = null;
      const ctx: ToolContext = {
        getCart: () => cart,
        commit: (r: MutationResult) => {
          cart = r.cart;
          // Stable id => the client overwrites ONE reconciled live-cart card in place.
          writer.write({ type: "data-cart", id: "cart", data: r.summary });
        },
        setBudget: (b) => {
          budget = b;
        },
        getBudget: () => budget,
      };

      const result = streamText({
        model,
        system: `${SYSTEM_PROMPT}\n\n${catalogFactsBlock()}`,
        messages: await convertToModelMessages(messages),
        tools: buildConciergeTools(ctx),
        stopWhen: stepCountIs(8),
      });
      // Disconnect-safe: drive the MODEL stream to completion regardless of the client
      // (a different stream than the UI response below — no double-consume).
      void result.consumeStream();
      writer.merge(result.toUIMessageStream());
    },
    onFinish: () => {
      void deps.saveCart(cart);
    },
  });

  return createUIMessageStreamResponse({ stream });
}
