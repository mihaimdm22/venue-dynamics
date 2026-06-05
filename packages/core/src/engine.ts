import { findItem } from "@venue/catalog";
import {
  type BookingSummary,
  type Cart,
  type MutationResult,
  type SummaryLine,
  VAT_RATE,
  type Violation,
} from "@venue/contracts";

import { findFixtureItem, FIXTURE_BUNDLES, FIXTURE_ITEMS } from "./catalog.fixtures";
import { money, roundBani } from "./money";
import type { BookingCart, BundleSpec, EngineOptions, FixtureItem } from "./types";

/**
 * LLM proposes, deterministic code disposes. The model never computes a price.
 * computeSummary is pure: (cart) -> BookingSummary, prices resolved from catalog.
 *
 * Two flows share this entry point:
 *  - persona "individual" → the full R1–R13 booking engine (fixtures + DI seam, R10 order).
 *  - everything else      → the existing class-scale per-graduate path (unchanged).
 */
export function computeSummary(cart: BookingCart, opts: EngineOptions = {}): BookingSummary {
  if (cart.persona === "individual") return computeIndividual(cart, opts);
  return computeClassScale(cart);
}

// ---------------------------------------------------------------------------
// Class-scale path (per-graduate multiplier) — preserved verbatim.
// ---------------------------------------------------------------------------
function computeClassScale(cart: Cart): BookingSummary {
  const lines: SummaryLine[] = [];
  let subtotalBani = 0;

  for (const ci of cart.items) {
    const item = findItem(ci.sku);
    if (!item) continue;
    const multiplier =
      item.unit === "per_graduate" || item.unit === "per_attendee" ? cart.classSize : 1;
    const lineBani = item.priceBani * ci.qty * multiplier;
    subtotalBani += lineBani;
    lines.push({
      sku: item.sku,
      label: item.name[cart.locale],
      qty: ci.qty,
      unit: item.unit,
      unitPrice: money(item.priceBani),
      lineTotal: money(lineBani),
      appliedRules: [],
    });
  }

  const totalBani = subtotalBani; // prices are VAT-inclusive
  const vatBani = totalBani - roundBani(totalBani / (1 + VAT_RATE / 100));

  return {
    lines,
    subtotal: money(subtotalBani),
    total: money(totalBani),
    vat: money(vatBani),
    perGraduate: cart.classSize > 0 ? money(roundBani(totalBani / cart.classSize)) : null,
  };
}

// ---------------------------------------------------------------------------
// Individual booking path — R10 discount order, all integer bani.
//   (1) resolve bundle price (replaces its parts; R5/R6 never touch bundle items)
//   (2) à-la-carte lines at list price, then R5 (guests) + R6 (video) per-line
//   (3) sum → subtotal (this is what BookingSummary.subtotal reports, pre-R9)
//   (4) R9 early-bird −5% on the whole subtotal if ceremony ≥30 days out
//   (5) result is the VAT-inclusive total; derive embedded VAT for display
// ---------------------------------------------------------------------------
function resolveCtx(opts: EngineOptions): {
  items: FixtureItem[];
  bundles: Record<string, BundleSpec>;
  now: Date;
} {
  return {
    items: opts.items ?? FIXTURE_ITEMS,
    bundles: opts.bundles ?? FIXTURE_BUNDLES,
    now: opts.now ?? new Date(),
  };
}

