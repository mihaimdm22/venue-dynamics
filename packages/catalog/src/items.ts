import type { CatalogItem } from "@venue/contracts";

import type { Package } from "./schema";

/**
 * Canonical Star Global Academic catalog (real 2025 data, v2 — integer bani).
 * The flat, engine-facing item list. Adopt the product by editing this file
 * (and its sibling data files venues.ts / photo-locations.ts / artists.ts).
 *
 * Numbers: 10x plan §0.5 C (canonical). Existing SKUs/prices are PRESERVED —
 * the engine (packages/core) + its golden tests depend on them.
 */
export const CATALOG = [
  // --- ceremony packages (§0.5 C1) — preserved ---
  {
    sku: "PKG_BASE",
    name: { en: "Ceremony — Base", ro: "Festivitate — Base" },
    priceBani: 10000,
    unit: "per_graduate",
    tierGroup: "package",
    minParticipants: 25,
  },
  {
    sku: "PKG_EXPERT",
    name: { en: "Ceremony — Expert", ro: "Festivitate — Expert" },
    priceBani: 20000,
    unit: "per_graduate",
    tierGroup: "package",
    minParticipants: 20,
  },
  {
    sku: "PKG_VIP",
    name: { en: "Ceremony — VIP", ro: "Festivitate — VIP" },
    priceBani: 26000,
    unit: "per_graduate",
    tierGroup: "package",
    minParticipants: 20,
  },
  {
    sku: "OUTDOOR",
    name: { en: "Outdoor add-on", ro: "Supliment outdoor" },
    priceBani: 8000,
    unit: "per_graduate",
    tierGroup: null,
  },
  // --- per-graduate caps / albums (§0.5 C2-C3) — preserved ---
  {
    sku: "TOCA_PRINT",
    name: { en: "Personalized cap (print)", ro: "Tocă personalizată (print)" },
    priceBani: 9000,
    unit: "per_graduate",
    tierGroup: null,
    optIn: true,
  },
  {
    sku: "TOCA_PAINTED",
    name: { en: "Personalized cap (hand-painted)", ro: "Tocă personalizată (pictată)" },
    priceBani: 20000,
    unit: "per_graduate",
    tierGroup: null,
    optIn: true,
  },
  {
    sku: "ALBUM_I",
    name: { en: "Album — Offer I (20x20)", ro: "Album — Oferta I (20x20)" },
    priceBani: 11000,
    unit: "per_graduate",
    tierGroup: "album",
    minParticipants: 20,
  },
  {
    sku: "ALBUM_II",
    name: { en: "Album — Offer II (20x30)", ro: "Album — Oferta II (20x30)" },
    priceBani: 14000,
    unit: "per_graduate",
    tierGroup: "album",
    minParticipants: 20,
  },
  // --- banquet + afterparty (§0.5 C4) — preserved ---
  {
    sku: "BANQUET",
    name: { en: "Banquet (per person)", ro: "Banchet (de persoană)" },
    priceBani: 56000,
    unit: "per_attendee",
    tierGroup: null,
    minParticipants: 100,
  },
  {
    sku: "AFTERPARTY",
    name: { en: "Afterparty at sunrise", ro: "Afterparty at sunrise" },
    priceBani: 5000,
    unit: "per_graduate",
    tierGroup: null,
  },
  // --- new §0.5 C2 per-graduate / per-class extras ---
  {
    sku: "CAP_CUSTOM_GRAPHIC",
    name: { en: "Custom cap graphic", ro: "Capac custom graphic" },
    priceBani: 10000,
    unit: "per_graduate",
    tierGroup: null,
    optIn: true,
  },
  {
    sku: "TEACHER_FLOWERS",
    name: { en: "Teacher bouquets", ro: "Buchete flori diriginți" },
    priceBani: 10000,
    unit: "per_booking",
    tierGroup: null,
    optIn: true,
  },
  {
    sku: "CANDY_BAR",
    name: { en: "Candy bar", ro: "Candy bar" },
    priceBani: 5000,
    unit: "per_graduate",
    tierGroup: null,
    optIn: true,
  },
  {
    sku: "GOWN_PRODUCTION",
    name: { en: "Gown production (kept)", ro: "Producție robă (kept)" },
    priceBani: 7000,
    unit: "per_graduate",
    tierGroup: null,
    optIn: true,
  },
  {
    sku: "LED_SCREEN",
    name: { en: "LED screen", ro: "Ecran LED" },
    priceBani: 3000,
    unit: "per_graduate",
    tierGroup: null,
    optIn: true,
  },
  {
    sku: "FIREWORKS_CONFETTI",
    name: { en: "Daily fireworks/confetti", ro: "Artificii/confetti" },
    priceBani: 3000,
    unit: "per_graduate",
    tierGroup: null,
    optIn: true,
  },
  {
    sku: "PROSECCO_COFFEE",
    name: { en: "Prosecco stand & coffee bike", ro: "Prosecco & coffee bike" },
    priceBani: 4000,
    unit: "per_graduate",
    tierGroup: null,
    optIn: true,
  },
  {
    sku: "CHIAVARI_CHAIR",
    name: { en: "Chiavari companion chair", ro: "Scaun chiavari" },
    priceBani: 1500,
    unit: "per_attendee",
    tierGroup: null,
    optIn: true,
  },
  // --- album cover extras (§0.5 C3) — modeled as catalog items, not a separate table ---
  {
    sku: "ALBUM_COVER_PLUSH",
    name: { en: "Album plush cover", ro: "Album copertă plush" },
    priceBani: 6000,
    unit: "per_graduate",
    tierGroup: null,
    optIn: true,
  },
  {
    sku: "ALBUM_COVER_LEATHER",
    name: { en: "Album leather cover", ro: "Album copertă piele" },
    priceBani: 10000,
    unit: "per_graduate",
    tierGroup: null,
    optIn: true,
  },
  {
    sku: "ALBUM_CANVAS_PRINT",
    name: { en: "Album canvas print", ro: "Album print canvas" },
    priceBani: 7000,
    unit: "per_graduate",
    tierGroup: null,
    optIn: true,
  },
] as const satisfies readonly CatalogItem[];

