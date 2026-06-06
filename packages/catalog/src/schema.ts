import { z } from "zod";

/**
 * Runtime Zod schemas for the catalog. `catalogItemSchema` mirrors the FROZEN
 * `@venue/contracts` CatalogItem shape (sku-based); the compile-time guarantee
 * is the `as const satisfies readonly CatalogItem[]` in items.ts. Entity schemas
 * (venues/artists/photo-locations) are local to this package.
 */

export const localeStr = z.object({ en: z.string().min(1), ro: z.string().min(1) });

// Frozen contracts: Unit = per_graduate | per_class | per_booking | per_attendee
export const unitEnum = z.enum(["per_graduate", "per_class", "per_booking", "per_attendee"]);
// Frozen contracts: TierGroup = package | photo | video | album | artist | null
export const tierGroupEnum = z.enum(["package", "photo", "video", "album", "artist"]);

export const catalogItemSchema = z.object({
  sku: z.string().min(1),
  name: localeStr,
  priceBani: z.number().int().nonnegative(),
  unit: unitEnum,
  tierGroup: tierGroupEnum.nullable(),
  minParticipants: z.number().int().positive().optional(),
  requires: z.array(z.string()).optional(),
  optIn: z.boolean().optional(),
});

export const packageSchema = z.object({
  sku: z.string(),
  tier: z.enum(["BASE", "EXPERT", "VIP"]),
  priceBani: z.number().int().positive(),
  minParticipants: z.number().int().positive(),
  outdoorAddOnBani: z.number().int().nonnegative(),
  highlights: z.array(z.string()).min(1),
});

export const banquetVenueSchema = z.object({
  slug: z.string(),
  name: z.string(),
  tier: z.enum(["representative", "premium", "beach_club"]),
  // Uniform sourced anchor within the real band (GC-R1 560 representative / §0.5 C4 premium).
  // The BAND is the truth; this single anchor is what the engine multiplies. Not a per-venue quote.
  pricePerPersonBani: z.number().int().positive(),
  bandMinRon: z.number().int().positive(),
  bandMaxRon: z.number().int().positive(),
});

export const photoLocationSchema = z.object({
  slug: z.string(),
  name: z.string(),
  area: z.string().optional(),
  isPublic: z.boolean(),
  schedule: z.string().optional(),
  availableFrom: z.string().optional(), // e.g. "06-01" or free text
  minSpendBani: z.number().int().nonnegative().nullable(),
  ticketBani: z.number().int().nonnegative().optional(),
  note: z.string().optional(),
});

export const artistSchema = z.object({
  slug: z.string(),
  name: z.string(),
  feeEurCents: z.number().int().positive().describe("euro-cents (EUR x 100), NOT bani"),
  category: z.enum(["national", "mid", "dj_band"]),
  rider: z.string().optional(),
  feeNote: z.string().optional(),
});

export const discountRuleSchema = z.object({
  code: z.string(),
  kind: z.enum(["pct", "free_unit"]),
  value: z.number(),
  scope: z.string(),
  note: z.string(),
});

export type Package = z.infer<typeof packageSchema>;
export type BanquetVenue = z.infer<typeof banquetVenueSchema>;
export type PhotoLocation = z.infer<typeof photoLocationSchema>;
export type Artist = z.infer<typeof artistSchema>;
export type DiscountRule = z.infer<typeof discountRuleSchema>;
