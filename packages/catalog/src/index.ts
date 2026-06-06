/**
 * @venue/catalog — the real Star Global Academic catalog v2 (single source of truth).
 *
 * To adopt the product for another venue, edit the data files in this folder:
 *   items.ts            — ceremony packages, extras, albums (the engine-facing CATALOG)
 *   venues.ts           — banquet venues
 *   photo-locations.ts  — photo-session locations
 *   artists.ts          — entertainment roster
 *   config.ts           — thresholds, discount rules, display config
 * See packages/catalog/README.md for the full adoption guide.
 */
export * from "./artists"; // ARTISTS, findArtist, type ArtistSlug
export * from "./config"; // THRESHOLDS, CATALOG_CONFIG, DISCOUNT_RULES
export * from "./items"; // CATALOG, findItem, PACKAGES, type Sku
export * from "./photo-locations"; // PHOTO_LOCATIONS, findPhotoLocation, type PhotoLocationSlug
export type { Artist, BanquetVenue, DiscountRule, Package, PhotoLocation } from "./schema";
export * from "./validate"; // validateCatalog
export * from "./venues"; // BANQUET_VENUES, findVenue, type VenueSlug
