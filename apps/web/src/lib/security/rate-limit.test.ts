import { describe, expect, it, vi } from "vitest";

import { MemoryStore, rateLimit, tooManyRequestsResponse } from "./rate-limit";

const opts = (over: Record<string, unknown> = {}) => ({
  limit: 3,
  windowMs: 60_000,
  store: new MemoryStore(),
  now: 1_000_000,
  ...over,
});

describe("security/rate-limit (in-memory)", () => {
  it("allows requests under the threshold and decrements remaining", async () => {
    const store = new MemoryStore();
    const r1 = await rateLimit("ip-1", opts({ store }));
    const r2 = await rateLimit("ip-1", opts({ store }));
    expect(r1.allowed).toBe(true);
    expect(r1.remaining).toBe(2);
    expect(r2.allowed).toBe(true);
    expect(r2.remaining).toBe(1);
    expect(r1.retryAfter).toBe(0);
  });

  it("blocks over the threshold with a positive retryAfter", async () => {
    const store = new MemoryStore();
    const o = opts({ store });
    await rateLimit("ip-2", o);
    await rateLimit("ip-2", o);
    await rateLimit("ip-2", o); // 3rd hit == limit, still allowed
    const blocked = await rateLimit("ip-2", o); // 4th hit > limit
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfter).toBe(60);
  });

  it("isolates separate keys", async () => {
    const store = new MemoryStore();
    const o = opts({ store });
    await rateLimit("a", o);
    await rateLimit("a", o);
    await rateLimit("a", o);
    const aBlocked = await rateLimit("a", o);
    const bFresh = await rateLimit("b", o);
    expect(aBlocked.allowed).toBe(false);
    expect(bFresh.allowed).toBe(true);
  });

  it("resets after the window elapses", async () => {
    const store = new MemoryStore();
    for (let i = 0; i < 4; i++) await rateLimit("ip-3", opts({ store }));
    const blocked = await rateLimit("ip-3", opts({ store }));
    expect(blocked.allowed).toBe(false);
    // Advance past the window.
    const afterReset = await rateLimit("ip-3", opts({ store, now: 1_000_000 + 60_001 }));
    expect(afterReset.allowed).toBe(true);
    expect(afterReset.remaining).toBe(2);
  });

  it("evicts the oldest key past the size cap", async () => {
    const store = new MemoryStore(2);
    await rateLimit("k1", opts({ store }));
    await rateLimit("k2", opts({ store }));
    await rateLimit("k3", opts({ store })); // evicts k1
    // k1 was evicted, so it starts fresh.
    const k1 = await rateLimit("k1", opts({ store }));
    expect(k1.remaining).toBe(2);
  });
});

describe("security/rate-limit (Upstash adapter)", () => {
  it("uses the injected fetch and respects the returned count", async () => {
    const fetchImpl = vi.fn(
      async () =>
        new Response(JSON.stringify([{ result: 5 }, { result: 0 }, { result: 30_000 }]), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
    ) as unknown as typeof fetch;

    const r = await rateLimit("ip-9", {
      limit: 3,
      windowMs: 60_000,
      now: 0,
      upstashUrl: "https://example.upstash.io",
      upstashToken: "tok",
      fetchImpl,
    });
    expect(fetchImpl).toHaveBeenCalledOnce();
    expect(r.allowed).toBe(false); // count 5 > limit 3
    expect(r.retryAfter).toBe(30); // 30_000ms ttl
  });

  it("falls back to windowMs when the TTL/count fields are missing or non-positive", async () => {
    const fetchImpl = vi.fn(
      async () =>
        new Response(JSON.stringify([{}, { result: 1 }, { result: -1 }]), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
    ) as unknown as typeof fetch;

    const r = await rateLimit("ip-11", {
      limit: 3,
      windowMs: 45_000,
      now: 0,
      upstashUrl: "https://example.upstash.io",
      upstashToken: "tok",
      fetchImpl,
    });
    // Missing count → 0 → allowed; non-positive TTL → windowMs is used for resetAt.
    expect(r.allowed).toBe(true);
    expect(r.remaining).toBe(3);
  });

  it("fails open when Upstash returns a non-OK response", async () => {
    const fetchImpl = vi.fn(
      async () => new Response("err", { status: 500 }),
    ) as unknown as typeof fetch;
    const r = await rateLimit("ip-10", {
      limit: 3,
      now: 0,
      upstashUrl: "https://example.upstash.io",
      upstashToken: "tok",
      fetchImpl,
    });
    expect(r.allowed).toBe(true);
    expect(r.remaining).toBe(3);
  });
});

describe("security/rate-limit response", () => {
  it("builds a 429 with a numeric Retry-After header", () => {
    const res = tooManyRequestsResponse(42);
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("42");
  });
});
