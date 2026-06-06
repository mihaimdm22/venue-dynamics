import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { neonMock } = vi.hoisted(() => ({ neonMock: vi.fn() }));
vi.mock("@neondatabase/serverless", () => ({ neon: neonMock }));
// Silence pino during the request-log wrapper.
vi.mock("@/lib/logger", () => ({ logger: { info: vi.fn() } }));

import { GET } from "./route";

const req = () => new Request("https://x.test/api/health");
const ORIGINAL_DB_URL = process.env.DATABASE_URL;

beforeEach(() => {
  neonMock.mockReset();
  delete process.env.DATABASE_URL;
});

afterEach(() => {
  vi.useRealTimers();
  if (ORIGINAL_DB_URL === undefined) delete process.env.DATABASE_URL;
  else process.env.DATABASE_URL = ORIGINAL_DB_URL;
});

describe("GET /api/health", () => {
  it("returns a healthy stub (db: skipped, 200) when DATABASE_URL is absent", async () => {
    const res = await GET(req());
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toMatchObject({ status: "ok", db: "skipped" });
    expect(typeof body.ts).toBe("string");
    expect(neonMock).not.toHaveBeenCalled();
  });

  it("pings the DB and reports db: up (200) when the query succeeds", async () => {
    process.env.DATABASE_URL = "postgres://user:pass@host/db";
    neonMock.mockReturnValue(() => Promise.resolve([{ "?column?": 1 }]));

    const res = await GET(req());
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toMatchObject({ status: "ok", db: "up" });
    expect(neonMock.mock.calls[0]![0]).toBe("postgres://user:pass@host/db");
  });

  it("reports db: down (503) when the query rejects", async () => {
    process.env.DATABASE_URL = "postgres://user:pass@host/db";
    neonMock.mockReturnValue(() => Promise.reject(new Error("connection refused")));

    const res = await GET(req());
    expect(res.status).toBe(503);
    const body = await res.json();
    expect(body).toMatchObject({ status: "degraded", db: "down" });
  });

  it("reports db: down (503) when the driver throws on a malformed URL (no unhandled 500)", async () => {
    process.env.DATABASE_URL = "not-a-valid-url";
    neonMock.mockImplementation(() => {
      throw new Error("Database connection string provided to `neon()` is not a valid URL");
    });

    const res = await GET(req());
    expect(res.status).toBe(503);
    expect((await res.json()).db).toBe("down");
  });

  it("reports db: down (503) when the ping exceeds the timeout", async () => {
    vi.useFakeTimers();
    process.env.DATABASE_URL = "postgres://user:pass@host/db";
    neonMock.mockReturnValue(() => new Promise(() => {})); // never settles

    const pending = GET(req());
    await vi.advanceTimersByTimeAsync(3_000);
    const res = await pending;

    expect(res.status).toBe(503);
    expect((await res.json()).db).toBe("down");
  });
});
