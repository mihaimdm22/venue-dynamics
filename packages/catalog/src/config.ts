import { EUR_DISPLAY_RATE, VAT_RATE } from "@venue/contracts";

import type { DiscountRule } from "./schema";

/** Threshold auto-unlocks (real Star Global rules — §0.5 C4). Inert config data;
 *  the engine (packages/core) is the ONLY place these drive a price. */
export const THRESHOLDS = {
  liveBandIncludedMinGraduates: 150,
  nationalArtistIncludedMinGraduates: 200,
} as const;

/** Display/config constants. Rates are RE-EXPORTED from the frozen contract — never redefined. */
export const CATALOG_CONFIG = {
  eurDisplayRate: EUR_DISPLAY_RATE, // 5.0
  vatRatePct: VAT_RATE, // 21
  currency: "RON",
} as const;

/** Discount/free-unit rules as inert config rows. Mechanics live in the engine (I4). */
export const DISCOUNT_RULES: readonly DiscountRule[] = [
  { code: "EARLY_BIRD", kind: "pct", value: 5, scope: "subtotal", note: "R9 -5% early bird" },
  {
    code: "FREE_ALBUM_DIRIGINTE",
    kind: "free_unit",
    value: 1,
    scope: "ALBUM_I",
    note: "diriginte free album at >=20 graduates",
  },
];
