import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { PGlite } from "@electric-sql/pglite";
import { vector } from "@electric-sql/pglite-pgvector";
import { drizzle, type PgliteDatabase } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";

import * as schema from "./schema";

/**
 * Test-support only (excluded from coverage). Spins up an in-process Postgres
 * (PGlite + the pgvector extension) and runs the REAL journaled migrations
 * (0000 CREATE EXTENSION vector + HNSW, then 0001 tables). No network, no mocks —
 * DB tests run against genuine Postgres semantics.
 */
const migrationsFolder = resolve(dirname(fileURLToPath(import.meta.url)), "../drizzle");

export type TestDb = PgliteDatabase<typeof schema> & { $client: PGlite };

export async function makeTestDb(): Promise<TestDb> {
  const client = await PGlite.create({ extensions: { vector } });
  const db = drizzle(client, { schema }) as TestDb;
  await migrate(db, { migrationsFolder });
  return db;
}
