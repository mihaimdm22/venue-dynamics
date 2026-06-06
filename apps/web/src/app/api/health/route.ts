import { neon } from "@neondatabase/serverless";

import { withRequestLog } from "@/lib/request-log";

// Liveness/readiness probe. Node runtime (pino + neon driver); never statically
// cached so the DB ping reflects live state.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Bound the DB ping response and abort the underlying fetch after this long. */
const DB_PING_TIMEOUT_MS = 2_500;

type DbStatus = "up" | "down" | "skipped";

/**
 * Driver-level `select 1` against DATABASE_URL. Reads `process.env` directly
 * (NOT env.ts — that validator throws on a bad env, which would crash the probe
 * we want to report "down"). Independent of @venue/db (lane I1). Everything that
 * can throw — including `neon()` rejecting a malformed URL — is inside the try, so
 * a bad env reports "down", never an unhandled 500.
 */
async function pingDb(url: string): Promise<DbStatus> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const sql = neon(url, { fetchOptions: { signal: controller.signal } });
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        controller.abort();
        reject(new Error("health: db ping timed out"));
      }, DB_PING_TIMEOUT_MS);
    });
    await Promise.race([Promise.resolve(sql`select 1`), timeout]);
    return "up";
  } catch {
    return "down";
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function handler(): Promise<Response> {
  const url = process.env.DATABASE_URL;
  const db: DbStatus = url ? await pingDb(url) : "skipped";
  const status = db === "down" ? 503 : 200;
  return Response.json(
    {
      status: db === "down" ? "degraded" : "ok",
      db,
      version: process.env.VERCEL_GIT_COMMIT_SHA ?? process.env.npm_package_version ?? "dev",
      region: process.env.VERCEL_REGION ?? "local",
      ts: new Date().toISOString(),
    },
    { status },
  );
}

export const GET = withRequestLog("/api/health", handler);
