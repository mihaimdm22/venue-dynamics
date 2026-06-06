import type { BookingSummary, Locale } from "@venue/contracts";

/**
 * §5 STORE CONTRACT (Lane A owns `apps/web/src/lib/store.ts`).
 *
 * Lane A had not merged `getBooking` into `@/lib/store` when this lane built the share page, so we
 * code against the documented signature here to keep `pnpm verify` green. The page renders the
 * PERSISTED engine snapshot only — money is never recomputed (integer `bani` is the source of truth).
 *
 * INTEGRATOR: once `@/lib/store` exports `getBooking(id): Booking | undefined` with this shape,
 * delete this file and change the page import from `../_data/bookings` to `@/lib/store`.
 */
export interface Booking {
  /** Route segment / share id, e.g. `GC-2026-001`. */
  id: string;
  /** Human-facing booking reference shown in the Confirmed header. */
  ref: string;
  /** Presentation locale captured at confirmation; ClassPlanSummary flips strings, never numbers. */
  locale: Locale;
  /** Frozen engine output. Rendered verbatim — never recomputed. */
  summary: BookingSummary;
}

/**
 * Dev seed of confirmed bookings keyed by share id. Production reads come from `@venue/db` via the
 * §5 store. Values are a self-consistent persisted snapshot (EUR is display-only: ron / 5).
 */
const BOOKINGS: Record<string, Booking> = {
  "GC-2026-001": {
    id: "GC-2026-001",
    ref: "GC-2026-001",
    locale: "en",
    summary: {
      lines: [
        {
          sku: "PKG_EXPERT",
          label: "Ceremony — Expert",
          qty: 30,
          unit: "per_graduate",
          unitPrice: { bani: 100_000, ron: 1_000, eur: 200 },
          lineTotal: { bani: 3_000_000, ron: 30_000, eur: 6_000 },
          appliedRules: [],
        },
        {
          sku: "OUTDOOR",
          label: "Outdoor add-on",
          qty: 30,
          unit: "per_graduate",
          unitPrice: { bani: 40_000, ron: 400, eur: 80 },
          lineTotal: { bani: 1_200_000, ron: 12_000, eur: 2_400 },
          appliedRules: [],
        },
      ],
      subtotal: { bani: 4_200_000, ron: 42_000, eur: 8_400 },
      total: { bani: 4_200_000, ron: 42_000, eur: 8_400 },
      vat: { bani: 728_926, ron: 7_289.26, eur: 1_458 },
      perGraduate: { bani: 140_000, ron: 1_400, eur: 280 },
      bookingRef: "GC-2026-001",
    },
  },
};

/** §5 store interface: resolve a persisted booking by share id, or `undefined` when absent. */
export function getBooking(id: string): Booking | undefined {
  return BOOKINGS[id];
}