function computeIndividual(cart: BookingCart, opts: EngineOptions): BookingSummary {
  const { items, bundles, now } = resolveCtx(opts);
  const lines: SummaryLine[] = [];

  // Partition: at most one bundle (first wins), à-la-carte aggregated by sku.
  let bundle: BundleSpec | undefined;
  const agg = new Map<string, number>();
  for (const ci of cart.items) {
    const b = bundles[ci.sku];
    if (b) {
      if (!bundle) bundle = b;
      continue;
    }
    agg.set(ci.sku, (agg.get(ci.sku) ?? 0) + ci.qty);
  }

  let subtotalBani = 0;

  // (1) bundle line — replaces the sum of its parts
  if (bundle) {
    lines.push({
      sku: bundle.id,
      label: bundle.name[cart.locale],
      qty: 1,
      unit: "per_booking",
      unitPrice: money(bundle.priceBani),
      lineTotal: money(bundle.priceBani),
      appliedRules: ["R10"],
    });
    subtotalBani += bundle.priceBani;
  }

  // (2) à-la-carte lines at list price
  let extraGuestLineIdx = -1;
  let videoLineIdx = -1;
  let hasAlacartePhoto = false;
  let hasAlacarteVideo = false;
  for (const [sku, qty] of agg) {
    const item = findFixtureItem(sku, items);
    if (!item) continue; // unknown SKU → degrade, never throw
    const lineBani = item.priceBani * qty;
    if (item.tierGroup === "photo") hasAlacartePhoto = true;
    if (item.tierGroup === "video") {
      hasAlacarteVideo = true;
      videoLineIdx = lines.length;
    }
    if (item.sku === "EXTRA_GUEST") extraGuestLineIdx = lines.length;
    lines.push({
      sku: item.sku,
      label: item.name[cart.locale],
      qty,
      unit: item.unit,
      unitPrice: money(item.priceBani),
      lineTotal: money(lineBani),
      appliedRules: [],
    });
    subtotalBani += lineBani;
  }

  // (2b) R5 group-guest tier on the à-la-carte EXTRA_GUEST line (per-line, half-up — R12)
  if (extraGuestLineIdx >= 0) {
    const line = lines[extraGuestLineIdx];
    if (line) {
      const pct = r5Pct(line.qty);
      if (pct > 0) {
        const disc = roundBani(line.lineTotal.bani * (pct / 100));
        lines[extraGuestLineIdx] = {
          ...line,
          lineTotal: money(line.lineTotal.bani - disc),
          appliedRules: [...line.appliedRules, "R5"],
        };
        subtotalBani -= disc;
      }
    }
  }

  // (2c) R6 photo+video combo: −12% on the video line, à-la-carte only, never under a bundle
  if (!bundle && hasAlacartePhoto && hasAlacarteVideo && videoLineIdx >= 0) {
    const line = lines[videoLineIdx];
    if (line) {
      const disc = roundBani(line.lineTotal.bani * 0.12);
      lines[videoLineIdx] = {
        ...line,
        lineTotal: money(line.lineTotal.bani - disc),
        appliedRules: [...line.appliedRules, "R6"],
      };
      subtotalBani -= disc;
    }
  }

  // (3) subtotal = post-R5/R6 sum (reported as BookingSummary.subtotal)
  const subtotalAfterItems = subtotalBani;

  // (4) R9 early-bird −5% on the whole subtotal if ceremony is ≥30 days out (inclusive)
  let totalBani = subtotalAfterItems;
  if (cart.ceremonyDateISO) {
    const days = Math.floor((Date.parse(cart.ceremonyDateISO) - now.getTime()) / 86_400_000);
    if (days >= 30) totalBani = subtotalAfterItems - roundBani(subtotalAfterItems * 0.05);
  }

  // (5) total is VAT-inclusive; derive embedded VAT
  const vatBani = totalBani - roundBani(totalBani / (1 + VAT_RATE / 100));
  const summary: BookingSummary = {
    lines,
    subtotal: money(subtotalAfterItems),
    total: money(totalBani),
    vat: money(vatBani),
    perGraduate: cart.classSize > 0 ? money(roundBani(totalBani / cart.classSize)) : null,
  };
  if (cart.confirmed) summary.bookingRef = bookingRef(cart); // R13
  return summary;
}

/** R5 group-guest tiers (à-la-carte EXTRA_GUEST count): 1–3 → 0%, 4–6 → 10%, 7+ → 15%. */
function r5Pct(guests: number): number {
  if (guests <= 3) return 0;
  if (guests <= 6) return 10;
  return 15;
}

/** Deterministic booking reference (no Date/random — stable for snapshots). R13. */
function bookingRef(cart: BookingCart): string {
  const basis = cart.chatId + ":" + cart.items.map((i) => i.sku + i.qty).join(",");
  let h = 0;
  for (let i = 0; i < basis.length; i++) h = (h * 31 + basis.charCodeAt(i)) | 0;
  return "GC-" + Math.abs(h).toString(36).toUpperCase().padStart(6, "0").slice(0, 6);
}

// ---------------------------------------------------------------------------
// validate / applyMutation — class-scale behaviour for now (individual rules land next task).
// ---------------------------------------------------------------------------
export function validate(cart: Cart): Violation[] {
  const violations: Violation[] = [];
  for (const ci of cart.items) {
    const item = findItem(ci.sku);
    if (item?.minParticipants && cart.classSize < item.minParticipants) {
      violations.push({
        rule: "MIN_PARTICIPANTS",
        sku: item.sku,
        message: {
          en: `${item.name.en} needs at least ${item.minParticipants} graduates.`,
          ro: `${item.name.ro} necesită minim ${item.minParticipants} absolvenți.`,
        },
      });
    }
  }
  return violations;
}

export function applyMutation(cart: Cart): MutationResult {
  return { cart, summary: computeSummary(cart), violations: validate(cart), why: [] };
}
