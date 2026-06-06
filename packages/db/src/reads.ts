import type { NeonDatabase } from "drizzle-orm/neon-serverless";

import { db } from "./client";
import type * as schema from "./schema";
import { artists, items, photoLocations, venues } from "./schema";

/**
 * Thin read surface over the seeded catalog so the app/engine can render REAL data
 * from the DB (not just the in-memory @venue/catalog). `conn` defaults to the
 * serverless read client; tests inject a PGlite handle.
 */
type Reader = Pick<NeonDatabase<typeof schema>, "select">;

export const getItems = (conn: Reader = db()) => conn.select().from(items);
export const getVenues = (conn: Reader = db()) => conn.select().from(venues);
export const getArtists = (conn: Reader = db()) => conn.select().from(artists);
export const getPhotoLocations = (conn: Reader = db()) => conn.select().from(photoLocations);