/** Union of every real catalog SKU — gives consumers (engine I4, tools) a typed boundary. */
export type Sku = (typeof CATALOG)[number]["sku"];

export function findItem(sku: string): CatalogItem | undefined {
  return CATALOG.find((i) => i.sku === sku);
}

/** Ceremony tiers (BASE/EXPERT/VIP) with highlights — §0.5 C1. */
export const PACKAGES: readonly Package[] = [
  {
    sku: "PKG_BASE",
    tier: "BASE",
    priceBani: 10000,
    minParticipants: 25,
    outdoorAddOnBani: 8000,
    highlights: [
      "robă rental",
      "tocă (kept)",
      "eșarfă + insignă",
      "diplomă pe catifea",
      "gift box",
      "1 photographer/class",
      "post-ceremony photo session",
      "server access",
    ],
  },
  {
    sku: "PKG_EXPERT",
    tier: "EXPERT",
    priceBani: 20000,
    minParticipants: 20,
    outdoorAddOnBani: 8000,
    highlights: [
      "BASE + medals & diplomas",
      "orange-carpet session",
      "photobooth + 360 videobooth",
      "nostalgia photocorner",
      "mascot",
      "3 photo corners",
      "livestream",
      "4K film + after-movie",
      "1 pro session in 20+ locations",
      "full organization (MC, sound, fireworks, crew, transport)",
    ],
  },
  {
    sku: "PKG_VIP",
    tier: "VIP",
    priceBani: 26000,
    minParticipants: 20,
    outdoorAddOnBani: 8000,
    highlights: [
      "EXPERT + trophies/distinctions",
      "walk-of-fame video",
      "year-book",
      "studio session",
      "prosecco van + drinks bars",
      "grand entrance",
      "presenter",
      "cold-drinks free bar",
      "premium boxes",
    ],
  },
];
