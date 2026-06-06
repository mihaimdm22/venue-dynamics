import { getTableName } from "drizzle-orm";
import { describe, expect, it } from "vitest";

import * as schema from "./schema";

describe("schema", () => {
  it("exposes the catalog + ops + booking + rag tables", () => {
    const expected = [
      "items",
      "packages",
      "venues",
      "artists",
      "photoLocations",
      "discountRules",
      "thresholds",
      "vendors",
      "ingestionRuns",
      "classes",
      "bookings",
      "bookingLines",
      "users",
      "ragChunks",
    ] as const;
    for (const t of expected) {
      expect(schema[t], t).toBeDefined();
    }
  });

  it("drops the over-built tables (T-B/C6): bundles, schools, extras, albums", () => {
    for (const t of ["bundles", "schools", "extras", "albums"]) {
      expect(t in schema, t).toBe(false);
    }
  });

  it("maps tables to snake_case Postgres names", () => {
    expect(getTableName(schema.photoLocations)).toBe("photo_locations");
    expect(getTableName(schema.bookingLines)).toBe("booking_lines");
    expect(getTableName(schema.ingestionRuns)).toBe("ingestion_runs");
  });

  it("keeps the booking ref as a text PK (T-A — no uuid surrogate)", () => {
    expect(schema.bookings.id.dataType).toBe("string");
    expect(schema.bookingLines.bookingId.dataType).toBe("string");
  });
});
