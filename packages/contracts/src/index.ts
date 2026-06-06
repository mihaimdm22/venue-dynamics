import { z } from "zod";

/**
 * FROZEN CONTRACT — every lane imports from here.
 * Money is integer `bani` (1 RON = 100 bani). EUR is display-only.
 * Changes flow through .context/contract-changes.md (founder applies on main).
 */

// ---- RAG embedding contract (FROZEN: changing these invalidates stored vectors) ----
export const EMBED_MODEL = "text-embedding-3-small" as const;
export const EMBED_DIM = 1536 as const;

export const EUR_DISPLAY_RATE = 5.0 as const; // 1 EUR = 5.00 RON (display only)
export const VAT_RATE = 21 as const; // Romanian VAT, prices are VAT-inclusive

export type Locale = "en" | "ro";
export type GownSize = "XS" | "S" | "M" | "L" | "XL" | "XXL";
export type Persona = "class_rep" | "individual";

export type Unit = "per_graduate" | "per_class" | "per_booking" | "per_attendee";
export type TierGroup = "package" | "photo" | "video" | "album" | "artist" | null;

export interface CatalogItem {
  sku: string;
  name: Record<Locale, string>;
  priceBani: number;
  unit: Unit;
  tierGroup: TierGroup;
  minParticipants?: number;
  requires?: string[];
  optIn?: boolean;
}

export interface Money {
  bani: number;
  ron: number; // bani / 100
  eur: number; // round(bani / 100 / EUR_DISPLAY_RATE)
}

export interface CartItem {
  sku: string;
  qty: number;
  size?: GownSize;
}

export interface Cart {
  chatId: string;
  persona: Persona;
  classSize: number; // 1 for individual persona
  outdoor: boolean;
  ceremonyDateISO: string | null;
  locale: Locale;
  items: CartItem[];
  // National-artist headliner for the class-rep flow. Artists are disjoint from the SKU
  // catalog (`items[]` is catalog-only), so the engine reads the chosen act from here and
  // prices it via artist economics. Optional → a plain Cart without it stays valid.
  artistSlug?: string | null;
}

export interface SummaryLine {
  sku: string;
  label: string;
  qty: number;
  unit: Unit;
  unitPrice: Money;
  lineTotal: Money;
  why?: string;
  appliedRules: string[];
}

export interface BookingSummary {
  lines: SummaryLine[];
  subtotal: Money;
  total: Money; // VAT-inclusive
  vat: Money; // embedded
  perGraduate: Money | null;
  bookingRef?: string;
}

export interface Violation {
  rule: string;
  sku?: string;
  message: Record<Locale, string>;
}

export interface MutationResult {
  cart: Cart;
  summary: BookingSummary;
  violations: Violation[];
  why: string[];
}

// ---- Tool I/O Zod schemas (the model can only select catalog SKUs) ----
export const addItemSchema = z.object({
  sku: z.string(),
  qty: z.number().int().positive().default(1),
});
export const removeItemSchema = z.object({ sku: z.string() });
export const setClassSizeSchema = z.object({ classSize: z.number().int().positive() });
export const setOutdoorSchema = z.object({ outdoor: z.boolean() });
export const setBudgetSchema = z.object({ ceilingBaniPerGrad: z.number().int().positive() });
export const fitArtistsSchema = z.object({ budgetBaniPerGrad: z.number().int().positive() });
export const confirmOrderSchema = z.object({ accepted: z.boolean() });

export type AddItemInput = z.infer<typeof addItemSchema>;
