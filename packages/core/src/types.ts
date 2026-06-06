import type {
  BookingSummary,
  Cart,
  CatalogItem,
  GownSize,
  Locale,
  Violation,
} from "@venue/contracts";

/**
 * Local engine types — the individual booking flow needs shapes the FROZEN
 * `@venue/contracts` does not have yet. Everything here is a contract-consolidation
 * proposal tracked in `.context/contract-changes.md`; nothing here edits the contract.
 */

/** Catalog item + R7's any-one-of prerequisite (frozen `requires` is all-of). */
export interface FixtureItem extends CatalogItem {
  requiresOneOf?: string[];
  /** A pure add-on (flowers/transport/diploma) that does NOT trigger R1's auto ceremony seat. */
  standalone?: boolean;
}

/** A pre-priced bundle. Composition is local metadata (frozen `CatalogItem` has none). */
export interface BundleSpec {
  id: string;
  name: Record<Locale, string>;
  priceBani: number; // final bundle price (saving already baked in)
  listValueBani: number; // straight sum of component list prices (reconstructible)
  includes: ReadonlyArray<{ sku: string; qty: number }>;
  includedGuests: number; // counts toward R8 cap, NOT toward R5 thresholds (D7)
  ownsPhoto: boolean; // disables R6 combo (bundle owns its photo)
  ownsVideo: boolean; // disables R6 combo (bundle owns its video)
}

/** Frozen `Cart` + the two fields R4 (18+) and R13 (confirm) need. Both optional, so a plain `Cart` is assignable. */
export interface BookingCart extends Cart {
  guestAge?: number; // R4: after-party 18+ attestation
  confirmed?: boolean; // R13: explicit confirmation gate
}

/** Dependency-injection seam: catalog + clock. All optional; defaults to fixtures + real time. */
export interface EngineOptions {
  items?: FixtureItem[];
  bundles?: Record<string, BundleSpec>;
  now?: Date;
  allowCoreDrops?: boolean; // optimizeForBudget: permit sacrificing ceremony/gown/guests
}

/** The mutation algebra `applyMutation` understands. */
export type Mutation =
  | { type: "add"; sku: string; qty?: number; size?: GownSize }
  | { type: "remove"; sku: string }
  | { type: "setQty"; sku: string; qty: number }
  | { type: "setBundle"; bundleId: string | null }
  | { type: "setCeremonyDate"; iso: string | null }
  | { type: "setGuestAge"; age: number }
  | { type: "confirm"; accepted: boolean }
  | { type: "recompute" };

/** One value-ranked swap from optimizeForBudget. `to: ""` means the item was dropped. */
export interface Swap {
  from: string;
  to: string;
  savedBani: number;
  reason: string;
}

export interface BudgetResult {
  cart: BookingCart;
  summary: BookingSummary;
  swaps: Swap[];
  metBudget: boolean;
  explanation?: Record<Locale, string>;
  violations: Violation[];
}
