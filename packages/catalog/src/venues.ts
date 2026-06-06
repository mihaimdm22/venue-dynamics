import type { BanquetVenue } from "./schema";

/**
 * Banquet venues — §0.5 C4. Source gives PRICE BANDS, not per-venue quotes, so we
 * store the real band (`bandMinRon`/`bandMaxRon`) as the truth plus ONE uniform
 * sourced anchor per tier (`pricePerPersonBani`): 560 RON representative (the GC-R1
 * worked example), 700 RON premium (§0.5 C4 600–750 midpoint). NOT a fabricated
 * per-venue distinction. Food min 100 attendees. Prices are integer bani, VAT-incl.
 */
export const BANQUET_VENUES = [
  // representative (~540–580 RON/person) — anchor 560
  {
    slug: "porto-del-sole",
    name: "Porto del Sole",
    tier: "representative",
    pricePerPersonBani: 56000,
    bandMinRon: 540,
    bandMaxRon: 580,
  },
  {
    slug: "del-mar-ballroom",
    name: "Del Mar Ballroom",
    tier: "representative",
    pricePerPersonBani: 56000,
    bandMinRon: 540,
    bandMaxRon: 580,
  },
  {
    slug: "black-sea-horses",
    name: "Black Sea Horses (Nazarcea)",
    tier: "representative",
    pricePerPersonBani: 56000,
    bandMinRon: 540,
    bandMaxRon: 580,
  },
  {
    slug: "the-view",
    name: "The View",
    tier: "representative",
    pricePerPersonBani: 56000,
    bandMinRon: 540,
    bandMaxRon: 580,
  },
  {
    slug: "imago",
    name: "Imago",
    tier: "representative",
    pricePerPersonBani: 56000,
    bandMinRon: 540,
    bandMaxRon: 580,
  },
  {
    slug: "colonadelor",
    name: "Colonadelor",
    tier: "representative",
    pricePerPersonBani: 56000,
    bandMinRon: 540,
    bandMaxRon: 580,
  },
  {
    slug: "barca",
    name: "B'Arca",
    tier: "representative",
    pricePerPersonBani: 56000,
    bandMinRon: 540,
    bandMaxRon: 580,
  },
  // premium ballrooms (600–750 RON/person) — anchor 700
  {
    slug: "ego-ballroom",
    name: "Ego Ballroom",
    tier: "premium",
    pricePerPersonBani: 70000,
    bandMinRon: 600,
    bandMaxRon: 750,
  },
  {
    slug: "grand-melody",
    name: "Grand Melody",
    tier: "premium",
    pricePerPersonBani: 70000,
    bandMinRon: 600,
    bandMaxRon: 750,
  },
  {
    slug: "le-diplomatic",
    name: "Le Diplomatic",
    tier: "premium",
    pricePerPersonBani: 70000,
    bandMinRon: 600,
    bandMaxRon: 750,
  },
  {
    slug: "miraj-by-the-lake",
    name: "Miraj by the Lake",
    tier: "premium",
    pricePerPersonBani: 70000,
    bandMinRon: 600,
    bandMaxRon: 750,
  },
  // clubbing / beach (Fratelli, Zoom, Neversea) — representative band, anchor 560
  {
    slug: "fratelli",
    name: "Fratelli Lounge & Club",
    tier: "beach_club",
    pricePerPersonBani: 56000,
    bandMinRon: 540,
    bandMaxRon: 580,
  },
  {
    slug: "zoom-beach",
    name: "Zoom Beach",
    tier: "beach_club",
    pricePerPersonBani: 56000,
    bandMinRon: 540,
    bandMaxRon: 580,
  },
  {
    slug: "neversea-beach",
    name: "Neversea Beach",
    tier: "beach_club",
    pricePerPersonBani: 56000,
    bandMinRon: 540,
    bandMaxRon: 580,
  },
] as const satisfies readonly BanquetVenue[];

export type VenueSlug = (typeof BANQUET_VENUES)[number]["slug"];

export function findVenue(slug: string): BanquetVenue | undefined {
  return BANQUET_VENUES.find((v) => v.slug === slug);
}
