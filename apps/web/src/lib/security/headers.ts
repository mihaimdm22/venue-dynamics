/**
 * Security headers + Content-Security-Policy (lane I6).
 *
 * Applied by `middleware.ts` to EVERY response (pass-through, 401, 429) so the whole
 * app inherits a hardened baseline without any other lane touching these files.
 *
 * CSP uses a per-request nonce for scripts (no blanket `unsafe-inline` for scripts): the
 * nonce is set on the forwarded REQUEST header so Next.js stamps it onto its own RSC/runtime
 * scripts, and on the response so the browser enforces it. Styles keep `unsafe-inline`
 * (Tailwind v4 + Next inject inline styles; style nonces are not yet practical here).
 *
 * Downstream lanes that need wider sources widen them HERE (one owner), e.g. I3/I14 media
 * → add to `img-src`/`media-src`; a new API origin → add to `connect-src`.
 */

/** OpenRouter is the locked AI provider; the AI SDK streams to it from the browser/runtime. */
const OPENROUTER_ORIGINS = ["https://openrouter.ai", "https://*.openrouter.ai"];

/**
 * Static security headers with EXACT values. `Permissions-Policy` disables camera, mic,
 * geolocation and the privacy-sandbox topics API (none are used by the demo).
 */
export const STATIC_SECURITY_HEADERS: Readonly<Record<string, string>> = Object.freeze({
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), browsing-topics=()",
});

/** 16 bytes of CSPRNG entropy, base64 — a fresh nonce per request. */
export function generateNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

/**
 * Build the CSP string. `dev` loosens only what the Next.js dev server needs:
 * `'unsafe-eval'` for React Refresh and `ws:`/`http:` connect for HMR.
 */
export function buildCsp(nonce: string, { dev = false }: { dev?: boolean } = {}): string {
  const scriptSrc = [`'self'`, `'nonce-${nonce}'`, `'strict-dynamic'`];
  if (dev) scriptSrc.push(`'unsafe-eval'`);

  const connectSrc = [`'self'`, ...OPENROUTER_ORIGINS];
  if (dev) connectSrc.push("ws:", "http://localhost:*");

  const directives: Array<[string, string[]]> = [
    ["default-src", [`'self'`]],
    ["base-uri", [`'self'`]],
    ["script-src", scriptSrc],
    ["style-src", [`'self'`, `'unsafe-inline'`]],
    ["img-src", [`'self'`, "data:", "blob:"]],
    ["font-src", [`'self'`]],
    ["connect-src", connectSrc],
    ["form-action", [`'self'`]],
    ["frame-ancestors", [`'none'`]],
    ["object-src", [`'none'`]],
    ["frame-src", [`'none'`]],
  ];

  return directives.map(([name, values]) => `${name} ${values.join(" ")}`).join("; ");
}

/**
 * Mutate a `Headers` object with the full security header set + CSP for this request.
 * Used for the response; the same CSP value is also placed on the forwarded request
 * headers in middleware so Next.js can read the nonce.
 */
export function applySecurityHeaders(
  headers: Headers,
  { nonce, dev = false }: { nonce: string; dev?: boolean },
): Headers {
  for (const [key, value] of Object.entries(STATIC_SECURITY_HEADERS)) {
    headers.set(key, value);
  }
  headers.set("Content-Security-Policy", buildCsp(nonce, { dev }));
  return headers;
}
