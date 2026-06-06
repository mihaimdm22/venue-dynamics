import { findArtist, findItem, THRESHOLDS } from "@venue/catalog";
import {
  type BookingSummary,
  type Cart,
  type CartItem,
  EUR_DISPLAY_RATE,
  type GownSize,
  type MutationResult,
  type SummaryLine,
  VAT_RATE,
  type Violation,
} from "@venue/contracts";

import { findFixtureItem, FIXTURE_BUNDLES, FIXTURE_ITEMS } from "./catalog.fixtures";
import { formatMoney, money, roundBani } from "./money";
import type {
  BookingCart,
  BudgetResult,
  BundleSpec,
  EngineOptions,
  FixtureItem,
  Mutation,
  Swap,
} from "./types";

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
// Class-scale path (per-graduate multiplier) — the class-rep HERO math.
//   (1) catalog lines: priceBani × qty × classSize (per_graduate/per_attendee).
//   (2) threshold unlocks (THRESHOLDS): live band INCLUDED ≥150, national artist
//       INCLUDED ≥200 — surfaced as 0-marginal coach lines (the coach moment).
//   (3) artist economics: a chosen `cart.artistSlug` (disjoint from the SKU catalog)
//       priced as a per-graduate line, unless it IS the complimentary included act.
// All money is integer bani; packages/core is the ONLY place prices are computed.
// ---------------------------------------------------------------------------
const LIVE_BAND_SLUG = "live-band"; // the one complimentary act with a concrete catalog slug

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

  // (2) threshold unlocks — read the real Star Global rules from @venue/catalog.
  const liveBandIncluded = cart.classSize >= THRESHOLDS.liveBandIncludedMinGraduates;
  const nationalArtistIncluded = cart.classSize >= THRESHOLDS.nationalArtistIncludedMinGraduates;

  // (3) artist economics — a paid headliner line, OR the complimentary band at 0 bani.
  const artistLine = artistEconomicsLine(cart, liveBandIncluded);
  if (artistLine) {
    lines.push(artistLine);
    subtotalBani += artistLine.lineTotal.bani; // 0 for the included band; full fee otherwise
  }

  // Coach lines come last: 0-marginal "INCLUDED at N" benefits for the card / M2 to surface.
  if (liveBandIncluded) {
    lines.push(
      includedLine(
        cart.locale,
        "LIVE_BAND_INCLUDED",
        "THRESHOLD_LIVE_BAND_INCLUDED",
        { en: "Live band (included)", ro: "Trupă live (inclus)" },
        `Live band INCLUDED at ${THRESHOLDS.liveBandIncludedMinGraduates} graduates.`,
      ),
    );
  }
  if (nationalArtistIncluded) {
    lines.push(
      includedLine(
        cart.locale,
        "NATIONAL_ARTIST_INCLUDED",
        "THRESHOLD_NATIONAL_ARTIST_INCLUDED",
        { en: "National artist (included)", ro: "Artist național (inclus)" },
        `National artist INCLUDED at ${THRESHOLDS.nationalArtistIncludedMinGraduates} graduates.`,
      ),
    );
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

/** A 0-bani "INCLUDED at N" coach line (the threshold unlock benefit; never negative, never hidden). */
function includedLine(
  locale: Cart["locale"],
  sku: string,
  rule: string,
  label: { en: string; ro: string },
  why: string,
): SummaryLine {
  return {
    sku,
    label: label[locale],
    qty: 1,
    unit: "per_booking",
    unitPrice: money(0),
    lineTotal: money(0),
    why,
    appliedRules: [rule],
  };
}

/**
 * Artist economics for the class-rep flow. The headliner is read from `cart.artistSlug`
 * (artists are disjoint from the SKU catalog), priced per graduate:
 *   costPerGradBani = roundBani(feeEurCents × EUR_DISPLAY_RATE / classSize)
 * `feeEurCents × EUR_DISPLAY_RATE` is already integer bani (euro-cents × RON/EUR = RON×100).
 * The chosen act is charged at its real fee UNLESS it is the one complimentary included act
 * (the live band at ≥150) — named national headliners (Antonia, INNA) are always paid, which
 * is exactly what the canonical GC-R1 171,000 / 550-per-grad numbers assert. Degrades to
 * `null` (no line, no throw) for an unset / null / unknown slug or a non-positive class size.
 */
function artistEconomicsLine(cart: Cart, liveBandIncluded: boolean): SummaryLine | null {
  const slug = cart.artistSlug;
  if (!slug) return null;
  const artist = findArtist(slug);
  if (!artist) return null; // unknown slug → degrade, never throw
  if (cart.classSize <= 0) return null; // no per-graduate scaling without a class

  // The complimentary live band at ≥150 adds 0 marginal bani (it IS the included tier).
  if (slug === LIVE_BAND_SLUG && liveBandIncluded) {
    return {
      sku: artist.slug,
      label: artist.name,
      qty: 1,
      unit: "per_graduate",
      unitPrice: money(0),
      lineTotal: money(0),
      why: `${artist.name} INCLUDED at ${THRESHOLDS.liveBandIncludedMinGraduates} graduates.`,
      appliedRules: ["THRESHOLD_LIVE_BAND_INCLUDED"],
    };
  }

  const feeBani = artist.feeEurCents * EUR_DISPLAY_RATE; // euro-cents × RON/EUR = integer bani
  const costPerGradBani = roundBani(feeBani / cart.classSize);
  return {
    sku: artist.slug,
    label: artist.name,
    qty: 1,
    unit: "per_graduate",
    unitPrice: money(costPerGradBani),
    lineTotal: money(costPerGradBani * cart.classSize),
    why: `${artist.name}: ${formatMoney(feeBani)} fee ÷ ${cart.classSize} graduates = ${formatMoney(costPerGradBani)}/grad.`,
    appliedRules: ["ARTIST_ECONOMICS"],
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
    if (!validQty(qty)) continue; // integer bani: drop fractional / overflow / absurd qty (no NaN/null money)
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
      const disc = roundBani(line.lineTotal.bani * (R6_COMBO_PCT / 100));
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
    const parsed = Date.parse(cart.ceremonyDateISO);
    const days = Number.isFinite(parsed) ? Math.floor((parsed - now.getTime()) / MS_PER_DAY) : -1;
    if (days >= EARLY_BIRD_MIN_DAYS)
      totalBani = subtotalAfterItems - roundBani(subtotalAfterItems * (EARLY_BIRD_PCT / 100));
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
  // JSON basis = unambiguous (no delimiter collisions); two independent hashes widen the namespace.
  const basis = JSON.stringify([cart.chatId, cart.items.map((i) => [i.sku, i.qty])]);
  let h1 = 0;
  let h2 = 0x9e3779b1;
  for (let i = 0; i < basis.length; i++) {
    const c = basis.charCodeAt(i);
    h1 = (h1 * 31 + c) | 0;
    h2 = (h2 * 131 + c) | 0;
  }
  const ref = (Math.abs(h1).toString(36) + Math.abs(h2).toString(36)).toUpperCase();
  return "GC-" + ref.slice(0, 10).padStart(10, "0");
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
  const totalGuests = guestsFrom(bundle, agg);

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
  if (totalGuests > GUEST_CAP) v.push(guestCapViolation());

  return v;
}

// ---------------------------------------------------------------------------
// applyMutation — back-compatible recompute (no mutation arg) + the individual
// mutation algebra (R1 auto-add, R2/R3 cascade, R8 hard-block, R11 swap, R13 confirm).
// Existing class-scale callers (apps/web, packages/ai) call applyMutation(cart):
// both new args are optional and the class path is byte-for-byte the old behaviour.
// ---------------------------------------------------------------------------
const GUEST_SKUS = ["EXTRA_GUEST", "GUEST_FRONT_ROW"];
const GUEST_CAP = 10; // R8 max guests per graduate
const MAX_QTY = 9999; // sane per-line ceiling: blocks fractional/overflow/absurd qty so money stays a safe integer
const validQty = (q: number): boolean => Number.isSafeInteger(q) && q >= 1 && q <= MAX_QTY;
const R6_COMBO_PCT = 12; // R6 photo+video combo, applied to the video line
const EARLY_BIRD_PCT = 5; // R9 early-bird, applied to the subtotal
const EARLY_BIRD_MIN_DAYS = 30; // R9 inclusive boundary (30 qualifies, 29 does not)
const MS_PER_DAY = 86_400_000;

export function applyMutation(
  cart: BookingCart,
  mutation: Mutation = { type: "recompute" },
  opts: EngineOptions = {},
): MutationResult {
  if (cart.persona !== "individual") {
    return { cart, summary: computeSummary(cart, opts), violations: validate(cart, opts), why: [] };
  }
  return applyIndividualMutation(cart, mutation, opts);
}

function recomputed(cart: BookingCart, opts: EngineOptions, why: string[]): MutationResult {
  return { cart, summary: computeSummary(cart, opts), violations: validate(cart, opts), why };
}

/** R8 reject: the cart is returned UNCHANGED with a GUEST_CAP violation (never silently dropped). */
function rejectCap(cart: BookingCart, opts: EngineOptions): MutationResult {
  return {
    // fresh clone — every applyMutation return path is a new object, never the caller's input (no aliasing)
    cart: { ...cart, items: cart.items.map((i) => ({ ...i })) },
    summary: computeSummary(cart, opts),
    violations: [
      guestCapViolation(),
      ...validate(cart, opts).filter((v) => v.rule !== "GUEST_CAP"),
    ],
    why: ["Guest cap is 10 per graduate — the change was not applied (R8)."],
  };
}

function applyIndividualMutation(
  cart: BookingCart,
  mutation: Mutation,
  opts: EngineOptions,
): MutationResult {
  const ctx = resolveCtx(opts);
  const why: string[] = [];
  // Coalesce to one line per sku first — a raw cart may carry duplicate lines, and the algebra
  // (setQty/clampCeremony/cap precheck use `.find`, which only sees the first) assumes single lines.
  const next: BookingCart = { ...cart, items: coalesceItems(cart.items) };

  switch (mutation.type) {
    case "add": {
      if (ctx.bundles[mutation.sku] !== undefined) {
        setBundle(next, mutation.sku, ctx.bundles, why);
        ensureCeremony(next, ctx.items, ctx.bundles, why);
        break;
      }
      const item = findFixtureItem(mutation.sku, ctx.items);
      if (!item) break; // unknown SKU → no-op
      const qty = mutation.qty ?? 1;
      if (!validQty(qty)) break; // reject fractional / non-positive / overflow qty
      if (GUEST_SKUS.includes(mutation.sku) && guestCount(next, ctx.bundles) + qty > GUEST_CAP) {
        return rejectCap(cart, opts); // R8 — original cart unchanged
      }
      if (item.tierGroup === "photo" || item.tierGroup === "video") {
        // R11 tier exclusivity — drop the existing tier of the same group, then add.
        next.items = next.items.filter(
          (ci) => findFixtureItem(ci.sku, ctx.items)?.tierGroup !== item.tierGroup,
        );
      }
      addItem(next, mutation.sku, qty, mutation.size);
      ensureCeremony(next, ctx.items, ctx.bundles, why); // R1
      break;
    }
    case "remove": {
      next.items = next.items.filter((ci) => ci.sku !== mutation.sku);
      cascadeRemove(next, mutation.sku, why); // R2/R3
      break;
    }
    case "setQty": {
      if (findFixtureItem(mutation.sku, ctx.items) === undefined) break; // unknown SKU → no-op (no phantom lines)
      if (!Number.isSafeInteger(mutation.qty) || mutation.qty > MAX_QTY) break; // reject fractional/NaN/overflow qty
      if (mutation.qty <= 0) {
        next.items = next.items.filter((ci) => ci.sku !== mutation.sku);
        cascadeRemove(next, mutation.sku, why);
        break;
      }
      if (GUEST_SKUS.includes(mutation.sku)) {
        const others = guestCount(next, ctx.bundles) - itemQty(next, mutation.sku);
        if (others + mutation.qty > GUEST_CAP) return rejectCap(cart, opts);
      }
      setQty(next, mutation.sku, mutation.qty);
      ensureCeremony(next, ctx.items, ctx.bundles, why);
      break;
    }
    case "setBundle": {
      setBundle(next, mutation.bundleId, ctx.bundles, why);
      ensureCeremony(next, ctx.items, ctx.bundles, why);
      break;
    }
    case "setCeremonyDate":
      next.ceremonyDateISO = mutation.iso;
      break;
    case "setGuestAge":
      next.guestAge = mutation.age;
      break;
    case "confirm":
      next.confirmed = mutation.accepted; // R13
      break;
    case "recompute":
      break;
  }

  clampCeremony(next); // R1: standalone ceremony qty is exactly 1
  return recomputed(next, opts, why);
}

// ---- item helpers (mutate the cloned cart in place) ----
function itemQty(cart: BookingCart, sku: string): number {
  return cart.items.filter((i) => i.sku === sku).reduce((s, i) => s + i.qty, 0);
}

/** Collapse duplicate-sku lines into one (summing qty); keeps the first line's `size`. */
function coalesceItems(items: CartItem[]): CartItem[] {
  const merged = new Map<string, CartItem>();
  for (const ci of items) {
    const existing = merged.get(ci.sku);
    if (existing) existing.qty += ci.qty;
    else merged.set(ci.sku, { ...ci });
  }
  return [...merged.values()];
}

function addItem(cart: BookingCart, sku: string, qty: number, size?: GownSize): void {
  const existing = cart.items.find((i) => i.sku === sku);
  if (existing) existing.qty += qty;
  else cart.items.push(size ? { sku, qty, size } : { sku, qty });
}

function setQty(cart: BookingCart, sku: string, qty: number): void {
  const existing = cart.items.find((i) => i.sku === sku);
  if (existing) existing.qty = qty;
  else cart.items.push({ sku, qty });
}

function guestsFrom(bundle: BundleSpec | undefined, agg: Map<string, number>): number {
  return (
    (agg.get("EXTRA_GUEST") ?? 0) +
    (agg.get("GUEST_FRONT_ROW") ?? 0) +
    (bundle?.includedGuests ?? 0)
  );
}

function guestCount(cart: BookingCart, bundles: Record<string, BundleSpec>): number {
  const { bundle, agg } = partition(cart, bundles);
  return guestsFrom(bundle, agg);
}

function guestCapViolation(): Violation {
  return mk(
    "GUEST_CAP",
    undefined,
    "Maximum 10 guests per graduate.",
    "Maxim 10 invitați per absolvent.",
  );
}

/** R2/R3 cascade: removing a parent removes its dependents, with an explanation. */
function cascadeRemove(cart: BookingCart, removedSku: string, why: string[]): void {
  if (removedSku === "CEREMONY_TICKET") {
    if (cart.items.some((i) => i.sku === "GOWN_RENTAL" || i.sku === "GOWN_HOOD")) {
      cart.items = cart.items.filter((i) => i.sku !== "GOWN_RENTAL" && i.sku !== "GOWN_HOOD");
      why.push("Removed the gown and hood — they require the ceremony ticket (R2/R3).");
    }
  } else if (removedSku === "GOWN_RENTAL") {
    if (cart.items.some((i) => i.sku === "GOWN_HOOD")) {
      cart.items = cart.items.filter((i) => i.sku !== "GOWN_HOOD");
      why.push("Removed the hood — it requires the gown (R3).");
    }
  }
}

/** R1: once any graduate item is present, ensure exactly one ceremony seat (a bundle provides its own). */
function ensureCeremony(
  cart: BookingCart,
  items: FixtureItem[],
  bundles: Record<string, BundleSpec>,
  why: string[],
): void {
  const { bundle, agg } = partition(cart, bundles);
  if (bundle || agg.has("CEREMONY_TICKET")) return; // a bundle provides the seat; or one is already present
  // R1 fires only for a *graduate* item — standalone add-ons (flowers/transport/diploma) do not force a seat.
  const hasGraduateItem = [...agg.keys()].some((sku) => {
    if (sku === "CEREMONY_TICKET") return false;
    const item = findFixtureItem(sku, items);
    return item !== undefined && item.standalone !== true;
  });
  if (!hasGraduateItem) return;
  cart.items.push({ sku: "CEREMONY_TICKET", qty: 1 });
  why.push("Added the ceremony seat — every graduate booking needs exactly one (R1).");
}

/** Apply/clear a bundle. A bundle provides the ceremony seat, so the standalone ticket is dropped (R1: 1, not 2). */
function setBundle(
  cart: BookingCart,
  bundleId: string | null,
  bundles: Record<string, BundleSpec>,
  why: string[],
): void {
  cart.items = cart.items.filter((i) => bundles[i.sku] === undefined); // drop any current bundle
  if (bundleId !== null && bundles[bundleId] !== undefined) {
    cart.items = cart.items.filter((i) => i.sku !== "CEREMONY_TICKET");
    cart.items.unshift({ sku: bundleId, qty: 1 });
    why.push("Applied the bundle — it already includes the ceremony seat (R1, R11).");
  }
}

function clampCeremony(cart: BookingCart): void {
  const ceremony = cart.items.find((i) => i.sku === "CEREMONY_TICKET");
  if (ceremony && ceremony.qty !== 1) ceremony.qty = 1;
}

// ---------------------------------------------------------------------------
// optimizeForBudget — the "regret-free" budget pivot (Wow #1).
// Deterministic value-ranked ladder: shed the highest-price, lowest-emotional-value
// items first, re-evaluating R6/R9 after every swap. Ceremony seat, gown, guests and
// after-party are never sacrificed (bundles are atomic in v1). Stops the instant the
// total fits the ceiling; otherwise returns the best-effort cart + an explanation.
// ---------------------------------------------------------------------------
const SWAP_LADDER: ReadonlyArray<{ from: string; to: string | null; reason: string }> = [
  {
    from: "VIDEO_FULL",
    to: "VIDEO_HIGHLIGHT",
    reason: "Downgraded the full video to the highlight reel",
  },
  {
    from: "PHOTO_PREMIUM",
    to: "PHOTO_STANDARD",
    reason: "Downgraded premium photography to standard",
  },
  {
    from: "PHOTO_STANDARD",
    to: "PHOTO_BASIC",
    reason: "Downgraded standard photography to essential",
  },
  { from: "VIDEO_HIGHLIGHT", to: null, reason: "Dropped the highlight video" },
];

export function optimizeForBudget(
  cart: BookingCart,
  ceilingBani: number,
  opts: EngineOptions = {},
): BudgetResult {
  const work: BookingCart = { ...cart, items: cart.items.map((i) => ({ ...i })) };
  const swaps: Swap[] = [];
  let summary = computeSummary(work, opts);

  // Only the individual flow (with a real ceiling) has value-ranked swappable SKUs; else no-swap result.
  const ladder = cart.persona === "individual" && Number.isFinite(ceilingBani) ? SWAP_LADDER : [];
  for (const step of ladder) {
    if (summary.total.bani <= ceilingBani) break;
    const before = summary.total.bani;
    if (!swapSku(work, step.from, step.to)) continue; // item not present → skip step
    summary = computeSummary(work, opts);
    swaps.push({
      from: step.from,
      to: step.to ?? "",
      savedBani: before - summary.total.bani,
      reason: step.reason,
    });
  }

  const metBudget = summary.total.bani <= ceilingBani;
  const out: BudgetResult = {
    cart: work,
    summary,
    swaps,
    metBudget,
    violations: validate(work, opts),
  };
  if (!metBudget) {
    out.explanation = {
      en: `Could not reach ${formatMoney(ceilingBani, "RON", "en")} without dropping protected items (ceremony seat, gown, guests, after-party). Best effort: ${formatMoney(summary.total.bani, "RON", "en")}.`,
      ro: `Nu am putut ajunge la ${formatMoney(ceilingBani, "RON", "ro")} fără a elimina articole protejate (loc festivitate, robă, invitați, petrecere). Cel mai bun rezultat: ${formatMoney(summary.total.bani, "RON", "ro")}.`,
    };
  }
  return out;
}

/** Replace an à-la-carte sku with another (keeping qty), or remove it when `to` is null. */
function swapSku(cart: BookingCart, from: string, to: string | null): boolean {
  const idx = cart.items.findIndex((i) => i.sku === from);
  if (idx === -1) return false;
  const existing = cart.items[idx];
  if (!existing) return false;
  if (to === null) cart.items.splice(idx, 1);
  else cart.items[idx] = { ...existing, sku: to };
  return true;
}
