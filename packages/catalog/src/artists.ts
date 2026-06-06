import type { Artist } from "./schema";

/**
 * National-artist roster — Forward Music Agency, §0.5 C6 + knowledge/FWD_OFERTA_ARTISTI…txt (real fees).
 * `feeEurCents` = headliner fee in integer EUR cents (EUR x 100), excludes rider/logistics.
 * Powers the artist-economics feature: costPerGradBani = round(feeEurCents x EUR_DISPLAY_RATE / classSize)
 * (the engine I4 computes it AND owns Star Global's "Artist Național min 250 RON/abs" rule; we only store
 * fees). Worked examples: €7,500 ÷ 150 = 250 RON/grad; INNA €22,000 ÷ 200 = 550 RON/grad. Fees are NOT
 * pre-filtered to any floor — the cheapest "national" entries are €6,000 (= 200 RON/grad at 150).
 */
export const ARTISTS = [
  // national headliners
  {
    slug: "inna",
    name: "INNA",
    feeEurCents: 2_200_000,
    category: "national",
    rider: "1 suite, 1 sng + 7 dbl, transport 2 EUR/km + VAT",
  },
  {
    slug: "carlas-dreams",
    name: "Carla's Dreams",
    feeEurCents: 1_200_000,
    category: "national",
    feeNote: "12,000–15,000 EUR band",
    rider: "diurnă 2000 lei + VAT, cazare 3000 lei + VAT",
  },
  {
    slug: "the-motans",
    name: "The Motans",
    feeEurCents: 1_200_000,
    category: "national",
    feeNote: "12,000–15,000 EUR band",
    rider: "diurnă 1650 lei + VAT",
  },
  {
    slug: "irina-rimes",
    name: "Irina Rimes",
    feeEurCents: 1_200_000,
    category: "national",
    feeNote: "12,000–15,000 EUR band",
  },
  { slug: "parazitii", name: "Paraziții", feeEurCents: 1_200_000, category: "national" },
  { slug: "grasu-xxl", name: "Grasu XXL", feeEurCents: 1_000_000, category: "national" },
  { slug: "puya", name: "Puya", feeEurCents: 1_000_000, category: "national" },
  { slug: "minelli", name: "Minelli", feeEurCents: 900_000, category: "national" },
  {
    slug: "killa-fonic-band",
    name: "Killa Fonic (band)",
    feeEurCents: 900_000,
    category: "national",
  },
  { slug: "iuliana-beregoi", name: "Iuliana Beregoi", feeEurCents: 850_000, category: "national" },
  { slug: "alexandra-stan", name: "Alexandra Stan", feeEurCents: 800_000, category: "national" },
  { slug: "erika", name: "Erika", feeEurCents: 800_000, category: "national" },
  { slug: "antonia", name: "Antonia", feeEurCents: 750_000, category: "national" },
  { slug: "alina-eremia", name: "Alina Eremia", feeEurCents: 750_000, category: "national" },
  { slug: "nicole-cherry", name: "Nicole Cherry", feeEurCents: 750_000, category: "national" },
  { slug: "guess-who", name: "Guess Who", feeEurCents: 700_000, category: "national" },
  { slug: "la-familia", name: "La Familia", feeEurCents: 700_000, category: "national" },
  { slug: "mira", name: "Mira", feeEurCents: 650_000, category: "national" },
  { slug: "satra-benz", name: "Satra B.E.N.Z.", feeEurCents: 650_000, category: "national" },
  { slug: "feli", name: "Feli", feeEurCents: 600_000, category: "national" },
  { slug: "rares-band", name: "Rareș (band)", feeEurCents: 600_000, category: "national" },
  // mid
  { slug: "randi", name: "Randi", feeEurCents: 590_000, category: "mid" },
  { slug: "killa-fonic-dj", name: "Killa Fonic (DJ set)", feeEurCents: 590_000, category: "mid" },
  { slug: "emaa", name: "EMAA", feeEurCents: 550_000, category: "mid" },
  { slug: "ami", name: "AMI", feeEurCents: 550_000, category: "mid" },
  { slug: "speak", name: "Speak", feeEurCents: 500_000, category: "mid" },
  { slug: "stefania", name: "Ștefania", feeEurCents: 500_000, category: "mid" },
  { slug: "rares-dj", name: "Rareș (DJ set)", feeEurCents: 500_000, category: "mid" },
  { slug: "satoshi-band", name: "Satoshi (band)", feeEurCents: 500_000, category: "mid" },
  { slug: "vescan", name: "Vescan", feeEurCents: 450_000, category: "mid" },
  { slug: "live-band", name: "Live Band", feeEurCents: 450_000, category: "mid" },
  { slug: "andrei-ursu-wrs", name: "Andrei Ursu (WRS)", feeEurCents: 400_000, category: "mid" },
  { slug: "holy-molly", name: "Holy Molly", feeEurCents: 400_000, category: "mid" },
  { slug: "majii", name: "Majii", feeEurCents: 400_000, category: "mid" },
  { slug: "florian-rus", name: "Florian Rus", feeEurCents: 350_000, category: "mid" },
  { slug: "olivia-addams", name: "Olivia Addams", feeEurCents: 350_000, category: "mid" },
  { slug: "satoshi-dj", name: "Satoshi (DJ set)", feeEurCents: 350_000, category: "mid" },
  { slug: "dara", name: "Dara", feeEurCents: 300_000, category: "mid" },
  { slug: "bitza", name: "Bitză", feeEurCents: 300_000, category: "mid" },
  { slug: "eva-timush", name: "Eva Timush", feeEurCents: 300_000, category: "mid" },
  // small DJ / band sets
  { slug: "adi-istrate", name: "Adi Istrate", feeEurCents: 280_000, category: "dj_band" },
  { slug: "yuka-band", name: "Yuka (band)", feeEurCents: 280_000, category: "dj_band" },
  { slug: "yuka-dj", name: "Yuka (DJ set)", feeEurCents: 230_000, category: "dj_band" },
  { slug: "tobi-ibitoye", name: "Tobi Ibitoye", feeEurCents: 200_000, category: "dj_band" },
  { slug: "dayana", name: "Dayana", feeEurCents: 200_000, category: "dj_band" },
  { slug: "faust", name: "Faust", feeEurCents: 200_000, category: "dj_band" },
  { slug: "dangerosu", name: "Dangerosu", feeEurCents: 200_000, category: "dj_band" },
  { slug: "raku", name: "Raku", feeEurCents: 200_000, category: "dj_band" },
] as const satisfies readonly Artist[];

export type ArtistSlug = (typeof ARTISTS)[number]["slug"];

export function findArtist(slug: string): Artist | undefined {
  return ARTISTS.find((a) => a.slug === slug);
}
