import { neon } from "@neondatabase/serverless";
import { Pool } from "@neondatabase/serverless";
import { drizzle as drizzleHttp } from "drizzle-orm/neon-http";
import { drizzle as drizzleServerless } from "drizzle-orm/neon-serverless";

import * as schema from "./schema";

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

export { schema };
