import type { CatalogItem } from "@venue/contracts";

/**
 * Canonical Star Global Academic catalog (real 2025 data, v2 — bani).
 * Single source of truth. Adopt the product by editing this file.
 */
export const CATALOG = [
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
] as const satisfies readonly CatalogItem[];

/** Threshold auto-unlocks (real Star Global rules). */
export const THRESHOLDS = {
  liveBandIncludedMinGraduates: 150,
  nationalArtistIncludedMinGraduates: 200,
} as const;

export function findItem(sku: string): CatalogItem | undefined {
  return CATALOG.find((i) => i.sku === sku);
}
