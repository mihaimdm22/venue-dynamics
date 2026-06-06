import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { middleware } from "./middleware";

const PASSWORD = "s3cret-demo-pass";

function request(path: string, init: { cookie?: string; ip?: string } = {}): NextRequest {
  const headers = new Headers();
  if (init.cookie) headers.set("cookie", init.cookie);
  if (init.ip) headers.set("x-forwarded-for", init.ip);
  return new NextRequest(`http://localhost${path}`, { headers });
}

function expectSecurityHeaders(headers: Headers): void {
  expect(headers.get("X-Frame-Options")).toBe("DENY");
  expect(headers.get("X-Content-Type-Options")).toBe("nosniff");
  expect(headers.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
  expect(headers.get("Permissions-Policy")).toBe(
    "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  );
  const csp = headers.get("Content-Security-Policy") ?? "";
  expect(csp).toContain("default-src 'self'");
  expect(csp).toContain("frame-ancestors 'none'");
  expect(csp).toContain("connect-src 'self' https://openrouter.ai https://*.openrouter.ai");
  expect(csp).toMatch(/script-src 'self' 'nonce-[A-Za-z0-9+/=]+'/);
}

describe("middleware: admin gate", () => {
  beforeEach(() => {
    process.env.APP_PASSWORD = PASSWORD;
  });
  afterEach(() => {
    delete process.env.APP_PASSWORD;
  });

  it("returns 401 for /admin without the auth cookie", async () => {
    const res = await middleware(request("/admin"));
    expect(res.status).toBe(401);
    expect(await res.text()).toContain("Unauthorized (demo gate)");
    expectSecurityHeaders(res.headers);
  });

  it("returns 401 for /admin with a wrong cookie", async () => {
    const res = await middleware(request("/admin/dashboard", { cookie: "app_auth=wrong" }));
    expect(res.status).toBe(401);
  });

  it("passes /admin through with the correct cookie", async () => {
    const res = await middleware(request("/admin", { cookie: `app_auth=${PASSWORD}` }));
    expect(res.status).not.toBe(401);
    expectSecurityHeaders(res.headers);
  });

  it("does not gate /admin when APP_PASSWORD is unset", async () => {
    delete process.env.APP_PASSWORD;
    const res = await middleware(request("/admin"));
    expect(res.status).not.toBe(401);
  });
});

describe("middleware: public routes", () => {
  it("passes a public route through and sets the locale cookie when absent", async () => {
    const res = await middleware(request("/concierge"));
    expect(res.status).not.toBe(401);
    expect(res.cookies.get("locale")?.value).toBe("en");
    expectSecurityHeaders(res.headers);
  });

  it("does not overwrite an existing locale cookie", async () => {
    const res = await middleware(request("/concierge", { cookie: "locale=ro" }));
    expect(res.cookies.get("locale")).toBeUndefined();
  });

  it("sets security headers on every response", async () => {
    const res = await middleware(request("/about"));
    expectSecurityHeaders(res.headers);
  });
});

describe("middleware: rebrand landing exemption", () => {
  // The static Apogee Neon landing ("/", the html, and its theme CSS) is exempt from the nonce
  // CSP so its inline <script> and Google-fonts @import work; baseline headers still apply.
  for (const path of ["/", "/apogee-neon-rebrand.html", "/themes/theme-a-midnight-neon.css"]) {
    it(`serves ${path} with baseline headers but NO CSP`, async () => {
      const res = await middleware(request(path));
      expect(res.status).not.toBe(401);
      expect(res.headers.get("X-Frame-Options")).toBe("DENY");
      expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
      expect(res.headers.get("Content-Security-Policy")).toBeNull();
    });
  }
});

describe("middleware: rate limiting /api/chat", () => {
  it("returns 429 + numeric Retry-After once the threshold is exceeded", async () => {
    const ip = "203.0.113.7"; // unique per test → isolated from the shared store
    let last = await middleware(request("/api/chat", { ip }));
    for (let i = 0; i < 20; i++) {
      last = await middleware(request("/api/chat", { ip }));
    }
    expect(last.status).toBe(429);
    const retryAfter = Number(last.headers.get("Retry-After"));
    expect(retryAfter).toBeGreaterThan(0);
    expectSecurityHeaders(last.headers);
  });

  it("allows the first chat request through with security headers", async () => {
    const res = await middleware(request("/api/chat", { ip: "203.0.113.99" }));
    expect(res.status).not.toBe(429);
    expectSecurityHeaders(res.headers);
  });

  it("falls back to x-real-ip then 'anonymous' for the rate-limit key", async () => {
    const realIp = new NextRequest("http://localhost/api/chat", {
      headers: new Headers({ "x-real-ip": "198.51.100.4" }),
    });
    const noIp = new NextRequest("http://localhost/api/chat");
    // Neither should 429 on the first hit; they exercise the clientIp fallback branches.
    expect((await middleware(realIp)).status).not.toBe(429);
    expect((await middleware(noIp)).status).not.toBe(429);
  });
});
