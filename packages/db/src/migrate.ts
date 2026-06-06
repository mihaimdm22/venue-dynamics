import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { neonConfig, Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import { migrate } from "drizzle-orm/neon-serverless/migrator";
import ws from "ws";

neonConfig.webSocketConstructor = ws;

const migrationsFolder = resolve(dirname(fileURLToPath(import.meta.url)), "../drizzle");

/**
 * Apply journaled migrations programmatically (works in CI/deploy, not just the CLI).
 * Uses the DIRECT (unpooled) connection — migrations need a real session.
 */
export async function runMigrations(
  url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL,
): Promise<void> {
  if (!url) throw new Error("DATABASE_URL_UNPOOLED is not set");
  const pool = new Pool({ connectionString: url });
  try {
    await migrate(drizzle(pool), { migrationsFolder });
  } finally {
    await pool.end();
  }
}

const isMain = process.argv[1] === fileURLToPath(import.meta.url);
if (isMain) {
  runMigrations()
    .then(() => console.log("[migrate] applied."))
    .catch((e) => {
      console.error(e);
      process.exit(1);
    });
}
