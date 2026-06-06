import { ARTISTS } from "./artists";
import { CATALOG, PACKAGES } from "./items";
import { PHOTO_LOCATIONS } from "./photo-locations";
import {
  artistSchema,
  banquetVenueSchema,
  catalogItemSchema,
  packageSchema,
  photoLocationSchema,
} from "./schema";
import { BANQUET_VENUES } from "./venues";

type SafeParser = { safeParse: (x: unknown) => { success: boolean; error?: unknown } };

/** Validate one dataset against a schema; returns a (possibly empty) list of `name[i]: …` errors. */
export function validateRows(name: string, rows: readonly unknown[], schema: SafeParser): string[] {
  const errors: string[] = [];
  rows.forEach((row, i) => {
    const res = schema.safeParse(row);
    if (!res.success) errors.push(`${name}[${i}]: ${String(res.error)}`);
  });
  return errors;
}

/**
 * Validate the whole catalog against its Zod schemas in one call. The `as const
 * satisfies` checks already guarantee compile-time shape; this is the runtime gate
 * a seeder / CI can call to fail fast on bad data. Returns `{ ok, errors }`.
 */
export function validateCatalog(): { ok: boolean; errors: string[] } {
  const errors = [
    ...validateRows("CATALOG", CATALOG, catalogItemSchema),
    ...validateRows("PACKAGES", PACKAGES, packageSchema),
    ...validateRows("BANQUET_VENUES", BANQUET_VENUES, banquetVenueSchema),
    ...validateRows("PHOTO_LOCATIONS", PHOTO_LOCATIONS, photoLocationSchema),
    ...validateRows("ARTISTS", ARTISTS, artistSchema),
  ];
  return { ok: errors.length === 0, errors };
}
