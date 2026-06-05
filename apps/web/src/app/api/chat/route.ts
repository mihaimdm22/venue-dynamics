import { handleConciergeChat } from "@venue/ai";

// Relative (not the "@/" alias) so the route is unit-testable under zero-config
// vitest without shared test infra (the vitest config belongs to lane I7).
import { getCart, setCart } from "../../../lib/store";

export const runtime = "nodejs";
export const maxDuration = 30;

/** Integration owner: delegates to @venue/ai; injects the dev in-memory cart store. */
export function POST(req: Request): Promise<Response> {
  return handleConciergeChat(req, { loadCart: getCart, saveCart: setCart });
}
