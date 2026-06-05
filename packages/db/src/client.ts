import { neon, neonConfig, Pool } from "@neondatabase/serverless";
import { drizzle as drizzleHttp } from "drizzle-orm/neon-http";
import { drizzle as drizzleServerless } from "drizzle-orm/neon-serverless";
import ws from "ws";

import * as schema from "./schema";

// The pooled (transactional) driver needs a WebSocket implementation on Node
// (Vercel Node functions, tsx scripts). Edge provides one natively.
neonConfig.webSocketConstructor = ws;

let _read: ReturnType<typeof drizzleHttp> | undefined;
let _pool: Pool | undefined;
let _tx: ReturnType<typeof drizzleServerless> | undefined;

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

export { schema };
