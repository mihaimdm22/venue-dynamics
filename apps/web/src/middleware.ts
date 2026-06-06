import { type NextRequest, NextResponse } from "next/server";

import {
  applySecurityHeaders,
  buildCsp,
  generateNonce,
  STATIC_SECURITY_HEADERS,
} from "./lib/security/headers";
import { rateLimit, tooManyRequestsResponse } from "./lib/security/rate-limit";

/**
 * SINGLE security middleware (lane I6 — sole owner of this file). Every route/auth lane is
 * downstream of it, so it stays one coherent unit; do not split.
 *
 * Responsibilities, in order:
 *   1. Rate-limit `/api/chat` (the only `/api/*` path the matcher admits — see `config`).
 *   2. Gate `(admin)` routes behind the demo password.
 *   3. Set the next-intl default `locale` cookie.
 *   4. Stamp CSP + security headers on EVERY response (pass-through, 401, 429).
 *   5. Reserve a magic-link matcher slot for the future `(rep)` wave (W12).
 *
 * ── Auth decision (closes TODOS.md "Decisions to confirm → Auth") ──────────────────────────
 * For the demo we keep the MINIMAL env/password gate: unauthenticated requests to `/admin`
 * get a 401 when `APP_PASSWORD` is configured (plaintext `app_auth` cookie == password). This
 * is deliberately simple and has zero external dependencies for the hackathon.
 * Upgrade path → Clerk or NextAuth: the `(admin)` route group + this matcher already isolate
 * the seam, so swapping the gate below for a session check is a localized change. See SECURITY.md.
 * ───────────────────────────────────────────────────────────────────────────────────────────
 */

const isDev = process.env.NODE_ENV !== "production";

/** AI chat: 20 requests / minute per client. Tune here; enforced for `/api/chat` only. */
const CHAT_RATE_LIMIT = { limit: 20, windowMs: 60_000 } as const;

/** Best-effort client identity for rate limiting (no PII stored; just a bucket key). */
function clientIp(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]!.trim();
  return req.headers.get("x-real-ip") ?? "anonymous";
}

/**
 * Build the pass-through response: forward the request with the CSP nonce so Next.js stamps
 * it onto its own scripts, set the locale cookie when absent, and apply security headers.
 */
function passThrough(req: NextRequest, nonce: string): NextResponse {
  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-nonce", nonce);
  // Next.js reads the nonce from the CSP on the *request* headers and applies it to RSC/runtime
  // scripts; we also set the CSP on the response (below) for the browser to enforce.
  requestHeaders.set("Content-Security-Policy", buildCsp(nonce, { dev: isDev }));

  const res = NextResponse.next({ request: { headers: requestHeaders } });
  if (!req.cookies.get("locale")) {
    res.cookies.set("locale", process.env.NEXT_PUBLIC_DEFAULT_LOCALE ?? "en");
  }
  applySecurityHeaders(res.headers, { nonce, dev: isDev });
  return res;
}

/**
 * The static Apogee Neon rebrand landing ("/" rewrites to it; see next.config.ts). It is a
 * self-contained HTML doc whose inline <script> injects all copy (data-i18n) and reveals
 * sections on scroll, and whose theme CSS @imports Google Fonts. The nonce CSP would block
 * that inline script (no nonce) and the fonts, leaving the page blank/unstyled. So this one
 * trusted, static surface gets the baseline security headers but NOT the CSP. Every functional
 * route (/concierge, /admin, /api/chat, ...) keeps the full nonce CSP below.
 */
function isRebrandLanding(pathname: string): boolean {
  return (
    pathname === "/" || pathname === "/apogee-neon-rebrand.html" || pathname.startsWith("/themes/")
  );
}

export async function middleware(req: NextRequest): Promise<NextResponse> {
  const nonce = generateNonce();
  const { pathname } = req.nextUrl;

  if (isRebrandLanding(pathname)) {
    const res = NextResponse.next();
    for (const [key, value] of Object.entries(STATIC_SECURITY_HEADERS)) {
      res.headers.set(key, value);
    }
    return res;
  }

  // (1) Rate limit the AI chat endpoint. The matcher routes only `/api/chat` here; we enforce
  // the limit at the edge so the I2-owned route file never needs to change. The route may also
  // call `rateLimit()` from `lib/security/rate-limit` directly if it wants per-tool limits.
  if (pathname.startsWith("/api/chat")) {
    const result = await rateLimit(`chat:${clientIp(req)}`, CHAT_RATE_LIMIT);
    if (!result.allowed) {
      const res = tooManyRequestsResponse(result.retryAfter);
      applySecurityHeaders(res.headers, { nonce, dev: isDev });
      return res;
    }
    return passThrough(req, nonce);
  }

  // (2) Admin demo gate — 401 inline (never dead-ends on a missing /admin/login route).
  if (pathname.startsWith("/admin")) {
    const pass = process.env.APP_PASSWORD;
    if (pass && req.cookies.get("app_auth")?.value !== pass) {
      const res = new NextResponse(
        "Unauthorized (demo gate): set cookie app_auth=<APP_PASSWORD>.",
        { status: 401, headers: { "content-type": "text/plain" } },
      );
      applySecurityHeaders(res.headers, { nonce, dev: isDev });
      return res;
    }
  }

  // (5) MAGIC-LINK PLACEHOLDER (future W12 — class-rep tokenized `(rep)` links).
  // When that wave lands, validate the token here and rewrite to the rep landing. Keeping the
  // hook in this file (the single owner) means W12 proposes a matcher entry in
  // `.context/contract-changes.md` and I6 merges it — no second editor of middleware.ts.
  // if (pathname.startsWith("/r/")) { /* verifyRepToken(req) → rewrite or 401 */ }

  // (3) locale cookie + (4) security headers on the pass-through.
  return passThrough(req, nonce);
}

// Run on all app routes (skip other API + static), PLUS `/api/chat` for rate limiting.
export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)", "/api/chat/:path*"],
};
