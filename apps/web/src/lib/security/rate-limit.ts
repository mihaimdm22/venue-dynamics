/**
 * Reusable fixed-window rate limiter (lane I6).
 *
 * Default backend is an in-memory bounded LRU map — correct for `next dev`, tests, and a
 * single serverless instance. When `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`
 * are configured, it transparently uses Upstash Redis (shared across instances) via the REST
 * pipeline API. `now`/`fetchImpl` are injectable so the behavior is deterministically testable.
 *
 * `middleware.ts` calls `rateLimit()` for `/api/chat` and returns
 * `tooManyRequestsResponse(retryAfter)` (429 + Retry-After) when not allowed. The I2-owned
 * route may also call `rateLimit()` directly via this utility — it never edits the route.
 */
import { NextResponse } from "next/server";

export interface RateLimitResult {
  /** Whether this request is within the limit. */
  allowed: boolean;
  /** The configured ceiling for the window. */
  limit: number;
  /** Requests remaining in the current window (never negative). */
  remaining: number;
  /** Seconds until the window resets; `0` while allowed. */
  retryAfter: number;
}

export interface RateLimitOptions {
  /** Max requests per window. Default 20. */
  limit?: number;
  /** Window length in ms. Default 60_000. */
  windowMs?: number;
  /** Injectable clock (ms epoch). Default `Date.now()`. */
  now?: number;
  /** Injectable in-memory store (for test isolation). Default a module-shared store. */
  store?: MemoryStore;
  /** Injectable fetch (for testing the Upstash adapter). Default global `fetch`. */
  fetchImpl?: typeof fetch;
  /** Override Upstash REST URL (else `process.env.UPSTASH_REDIS_REST_URL`). */
  upstashUrl?: string;
  /** Override Upstash REST token (else `process.env.UPSTASH_REDIS_REST_TOKEN`). */
  upstashToken?: string;
}

interface Bucket {
  count: number;
  resetAt: number;
}

/** Bounded, TTL-aware counter map with LRU eviction — no external dependency. */
export class MemoryStore {
  private readonly buckets = new Map<string, Bucket>();
  constructor(private readonly maxKeys = 10_000) {}

  hit(key: string, windowMs: number, now: number): Bucket {
    let bucket = this.buckets.get(key);
    if (!bucket || now >= bucket.resetAt) {
      bucket = { count: 0, resetAt: now + windowMs };
    } else {
      // Touch for LRU recency.
      this.buckets.delete(key);
    }
    bucket.count += 1;
    this.buckets.set(key, bucket);

    if (this.buckets.size > this.maxKeys) {
      const oldest = this.buckets.keys().next().value;
      if (oldest !== undefined) this.buckets.delete(oldest);
    }
    return bucket;
  }
}

/** Process-wide default store. */
const sharedStore = new MemoryStore();

function computeResult(
  count: number,
  limit: number,
  resetAt: number,
  now: number,
): RateLimitResult {
  const allowed = count <= limit;
  return {
    allowed,
    limit,
    remaining: Math.max(0, limit - count),
    retryAfter: allowed ? 0 : Math.max(1, Math.ceil((resetAt - now) / 1000)),
  };
}

/**
 * Count one request against `key`. Returns whether it is allowed plus headers data.
 * Async because the Upstash backend is network-bound; the in-memory path resolves instantly.
 */
export async function rateLimit(
  key: string,
  opts: RateLimitOptions = {},
): Promise<RateLimitResult> {
  const limit = opts.limit ?? 20;
  const windowMs = opts.windowMs ?? 60_000;
  const now = opts.now ?? Date.now();

  const upstashUrl = opts.upstashUrl ?? process.env.UPSTASH_REDIS_REST_URL;
  const upstashToken = opts.upstashToken ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  if (upstashUrl && upstashToken) {
    return upstashRateLimit(key, {
      limit,
      windowMs,
      now,
      url: upstashUrl,
      token: upstashToken,
      fetchImpl: opts.fetchImpl ?? fetch,
    });
  }

  const store = opts.store ?? sharedStore;
  const bucket = store.hit(key, windowMs, now);
  return computeResult(bucket.count, limit, bucket.resetAt, now);
}

interface UpstashArgs {
  limit: number;
  windowMs: number;
  now: number;
  url: string;
  token: string;
  fetchImpl: typeof fetch;
}

/**
 * Upstash REST pipeline: INCR the key, set the window TTL only on first hit (PEXPIRE NX),
 * read the remaining TTL. Falls back to the in-memory result shape on a non-OK response.
 */
async function upstashRateLimit(key: string, args: UpstashArgs): Promise<RateLimitResult> {
  const { limit, windowMs, now, url, token, fetchImpl } = args;
  const redisKey = `ratelimit:${key}`;
  const res = await fetchImpl(`${url}/pipeline`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify([
      ["INCR", redisKey],
      ["PEXPIRE", redisKey, windowMs, "NX"],
      ["PTTL", redisKey],
    ]),
  });
  if (!res.ok) {
    // Fail open: never let a limiter outage take down the endpoint.
    return { allowed: true, limit, remaining: limit, retryAfter: 0 };
  }
  const json = (await res.json()) as Array<{ result: number }>;
  const count = Number(json[0]?.result ?? 0);
  const ttlMs = Number(json[2]?.result ?? windowMs);
  const resetAt = now + (ttlMs > 0 ? ttlMs : windowMs);
  return computeResult(count, limit, resetAt, now);
}

/** A 429 response carrying a numeric `Retry-After` (seconds) and a JSON body. */
export function tooManyRequestsResponse(retryAfter: number): NextResponse {
  return NextResponse.json(
    { error: "Too Many Requests", retryAfter },
    {
      status: 429,
      headers: { "Retry-After": String(Math.max(1, Math.ceil(retryAfter))) },
    },
  );
}
