import {
  type Artist,
  ARTISTS,
  BANQUET_VENUES,
  CATALOG,
  DISCOUNT_RULES,
  findItem,
  PACKAGES,
  PHOTO_LOCATIONS,
  type PhotoLocation,
  THRESHOLDS,
  validateCatalog,
} from "@venue/catalog";
import type { CatalogItem } from "@venue/contracts";
import { getTableColumns, type SQL, sql } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";

import type { Database } from "./client";
import {
  artists,
  discountRules,
  items,
  packages,
  photoLocations,
  thresholds,
  venues,
} from "./schema";

/** A Drizzle handle that can insert + transact (neon-serverless in prod, PGlite in tests). */
type SeedConn = Database;

/** Upsert SET that copies every column from the conflicting row (excluded.*) — re-run safe. */
function upsertAll(table: PgTable): Record<string, SQL> {
  const set: Record<string, SQL> = {};
  for (const [prop, col] of Object.entries(getTableColumns(table))) {
    set[prop] = sql.raw(`excluded.${col.name}`);
  }
  return set;
}

/**
 * Idempotently seed the real Star Global catalog v2 from @venue/catalog into the DB.
 * Batched upserts inside one transaction — re-running never duplicates and refreshes
 * any changed values. Catalog tables have no inbound FKs, so order is irrelevant.
 */
export async function seedDatabase(conn: SeedConn): Promise<void> {
  // Fail fast on bad data at the write edge — the schema columns are plain text with no
  // CHECK constraints, so this Zod gate is the only runtime guard before a row lands.
  const { ok, errors } = validateCatalog();
  if (!ok) throw new Error(`Refusing to seed an invalid catalog:\n${errors.join("\n")}`);

  await conn.transaction(async (tx) => {
    await tx
      .insert(items)
      .values(
        (CATALOG as readonly CatalogItem[]).map((i) => ({
          sku: i.sku,
          nameEn: i.name.en,
          nameRo: i.name.ro,
          priceBani: i.priceBani,
          unit: i.unit,
          tierGroup: i.tierGroup,
          minParticipants: i.minParticipants ?? null,
          optIn: i.optIn ?? false,
          requires: i.requires ?? null,
        })),
      )
      .onConflictDoUpdate({ target: items.sku, set: upsertAll(items) });

    await tx
      .insert(packages)
      .values(PACKAGES.map((p) => ({ ...p })))
      .onConflictDoUpdate({ target: packages.sku, set: upsertAll(packages) });

    await tx
      .insert(venues)
      .values(BANQUET_VENUES.map((v) => ({ ...v })))
      .onConflictDoUpdate({ target: venues.slug, set: upsertAll(venues) });

    await tx
      .insert(artists)
      .values(
        (ARTISTS as readonly Artist[]).map((a) => ({
          slug: a.slug,
          name: a.name,
          feeEurCents: a.feeEurCents,
          category: a.category,
          rider: a.rider ?? null,
          feeNote: a.feeNote ?? null,
        })),
      )
      .onConflictDoUpdate({ target: artists.slug, set: upsertAll(artists) });

    await tx
      .insert(photoLocations)
      .values(
        (PHOTO_LOCATIONS as readonly PhotoLocation[]).map((p) => ({
          slug: p.slug,
          name: p.name,
          area: p.area ?? null,
          isPublic: p.isPublic,
          schedule: p.schedule ?? null,
          availableFrom: p.availableFrom ?? null,
          minSpendBani: p.minSpendBani ?? null,
          ticketBani: p.ticketBani ?? null,
          note: p.note ?? null,
        })),
      )
      .onConflictDoUpdate({ target: photoLocations.slug, set: upsertAll(photoLocations) });

    await tx
      .insert(discountRules)
      .values(DISCOUNT_RULES.map((d) => ({ ...d })))
      .onConflictDoUpdate({ target: discountRules.code, set: upsertAll(discountRules) });

    await tx
      .insert(thresholds)
      .values([
        {
          key: "live_band_min_graduates",
          value: THRESHOLDS.liveBandIncludedMinGraduates,
          note: "live band INCLUDED at >= this many graduates",
        },
        {
          key: "national_artist_min_graduates",
          value: THRESHOLDS.nationalArtistIncludedMinGraduates,
          note: "national artist INCLUDED at >= this many graduates",
        },
        {
          key: "afterparty_min_bani_per_grad",
          value: findItem("AFTERPARTY")?.priceBani ?? 5000, // derive from the catalog, don't drift
          note: "afterparty at sunrise, min bani/graduate",
        },
      ])
      .onConflictDoUpdate({ target: thresholds.key, set: upsertAll(thresholds) });
  });
}
