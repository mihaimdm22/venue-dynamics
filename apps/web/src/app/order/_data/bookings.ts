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
  // The landing page's "View sample class plan" CTA links here (marketing routes.sampleOrder).
  "SGA-7F3K": {
    id: "SGA-7F3K",
    ref: "SGA-7F3K",
    locale: "en",
    summary: {
      lines: [
        {
          sku: "PKG_VIP",
          label: "Ceremony — VIP",
          qty: 40,
          unit: "per_graduate",
          unitPrice: { bani: 130_000, ron: 1_300, eur: 260 },
          lineTotal: { bani: 5_200_000, ron: 52_000, eur: 10_400 },
          appliedRules: [],
        },
        {
          sku: "BANQUET",
          label: "Banquet",
          qty: 40,
          unit: "per_attendee",
          unitPrice: { bani: 70_000, ron: 700, eur: 140 },
          lineTotal: { bani: 2_800_000, ron: 28_000, eur: 5_600 },
          appliedRules: [],
        },
      ],
      subtotal: { bani: 8_000_000, ron: 80_000, eur: 16_000 },
      total: { bani: 8_000_000, ron: 80_000, eur: 16_000 },
      vat: { bani: 1_388_429, ron: 13_884.29, eur: 2_777 },
      perGraduate: { bani: 200_000, ron: 2_000, eur: 400 },
      bookingRef: "SGA-7F3K",
    },
  },
};

/** §5 store interface: resolve a persisted booking by share id, or `undefined` when absent. */
export function getBooking(id: string): Booking | undefined {
  return BOOKINGS[id];
}
