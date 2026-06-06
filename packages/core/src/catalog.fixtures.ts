import type { BundleSpec, FixtureItem } from "./types";

/**
 * Inline fixture catalog for the INDIVIDUAL graduate booking flow.
 *
 * These SKUs/bundles do not exist in the class-scale `@venue/catalog` stub on `main`.
 * They live here so `packages/core` compiles and tests green ALONE; I1's richer catalog
 * is a drop-in swap at merge (the engine resolves items through an injected `opts.items`).
 * Prices are the audited 10x-plan figures (RON list price × 100 = bani). Do not invent.
 */
export const FIXTURE_ITEMS: FixtureItem[] = [
  {
    sku: "CEREMONY_TICKET",
    name: { en: "Graduate Ceremony Seat", ro: "Loc absolvent la festivitate" },
    priceBani: 15_000,
    unit: "per_graduate",
    tierGroup: null,
  },
  {
    sku: "EXTRA_GUEST",
    name: { en: "Extra Guest Ticket", ro: "Bilet invitat suplimentar" },
    priceBani: 8_000,
    unit: "per_attendee",
    tierGroup: null,
    requires: ["CEREMONY_TICKET"],
  },
  {
    sku: "GUEST_FRONT_ROW",
    name: { en: "Premium Front-Row Guest Seat", ro: "Loc invitat rândul întâi" },
    priceBani: 14_000,
    unit: "per_attendee",
    tierGroup: null,
    requires: ["CEREMONY_TICKET"],
  },
  {
    sku: "GOWN_RENTAL",
    name: { en: "Graduation Gown Rental", ro: "Închiriere robă absolvire" },
    priceBani: 12_000,
    unit: "per_graduate",
    tierGroup: null,
    requires: ["CEREMONY_TICKET"],
  },
  {
    sku: "GOWN_HOOD",
    name: { en: "Academic Hood", ro: "Eșarfă academică" },
    priceBani: 4_000,
    unit: "per_graduate",
    tierGroup: null,
    requires: ["GOWN_RENTAL"],
  },
  {
    sku: "PHOTO_BASIC",
    name: { en: "Photography — Essential", ro: "Fotografie — Esențial" },
    priceBani: 18_000,
    unit: "per_graduate",
    tierGroup: "photo",
  },
  {
    sku: "PHOTO_STANDARD",
    name: { en: "Photography — Classic", ro: "Fotografie — Clasic" },
    priceBani: 32_000,
    unit: "per_graduate",
    tierGroup: "photo",
  },
  {
    sku: "PHOTO_PREMIUM",
    name: { en: "Photography — Grand", ro: "Fotografie — Grand" },
    priceBani: 56_000,
    unit: "per_graduate",
    tierGroup: "photo",
  },
  {
    sku: "VIDEO_HIGHLIGHT",
    name: { en: "Videography — Highlight Reel", ro: "Videografie — Rezumat" },
    priceBani: 35_000,
    unit: "per_graduate",
    tierGroup: "video",
  },
  {
    sku: "VIDEO_FULL",
    name: { en: "Videography — Full Ceremony", ro: "Videografie — Ceremonie completă" },
    priceBani: 60_000,
    unit: "per_graduate",
    tierGroup: "video",
  },
  {
    sku: "LIVESTREAM",
    name: { en: "Private Livestream", ro: "Transmisiune live privată" },
    priceBani: 12_000,
    unit: "per_booking",
    tierGroup: null,
  },
  {
    sku: "AFTER_PARTY",
    name: { en: "After-Party Ticket", ro: "Bilet petrecere" },
    priceBani: 16_000,
    unit: "per_attendee",
    tierGroup: null,
    requires: ["CEREMONY_TICKET"],
  },
  {
    sku: "PHOTO_BOOK",
    name: { en: "Premium Printed Photo Book", ro: "Album foto premium" },
    priceBani: 22_000,
    unit: "per_booking",
    tierGroup: null,
    requiresOneOf: ["PHOTO_BASIC", "PHOTO_STANDARD", "PHOTO_PREMIUM"],
  },
  {
    sku: "DIPLOMA_FRAME",
    name: { en: "Framed Diploma Holder", ro: "Ramă diplomă" },
    priceBani: 9_000,
    unit: "per_graduate",
    tierGroup: null,
    standalone: true,
  },
  {
    sku: "FLOWERS",
    name: { en: "Celebration Flower Bouquet", ro: "Buchet de flori" },
    priceBani: 7_000,
    unit: "per_booking",
    tierGroup: null,
    standalone: true,
  },
  {
    sku: "TRANSPORT",
    name: { en: "Premium Transport", ro: "Transport premium" },
    priceBani: 20_000,
    unit: "per_booking",
    tierGroup: null,
    standalone: true,
  },
];

export const FIXTURE_BUNDLES: Record<string, BundleSpec> = {
  BUNDLE_ESSENTIALS: {
    id: "BUNDLE_ESSENTIALS",
    name: { en: "Essentials", ro: "Esențial" },
    priceBani: 39_900,
    listValueBani: 45_000,
    includes: [
      { sku: "CEREMONY_TICKET", qty: 1 },
      { sku: "GOWN_RENTAL", qty: 1 },
      { sku: "PHOTO_BASIC", qty: 1 },
    ],
    includedGuests: 0,
    ownsPhoto: true,
    ownsVideo: false,
  },
  BUNDLE_CLASSIC: {
    id: "BUNDLE_CLASSIC",
    name: { en: "Classic", ro: "Clasic" },
    priceBani: 94_900,
    listValueBani: 110_000,
    includes: [
      { sku: "CEREMONY_TICKET", qty: 1 },
      { sku: "GOWN_RENTAL", qty: 1 },
      { sku: "PHOTO_STANDARD", qty: 1 },
      { sku: "VIDEO_HIGHLIGHT", qty: 1 },
      { sku: "EXTRA_GUEST", qty: 2 },
    ],
    includedGuests: 2,
    ownsPhoto: true,
    ownsVideo: true,
  },
  BUNDLE_PREMIUM: {
    id: "BUNDLE_PREMIUM",
    name: { en: "Grand", ro: "Grand" },
    priceBani: 174_900,
    listValueBani: 213_000,
    includes: [
      { sku: "CEREMONY_TICKET", qty: 1 },
      { sku: "GOWN_RENTAL", qty: 1 },
      { sku: "GOWN_HOOD", qty: 1 },
      { sku: "PHOTO_PREMIUM", qty: 1 },
      { sku: "VIDEO_FULL", qty: 1 },
      { sku: "EXTRA_GUEST", qty: 4 },
      { sku: "PHOTO_BOOK", qty: 1 },
      { sku: "LIVESTREAM", qty: 1 },
    ],
    includedGuests: 4,
    ownsPhoto: true,
    ownsVideo: true,
  },
};

/** Resolve a fixture item by sku (used by the engine's individual path; mirrors @venue/catalog.findItem). */
export function findFixtureItem(
  sku: string,
  items: FixtureItem[] = FIXTURE_ITEMS,
): FixtureItem | undefined {
  return items.find((i) => i.sku === sku);
}
