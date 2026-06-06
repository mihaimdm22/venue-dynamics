import { sql } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { db, transaction, txDb } from "./client";
import { bookingLines, bookings } from "./schema";
import { makeTestDb, type TestDb } from "./testing";

let tdb: TestDb;
beforeAll(async () => {
  tdb = await makeTestDb();
});
afterAll(async () => {
  await tdb.$client.close();
});

describe("transaction()", () => {
  it("commits a booking + its lines atomically", async () => {
    await transaction(async (tx) => {
      await tx.insert(bookings).values({ id: "SGA-OK", totalBani: 4_200_000 });
      await tx.insert(bookingLines).values([
        { bookingId: "SGA-OK", sku: "PKG_EXPERT", qty: 150, lineTotalBani: 3_000_000 },
        { bookingId: "SGA-OK", sku: "OUTDOOR", qty: 150, lineTotalBani: 1_200_000 },
      ]);
    }, tdb);

    expect(await tdb.select().from(bookingLines)).toHaveLength(2);
    const rows = await tdb.select().from(bookings);
    expect(rows[0]?.totalBani).toBe(4_200_000);
  });

  it("rolls back the whole booking on error (no orphan lines)", async () => {
    const before = (await tdb.select().from(bookings)).length;
    await expect(
      transaction(async (tx) => {
        await tx.insert(bookings).values({ id: "SGA-BAD", totalBani: 1 });
        await tx
          .insert(bookingLines)
          .values({ bookingId: "SGA-BAD", sku: "X", qty: 1, lineTotalBani: 1 });
        throw new Error("boom");
      }, tdb),
    ).rejects.toThrow("boom");

    expect((await tdb.select().from(bookings)).length).toBe(before);
    expect(
      await tdb
        .select()
        .from(bookingLines)
        .where(sql`sku = 'X'`),
    ).toHaveLength(0);
  });

  it("rejects a non-transactional handle (db()/neon-http) with an actionable message", async () => {
    await expect(transaction(async () => 1, {} as never)).rejects.toThrow(/has no transactions/);
  });
});

describe("client singletons", () => {
  it("db() and txDb() throw a clear error when DATABASE_URL is unset", () => {
    const saved = process.env.DATABASE_URL;
    delete process.env.DATABASE_URL;
    try {
      expect(() => db()).toThrow("DATABASE_URL is not set");
      expect(() => txDb()).toThrow("DATABASE_URL is not set");
    } finally {
      if (saved !== undefined) process.env.DATABASE_URL = saved;
    }
  });
});

describe("client singletons (construction)", () => {
  const saved = process.env.DATABASE_URL;
  afterEach(async () => {
    if (saved === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = saved;
    vi.resetModules();
  });

  it("builds + memoizes the read/tx clients when DATABASE_URL is set, then closeDb tears down", async () => {
    vi.resetModules();
    process.env.DATABASE_URL = "postgresql://u:p@localhost:5432/db";
    const c = await import("./client");
    const read = c.db();
    expect(read).toBeTruthy();
    expect(c.db()).toBe(read); // memoized branch
    const tx = c.txDb();
    expect(tx).toBeTruthy();
    expect(c.txDb()).toBe(tx); // memoized branch
    await c.closeDb(); // ends the pool (the non-no-op closeDb path)
  });
});
