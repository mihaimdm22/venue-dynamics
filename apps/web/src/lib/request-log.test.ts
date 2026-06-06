import { beforeEach, describe, expect, it, vi } from "vitest";

const { info } = vi.hoisted(() => ({ info: vi.fn() }));
vi.mock("./logger", () => ({ logger: { info } }));

import { logRequest, withRequestLog } from "./request-log";

beforeEach(() => {
  info.mockClear();
});

describe("logRequest", () => {
  it("emits method, path, and status on the pino logger", () => {
    logRequest({ method: "GET", path: "/api/health", status: 200 });
    expect(info).toHaveBeenCalledTimes(1);
    const [fields, msg] = info.mock.calls[0]!;
    expect(fields).toMatchObject({ method: "GET", path: "/api/health", status: 200 });
    expect(msg).toBe("request");
  });

  it("includes durationMs when provided", () => {
    logRequest({ method: "POST", path: "/api/chat", status: 400, durationMs: 42 });
    expect(info.mock.calls[0]![0]).toMatchObject({ durationMs: 42 });
  });
});

describe("withRequestLog", () => {
  it("returns the handler response untouched and logs status + duration", async () => {
    const res = new Response("ok", { status: 201 });
    const wrapped = withRequestLog("/api/thing", () => res);
    const out = await wrapped(new Request("https://x.test/api/thing", { method: "PUT" }));

    expect(out).toBe(res);
    expect(info).toHaveBeenCalledTimes(1);
    const fields = info.mock.calls[0]![0];
    expect(fields).toMatchObject({ method: "PUT", path: "/api/thing", status: 201 });
    expect(typeof fields.durationMs).toBe("number");
    expect(fields.durationMs).toBeGreaterThanOrEqual(0);
  });

  it("logs a 500 line and re-throws when the wrapped handler throws", async () => {
    const boom = new Error("handler exploded");
    const wrapped = withRequestLog("/api/boom", () => {
      throw boom;
    });
    await expect(wrapped(new Request("https://x.test/api/boom", { method: "GET" }))).rejects.toBe(
      boom,
    );
    expect(info).toHaveBeenCalledTimes(1);
    expect(info.mock.calls[0]![0]).toMatchObject({ method: "GET", path: "/api/boom", status: 500 });
  });
});
