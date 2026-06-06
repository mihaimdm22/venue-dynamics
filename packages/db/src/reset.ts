/* Drop -> migrate -> seed a DISPOSABLE database. Run with: pnpm db:reset */
import { fileURLToPath } from "node:url";

import { neonConfig, Pool } from "@neondatabase/serverless";
import ws from "ws";

import { runMigrations } from "./migrate";
import { runSeed } from "./seed";

neonConfig.webSocketConstructor = ws;

/**
 * Guard a destructive `DROP SCHEMA`. Requires an explicit opt-in so an accidental
 * `pnpm db:reset` can never nuke a shared/prod DB, and refuses obvious production targets.
 */
export function assertResettable(url: string): void {
  if (process.env.DB_RESET_ALLOW !== "1") {
    throw new Error(
      "Refusing destructive db:reset — set DB_RESET_ALLOW=1 to confirm (this DROPs the public schema).",
    );
  }
  // Best-effort secondary defense (a typical Neon prod host has no "prod" token). The real
  // guards are the DB_RESET_ALLOW opt-in above + runReset() using DATABASE_URL_UNPOOLED only.
  if (process.env.NODE_ENV === "production" || /prod/i.test(url)) {
    throw new Error(
      "Refusing db:reset against a production target (NODE_ENV=production or 'prod' in the URL).",
    );
  }
}

export async function runReset(): Promise<void> {
  // UNPOOLED only — never fall back to the pooled (often prod) URL for a DROP.
  const url = process.env.DATABASE_URL_UNPOOLED;
  if (!url) throw new Error("DATABASE_URL_UNPOOLED is not set");
  assertResettable(url);

  let host = "(unknown)";
  try {
    host = new URL(url).hostname;
  } catch {
    /* keep placeholder */
  }
  console.log(`[reset] dropping + recreating schema "public" on ${host} ...`);

  const pool = new Pool({ connectionString: url });
  try {
    await pool.query("DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;");
  } finally {
    await pool.end();
  }
  await runMigrations(url);
  await runSeed();
  console.log("[reset] drop -> migrate -> seed complete.");
}

const isMain = process.argv[1] === fileURLToPath(import.meta.url);
if (isMain) {
  runReset().catch((e: unknown) => {
    console.error(e instanceof Error ? e.message : String(e));
    process.exit(1);
  });
}
