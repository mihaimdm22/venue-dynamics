# @venue/catalog — real Star Global Academic catalog v2

The single source of truth for **what** can be booked and **how much** it costs.
Money is integer **bani** (1 RON = 100 bani). The engine (`packages/core`) is the
only place prices are computed; this package only holds the data + its Zod schemas.

## Adopt the product for another venue — edit these data files

| File                     | Holds                                                        | Edit when you want to…                    |
| ------------------------ | ------------------------------------------------------------ | ----------------------------------------- |
| `src/items.ts`           | `CATALOG` — ceremony packages, extras, albums (+ `PACKAGES`) | change prices, add/remove a bookable item |
| `src/venues.ts`          | `BANQUET_VENUES` — banquet venues (price band + anchor)      | change the venue list or banquet pricing  |
| `src/photo-locations.ts` | `PHOTO_LOCATIONS` — 26 photo-shoot spots + conditions        | change photo-session locations            |
| `src/artists.ts`         | `ARTISTS` — entertainment roster (`feeEurCents`)             | change the artist roster / fees           |
| `src/config.ts`          | `THRESHOLDS`, `DISCOUNT_RULES`, `CATALOG_CONFIG`             | change unlock thresholds / discounts      |

Each file is a typed `as const satisfies readonly T[]` array, so a typo or a wrong
field is a **compile error**, and `validateCatalog()` re-checks every row at runtime.
After editing, run `pnpm --filter @venue/catalog test`.

## Conventions

- **Money:** integer bani (RON × 100). The one exception is `artists.feeEurCents`,
  which is **euro-cents** (EUR × 100) because artist fees are quoted in EUR — never bani.
- **Keys:** catalog items use `sku` (e.g. `PKG_EXPERT`); venues/artists/photo-locations
  use `slug` (e.g. `porto-del-sole`). Typed unions `Sku`, `VenueSlug`, `ArtistSlug`,
  `PhotoLocationSlug` are exported for consumers.
- **Labels:** user-facing item names are bilingual `{ en, ro }`. Venue/artist/location
  names are proper nouns and stay single-string.
- **Banquet prices** are stored as the real **band** (`bandMinRon`/`bandMaxRon`) plus one
  uniform sourced **anchor** per tier — not invented per-venue numbers (see §0.5 C4).

## Provenance

Numbers come from the 10x plan **§0.5 C** (canonical) and the source offer docs in
`knowledge/*.txt`. Do not invent values — pull them from those sources.
