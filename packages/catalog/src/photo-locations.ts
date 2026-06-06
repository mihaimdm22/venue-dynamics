import type { PhotoLocation } from "./schema";

/**
 * Photo-session locations — §0.5 C5 + knowledge/Locații_ședințe_foto_2025…txt (real, 26 spots).
 * Star Global only intermediates scheduling (no extra fee); graduates pay each venue's own
 * condition on-site. `minSpendBani` = required consumption per graduate (null = none/unspecified),
 * `ticketBani` = fixed entry ticket. 17 private + 9 public (free). VIP also adds a Framed studio session.
 */
export const PHOTO_LOCATIONS = [
  // --- private (17) ---
  {
    slug: "crama-rasova",
    name: "Crama Rasova",
    isPublic: false,
    schedule: "Mon–Fri 10:00–17:30",
    minSpendBani: 7500,
    note: "incl. soft drinks + plăcintă dobrogeană, prepaid by contract",
  },
  {
    slug: "forest-m",
    name: "Forest M",
    isPublic: false,
    schedule: "Mon–Thu 10:00–16:00",
    minSpendBani: 5000,
  },
  {
    slug: "perryland-urban-farm",
    name: "Perryland Urban Farm",
    isPublic: false,
    schedule: "Mon–Fri",
    minSpendBani: null,
    note: "consumption required, no min/max",
  },
  {
    slug: "restaurant-1896",
    name: "Restaurant 1896",
    isPublic: false,
    schedule: "Mon–Fri",
    minSpendBani: null,
    note: "consumption required, no min/max",
  },
  {
    slug: "sandalandala",
    name: "Sandalandala",
    area: "Vama Veche",
    isPublic: false,
    schedule: "Mon–Fri",
    minSpendBani: null,
    note: "consumption required, no min/max",
  },
  {
    slug: "zoom-beach",
    name: "Zoom Beach",
    isPublic: false,
    schedule: "Mon–Fri",
    minSpendBani: null,
    note: "consumption required, no min/max",
  },
  {
    slug: "pescaria-lui-matei",
    name: "Pescăria lui Matei",
    isPublic: false,
    minSpendBani: null,
    note: "beach only",
  },
  {
    slug: "neversea-beach",
    name: "Neversea Beach",
    isPublic: false,
    schedule: "Mon–Fri",
    availableFrom: "06-01",
    minSpendBani: 3000,
  },
  {
    slug: "la-scoica-land",
    name: "La Scoica Land",
    area: "Mamaia",
    isPublic: false,
    schedule: "Mon–Fri",
    minSpendBani: null,
  },
  {
    slug: "ruby-fish",
    name: "Ruby Fish Restaurant",
    isPublic: false,
    schedule: "Mon–Fri until 12:00",
    minSpendBani: null,
    note: "consumption required, no min/max",
  },
  {
    slug: "club-nautic-pinguin",
    name: "Club Nautic Pinguin",
    area: "Mamaia",
    isPublic: false,
    schedule: "Mon–Fri",
    minSpendBani: null,
    note: "consumption required, no min/max",
  },
  {
    slug: "velier-limanu",
    name: "Velier Limanu",
    isPublic: false,
    schedule: "Mon–Fri",
    minSpendBani: null,
  },
  {
    slug: "jt-watersports",
    name: "JT Watersports",
    isPublic: false,
    schedule: "Mon–Fri",
    minSpendBani: null,
    note: "photography in the green zone only",
  },
  {
    slug: "portobella-beach",
    name: "Portobella Beach",
    isPublic: false,
    schedule: "Mon–Fri",
    availableFrom: "06-10",
    minSpendBani: null,
    note: "consumption required, no min/max",
  },
  {
    slug: "delfinariu",
    name: "Microrezervație (Delfinariu)",
    isPublic: false,
    schedule: "Mon–Sun 9:30–16:00",
    ticketBani: 200,
    minSpendBani: null,
    note: "2 RON student/pupil ticket",
  },
  {
    slug: "shut-up-beach",
    name: "Shut Up Beach",
    isPublic: false,
    schedule: "Mon–Fri",
    availableFrom: "06-01",
    minSpendBani: null,
    note: "consumption required, no min/max",
  },
  {
    slug: "zbor-hub",
    name: "Zbor Hub",
    area: "Constanța",
    isPublic: false,
    schedule: "Mon–Sun, subject to availability",
    minSpendBani: null,
  },
  // --- public / free (9) ---
  { slug: "ovidius-park", name: "Ovidius Park", isPublic: true, minSpendBani: null },
  { slug: "santa-maria-bay", name: "Santa Maria Bay", isPublic: true, minSpendBani: null },
  { slug: "parcul-tabacariei", name: "Parcul Tăbăcăriei", isPublic: true, minSpendBani: null },
  { slug: "faleza-cazino", name: "Faleza Cazino", isPublic: true, minSpendBani: null },
  { slug: "faleza-23-august", name: "Faleza 23 August", isPublic: true, minSpendBani: null },
  { slug: "faleza-ovidiu", name: "Faleza Ovidiu", isPublic: true, minSpendBani: null },
  { slug: "portul-tomis", name: "Portul Turistic Tomis", isPublic: true, minSpendBani: null },
  {
    slug: "digul-intre-diguri",
    name: "Digul de la Plaja între Diguri",
    isPublic: true,
    minSpendBani: null,
  },
  { slug: "cheile-dobrogei", name: "Cheile Dobrogei", isPublic: true, minSpendBani: null },
] as const satisfies readonly PhotoLocation[];

export type PhotoLocationSlug = (typeof PHOTO_LOCATIONS)[number]["slug"];

export function findPhotoLocation(slug: string): PhotoLocation | undefined {
  return PHOTO_LOCATIONS.find((p) => p.slug === slug);
}
