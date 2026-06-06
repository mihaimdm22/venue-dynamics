import { describe, expect, it } from "vitest";

import { applySecurityHeaders, buildCsp, generateNonce, STATIC_SECURITY_HEADERS } from "./headers";

describe("security/headers", () => {
  it("exposes exact static header values", () => {
    expect(STATIC_SECURITY_HEADERS["X-Frame-Options"]).toBe("DENY");
    expect(STATIC_SECURITY_HEADERS["X-Content-Type-Options"]).toBe("nosniff");
    expect(STATIC_SECURITY_HEADERS["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
    expect(STATIC_SECURITY_HEADERS["Permissions-Policy"]).toBe(
      "camera=(), microphone=(), geolocation=(), browsing-topics=()",
    );
  });

  it("generates distinct, base64, sufficiently long nonces", () => {
    const a = generateNonce();
    const b = generateNonce();
    expect(a).not.toBe(b);
    // 16 bytes base64 => 24 chars (with padding).
    expect(a).toMatch(/^[A-Za-z0-9+/]+={0,2}$/);
    expect(a.length).toBeGreaterThanOrEqual(20);
  });

  it("builds a strict CSP with the nonce and no script unsafe-inline in prod", () => {
    const csp = buildCsp("NONCE123");
    expect(csp.startsWith("default-src 'self'")).toBe(true);
    expect(csp).toContain("script-src 'self' 'nonce-NONCE123' 'strict-dynamic'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("connect-src 'self' https://openrouter.ai https://*.openrouter.ai");
    // The script directive must not relax to unsafe-inline/unsafe-eval in production.
    const scriptDirective = csp.split("; ").find((d) => d.startsWith("script-src"))!;
    expect(scriptDirective).not.toContain("'unsafe-inline'");
    expect(scriptDirective).not.toContain("'unsafe-eval'");
  });

  it("loosens only dev-required sources in dev mode", () => {
    const csp = buildCsp("N", { dev: true });
    const scriptDirective = csp.split("; ").find((d) => d.startsWith("script-src"))!;
    expect(scriptDirective).toContain("'unsafe-eval'");
    expect(csp).toContain("ws:");
  });

  it("applies the full header set + CSP onto a Headers object", () => {
    const headers = applySecurityHeaders(new Headers(), { nonce: "ABC" });
    expect(headers.get("X-Frame-Options")).toBe("DENY");
    expect(headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(headers.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(headers.get("Permissions-Policy")).toBe(
      "camera=(), microphone=(), geolocation=(), browsing-topics=()",
    );
    expect(headers.get("Content-Security-Policy")).toContain("'nonce-ABC'");
  });
});
