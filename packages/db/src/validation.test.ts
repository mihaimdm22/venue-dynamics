import { describe, expect, it } from "vitest";

import {
  insertBookingLineSchema,
  insertBookingSchema,
  insertClassSchema,
  insertItemSchema,
  selectClassSchema,
} from "./validation";

describe("drizzle-zod validation schemas", () => {
  it("insertItemSchema accepts a valid item and rejects a malformed one", () => {
    expect(
      insertItemSchema.safeParse({
        sku: "PKG_EXPERT",
        nameEn: "Ceremony",
        nameRo: "Festivitate",
        priceBani: 20000,
        unit: "per_graduate",
      }).success,
    ).toBe(true);
    expect(insertItemSchema.safeParse({ sku: 123 }).success).toBe(false);
  });

  it("booking / class / line schemas are derived from the tables", () => {
    expect(insertBookingSchema.safeParse({ id: "SGA-7F3K" }).success).toBe(true);
    expect(
      insertBookingLineSchema.safeParse({ bookingId: "SGA-7F3K", sku: "OUTDOOR" }).success,
    ).toBe(true);
    expect(
      insertClassSchema.safeParse({ school: "Star Global", level: "liceu", classSize: 150 })
        .success,
    ).toBe(true);
    expect(
      insertClassSchema.safeParse({ school: "x", level: "y", classSize: "many" }).success,
    ).toBe(false);
    expect(selectClassSchema.safeParse({}).success).toBe(false);
  });
});
