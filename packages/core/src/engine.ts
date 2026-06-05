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

/** Split a cart into its single bundle (first wins) + à-la-carte qty-by-sku. */
function partition(
  cart: BookingCart,
  bundles: Record<string, BundleSpec>,
): { bundle?: BundleSpec; agg: Map<string, number> } {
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
  return { bundle, agg };
}

function computeIndividual(cart: BookingCart, opts: EngineOptions): BookingSummary {
  const { items, bundles, now } = resolveCtx(opts);
  const { bundle, agg } = partition(cart, bundles);
  const lines: SummaryLine[] = [];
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
// validate — structured Violation[] (never thrown). Persona-gated like computeSummary.
// ---------------------------------------------------------------------------
export function validate(cart: BookingCart, opts: EngineOptions = {}): Violation[] {
  if (cart.persona === "individual") return validateIndividual(cart, opts);
  return validateClassScale(cart);
}

function validateClassScale(cart: Cart): Violation[] {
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

function mk(rule: string, sku: string | undefined, en: string, ro: string): Violation {
  return sku === undefined ? { rule, message: { en, ro } } : { rule, sku, message: { en, ro } };
}

/**
 * Individual-flow rule checks. R5 thresholds use à-la-carte EXTRA_GUEST only, but
 * R8 cap + R4 qty count ALL guests (à-la-carte + front-row + bundle-included) — D7.
 * R13 (confirm) is enforced via the bookingRef gate in computeSummary, not here.
 */
function validateIndividual(cart: BookingCart, opts: EngineOptions): Violation[] {
  const { items, bundles } = resolveCtx(opts);
  const { bundle, agg } = partition(cart, bundles);
  const v: Violation[] = [];

  const has = (sku: string): boolean =>
    agg.has(sku) || (bundle?.includes.some((i) => i.sku === sku) ?? false);
  const hasPhoto =
    (bundle?.ownsPhoto ?? false) ||
    [...agg.keys()].some((s) => findFixtureItem(s, items)?.tierGroup === "photo");
  const totalGuests =
    (agg.get("EXTRA_GUEST") ?? 0) +
    (agg.get("GUEST_FRONT_ROW") ?? 0) +
    (bundle?.includedGuests ?? 0);

  // R2 — gown requires ceremony ticket
  if (has("GOWN_RENTAL") && !has("CEREMONY_TICKET"))
    v.push(
      mk(
        "GOWN_REQUIRES_TICKET",
        "GOWN_RENTAL",
        "Gown rental requires a ceremony ticket.",
        "Închirierea robei necesită un bilet de festivitate.",
      ),
    );
  // R3 — hood requires gown
  if (has("GOWN_HOOD") && !has("GOWN_RENTAL"))
    v.push(
      mk(
        "HOOD_REQUIRES_GOWN",
        "GOWN_HOOD",
        "The academic hood requires a gown rental.",
        "Eșarfa academică necesită închirierea robei.",
      ),
    );
  // R4 — after-party: needs a ticket, is 18+, qty ≤ 1 + total guests
  if (has("AFTER_PARTY")) {
    if (!has("CEREMONY_TICKET"))
      v.push(
        mk(
          "AFTER_PARTY_REQUIRES_TICKET",
          "AFTER_PARTY",
          "The after-party requires a ceremony ticket.",
          "Petrecerea necesită un bilet de festivitate.",
        ),
      );
    if (cart.guestAge === undefined || cart.guestAge < 18)
      v.push(
        mk(
          "AFTER_PARTY_18_PLUS",
          "AFTER_PARTY",
          "After-party attendees must be confirmed 18 or older.",
          "Participanții la petrecere trebuie să aibă minim 18 ani.",
        ),
      );
    const apQty = agg.get("AFTER_PARTY") ?? 0;
    if (apQty > 1 + totalGuests)
      v.push(
        mk(
          "AFTER_PARTY_QTY",
          "AFTER_PARTY",
          `After-party tickets cannot exceed 1 + guests (max ${1 + totalGuests}).`,
          `Biletele la petrecere nu pot depăși 1 + invitați (max ${1 + totalGuests}).`,
        ),
      );
  }
  // R7 — photo book requires a photography package
  if (has("PHOTO_BOOK") && !hasPhoto)
    v.push(
      mk(
        "PHOTO_BOOK_REQUIRES_PHOTO",
        "PHOTO_BOOK",
        "The photo book requires a photography package.",
        "Albumul foto necesită un pachet foto.",
      ),
    );
  // R8 — guest cap (max 10/graduate, bundle-included guests count)
  if (totalGuests > 10)
    v.push(
      mk(
        "GUEST_CAP",
        undefined,
        "Maximum 10 guests per graduate.",
        "Maxim 10 invitați per absolvent.",
      ),
    );

  return v;
}

export function applyMutation(cart: Cart): MutationResult {
  return { cart, summary: computeSummary(cart), violations: validate(cart), why: [] };
}
