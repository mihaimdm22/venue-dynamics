import type { CartItem } from "@venue/contracts";
import { applyMutation } from "@venue/core";

import { getCart, setCart } from "@/lib/store";

export const runtime = "nodejs";

const PKGS = ["PKG_BASE", "PKG_EXPERT", "PKG_VIP"];

/**
 * Skeleton concierge: a deterministic keyword parser drives the SAME engine the
 * real agent will. Lane B swaps this body for an AI SDK streamText + tools loop;
 * the engine + tool contract stay identical.
 */
export async function POST(req: Request) {
  const { chatId = "demo", message = "" } = (await req.json()) as {
    chatId?: string;
    message?: string;
  };
  const cart = getCart(chatId);
  const text = message.toLowerCase();
  let items: CartItem[] = [...cart.items];

  const sizeMatch = text.match(/\b(\d{2,4})\b/);
  const classSize = sizeMatch?.[1] ? Number(sizeMatch[1]) : cart.classSize;

  const addPkg = (sku: string) => {
    items = items.filter((i) => !PKGS.includes(i.sku));
    items.push({ sku, qty: 1 });
  };
  if (text.includes("vip")) addPkg("PKG_VIP");
  else if (text.includes("expert")) addPkg("PKG_EXPERT");
  else if (text.includes("base") || text.includes("basic")) addPkg("PKG_BASE");

  const outdoor = text.includes("outdoor") ? true : cart.outdoor;
  if (outdoor && !items.some((i) => i.sku === "OUTDOOR")) items.push({ sku: "OUTDOOR", qty: 1 });
  if (text.includes("album") && !items.some((i) => i.sku === "ALBUM_I"))
    items.push({ sku: "ALBUM_I", qty: 1 });
  if (text.includes("banquet") && !items.some((i) => i.sku === "BANQUET"))
    items.push({ sku: "BANQUET", qty: 1 });

  const result = applyMutation({ ...cart, classSize, outdoor, items });
  setCart(result.cart);

  const reply =
    result.summary.lines.length === 0
      ? "Tell me your education level, how many graduates, and a budget — I'll propose a package."
      : `Here's your plan so far: ${result.summary.total.ron.toLocaleString()} RON` +
        (result.summary.perGraduate ? ` (${result.summary.perGraduate.ron} RON/graduate).` : ".");

  return Response.json({ reply, summary: result.summary, violations: result.violations });
}
