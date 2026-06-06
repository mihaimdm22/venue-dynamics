import { neon, neonConfig, Pool } from "@neondatabase/serverless";
import { drizzle as drizzleHttp, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import { drizzle as drizzleServerless, type NeonDatabase } from "drizzle-orm/neon-serverless";
import ws from "ws";

import * as schema from "./schema";

// The pooled (transactional) driver needs a WebSocket implementation on Node
// (Vercel Node functions, tsx scripts). Edge provides one natively.
neonConfig.webSocketConstructor = ws;

let _read: NeonHttpDatabase<typeof schema> | undefined;
let _pool: Pool | undefined;
let _tx: NeonDatabase<typeof schema> | undefined;

/** Read client (HTTP) — fast, serverless-friendly, NO transactions. */
export function db() {
  if (!_read) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set");
    _read = drizzleHttp(neon(url), { schema });
  }
  return _read;
}

/** Transactional client (WebSocket Pool) — use for multi-statement writes. */
export function txDb() {
  if (!_tx) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set");
    _pool = new Pool({ connectionString: url });
    _tx = drizzleServerless(_pool, { schema });
  }
  return _tx;
}

/** Close the pool (long-lived scripts: seed/ingest). No-op for HTTP reads. */
export async function closeDb() {
  await _pool?.end();
  _pool = undefined;
  _tx = undefined;
}

/** The serverless Drizzle database type (our read/seed helpers accept a PGlite handle too). */
export type Database = NeonDatabase<typeof schema>;

/** The Drizzle transaction handle a transaction() callback receives. */
export type DbTransaction = Parameters<
  Parameters<NeonDatabase<typeof schema>["transaction"]>[0]
>[0];

/**
 * Run work inside a DB transaction so a booking + N lines commit atomically (and roll
 * back together on error). Uses the WebSocket Pool (txDb) by default; tests inject a
 * PGlite-backed handle. The Pool holds one dedicated backend per transaction, so this
 * is safe on Neon's pooled endpoint. Pass txDb() (or a PGlite handle in tests); the guard
 * rejects a handle with no transaction support, and db() (neon-http) throws on transactions.
 */
export async function transaction<T, TxArg = DbTransaction>(
  fn: (tx: TxArg) => Promise<T>,
  conn: { transaction: (fn: (tx: TxArg) => Promise<T>) => Promise<T> } = txDb() as unknown as {
    transaction: (fn: (tx: TxArg) => Promise<T>) => Promise<T>;
  },
): Promise<T> {
  if (typeof conn?.transaction !== "function") {
    throw new Error(
      "transaction() needs txDb() or a Pool-backed handle — db() (neon-http) has no transactions",
    );
  }
  return conn.transaction(fn);
}

export { schema };
