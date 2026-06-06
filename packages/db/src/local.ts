/* Zero-cloud reset: migrate + seed a LOCAL persisted PGlite DB (no Neon needed).
 * Run with: pnpm db:reset:local — lets a teammate clone and see real data offline. */
import { rm } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { PGlite } from "@electric-sql/pglite";
import { vector } from "@electric-sql/pglite-pgvector";
import type { NeonDatabase } from "drizzle-orm/neon-serverless";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";

import * as schema from "./schema";
import { items } from "./schema";
import { seedDatabase } from "./seeder";

const here = dirname(fileURLToPath(import.meta.url));
const migrationsFolder = resolve(here, "../drizzle");
const dataDir = resolve(here, "../.pglite");

/** Drop -> migrate -> seed a persisted PGlite database; returns the seeded item count. */
export async function runResetLocal(): Promise<number> {
  // True reset: wipe the persisted dir so a re-run starts from an empty DB. (DROP SCHEMA public
  // would leave drizzle's migration journal behind, making migrate a no-op on the 2nd run.)
  await rm(dataDir, { recursive: true, force: true });
  const client = await PGlite.create(dataDir, { extensions: { vector } });
  try {
    const db = drizzle(client, { schema });
    await migrate(db, { migrationsFolder });
    await seedDatabase(db as unknown as NeonDatabase<typeof schema>);
    return (await db.select().from(items)).length;
  } finally {
    await client.close(); // always release the WASM client, even if migrate/seed throws
  }
}

const isMain = process.argv[1] === fileURLToPath(import.meta.url);
if (isMain) {
  runResetLocal()
    .then((n) => console.log(`[reset:local] PGlite DB seeded at packages/db/.pglite (${n} items).`))
    .catch((e) => {
      console.error(e);
      process.exit(1);
    });
}
