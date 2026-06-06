import type { BookingSummary, Cart, CartItem, MutationResult, Violation } from "@venue/contracts";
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
import { selectConciergeModel } from "./provider";
import { buildConciergeTools, PACKAGE_SKUS, type ToolContext } from "./tools";

export interface ConciergeDeps {
  loadCart(chatId: string): Cart | Promise<Cart>;
  saveCart(cart: Cart): void | Promise<void>;
  /** Injectable for tests; defaults to the OpenRouter model when a key is present. */
  model?: LanguageModel;
  apiKey?: string;
  /** Where server-side stream/persist errors go. Defaults to console.error. */
  onError?: (error: unknown) => void;
}

/** New streaming contract (useChat / DefaultChatTransport sends a UIMessage[]). */
const bodySchema = z.object({
  chatId: z.string().min(1).max(64).default("demo"),
  messages: z.array(z.unknown()).min(1).max(50),
});

/** Legacy single-message contract from the pre-streaming skeleton client. */
const legacyBodySchema = z.object({
  chatId: z.string().min(1).max(64).default("demo"),
  message: z.string().max(4000),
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

const isPackage = (sku: string): boolean => PACKAGE_SKUS.includes(sku);

/**
 * Deterministic offline concierge turn — used when no OpenRouter key is present so
 * the live demo never white-screens, and for the legacy single-message contract.
 * Keyword-selects catalog items and routes them through the SAME engine (the model
 * never computes money even offline). The real agent supersedes this with a key.
 */
export function offlineConciergeTurn(
  cart: Cart,
  message: string,
): { cart: Cart; summary: BookingSummary; violations: Violation[]; reply: string } {
  const text = message.toLowerCase();
  let items: CartItem[] = [...cart.items];
  const setPkg = (sku: string) => {
    items = items.filter((i) => !isPackage(i.sku));
    items.push({ sku, qty: 1 });
  };
  if (text.includes("vip")) setPkg("PKG_VIP");
  else if (text.includes("expert")) setPkg("PKG_EXPERT");
  else if (text.includes("base") || text.includes("basic")) setPkg("PKG_BASE");

  // Anchor the count to a "graduates/students" mention so a stray price isn't read as headcount.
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
  return { cart: result.cart, summary: result.summary, violations: result.violations, reply };
}

function writeText(writer: UIMessageStreamWriter, text: string): void {
  writer.write({ type: "text-start", id: "t0" });
  writer.write({ type: "text-delta", id: "t0", delta: text });
  writer.write({ type: "text-end", id: "t0" });
}

/**
 * The streaming concierge route handler. Accepts the new UIMessage streaming contract
 * AND the legacy `{ message }` JSON contract (so the existing skeleton UI keeps working
 * until the chat-UI wave migrates it to useChat). Validates messages at the boundary,
 * runs the tool-loop agent (or the offline fallback), overwrites a stable `data-cart`
 * part after every engine mutation, and persists the cart on finish disconnect-safely.
 */
export async function handleConciergeChat(req: Request, deps: ConciergeDeps): Promise<Response> {
  const onError = deps.onError ?? ((e: unknown) => console.error("[concierge]", e));

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid request body" }, { status: 400 });
  }

  // Legacy contract: a single `message` string -> deterministic engine turn as JSON.
  if (
    body !== null &&
    typeof body === "object" &&
    typeof (body as { message?: unknown }).message === "string"
  ) {
    const legacy = legacyBodySchema.safeParse(body);
    if (!legacy.success) return Response.json({ error: "Invalid request body" }, { status: 400 });
    const cart = await deps.loadCart(legacy.data.chatId);
    const turn = offlineConciergeTurn(cart, legacy.data.message);
    try {
      await deps.saveCart(turn.cart);
    } catch (e) {
      onError(e);
    }
    return Response.json({ reply: turn.reply, summary: turn.summary, violations: turn.violations });
  }

  // New streaming contract.
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) return Response.json({ error: "Invalid request body" }, { status: 400 });
  const { chatId } = parsed.data;

  let messages: UIMessage[];
  try {
    messages = await validateUIMessages({ messages: parsed.data.messages });
  } catch {
    return Response.json({ error: "Invalid messages" }, { status: 400 });
  }

  // Provider (OpenRouter | LLMok) resolved from env; null => deterministic offline turn.
  const model = deps.model ?? selectConciergeModel({ apiKey: deps.apiKey });

  let cart = await deps.loadCart(chatId);

  const stream = createUIMessageStream({
    onError: (e) => {
      onError(e);
      return "The concierge hit an error. Please try again.";
    },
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
      void result.consumeStream({ onError });
      // Mask provider errors (e.g. an upstream budget/rate message) before they reach
      // the client; log the real one server-side.
      writer.merge(
        result.toUIMessageStream({
          onError: (e) => {
            onError(e);
            return "The concierge hit an error. Please try again.";
          },
        }),
      );
    },
    onFinish: async () => {
      try {
        await deps.saveCart(cart);
      } catch (e) {
        onError(e);
      }
    },
  });

  return createUIMessageStreamResponse({ stream });
}
